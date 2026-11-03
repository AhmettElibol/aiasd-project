
import os, glob, json

print("=== 1. Projedeki Tum test_cases.json Dosyalarinin Kontrolu ===")
tc_files = list(set(glob.glob("**/test_cases.json", recursive=True) + glob.glob("test_cases.json")))
print("Bulunan dosyalar:", tc_files)
for fpath in tc_files:
    try:
        with open(fpath, encoding="utf-8") as f:
            data = json.load(f)
            print(f"\nDosya: {fpath} ({len(data)} test senaryosu var)")
            for item in data:
                tid = item.get("id", "")
                s = str(item.get("steps", item.get("step", "")))
                e = str(item.get("expected", item.get("expected_result", item.get("expected_results", ""))))
                if len(s) < 15 or len(e) < 15:
                    print(f"  --> [KISA] {tid} | steps ({len(s)} char): {s!r} | expected ({len(e)} char): {e!r}")
    except Exception as err:
        print(f"Hata ({fpath}): {err}")

print("\n=== 2. Kontrol Scripti Kural Kodlari ===")
with open(".github/check_deliverables.py", "r", encoding="utf-8", errors="ignore") as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    l = line.lower()
    if any(term in l for term in ["test case", "quote", "collaborator"]):
        print(f"--- Satir {i+1} ---")
        start = max(0, i - 3)
        end = min(len(lines), i + 12)
        for j in range(start, end):
            print(f"{j+1:4d}: {lines[j]}", end="")
        print("=" * 50)

