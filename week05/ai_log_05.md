# AI Log - Week 05

## Evidence

```text
TERMINAL:
================================================= test session starts =================================================
platform win32 -- Python 3.13.14, pytest-9.1.1, pluggy-1.7.0
rootdir: C:\Users\SelfTech\Desktop\aiasd-project-main
plugins: anyio-4.15.1
collected 5 items

server\tests\test_api.py ....                                                                                    [ 80%]
server\tests\test_health.py .                                                                                    [100%]

================================================== 5 passed in 2.58s ==================================================
```

Personal Reflection
Before running the test suite, I expected the health check endpoint to return a 200 OK status and the newly defined authentication endpoints in server/main.py to respond with 501 Not Implemented status codes, strictly adhering to our API specification in api.md. I activated the .venv virtual environment and executed python -m pytest from the root repository directory.

During this week's development, I consulted the AI assistant to outline the initial FastAPI route definitions and construct pytest functions corresponding to the test case IDs in test_cases.json. I reviewed all suggested implementations against the contract in api.md, ensuring proper error codes and schema parameters were maintained before accepting the code into the project repository.

User: How do I structure the FastAPI app in server/main.py for Week 5 deliverables?
AI: You can create a FastAPI instance in server/main.py and define route functions matching the paths and HTTP methods listed in week05/api.md. For endpoints scheduled for future weeks, raise an HTTPException with status_code=501.

User: I encountered a git merge conflict and detached HEAD state while attempting to push to main.
AI: Switch back to the main branch using `git checkout main`, restore your modified files from the commit using `git checkout <commit_hash> -- .`, and commit your changes cleanly without force pushing.

User: The check_deliverables validator reported an issue with 0 arrows in the Mermaid diagram inside DESIGN.md.
AI: Ensure that your week05/DESIGN.md file includes a valid Mermaid graph block with `-->` arrows linking your core service components, and verify that the file is saved to disk before running the check.