# SkillBridge — Peer-to-Peer Skill Exchange Platform

> **"Your Skills. Your Community. Your Growth."**

SkillBridge is a modern, responsive peer-to-peer skill exchange platform. It enables students and learners to teach what they know in exchange for learning what they want—without expensive courses or tutors.

## Project Structure

```text
SkillBridge/
├── index.html
├── README.md
├── css/
│   └── style.css
├── js/
│   ├── data.js         # Skill categories, SVG avatars, badges, XP levels & demo data seed
│   ├── storage.js      # LocalStorage persistence layer (structured for future Firebase migration)
│   ├── matching.js     # Rule-based reciprocal & 3-way circular skill matching engine
│   ├── features.js     # Chart.js analytics, gamification, session completion & leaderboard
│   └── app.js          # Application state, routing, modals & UI event handlers
└── assets/
    └── images/
        └── logo.svg
```

## Running Locally

1. Open `/Users/alishbakhan/.gemini/antigravity/scratch/SkillBridge/index.html` directly in any modern browser, **or** run a lightweight local server:
   ```bash
   cd /Users/alishbakhan/.gemini/antigravity/scratch/SkillBridge
   python3 -m http.server 8080
   ```
   Then open `http://localhost:8080`.

## Demo Account Details

- **Primary Demo Account**: `rahul@skillbridge.demo` / `demo123`
- **Additional Demo Accounts** (password `demo123` or 1-click sign-in on the landing page):
  - `priya@skillbridge.demo` (Graphic Design ↔ Python — 95% mutual match with Rahul)
  - `aman@skillbridge.demo` (English ↔ JavaScript)
  - `sneha@skillbridge.demo` (UI/UX Design ↔ Digital Marketing)
  - `arjun@skillbridge.demo` (Digital Marketing ↔ Photography)
  - `vikram@skillbridge.demo` (Graphic Design & Video Editing ↔ English)
  - `meera@skillbridge.demo` (Photography ↔ UI/UX Design)
  - `kabir@skillbridge.demo` (Guitar & Business Strategy ↔ Python & Communication)

## Prototype Notes

- **Simulated Authentication**: Login/registration stores demo credentials in browser `LocalStorage` and is not secure production authentication.
- **Simulated Local Chat**: Messages are persisted in `LocalStorage` to demonstrate the messaging workflow without a multi-device backend.
- **Rule-Based Matching**: Compatibility scores (0–100%) are computed using deterministic JavaScript rules (skill overlap, experience level, learning mode, and availability).
- **Firebase-Ready Architecture**: All storage calls live inside `StorageService` (`js/storage.js`) for clean future replacement with Firebase Auth and Cloud Firestore.
