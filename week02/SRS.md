# System Requirements Specification (SRS) - HabitTribe

## 1. Purpose and Scope
This document defines the software requirements for HabitTribe, a habit and focus tracking platform for university students. The system consists of a mobile application, a web client, and a server REST API. The product focuses on creating daily habits, recording completion, maintaining streaks, and reviewing progress. Live chat, direct messaging, payments, and a complex social network are outside the project scope.

## 2. Actors
- **Student / User:** Creates daily goals, records completions, maintains streaks, and reviews personal progress.
- **Admin / Advisor:** Uses the web client to inspect activity statistics and reports.
- **Email Service:** External service that delivers one-time login codes.

## 3. Use Cases

### UC-01: Sign In with E-mail OTP
- **Actor:** Student
- **Requirements:** REQ-001, REQ-006
- **Main Flow:**
  1. Student enters an e-mail address.
  2. Server requests a one-time code from the e-mail service.
  3. Student enters the received code.
  4. Server verifies the code and creates the authenticated session.
- **Alternative Flow:** An invalid or expired code is rejected and the student can request another code.

### UC-02: Create Daily Habit
- **Actor:** Student
- **Requirements:** REQ-002, REQ-006
- **Main Flow:**
  1. Student selects New Habit in the mobile application.
  2. Student enters a goal title and saves it.
  3. Server stores the goal.
  4. The mobile app displays the goal in the active habit list.
- **Alternative Flow:** Empty or invalid input is rejected with a validation message.

### UC-03: Complete Habit and Update Streak
- **Actor:** Student
- **Requirements:** REQ-003, REQ-005, REQ-007, REQ-008
- **Main Flow:**
  1. Student selects Completed for an unfinished daily habit.
  2. Mobile app sends the completion to the server.
  3. Server stores the completion and updates the streak.
  4. Mobile app displays the updated state.
- **Alternative Flow:** If the student missed one day and has a weekly freeze available, the freeze can preserve the streak.

### UC-04: View Progress Analytics
- **Actor:** Student / Admin / Advisor
- **Requirements:** REQ-004, REQ-008
- **Main Flow:**
  1. The user opens the web dashboard.
  2. The server retrieves recorded habit history.
  3. The web client displays weekly completion charts and rates.
- **Alternative Flow:** If the data request fails, the dashboard displays an error and allows retry.

```mermaid
graph TD
    U[Student]
    A[Admin / Advisor]
    U --> UC1([UC-01: Sign In with E-mail OTP])
    U --> UC2([UC-02: Create Daily Habit])
    U --> UC3([UC-03: Complete Habit and Update Streak])
    U --> UC4([UC-04: View Progress Analytics])
    A --> UC4
```

## 4. Requirements Traceability

- **REQ-001:** A new user signs up with an e-mail address and logs in with the 4-digit code sent to it; no passwords are stored.
- **REQ-002:** A student can create a new daily habit goal from the mobile application.
- **REQ-003:** A student can mark a daily habit goal as completed and the system updates the current streak.
- **REQ-004:** A student can view weekly habit completion charts and completion rates on the web client.
- **REQ-005:** The system can apply one weekly streak freeze when a student misses a single habit day.
- **REQ-006:** Every mobile screen is usable on a phone about 390 px wide without horizontal scrolling.
- **REQ-007:** Habit completion API requests should respond within 500 ms under normal load.
- **REQ-008:** User habit history and streak statistics must be stored securely and restored accurately after a new login.
