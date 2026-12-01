# Week 10 ? Deployment diagram

## The diagram

```mermaid
flowchart LR
  phone["Phone: HabitTribe Mobile App<br/>(Expo / Huawei AppGallery)"] -->|HTTPS, JSON| server["Server: FastAPI Backend<br/>(Render)"]
  server -->|PostgreSQL / SSL| db[("Database: PostgreSQL<br/>(Neon Cloud)")]
  server -->|HTTPS, JSON| llm["LLM API: Google Gemini"]
  server -->|HTTPS API / SMTP| mail["E-mail service: Brevo"]
  store["Huawei AppGallery & Expo EAS"] -.->|installs APK| phone
```

## The nodes

| Node | What runs there |
|---|---|
| Phone: HabitTribe Mobile App | The React Native (Expo) mobile client runs on the user's Android device and communicates with the backend over HTTPS. |
| Server: FastAPI Backend (Render) | The Python FastAPI REST API runs on Render, handling authentication, habit CRUD, streak tracking, and AI coach requests. |
| Database: PostgreSQL (Neon Cloud) | A managed Neon PostgreSQL database stores user accounts, active sessions, habits, daily check-ins, and chat usage logs. |
| LLM API: Google Gemini | Google's Gemini generative AI service processes authenticated user habit context and returns personalized coaching responses. |
| E-mail service: Brevo | Brevo delivers transactional 4-digit login verification codes and password recovery e-mails to users. |
| Huawei AppGallery & Expo EAS | Huawei AppGallery and Expo EAS host and distribute the signed Android APK package to test devices. |

## The key of the LLM API

The Gemini API key is stored as a server-side environment variable (`LLM_API_KEY`) in Render's secret environment configuration and is never exposed in the mobile app or repository.
