# HabitTribe — Final Project Report (v1.0.5)

**Student:** Ahmet Elibol  
**Course:** AI-Assisted Software Development (AIASD) — Istanbul Atlas University  
**Target Release:** Huawei AppGallery v1.0.5 (`versionCode: 5`)  

---

## 1. Executive Summary & System Architecture
HabitTribe is an AI-assisted habit tracking and social accountability application built with a three-tier architecture:
- **Mobile Client (React Native / Expo):** Deployed on Android via Huawei AppGallery (`v1.0.5`), featuring local notifications, streak tracking, AI Habit Coach, and Tribe accountability.
- **Web Client (`web/index.html`):** Single-page web portal synchronized with the backend API via shared session tokens, supporting Demo login and cross-client state sync.
- **Backend API (`server/`):** Python REST API with SQLite/relational persistence, token-based authentication, anonymized Tribe leaderboards, and LLM-powered coaching with content reporting.

## 2. Requirements Implementation Summary
| Requirement ID | Feature | Status | Verification |
| :--- | :--- | :--- | :--- |
| **REQ-001** | Habit creation with custom frequency and target | Implemented | Verified on mobile & web clients |
| **REQ-002** | Daily habit check-in, streak calculation, and XP rewards | Implemented | Verified via API & UI tests |
| **REQ-003** | Progress analytics and weekly completion statistics | Implemented | Verified on Statistics dashboard |
| **REQ-004** | AI Habit Coach with privacy consent and response reporting | Implemented | Verified with Report flag endpoint |
| **REQ-005** | Anonymized Community Tribe (`Tribe Member #1`–`#4`) & Account Deletion | Implemented | Verified in `test_v105_compliance.py` |

## 3. Store Compliance & Peer Review Hardening (v1.0.5)
Following Week 11 store compliance checks and peer review feedback, the following hardening changes were shipped in `v1.0.5`:
1. **Credential & Privacy Protection:** Removed pre-login guest leaks and exposed server prompts on the web client; enforced Demo login for reviewer safety.
2. **Tribe Anonymization:** Replaced raw user identifiers with anonymized labels (`Tribe Member #1`–`#4`) in community views.
3. **AI Safety & Account Lifecycle:** Added explicit first-use AI data disclosure, an AI response **Report** button, an accessible **Privacy Policy** link, and a **Delete Account** workflow.

## 4. Automated Testing & Quality Assurance
- Course test suite (`10/10` passing) and custom compliance tests (`server/tests/test_v105_compliance.py`) validate store metadata (`week04/store.json`), web client sanitization, and backend credential safety.
- Deliverable checker (`.github/check_deliverables.py`) verified zero leaked secrets and 100% Week 11 compliance (`7/7` in-lab and `7/7` Saturday checks).

## 5. Known Limitations & Future Roadmap
- **Offline AI Caching:** AI Coach requires active network connectivity; offline response caching is planned for `v1.1.0`.
- **Server-Side Push:** Current reminders use local device triggers; HMS Push Kit integration is scheduled for future releases.
