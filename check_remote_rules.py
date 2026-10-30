
with open(".github/check_deliverables.py", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    l = line.lower()
    if any(k in l for k in ["15", "quote", "test_cases", "group_04", "steps"]):
        print(f"=== SATIR {i+1} ===")
        start = max(0, i - 5)
        end = min(len(lines), i + 20)
        print("".join(lines[start:end]))
        print("=" * 60)

