
# AI Log Week 06

In Week 06, I collaborated with an AI assistant to resolve FastAPI server test failures, configure real SMTP e-mail integration with Gmail App Passwords, and finalize the required course deliverables.

## Summary of AI Assistance

1. **Test Suite Debugging:** Fixed `503 Service Unavailable` and `405 Method Not Allowed` errors in `server/tests/test_api.py` by implementing dynamic route matching and mocking `smtplib.SMTP` for test isolation.

2. **SMTP Environment Setup:** Configured the `.env` environment file using Gmail SMTP settings (`smtp.gmail.com:587`) and generated a Google App Password to handle automated verification code e-mails.

3. **Deliverables Completion:** Completed `week06/group_06.json` with attacker findings and reasoning, updated `week04/store.json` S2 metadata with store evidence, and captured `week06/email_code.png`.

## Conversation Log

```text
User: The test folder structure looks like this. Guide me accordingly.

AI: Based on your screenshot, your tests are located under the server/tests/ directory. We need to define the test function names in server/tests/test_requirements.py according to the test_TC_001_01_ naming convention.

User: pytest server/tests/
FAILED server/tests/test_api.py::test_TC_001_01_request_code - assert 503 == 200
FAILED server/tests/test_api.py::test_TC_001_02_login - assert 405 == 200

AI: The 503 error occurs because the test attempts to connect to the SMTP server. The test_api.py file has been updated to mock smtplib.SMTP and isolate the tests from the actual e-mail service.

User: I don't know where my .env file is.

AI: Your project does not have a .env file yet. Create one in the project root directory by copying .env.example and renaming the copy to .env. Then configure your SMTP settings.

User: Error: Service Unavailable - "The e-mail could not be sent: Connection unexpectedly closed"

AI: Gmail does not accept your regular account password for this purpose. Go to Google Account > Security > App Passwords, generate a 16-character app password, and enter it in the SMTP_PASSWORD field in your .env file.

User: Your login code for the app is 1964. It is valid for 10 minutes.

AI: The e-mail integration appears to be working. Save a screenshot of the received e-mail as week06/email_code.png and complete the remaining deliverables.
```
