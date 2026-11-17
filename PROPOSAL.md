# Project Proposal

**AI-Assisted Software Development · Atlas University · Fall 2026–2027**

| **Student** | 220504015 · Ahmet Elibol |
|---|---|
| **Section** | en |
| **Project** | HabitTribe — Track daily study habits and streaks with student peers |

---

## Part A — What You Will Build (Week 2)

### 1. Title (about 80 characters)

HabitTribe — Track daily study habits and streaks with student peers

### 2. One-Paragraph Summary (about 400 characters)

HabitTribe is a mobile and web application designed for Atlas University students who want to build consistent daily study routines. Users can create habits, record daily check-ins, track their streaks and statistics, set evening reminders, and receive personalized routine advice from an AI habit coach based on their own activity records.

### 3. Problem (about 600 characters)

During the semester, university students often struggle to maintain daily study routines, such as coding practice or reading. In an informal poll of 24 classmates, 18 reported relying on paper checklists or phone notes. Many abandoned their routines within two weeks because they forgot evening study sessions and could not clearly track their progress. Without daily check-ins and timely reminders, missed sessions can go unnoticed, making it harder for students to stay consistent and prepare for midterm exams.

### 4. Solution (about 600 characters)

HabitTribe allows students to log in using a university e-mail verification code, create daily habits, record check-ins, build streaks, view weekly completion statistics, and schedule reminders. Starting in Week 8, an AI habit coach will answer routine-related questions using only the student's own habit and streak data. HabitTribe will not include social messaging feeds, group leaderboards, or paid coaching.

### 5. How It Works (about 600 characters + one diagram)

Students use the React Native mobile application and web client to manage habits, record daily check-ins, view statistics, and communicate with the AI habit coach. The FastAPI server stores user accounts, habits, check-ins, and reminders in a persistent SQLite database. It also sends login verification codes by e-mail, enforces a daily limit of 20 AI chat messages, and forwards user prompts together with their habit records to the Gemini LLM API.

```mermaid
flowchart TD
    S[Student]

    subgraph HT[HabitTribe Platform]
        M[React Native Mobile App]
        W[Web Client]
        API[FastAPI Server]
        DB[(SQLite Database)]

        M --> API
        W --> API
        API <--> DB
    end

    S --> M
    S --> W

    API -->|Login verification code| E[Email Service]
    API -->|Prompt and user habit data| AI[Gemini LLM API]

    M -.->|Available for installation on| GP[Google Play]
```