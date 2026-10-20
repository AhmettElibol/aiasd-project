
with open(".github/check_deliverables.py", "r", encoding="utf-8") as f:
    text = f.read()

if "def week4" in text:
    idx = text.find("def week4")
    print(text[idx:idx+3500])
else:
    print("def week4 bulunamadi. week04 gecen yerler:")
    for line in text.splitlines():
        if "week04" in line or "week 4" in line:
            print(line)

