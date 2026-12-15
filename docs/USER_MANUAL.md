# HabitTribe — User Manual (v1.0.5)

## 1. Overview
HabitTribe is an AI-assisted habit tracking and social accountability application available on Android (Huawei AppGallery) and Web. It allows users to create daily/weekly habits, log check-ins, track streaks and XP, consult an AI Habit Coach, and share progress within an anonymized Tribe group.

## 2. Getting Started & Authentication
1. **Mobile Installation:** Download and install **HabitTribe (v1.0.5)** from Huawei AppGallery or the Open Testing channel.
2. **Web Client Access:** Open the HabitTribe web portal and ensure the backend API endpoint is reachable.
3. **Demo Login (Recommended for Review):** Tap the **Demo** button on the sign-in screen to log in immediately without entering personal credentials or emails.
4. **Email / Session Token Login:** Enter your registered email address and paste your active session token when prompted, or use the **Sync** button to synchronize state across mobile and web clients.

## 3. Core Features
### 3.1 Habit Management & Daily Check-Ins (REQ-001, REQ-002)
- Tap **+ New Habit** to define a habit title, frequency (daily/weekly), and target goal.
- Tap the check-in button beside any habit to mark it completed for the day, incrementing your active streak and earning XP.

### 3.2 Progress Analytics & Streaks (REQ-003)
- Open the **Statistics** tab to view completion rates, active streaks, longest streak records, and weekly consistency summaries.

### 3.3 AI Habit Coach & Content Reporting (REQ-004)
- Navigate to the **AI Coach** tab and accept the privacy disclosure on first use.
- Enter a habit-building question or request a personalized micro-habit routine.
- Use the **Report** button on any AI response to flag inaccurate or inappropriate generated content.

### 3.4 Community Tribe & Privacy Controls (REQ-005)
- Open the **Profile** tab to view your Tribe invite code and anonymized member progress (`Tribe Member #1`–`#4`).
- Review the **Privacy Policy** link or use **Delete Account** at the bottom of the Profile screen to permanently remove account data.

## 4. Known Limitations
- **Offline AI Coach:** AI Coach responses require an active internet connection and are not cached offline.
- **Push Notifications:** Reminder notifications currently rely on local device scheduling rather than server-side HMS/FCM push delivery.
