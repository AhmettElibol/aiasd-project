# Week 10 — AI Log

## 1. My assistants

| Assistant | Model | Free or paid | Plan |
|---|---|---|---|
| Gemini | Gemini | Free and paid | Free / Pro |

## 2. Every use of an assistant this week

| What for | Assistant | What I asked | How I checked it | What I did with it | Commit |
|---|---|---|---|---|---|
| Test environment and checker errors | Gemini | I asked for help fixing `check_deliverables.py` errors related to isolated mode (`python -I`), pytest and module paths. | I ran the checker and verified that all 10 `course_tests` tests passed. | I corrected the test environment and module paths so the delivery checks could run successfully. | not kept |
| S5 store evidence version | Gemini | I asked whether the existing `1.0.2 (open testing)` screenshot was suitable for S5 or conflicted with S4. | I compared the version information and the S5 evidence requirements. | I decided to prepare a new `1.0.3` release for the S5 submission. | not kept |
| Expo / EAS Android build | Gemini | I asked for help preparing the `1.0.3` APK using Expo and EAS Build. | I checked the version settings and the build result. I corrected the command after the first attempt had a path issue because I was already inside the `mobile` folder. | I updated `mobile/app.json` to version `1.0.3` and `versionCode: 4`, then ran `npx eas-cli build -p android --profile preview` to generate the APK. | not kept |
| AppGallery Connect S5 submission | Gemini | I asked for guidance on uploading the new APK and submitting it for review. | I checked the AppGallery Connect status and reviewed the evidence screenshot. | I uploaded the `1.0.3` APK, submitted it for review and saved the screenshot as `week04/s5_evidence.png`. | not kept |
| S5 store.json record | Gemini | I asked for help adding the S5 release information to `week04/store.json` without changing the existing file structure. | I ran `check_deliverables.py 10` and verified that it returned `PASS`. | I added the S5 record with date `2026-12-04`, version `1.0.3`, status `in review` and evidence reference `s5_evidence.png`. | not kept |

## 3. How I worked with assistants this week

I used Gemini to solve technical problems and complete the Week 10 deliverables. First, I fixed the test environment and resolved the checker errors. Then, I prepared a new Android release using Expo and EAS Build and submitted version `1.0.3` to AppGallery Connect for review. I checked the results by running the project tests, reviewing the generated APK and verifying the delivery checker output.

## 4. What I did without an assistant

I ran the commands in the project environment, uploaded the APK to AppGallery Connect and checked the submission status myself. I also reviewed the evidence files and verified the final delivery checker results.

## 5. Next week

Next week, I will continue testing the application, check the AppGallery review status and verify that all delivery requirements are completed.

## 6. Before this course and now

Before this course, I mainly used AI to get quick answers or code suggestions. Now, I use Gemini to investigate technical errors, understand build processes and complete multi-step development tasks. I also verify AI suggestions by running tests and checking the actual project files and application results.