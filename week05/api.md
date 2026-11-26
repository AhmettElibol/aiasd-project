# API contract — HabitTribe

| Method | Path | Request | Response | Errors | REQ |
|---|---|---|---|---|---|
| GET | /health | — | 200 {"status": "ok"} | — | — |
| POST | /auth/code | {"email": "student@atlas.edu.tr"} | 200 {"sent": true} | 400 invalid email format · 429 too many requests | REQ-001 |
| POST | /auth/token | {"email": "student@atlas.edu.tr", "code": "1234"} | 200 {"access_token": "token_abc123"} | 401 invalid or expired code · 422 missing parameters | REQ-001 |
| GET | /auth/me | — | 200 {"email": "student@atlas.edu.tr"} | 401 unauthorized | REQ-001 |
| POST | /habits | {"title": "30 Dk Algoritma"} | 201 {"id": 1, "title": "30 Dk Algoritma"} | 401 unauthorized · 422 title is required | REQ-002 |
| POST | /habits/{habit_id}/check-in | — | 200 {"status": "completed", "streak": 5} | 401 unauthorized · 404 habit not found | REQ-003 |
| GET | /stats | — | 200 {"total_completed": 42, "current_streak": 7} | 401 unauthorized | REQ-004 |
| POST | /reminders | {"habit_id": 1, "time": "20:00"} | 201 {"status": "scheduled"} | 401 unauthorized · 404 habit not found | REQ-005 |
| POST | /chat | {"message": "Bugün hangi alışkanlığıma odaklanmalıyım?"} | 200 {"answer": "30 Dk Algoritma serini korumak için bugün 30 dakika ayırmalısın.", "remaining_today": 19} | 401 unauthorized · 429 daily message limit exceeded · 503 LLM service unavailable | REQ-009 |
| POST | /chat/report | {"question": "Bug?n ne yapmal?y?m?", "answer": "30 Dk Algoritma serini koru.", "reason": "inaccurate"} | 201 {"status": "reported"} | 401 unauthorized ? 422 answer is required | REQ-009 |
