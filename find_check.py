
import glob, os

files = glob.glob(".github/**/*.py", recursive=True) + glob.glob("*.py")
for filename in files:
    try:
        with open(filename, "r", encoding="utf-8", errors="ignore") as f:
            lines = f.readlines()
        for i, line in enumerate(lines):
            l = line.lower()
            if any(term in l for term in ["15 character", "quote a real", "missing in", "group_04"]):
                print(f"=== Dosya: {filename} | Satir {i+1} ===")
                start = max(0, i - 10)
                end = min(len(lines), i + 25)
                print("".join(lines[start:end]))
                print("=" * 60)
    except Exception as e:
        pass

