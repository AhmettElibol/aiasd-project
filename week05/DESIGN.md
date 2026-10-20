# Design — HabitTribe

## Components

| Component | What it does | REQ |
|---|---|---|
| Server: login | Sends a 6-digit verification code to an e-mail address, checks it and issues an access token | REQ-001 |
| Server: habits | Manages habit creation, habit listing, and daily check-in completion records | REQ-002, REQ-003 |
| Server: analytics | Calculates current habit streaks, total completion stats, and user progress summaries | REQ-004 |
| Web client | Renders user interface screens for authentication, habit management, check-ins, and statistics | REQ-001, REQ-002, REQ-003, REQ-004, REQ-005 |
| E-mail sender | Delivers one-time passcodes and habit reminder notifications to student e-mail addresses | REQ-001, REQ-005 |

## Architecture

```mermaid
flowchart LR
    web[Web client] --> login[Server: login]
    web --> habits[Server: habits]
    web --> analytics[Server: analytics]
    login --> mail[E-mail sender]
    habits --> analytics