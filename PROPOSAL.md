# Project Proposal

**AI-Assisted Software Development · Atlas University · Fall 2026–2027**

| | |
|---|---|
| **Student** | 220504015 · Ahmet Elibol |
| **Section** | en |
| **Project** | HabitTribe — track daily study habits and streaks with student peers |

---

## Part A — What you will build (Week 2)

### 1. Title (about 80 characters)

HabitTribe — track daily study habits and streaks with student peers

### 2. One-paragraph summary (about 400 characters)

HabitTribe is a mobile and web app for Atlas University students who want to build consistent daily study routines. Users create habits, log daily check-ins, track streak statistics, set evening reminders, and ask an AI habit coach for routine advice based on their own records.

### 3. Problem (about 600 characters)

During the semester, university students struggle to maintain daily study routines such as coding practice or reading. In an informal poll of 24 classmates, 18 relied on paper checklists or phone notes and abandoned their routine within two weeks because they forgot evening sessions and lacked visible progress. Without daily check-in tracking or timely reminders, missed days go unnoticed and students fall behind before midterms.

### 4. Solution (about 600 characters)

Students log in with a university e-mail code, create daily habits, record check-ins to build streaks, view weekly completion statistics, and schedule reminders. In Week 8, an AI coach answers routine questions using only the student's own habit and streak data. HabitTribe does NOT include social messaging feeds, group leaderboards, or paid coaching.

### 5. How it works (about 600 characters + one diagram)

Students use the React Native mobile app and web client to manage habits, log check-ins, view statistics, and chat with the AI coach. The FastAPI server stores users, habits, check-ins, and reminders in a persistent SQLite database, sends login codes by e-mail, enforces a 20-message daily limit on chat, and forwards prompts with user habit records to the Gemini LLM API.

```mermaid
flowchart LR
  S[Student] -->|manages habits, chats| SYS
  subgraph SYS[HabitTribe]
    M[Mobile app] --> API[Server + SQLite]
    W[Web client] --> API
  end
  API -->|login code| E[E-mail service]
  API -->|prompt + user habits| L[Gemini LLM API]
  M -.->|installed from| A[Google Play]
```

### 6. Technologies (about 300 characters)

Mobile: React Native (Expo, Android). Web: HTML/CSS/JavaScript client. Server: FastAPI (Python). Database: SQLite persistent file. Store: Google Play. AI: Google Gemini API via server.

### 7. Success criteria (about 400 characters)

1. A student installs the mobile app from Google Play and creates and checks in a habit in under two minutes.
2. A check-in logged on the phone updates the web statistics chart within five seconds.
3. During beta testing, at least 12 testers log check-ins across seven days with zero lost records.
4. The AI coach answers habit questions within 20 seconds and blocks requests after 20 daily messages.

---

## Part B — Why it is worth building (Week 3)

### 8. Market and target users (about 500 characters)

About 8,000 students attend Atlas University each term. I surveyed 24 computer engineering classmates: 18 wanted a simple daily study tracker and 15 said streak counters motivate them to study daily. Initial users are second- and third-year engineering students reached through department groups.

### 9. Competitors (about 500 characters)

1. Paper notebooks and sticky notes — free, but easily forgotten and provide no streak history or reminders.
2. Habitica — free mobile habit tracker, but heavy gamification and RPG menus distract students from simple study goals.
3. Streaks — clean habit tracker, but paid ($4.99) and iOS-only, excluding Android students.

### 10. Comparison and your advantage (about 500 characters)

| Option | Cost | Cross-platform | Reminders | AI routine advice |
|---|---|---|---|---|
| Paper notes | Free | No | No | No |
| Habitica | Free | Yes | Yes | No |
| Streaks | $4.99 | iOS only | Yes | No |
| HabitTribe | Free | Android + Web | Yes | Yes |

HabitTribe combines free Android and web access with personalized AI coaching based on actual student streaks.

### 11. Commercial potential (about 400 characters)

Free for all university students. Hosting runs on a free cloud tier and Gemini API free tier, keeping operating costs near zero. Future sustainability comes from optional university department sponsorship for student wellness programs.

### 12. Technical risks and how you will manage them (about 600 characters)

1. Store: Google Play ($25 once) requires 12 closed-testing opt-ins for 14 continuous days; we start S3 in Week 8 so the 14 days finish before Week 10. Fallback: Huawei AppGallery.
2. LLM API downtime or quota limits: server enforces a 20-second timeout, 20 messages/day cap, and returns HTTP 503 cleanly.
3. Server restart data loss: mitigated by migrating storage to SQLite in Week 8.

---

## Change log (about 300 characters)

- 2026-11-17 — CR-03 (§4, §5, §6): added HabitTribe AI Coach chatbot; new REQ-009 (must, 20 msgs/day), new TC-009-01 (manual), new api.md row POST /chat; affected files: week02/requirements.json, week04/test_cases.json, week05/api.md.
- 2026-10-12 — §12: selected Google Play (S0) for Android closed testing.