# Privacy Policy — HabitTribe

**Effective Date:** November 19, 2026  
**Developer:** Ahmet Elibol (Atlas University)  
**App Package:** com.example.habittribe  
**Contact:** 220504015@stu.atlas.edu.tr

## 1. Overview
HabitTribe is a study habit and streak tracking mobile and web application built for Atlas University students. This Privacy Policy explains what information the app collects, how it is used, and how third-party services process it.

## 2. Information We Collect
- **Account Information:** Your university e-mail address used to send a one-time verification code for login.
- **Habit and Streak Records:** Habit titles, daily check-in history, streak counts, and reminder schedules that you create in the app.
- **AI Coach Messages:** Questions you submit to the HabitTribe AI Coach feature.

## 3. Third-Party LLM Processing (Google Gemini API)
When you send a message to the HabitTribe AI Coach (`POST /chat`), your chatbot messages along with a summary of your recorded habit titles and streak counts are sent over HTTPS to our LLM API provider, **Google (Google Gemini API — `gemini-2.5-flash`)**, in order to generate personalized study habit advice.
- Your messages are used solely to generate your response inside the app and are not sold or used for advertising.
- Please do not enter sensitive personal, medical, or financial information in the chat.

## 4. Data Storage and Deletion
Account, habit, reminder, and daily message counter records are stored in our server SQLite database. You may request deletion of your account and all stored habit data at any time by contacting the developer e-mail listed above.