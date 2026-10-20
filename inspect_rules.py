
with open(".github/check_deliverables.py", "r", encoding="utf-8", errors="ignore") as f:
    lines = f.readlines()

print(f"Toplam satir sayisi: {len(lines)}")

keywords = ["15 characters", "quote a real sentence", "steps", "group_04"]

for i, line in enumerate(lines):
    if any(k.lower() in line.lower() for k in keywords):
        print(f"\n=== SATIR {i+1} ===")
        start = max(0, i - 10)
        end = min(len(lines), i + 25)
        for j in range(start, end):
            print(f"{j+1}: {lines[j]}", end="")

