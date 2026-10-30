user_name = input("Adınızı giriniz: ")
punisher_kadro = [
    "Jon Bernthal (Frank Castle)",
    "Ben Barnes (Billy Russo)",
    "Ebon Moss-Bachrach (Micro)",
    "Deborah Ann Woll (Karen Page)"
]

print(f"\nSelam {user_name}! The Punisher dizisinin ana kadrosu:")
for oyuncu in punisher_kadro:
    print(f"- {oyuncu}")