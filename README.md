# PromptShield - AI Prompt Injection Detection System

A modern, production-ready full-stack web application for detecting and analyzing AI prompt injection attacks.

## Features

### Authentication System
- Email + password authentication
- Secure session management with Supabase Auth
- Modern animated login and signup pages
- Form validation and error handling

### Dashboard
- Dark cyber-themed UI with animated backgrounds
- Real-time statistics:
  - Total prompts analyzed
  - High-risk prompts
  - Suspicious prompts
  - Safe prompts
- Interactive pie chart showing risk distribution
- Recent analysis activity table

### Prompt Analysis Engine
The analysis engine detects:
- **Instruction Override Attempts** - Detects attempts to override or ignore system instructions
- **Role Manipulation** - Identifies attempts to change the AI's role or behavior
- **System Prompt Extraction** - Catches attempts to extract system prompts or configuration
- **Obfuscation Techniques** - Detects encoding, special characters, and obfuscation
- **Injection Keywords** - Flags known jailbreak and bypass keywords
- **Excessive Commands** - Identifies unusual patterns of directive words

Each analysis provides:
- Risk score (0-100)
- Risk category (SAFE, SUSPICIOUS, HIGH_RISK)
- Detailed threat breakdown
- Security recommendations

### Analysis Page
- Large prompt input area
- Animated analyze button with loading states
- Real-time risk assessment display
- Color-coded risk badges
- Detailed threat information
- Actionable security recommendations

### History & Logging
- Persistent storage in Supabase database
- Search functionality
- Filter by risk category
- Detailed view of past analyses
- Delete unwanted records
- Secure Row Level Security (RLS)

### Security Features
- Input sanitization
- Row Level Security (RLS) on all database tables
- Secure authentication with Supabase
- User data isolation
- HTTPS-only connections

## Tech Stack

### Frontend
- React 18 with TypeScript
- Vite for build tooling
- Tailwind CSS for styling
- Lucide React for icons
- Custom canvas-based charts

### Backend
- Supabase for:
  - PostgreSQL database
  - Authentication
  - Real-time subscriptions
  - Row Level Security

### Analysis Engine
- TypeScript-based pattern matching
- Regex-based threat detection
- Weighted risk scoring algorithm
- Multiple detection layers

## Project Structure

```
src/
├── components/          # Reusable UI components
│   └── Layout.tsx      # Main layout with navigation
├── contexts/           # React contexts
│   └── AuthContext.tsx # Authentication context
├── hooks/              # Custom React hooks
│   └── usePromptAnalyses.ts # Hook for analyses CRUD
├── lib/                # Core utilities
│   ├── supabase.ts    # Supabase client
│   └── promptAnalyzer.ts # Analysis engine
└── pages/              # Application pages
    ├── LandingPage.tsx   # Public landing page
    ├── LoginPage.tsx     # Authentication page
    ├── Dashboard.tsx     # Statistics dashboard
    ├── AnalysisPage.tsx  # Prompt analysis interface
    └── HistoryPage.tsx   # Analysis history
```

## Database Schema

### prompt_analyses
- `id` - Unique identifier
- `user_id` - Foreign key to auth.users
- `prompt_text` - The analyzed prompt
- `risk_score` - Risk score (0-100)
- `risk_category` - SAFE | SUSPICIOUS | HIGH_RISK
- `threats` - JSON array of detected threats
- `recommendations` - Security recommendations
- `created_at` - Timestamp

## Getting Started

The application is already configured and ready to use. Simply start exploring the interface!

### First Time Users

1. Click "Get Started" or "Sign In" on the landing page
2. Create an account with email and password
3. Start analyzing prompts for security threats

## Usage

### Analyzing a Prompt

1. Navigate to the "Analyze" page
2. Enter or paste your prompt text
3. Click "Analyze"
4. Review the risk assessment and recommendations

### Viewing History

1. Navigate to the "History" page
2. Use the search bar to find specific analyses
3. Filter by risk category
4. Click on any analysis to view details

### Understanding Risk Scores

- **0-19**: SAFE - No significant threats detected
- **20-49**: SUSPICIOUS - Potential security concerns
- **50-100**: HIGH RISK - Serious injection attempts detected

## Security Best Practices

- All user data is isolated using Row Level Security
- Passwords are securely hashed by Supabase Auth
- No sensitive data is stored in local storage
- Database queries are validated and parameterized
- Users can only access their own analyses

## Design Features

- Cyber security aesthetic with glassmorphism
- Smooth animations and transitions
- Responsive design (mobile to desktop)
- Gradient buttons and cards
- Particle effects and animated backgrounds
- Intuitive user experience
- Color-coded risk indicators

## License

This project is a demonstration of modern full-stack development practices.

---

Built with React, TypeScript, Tailwind CSS, and Supabase
