
with open(".github/check_deliverables.py", "r", encoding="utf-8") as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if i >= 800:
        l = line.lower()
        if any(k in l for k in ["test_cases", "group_04", "15", "quote", "steps", "expected"]):
            print(f"=== SATIR {i+1} ===")
            start = max(0, i - 8)
            end = min(len(lines), i + 20)
            print("".join(lines[start:end]))
            print("=" * 60)

