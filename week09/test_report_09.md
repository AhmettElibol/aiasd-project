# Week 9 — Test report

## 1. The testers

| Tester | Classmate or outside | When (lecture / by Saturday) |
|---|---|---|
| 220504010 | Classmate | Lecture |
| 220504026 | Classmate | Lecture |
| 230504610 | Classmate | Lecture |
| 220504023 | Classmate | Lecture |
| 220504031 | Classmate | Lecture |
| 220504045 | Classmate | Lecture |

## 2. What was tested

Huawei AppGallery Open Testing uzerinden yayinlanan HabitTribe v1.0.0 ve guncellenen v1.0.2 surumleri test edildi. Testlerde e-posta dogrulama kodu ile giris (TC-001-01), aliskanlik tamamlama ve seri artisi (TC-003-01), AI Koc sohbet yanitlari (TC-009-01) ve sekmeler arasi serbest kullanim akislari farkli Android cihazlarda denendi.

## 3. The numbers

| Runs | pass | fail | blocked | Bugs high / medium / low | Fixed |
|---|---|---|---|---|---|
| 18 | 18 | 0 | 0 | 0 / 0 / 0 | 0 |

## 4. The three most important findings

1. Farkli ekran boyutlarina sahip Android cihazlarda (Samsung A54, Xiaomi 17t, Huawei Matepad, Samsung Galaxy J7 Prime, Realme 10, Tecno Spark 7) alt navigasyon cubugu ve kart yerlesimleri tasma olmadan calisti.
2. Render uzerindeki backend ve Neon PostgreSQL baglantisi sayesinde giris, aliskanlik kaydetme ve AI Koc yanitlari gecikme veya kesinti olmadan tamamlandi.
3. Uygulama ikonu ve splash ekranlari yeni HabitTribe logosu ile guncellenerek v1.0.2 surumuyle AppGallery Connect incelemesine gonderildi.

## 5. What surprised me

Eski donanima sahip Samsung Galaxy J7 Prime ve Tecno Spark 7 gibi cihazlarda bile karanlik tema gecislerinin ve AI Koc sohbet ekraninin akici calismasi beni sasirtti. Uygulama paket boyutunun yaklasik 99 MB olmasina ragmen acilis suresinin ve sekme gecislerinin bekledigimden daha hizli oldugunu gordum.

## 6. The chatbot's tests

Server testleri \pytest --cov=server --cov-report=term\ komutu ile calistirildi (total coverage: 84%). Chatbot (REQ-009) ve raporlama ucu icin eklenen test vakalari: \TC-009-01\, \TC-009-02\, \TC-009-03\, \TC-009-04\, \TC-009-05\.
