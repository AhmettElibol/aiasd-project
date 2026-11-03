# Architecture Design - Week 05

## Components

| Component | What it does | REQ IDs |
|---|---|---|
| Web client | Displays login, verification, and habit management screens to users. | REQ-001, REQ-002, REQ-003, REQ-006 |
| Auth service | Sends a 4-digit verification code by email, verifies the code, and issues an authentication token. | REQ-001 |
| Habits service | Creates habits, lists a user's habits, and tracks habit completion. | REQ-002, REQ-003 |
| Database | Stores user records, authentication data, habits, and habit completion records. | REQ-002, REQ-004 |

## Architecture Diagram

```mermaid
graph TD
    Client[Web client] --> API[FastAPI App]
    API --> Auth[Auth service]
    API --> Habits[Habits service]
    Auth --> DB[(Database)]
    Habits --> DB
```