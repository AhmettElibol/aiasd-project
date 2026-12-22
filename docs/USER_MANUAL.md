# HabitTribe — User Manual

**Version:** 1.0.5 (Huawei AppGallery Release)  
**App ID:** 119899749  
**Live Web Client:** https://aiasd-project-hlx6.onrender.com  

## 1. Overview
HabitTribe is a Social Habit & Focus Tracking Platform designed to help students build and maintain daily habits. Users can create daily goals, track streaks, and receive personalized insights from the HabitTribe AI Coach.

## 2. Installation
1. Open **Huawei AppGallery** on your Android device.
2. Search for **HabitTribe**.
3. Verify the version is **v1.0.5**.
4. Tap **Install** and open the app from your home screen.

## 3. Getting Started & Login (REQ-001)
HabitTribe uses passwordless authentication—no passwords are stored.
- **E-mail Sign Up / Login:** Enter your e-mail address to receive a 4-digit verification code. The code arrives within one minute and remains valid for 10 minutes. Expired or incorrect codes are rejected with an error message.
- **Demo Mode:** Tap the **Demo** button on the login screen to explore the app immediately with sample data.

## 4. Core Features

### 4.1 Creating a Daily Habit Goal (REQ-002)
1. Navigate to your habit list on the home screen.
2. Tap the **Add Habit** button.
3. Enter a valid goal title (e.g., "Read 20 pages").
4. Tap **Save**. The new habit immediately appears in your active habit list.

### 4.2 Completing Habits & Streaks (REQ-003)
1. Find an unfinished daily habit on your list.
2. Tap **Completed**.
3. The habit status changes to completed and your current **streak** increases by **+1** for that day.

### 4.3 Mobile Usability (REQ-006)
All mobile screens are optimized for standard phone widths (~390 px) with no horizontal scrolling, ensuring all text is readable and all buttons are easily reachable.

### 4.4 Data Persistence (REQ-008)
All habit history and streak statistics are stored securely on the backend. Logging out and logging back in (or switching sessions/devices) restores all recorded data accurately.

## 5. HabitTribe AI Coach (REQ-009)
- Open the **AI Coach** tab to chat with your personal habit assistant.
- The AI Coach answers questions and provides weekly routine suggestions based solely on your own habit and streak data.
- **Daily Limit:** Each user can send up to **20 messages per day** (requests beyond this limit receive HTTP 429).
- **Safety & Reporting:** Every AI message includes a **Report** button so users can flag inappropriate or inaccurate responses immediately.

## 6. Account Deletion
To permanently delete your account and associated data:
1. Open **Settings / Profile** inside the app.
2. Tap **Delete Account**.
3. Confirm the action to remove your account.

## 7. Known Limitations
- An active internet connection is required for real-time data synchronization and AI Habit Coach responses.
