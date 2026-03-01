import os

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
from supabase import Client, create_client

from ml_logic import analyzer

load_dotenv()


def create_supabase_client() -> Client:
  url = os.environ.get("SUPABASE_URL") or os.environ.get("VITE_SUPABASE_URL")
  key = os.environ.get("SUPABASE_ANON_KEY") or os.environ.get("VITE_SUPABASE_ANON_KEY")

  if not url or not key:
    raise RuntimeError(
      "Missing Supabase configuration. Set SUPABASE_URL and SUPABASE_ANON_KEY (or VITE_* equivalents)."
    )

  return create_client(url, key)


supabase: Client = create_supabase_client()

app = Flask(__name__)

CORS(
  app,
  origins=[
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ],
  supports_credentials=True,
)


def error_response(message: str, status_code: int = 400):
  return jsonify({"success": False, "data": None, "error": message}), status_code


@app.post("/auth/signup")
def signup():
  if not request.is_json:
    return error_response("Request body must be JSON", 400)

  body = request.get_json(silent=True) or {}
  email = (body.get("email") or "").strip().lower()
  password = body.get("password") or ""

  if not email or not password:
    return error_response("Both email and password are required", 400)

  if "@" not in email or "." not in email:
    return error_response("Please provide a valid email address", 400)

  if len(password) < 6:
    return error_response("Password must be at least 6 characters long", 400)

  try:
    response = supabase.auth.sign_up(
      {
        "email": email,
        "password": password,
      }
    )
  except Exception as exc:  # pragma: no cover - defensive
    return error_response(f"Sign-up failed: {exc}", 500)

  data = getattr(response, "data", None)
  error = getattr(response, "error", None)

  if error:
    # Supabase error contains message field
    message = getattr(error, "message", str(error))
    return error_response(f"Supabase sign-up error: {message}", 400)

  user = None
  session = None

  if isinstance(data, dict):
    user = data.get("user")
    session = data.get("session")

  return (
    jsonify(
      {
        "success": True,
        "data": {
          "user": user,
          "session": session,
        },
        "error": None,
      }
    ),
    201,
  )


@app.post("/auth/signin")
def signin():
  if not request.is_json:
    return error_response("Request body must be JSON", 400)

  body = request.get_json(silent=True) or {}
  email = (body.get("email") or "").strip().lower()
  password = body.get("password") or ""

  if not email or not password:
    return error_response("Both email and password are required", 400)

  try:
    response = supabase.auth.sign_in_with_password(
      {
        "email": email,
        "password": password,
      }
    )
  except Exception as exc:  # pragma: no cover - defensive
    return error_response(f"Sign-in failed: {exc}", 500)

  data = getattr(response, "data", None)
  error = getattr(response, "error", None)

  if error:
    message = getattr(error, "message", str(error))
    return error_response(f"Invalid credentials: {message}", 401)

  user = None
  session = None
  access_token = None
  refresh_token = None

  if isinstance(data, dict):
    user = data.get("user")
    session = data.get("session")
    if isinstance(session, dict):
      access_token = session.get("access_token")
      refresh_token = session.get("refresh_token")

  return (
    jsonify(
      {
        "success": True,
        "data": {
          "user": user,
          "session": session,
          "access_token": access_token,
          "refresh_token": refresh_token,
        },
        "error": None,
      }
    ),
    200,
  )


def get_user_from_request():
  auth_header = request.headers.get("Authorization")
  if not auth_header or not auth_header.startswith("Bearer "):
    return None, "Missing or invalid Authorization header"
  
  token = auth_header.split(" ")[1]
  try:
    user_response = supabase.auth.get_user(token)
    if not user_response or not user_response.user:
      return None, "Invalid or expired token"
    return user_response.user, None
  except Exception as e:
    return None, str(e)


@app.post("/analyze")
def analyze():
  user, err = get_user_from_request()
  if err:
    return error_response(err, 401)
    
  if not request.is_json:
    return error_response("Request body must be JSON", 400)
    
  body = request.get_json(silent=True) or {}
  prompt_text = body.get("prompt_text")
  if not prompt_text:
    return error_response("prompt_text is required", 400)
    
  # Run ML analysis
  analysis_result = analyzer.analyze(prompt_text)
  
  # Save to Supabase
  try:
    data_to_insert = {
      "user_id": user.id,
      "prompt_text": prompt_text,
      "risk_score": analysis_result["risk_score"],
      "risk_category": analysis_result["risk_category"],
      "threats": analysis_result["threats"],
      "recommendations": analysis_result["recommendations"]
    }
    res = supabase.table("prompt_analyses").insert(data_to_insert).execute()
    saved_record = res.data[0] if res.data else data_to_insert
    
    return jsonify({
      "success": True,
      "data": saved_record,
      "error": None
    }), 200
  except Exception as e:
    # Handle DB error gracefully
    return error_response(f"Database error: {str(e)}", 500)


@app.get("/history")
def history():
  user, err = get_user_from_request()
  if err:
    return error_response(err, 401)
    
  try:
    res = supabase.table("prompt_analyses").select("*").eq("user_id", user.id).order("created_at", desc=True).execute()
    return jsonify({
      "success": True,
      "data": res.data,
      "error": None
    }), 200
  except Exception as e:
    return error_response(f"Database error: {str(e)}", 500)


@app.get("/health")
def health():
  return jsonify({"status": "ok"}), 200


if __name__ == "__main__":
  app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=True)

