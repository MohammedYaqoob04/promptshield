import os
import logging
from functools import wraps
from datetime import datetime, timezone

from dotenv import load_dotenv
from flask import Flask, jsonify, request, g, current_app
from flask_cors import CORS
import firebase_admin
from firebase_admin import credentials, auth as firebase_auth, firestore

from ml_logic import get_analyzer

# ─────────────────────────────────────────────
# Config & Logging
# ─────────────────────────────────────────────
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("promptshield")


# ─────────────────────────────────────────────
# App Factory
# ─────────────────────────────────────────────
def create_app() -> Flask:
    app = Flask(__name__)

    CORS(
        app,
        origins=["http://localhost:5173", "http://127.0.0.1:5173"],
        supports_credentials=True,
    )

    _init_firebase()
    app.db = firestore.client()

    _register_routes(app)
    _register_error_handlers(app)

    return app


def _init_firebase():
    cred_path = os.environ.get("FIREBASE_SERVICE_ACCOUNT_PATH")
    if cred_path and os.path.exists(cred_path):
        cred = credentials.Certificate(cred_path)
        firebase_admin.initialize_app(cred)
        logger.info("Firebase Admin initialized with service account")
    else:
        project_id = os.environ.get("FIREBASE_PROJECT_ID", "promptshield-b518e")
        firebase_admin.initialize_app(options={"projectId": project_id})
        logger.info("Firebase Admin initialized with project ID: %s", project_id)


# ─────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────
def success(data, status: int = 200):
    return jsonify({"success": True, "data": data, "error": None}), status


def failure(message: str, status: int = 400):
    logger.warning("Error response [%d]: %s", status, message)
    return jsonify({"success": False, "data": None, "error": message}), status


def require_json(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not request.is_json:
            return failure("Request body must be JSON", 400)
        return fn(*args, **kwargs)
    return wrapper


def require_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return failure("Missing or invalid Authorization header", 401)

        token = auth_header.split(" ", 1)[1].strip()
        if not token:
            return failure("Empty token", 401)

        try:
            decoded   = firebase_auth.verify_id_token(token)
            g.user_id = decoded["uid"]
            g.email   = decoded.get("email", "")
        except firebase_auth.ExpiredIdTokenError:
            return failure("Token expired. Please sign in again.", 401)
        except firebase_auth.InvalidIdTokenError:
            return failure("Invalid token.", 401)
        except Exception as exc:
            logger.error("Token verification failed: %s", exc)
            return failure("Token verification failed", 401)

        return fn(*args, **kwargs)
    return wrapper


def _validate_analysis_result(result: dict):
    required = {"risk_score", "risk_category", "threats", "recommendations"}
    missing  = required - result.keys()
    if missing:
        raise ValueError(f"ML analyzer returned incomplete result. Missing: {missing}")


def _doc_to_dict(doc) -> dict:
    """Convert Firestore document to dict with id."""
    data = doc.to_dict()
    data["id"] = doc.id
    return data


# ─────────────────────────────────────────────
# Routes
# ─────────────────────────────────────────────
def _register_routes(app: Flask):

    # ── Health ──────────────────────────────
    @app.get("/health")
    def health():
        return success({"status": "ok", "timestamp": datetime.now(timezone.utc).isoformat()})

    # ── Analyze ──────────────────────────────
    @app.post("/analyze")
    @require_auth
    @require_json
    def analyze():
        body        = request.get_json(silent=True) or {}
        prompt_text = (body.get("prompt_text") or "").strip()

        if not prompt_text:
            return failure("prompt_text is required", 400)
        if len(prompt_text) > 10_000:
            return failure("prompt_text exceeds 10,000 character limit", 400)

        # ML Analysis
        try:
            analysis = get_analyzer().analyze(prompt_text)
        except Exception as exc:
            logger.error("ML analysis failed: %s", exc)
            return failure("Analysis engine error.", 500)

        _validate_analysis_result(analysis)

        # Save to Firestore
        record = {
            "user_id":         g.user_id,
            "prompt_text":     prompt_text,
            "risk_score":      analysis["risk_score"],
            "risk_category":   analysis["risk_category"],
            "threats":         analysis["threats"],
            "recommendations": analysis["recommendations"],
            "analyzed_at":     datetime.now(timezone.utc).isoformat(),
        }

        try:
            doc_ref = current_app.db.collection("prompt_analyses").add(record)
            record["id"]       = doc_ref[1].id
            record["db_saved"] = True
        except Exception as exc:
            logger.error("Firestore insert failed for user %s: %s", g.user_id, exc)
            record["db_saved"] = False
            return success(record, 207)

        logger.info("Analyzed | user=%s | risk=%s", g.user_id, analysis["risk_category"])
        return success(record)

    # ── History ──────────────────────────────
    @app.get("/history")
    @require_auth
    def history():
        page     = max(1, request.args.get("page", 1, type=int))
        per_page = min(100, max(1, request.args.get("per_page", 20, type=int)))
        category = request.args.get("category")

        try:
            query = (
                current_app.db.collection("prompt_analyses")
                .where("user_id", "==", g.user_id)
                .order_by("analyzed_at", direction=firestore.Query.DESCENDING)
            )

            if category:
                query = query.where("risk_category", "==", category)

            docs    = query.stream()
            records = [_doc_to_dict(doc) for doc in docs]

            # Manual pagination
            total   = len(records)
            offset  = (page - 1) * per_page
            records = records[offset: offset + per_page]

        except Exception as exc:
            logger.error("Firestore history query failed: %s", exc)
            return failure("Could not retrieve history", 500)

        return success({
            "records":  records,
            "total":    total,
            "page":     page,
            "per_page": per_page,
        })

    # ── Single Record ────────────────────────
    @app.get("/history/<record_id>")
    @require_auth
    def history_detail(record_id: str):
        try:
            doc = current_app.db.collection("prompt_analyses").document(record_id).get()
            if not doc.exists:
                return failure("Record not found", 404)

            data = _doc_to_dict(doc)

            # Ownership check
            if data.get("user_id") != g.user_id:
                return failure("Access denied", 403)

        except Exception as exc:
            logger.error("Firestore fetch failed: %s", exc)
            return failure("Record not found", 404)

        return success(data)

    # ── Delete Record ────────────────────────
    @app.delete("/history/<record_id>")
    @require_auth
    def delete_record(record_id: str):
        try:
            doc_ref = current_app.db.collection("prompt_analyses").document(record_id)
            doc     = doc_ref.get()

            if not doc.exists:
                return failure("Record not found", 404)

            # Ownership check
            if doc.to_dict().get("user_id") != g.user_id:
                return failure("Access denied", 403)

            doc_ref.delete()

        except Exception as exc:
            logger.error("Firestore delete failed: %s", exc)
            return failure("Could not delete record", 500)

        return success({"message": "Record deleted", "id": record_id})


# ─────────────────────────────────────────────
# Error Handlers
# ─────────────────────────────────────────────
def _register_error_handlers(app: Flask):

    @app.errorhandler(404)
    def not_found(e):
        return failure("Endpoint not found", 404)

    @app.errorhandler(405)
    def method_not_allowed(e):
        return failure("Method not allowed", 405)

    @app.errorhandler(500)
    def internal_error(e):
        logger.exception("Unhandled error: %s", e)
        return failure("Internal server error", 500)


# ─────────────────────────────────────────────
# Entry Point
# ─────────────────────────────────────────────
app = create_app()

if __name__ == "__main__":
    port  = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    logger.info("Starting PromptShield on port %d (debug=%s)", port, debug)
    app.run(host="0.0.0.0", port=port, debug=debug)