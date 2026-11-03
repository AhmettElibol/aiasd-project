# Project Proposal

**AI-Assisted Software Development · Atlas University · Fall 2026–2027**

| | |
|---|---|
| **Student** | *220504015 · Ahmet · Elibol* |
| **Section** | *en* |
| **Project** | *HabitTribe — Social Habit & Focus Tracking Platform* |

---

## Part A — What you will build (Week 2)

### 1. Title (about 80 characters)
HabitTribe — Social Habit & Focus Tracking Platform

### 2. One-paragraph summary (about 400 characters)
HabitTribe is a mobile and web platform for university students who want to track study, reading, and personal development habits. Students create daily goals, mark completed goals, and maintain streaks in the mobile app. The web client provides weekly completion charts and statistics so users can review their progress.

### 3. Problem (about 600 characters)
University students often set study or reading goals during busy semesters but lose consistency after a few days. During exam periods, goals may be written on paper, phone notes, or separate planner tools, making progress difficult to review. Students can also abandon a routine when they miss one day because there is no simple way to see their streak and previous performance. This creates fragmented tracking, weak accountability, and wasted effort when students try to understand which habits they actually maintained.

### 4. Solution (about 600 characters)
HabitTribe lets students sign in with an e-mail OTP, create daily study or reading goals, mark goals as completed, and maintain streaks. The main screen immediately shows today's habits, completion status, and current streak. The system stores completion history and provides weekly progress charts on the web client. A weekly streak freeze can protect a streak from one missed day. HabitTribe does NOT include live chat, direct messaging, payments, or a complex social network; its scope is limited to habit tracking and progress reporting.

### 5. How it works (about 600 characters + one diagram)
Students use the mobile app to create daily habits, mark completed goals, and view current streaks. The web client displays weekly completion charts and statistics. The server handles authentication, goals, completion records, streak rules, and permissions, and stores data in PostgreSQL. The server sends login OTP codes through an e-mail service. Mobile and web clients communicate through the server REST API. No AI is used inside the product.

```mermaid
flowchart LR
    U[Student / User] -->|creates goals and marks completion| SYS
    A[Admin / Advisor] -->|reviews statistics| SYS
    subgraph SYS[HabitTribe System]
        M[React Native Mobile App] --> API[Server REST API]
        W[React Web Client] --> API
        API --> DB[(PostgreSQL Database)]
    end
    API -->|OTP login code| E[Email Service]
    M -.->|published on| G[Google Play Store]
```

### 6. Technologies (about 300 characters)
Mobile: React Native with TypeScript. Web: React with TypeScript. Server: FastAPI with Python 3.12. Database: PostgreSQL hosted on Render. Login e-mail: Resend API. Store: Google Play. AI: none inside the product; AI assistance is used during development and documentation.

### 7. Success criteria (about 400 characters)
1. A new student can sign in with an e-mail OTP and create a first habit within 90 seconds. 2. Completing a habit on mobile updates the server and appears in the web statistics within 3 seconds. 3. At least five beta students can record habits for one week without lost completion data. 4. A user's streak count remains consistent with the recorded daily completions.

---

## Part B — Why it is worth building (Week 3)

### 8. Market and target users (about 500 characters)

HabitTribe initially targets university students who want to maintain study, reading, and personal development habits. The first validation group will be five real students identified for the Week 9 beta test. Their names and relationships to the developer will be recorded from the actual tester list. The initial market is the developer's university and social network, not the entire student population. Short interviews and a one-week pilot will test demand, usability, and whether weekly progress reports help students maintain consistent routines.
### 9. Competitors (about 500 characters)

HabitTribe competes with dedicated habit trackers and tools students already use. Habitica combines habit tracking with game-like motivation. Loop Habit Tracker supports recurring habit tracking. Google Calendar, phone notes, and paper planners are simpler alternatives for recording study goals. These tools already solve parts of the problem and may be sufficient for many students. HabitTribe must demonstrate that its focused daily workflow and weekly progress reporting provide enough value for users to choose it over their current methods.
### 10. Comparison and your advantage (about 500 characters)

| User criterion | HabitTribe | Habitica | Calendar / notes |
|---|---|---|---|
| Daily habit tracking | Planned | Available | Manual |
| Streak tracking | Planned | Available | Manual |
| Weekly progress overview | Planned | Features vary | Manual review |
| Mobile and web workflow | Planned | Platform support varies | Depends on tool |

HabitTribe aims to combine a simple mobile workflow for daily completion and streaks with weekly statistics in a React web client. This is a hypothesis, not a proven competitive advantage. Beta feedback will test whether students find this combination clearer and more useful than their existing tools.
### 11. Commercial potential (about 400 characters)

The initial goal is to validate usefulness, not to generate immediate revenue. If users demonstrate recurring value, a future freemium model could keep basic habit tracking free and offer optional advanced statistics or customization. This model is not yet validated, and no revenue is assumed. Potential costs include hosting, e-mail delivery, maintenance, and store-related requirements. User interviews and beta feedback will guide any later decision about monetization.
### 12. Technical risks and how you will manage them (about 600 characters)

1. **OTP delivery:** Resend messages may be delayed or rejected. Test delivery, expiry, retry handling, and clear error states early. Fallback: use a controlled development test mode.
2. **Streak and data consistency:** Time zones, duplicate requests, or incorrect date boundaries may produce wrong streaks. Validate on the FastAPI server, add database constraints, and test missed-day and consecutive-day cases. Fallback: derive streaks from saved completion records.
3. **Adoption and publication:** Students may stop using the app, and store review may take longer than planned. Run a one-week pilot and prepare store assets and privacy information early. S0: Huawei AppGallery. Developer publishing fee: $0 according to the course guide. Review time: a few days according to the guide. Confirm current requirements and submit early; retain a test build for feedback while review is pending.
---

## Change log
2026-10-15 — §12: Updated target store to Huawei AppGallery for REQ-001 and TC-001-01. (about 300 characters)

**2026-10-06 — Â§4:** Added a clearer main-screen focus: today's habits, completion status, and current streak are shown immediately, following the three Week 3 peer reviews. The change keeps the existing scope while making the core daily progress visible without extra navigation.

**2026-10-09 — §8–§12:** Added target-market validation, competitor analysis, a comparison table, conditional commercial potential, and three technical risks with mitigation and fallback plans. Selected Huawei AppGallery as S0 based on the course guide.
