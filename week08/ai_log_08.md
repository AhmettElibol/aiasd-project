# Week 8 — AI log

## 1. My assistants

| Assistant | Model | Free or paid | Plan |
|---|---|---|---|
| Gemini | not shown | free | - |

## 2. Every use of an assistant this week

| What for | Assistant | What I asked, in short | How I checked it | What I did with it | Commit |
|---|---|---|---|---|---|
| chat screen UI | Gemini | React Native chat ekrani iskeleti olusturma | kodu okudum ve ekranda gorunup gorunmedigine baktim | oldugu gibi tuttum | e4aed34 |
| chat screen API baglantisi | Gemini | chat ekranini POST /chat endpointine baglama ve AI answer etiketi | testleri calistirdim ve kod farkini okudum | kucuk duzenlemeler yaptim | 22bd042 |
| backend POST /chat | Gemini | FastAPI tarafinda POST /chat route yazimi ve hata kodlari | pytest testlerini calistirdim | gereksiz GET /habits kismini sildim | 7bb320c |
| gizlilik politikasi | Gemini | Google Gemini API kullanimini aciklayan PRIVACY.md dosyasi | dosyayi okudum ve checker scripti ile kontrol ettim | oldugu gibi tuttum | d57718d |
| android build ayarlari | Gemini | Expo EAS ile Android APK almak icin yapilandirma | eas.json dosyasini kontrol ettim ve build baslattim | oldugu gibi tuttum | 82b8107 |

## 3. How I worked with assistants this week

Bu hafta kod yazarken takildigim yerlerde ve hata aldigimda asistana danistim. Verdikleri kodlari dogrudan projeye atmadan once kod farkina baktim ve dersin test scriptlerini calistirarak calisip calismadigini kontrol ettim. Bazen fazla kod ekledigi veya dosya yollarini karistirdigi yerler oldu, o kisimlari kendim duzelttim. Ozellikle backend tarafindaki route yapisi ve hata kodlarini yazarken cok isime yaradi ama klasor yapisi ve manuel hesap islerinde ise yaramadi.

## 4. What I did without an assistant

AppGallery Connect uzerinden test kullanicilarini toplama, store.json icindeki ogrenci numaralarini duzenleme ve hangi ozelliklerin nasil calisacagina karar verme kisimlarini kendim yaptim. Ayrica iki klasor arasindaki dosya esitlemelerini kendim kontrol ettim.

## 5. Next week

Gelecek hafta asistandan tek seferde buyuk kod bloklari istemek yerine adim adim kucuk parcalar halinde isteyip her adimi ayri commit edecegim.

## 6. Before this course and now

Bu dersten once yapay zeka asistanlarina genelde odevin tamamini yaptirmaya calisiyordum ve verdigi kodu hic okumadan kopyaliyordum. Simdi ise her degisiklikten sonra testleri calistiriyorum, diff kontrolu yapiyorum ve ozellikle hata kodlari ile gizlilik metni gibi kurallara uygun olup olmadigini kendim denetliyorum.
