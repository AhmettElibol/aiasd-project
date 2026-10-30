---
marp: true
paginate: true
---

# HabitTribe — Social Habit & Focus Tracking Platform

**HabitTribe is a mobile and web platform for university students who want to track study, reading, and personal development habits.**

Ahmet Elibol · Software Development · Week 3

---

## 1. The last time it happened — to me, or in front of me

- **When:** Midterm exam week, November 2025
- **Who / where / doing what:** Me, studying at Atlas University library, trying to maintain a daily 2-hour study habit for programming courses
- **What they did instead:** Tracked goals across paper sticky notes and phone calendar, forgot to update them, and lost consistency after 3 days
- **What it cost:** Lost 12 hours of sleep cramming overnight before exams, experienced high stress, and got lower test results

---

## 2. Five people who will test it in Week 9

| # | Name | How you know them | Why they have the same problem |
|---|---|---|---|
| 1 | SILA SEVER | classmate (220504009) | Loses study consistency during busy exam periods without streak reminders |
| 2 | BEYZA KARA | classmate (220504020) | Uses fragmented phone notes and cannot easily review weekly progress |
| 3 | MUHAMMED NEDİM BEDEVİ | classmate (230504661) | Wants a distraction-free habit tracker without social feed clutter |
| 4 | FATİH TERZİ | classmate (230508016) | Forgets daily goals when there is no quick visual streak dashboard |
| 5 | Ömer ATEŞ | classmate (240501303) | Lacks a centralized web dashboard to view weekly completion trends |

---

## 3. What it does — and what it does not

1. REQ-001 — A new user signs up with an e-mail address and logs in with the 4-digit code sent to it; no passwords are stored.
2. REQ-002 — A student can create a new daily habit goal from the mobile application.
3. REQ-003 — A student can mark a daily habit goal as completed and the system updates the current streak.

**It does not:** HabitTribe does NOT include live chat, direct messaging, payments, or a complex social network; its scope is limited to habit tracking and progress reporting.

---

## 4. The main screen

```text
+-----------------------------------+
|  HabitTribe           Streak: 5🔥 |
+-----------------------------------+
|  Today's Habits (Oct 6)          |
|                                   |
|  [X] Read 20 pages of Book       |
|  [ ] CS201 Algorithms Study      |
|      (30 mins remaining)          |
|                                   |
|  + Add New Habit                  |
+-----------------------------------+
|  Home  |  Analytics  |  Profile  |
+-----------------------------------+
```

---

## 5. What I am not sure about

**How reliably will background streak calculation jobs run on Render's free tier without failing due to server sleep cycles at midnight?**

Render free tier web services spin down after 15 minutes of inactivity. If the server is asleep at midnight, daily streak updates might be delayed or skipped, leading to inaccurate streak counters for active students.

---

## 6. Reviewers — answer these three, in writing

1. **Real?** Did they convince you this problem happens to them, and to the five people on slide 2?
2. **Usable here?** Could those five people actually use this in Week 9 — what would stop them?
3. **Too much or too little?** Which part will not be finished by Week 11 — or has the product shrunk to one screen?
