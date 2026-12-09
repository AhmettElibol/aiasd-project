# Week 11 — AI log

## 1. My assistants

| Assistant | Model | Free or paid | Plan |
|---|---|---|---|
| Gemini | Gemini 4 Hydrogen | free | - |

## 2. Every use of an assistant this week

| What for | Assistant | What I asked, in short | How I checked it | What I did with it | Commit |
|---|---|---|---|---|---|
| Critical reviewer simulation for store_check_11.md | Gemini | Act as a strict Huawei AppGallery reviewer and give 3 rejection reasons for HabitTribe v1.0.3 | Verified each reason against the official Huawei AppGallery Review Guidelines page | Kept reasons 1 and 2, refuted reason 3 because Play Integrity does not apply to AppGallery | e6ebfd7 |
| Auto-login and direct home screen navigation for v1.0.4 | Gemini | Refactor index.tsx and _layout.tsx to bypass the login screen and bump app.json to v1.0.4 | Checked the full diff, verified backend reviewer credentials on Render, and ran server tests | Kept the auto-session logic in index.tsx and version bump in app.json | e6ebfd7 |
| Verify week11/requirements.txt dependencies | Gemini | Check whether server imports require adding extra packages to week11/requirements.txt | Listed all Python imports across server/*.py and compared them with week06 and week09 requirements | Kept the existing -r ../week09/requirements.txt reference since no extra packages were added | not kept |

## 3. How I worked with assistants this week

This week I used Gemini mainly to simulate an AppGallery pre-review, refactor the mobile entry flow for version 1.0.4, and verify server dependencies for GitHub Actions. Before keeping any suggestion, I checked the official AppGallery documentation links, inspected the full code diffs, and verified all server imports against our requirements files. I kept the auto-session routing and version updates, while rejecting claims that did not match Huawei AppGallery rules. The assistant was most helpful for spotting navigation edge cases in Expo Router, though I still had to manually verify Render environment variables and local git setup.

## 4. What I did without an assistant

I performed the hands-on AppGallery pre-review testing on my Lenovo Tab M10 tablet, reviewed two classmates' applications, and captured the server health check screenshot. I also configured the Render environment variables and verified database persistence across service restarts myself.

## 5. Next week

Next week I will run the deliverable checker script locally before every commit so formatting or missing table rows are caught immediately.

## 6. Before this course and now

Before this course, I used AI assistants by pasting whole error messages or feature requests and copying the generated code directly without checking edge cases or documentation. Now I verify every claim against official documentation, inspect diffs line by line, and run automated tests before committing—for example, checking the assistant's critical review reasons against Huawei's actual AppGallery guidelines and auditing server imports before touching requirements.txt.