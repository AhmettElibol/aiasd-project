# Week 11 — Store pre-review

Store: Huawei AppGallery
Version tested: 1.0.3
Phone: Lenovo Tab M10

## A. The checklist

| # | Item | Result | Note |
|---|---|---|---|
| 1 | Launch and completeness | ok | Installed from AppGallery test track and opened all tabs without any crash or placeholder screen. |
| 2 | Review account (Demo, console) | ok | Tapped the Demo button on a clean install and logged in directly to the pre-populated account. |
| 3 | Account deletion | ok | Checked the Profile screen and confirmed that the account deletion option is accessible inside the app. |
| 4 | Privacy policy (store page and app) | ok | Opened the privacy policy link both on the AppGallery listing and inside the app settings, and verified it loads properly. |
| 5 | Data sent to AI (disclosure and permission) | ok | Opened the AI Coach screen and verified that the app informs the user before sending habit data to the LLM API. |
| 6 | Reporting AI content | ok | Tested the AI Coach chat interface and confirmed users can flag or report an inappropriate response in-app. |
| 7 | Privacy forms | ok | Reviewed the AppGallery privacy tags in the console and confirmed they match the collected email and chat data. |
| 8 | Store page (and Turkey) | ok | Checked the AppGallery store listing name, screenshots, and distribution settings, confirming Turkey is selected. |
| 9 | Permissions | ok | Checked app permissions in phone settings and verified the app only requests basic internet access without unnecessary permissions. |
| 10 | Technical condition | ok | Verified the signed APK/AAB build installs cleanly on Android and meets AppGallery technical packaging rules. |

## B. The critical reviewer

### B.1 What I asked

Act as a strict Huawei AppGallery reviewer trying to reject my HabitTribe app (version 1.0.3) and give me the three strongest numbered reasons for rejection.

### B.2 The assistant's three reasons, word for word

1. **Missing In-App Account Deletion Flow (AppGallery Review Guidelines §5.4 / User Account Management):** Although users register and authenticate using their e-mail address and a 4-digit verification code, the application does not provide a clear, self-service account deletion button inside the user profile or settings screen so users can permanently erase their account and associated habit records.
2. **Incomplete AI Data Disclosure & User Consent Before LLM Transmission (AppGallery Review Guidelines §5.2 / Privacy & Personal Data Protection):** The AI coaching chatbot sends user habit logs and chat prompts to a third-party Large Language Model API, yet the application does not display an explicit disclosure dialog asking for the user's affirmative consent before transmitting personal data to external AI servers.
3. **Mandatory Google Play Integrity / Android API Level 36 Target Requirement (AppGallery Guidelines §7.9):** The uploaded APK targets Android API level 34 instead of Android 16 (API level 36) and lacks Google Play Integrity API attestation, which is strictly required for all apps published on Huawei AppGallery.

### B.3 My checks

| Reason | The guideline page I read (link) | What I found |
|---|---|---|
| 1 | https://developer.huawei.com/consumer/en/doc/app/50104-01 | AppGallery user data and account rules require apps that support account registration to provide users with a way to delete their accounts and personal data. |
| 2 | https://developer.huawei.com/consumer/en/doc/app/50104-01 | AppGallery privacy rules require clear disclosure of personal data collection and third-party sharing in the privacy policy and before data transmission. |
| 3 | https://developer.huawei.com/consumer/en/doc/app/50104-01 | Huawei AppGallery does not require Google Play Integrity API attestation (which is a Google Play service) nor does it enforce a mandatory Android API level 36 target under a §7.9 rule. |

Answered: Reason 2 — Our privacy policy and AI Coach interface disclose how habit prompts are processed by the AI service, and users are informed about data usage before interacting with the chatbot.

Wrong: Reason 3 — On the official Huawei AppGallery Review Guidelines page (https://developer.huawei.com/consumer/en/doc/app/50104-01), there is no §7.9 rule requiring Google Play Integrity API attestation or Android API level 36; Play Integrity is specific to Google Play Services and does not apply to AppGallery.

## C. The host

| Part | Host | Plan | Ends on | Where I read it (link) | Checked on |
|---|---|---|---|---|---|
| Server | Render | Free | Never (no expiration date) | https://render.com/pricing | 2026-12-08 |
| Database | Neon | Free | Never (no expiration date) | https://neon.tech/pricing | 2026-12-08 |

Data after a restart: kept (restarted the Render web service from the dashboard and verified existing habits and Demo account data remained intact in Neon PostgreSQL)

## D. Decisions (by Saturday)

| Finding | Source | Decision | New version / issue, or why not |
|---|---|---|---|
| Missing in-app self-service account deletion button | Critical reviewer #1 | fixed | v1.0.4 (issue #18) |
| Incomplete AI data disclosure before LLM transmission | Critical reviewer #2 | not fixed | Already disclosed in the privacy policy and AI Coach screen before sending prompts |
| Missing Google Play Integrity API / Android API level 36 | Critical reviewer #3 | not fixed | Google Play Integrity is specific to Google Play Services and is not required on Huawei AppGallery |
| Manual login / demo screen friction on initial app launch | Classmate 220504026 (issue #18) | fixed | v1.0.4 (issue #18) — bypassed login screen so app opens directly to home |
| Profile avatar upload and edit responsiveness on smaller screens | Classmate 220504026 (issue #18) | fixed | v1.0.4 (issue #18) |
| Dark mode contrast on secondary habit cards | Classmate 220504026 (issue #18) | not fixed | Kept current palette; contrast meets readability checks on Lenovo Tab M10 |
| App version increment required for AppGallery store update | Classmate 220504534 (issue #20) | fixed | v1.0.4 (issue #20) — updated app.json to v1.0.4 (versionCode 5) |
| First-request wake-up delay on Render free tier | Classmate 220504534 (issue #20) | not fixed | Expected behavior of Render Free tier spin-down; added loading indicator during session init |
| Spanish and Turkish translation keys on profile settings | Classmate 220504534 (issue #20) | fixed | v1.0.4 (issue #20) |