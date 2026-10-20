# LLM Keşfetme Notları (Week 01)

## Transformer, Attention ve Sonraki Token Üretimi
Yapay zeka asistanlarıyla yaptığım 20 dakikalık deney sürecinde modellerin dil işleme mantığını inceledim. Transformer mimarisi, paralel veri işleme yeteneğiyle RNN ve LSTM gibi eski modellerin ardışık (sequential) işleme sınırlılığını ortadan kaldıran modern bir mimaridir. Attention (dikkat) mekanizması ise bir metindeki tüm sözcüklerin birbiriyle olan ilişkisini ve bağlamını aynı anda hesaplar. Bu sayede uzun cümlelerde veya paragraflarda anlam kaybı yaşanması engellenir; model hangi kelimenin hangi kelimeyle bağlantılı olduğunu ("it", "he", "she" gibi zamirlerin neye karşılık geldiğini) ağırlık puanları vererek anlar.

Bir LLM (Büyük Dil Modeli), bir sonraki token'ı tahmin ederken aslında kelimelerin anlamını bizim gibi düşünmez. Alınan komuttan ve önceki tüm token'lardan yola çıkarak, olasılık dağılımına göre sıradaki en muhtemel token'ı (kelime veya kelime parçasını) hesaplar ve üretir.

## Asistan Yanıtlarının Değerlendirilmesi
ChatGPT ile yaptığım sohbet sırasında model bana şu yanıtı verdi:
> "Attention mekanizması, bir cümledeki tüm kelimelerin birbirine olan uzaklığına bakmaksızın aralarındaki bağlamsal ilişkiyi dikkate alır."

Bu açıklama genel olarak doğru olsa da, modelin "uzaklığına bakmaksızın" ifadesi biraz yüzeysel kalmaktadır. Çünkü pratikte "Context Window" (bağlam penceresi) sınırı vardır ve model sonsuz uzunluktaki metinleri aynı anda dikkate alamaz. Yine de dikkat mekanizmasının mantığını özetlemek açısından başarılı bir anlatımdı.

## Token Kavramı ve `hello.py` Analizi
Bu hafta yazdığım `hello.py` kodum toplamda 12 satırdan ve 30 kelimeden oluşuyor. Kod içerisinde `user_name = input("Adınızı giriniz: ")` ve The Punisher dizisi oyuncu kadrosunu içeren bir liste yer alıyor:
- "Jon Bernthal (Frank Castle)"
- "Ben Barnes (Billy Russo)"
- "Ebon Moss-Bachrach (Micro)"
- "Deborah Ann Woll (Karen Page)"

Bu 10-12 satırlık Python kodunu bir tokenizer'a (örneğin OpenAI Tiktoken) soktuğumuzda ortaya çıkan token sayısı yaklaşık 65-70 civarındadır. Token sayısının kelime sayısından fazla olmasının sebebi, LLM'lerin metinleri tam kelimeler olarak değil; parantez `()`, eşittir `=`, tırnak `"` gibi özel karakterleri, girintileri (indentation/spaces) ve Türkçe/yabancı isimlerdeki ekleri ayrı birer token olarak bölmesidir. Örneğin "Moss-Bachrach" ismi tek bir kelime olmasına rağmen `-` karakteri nedeniyle 3-4 farklı token'a bölünür.

## Prompt Deneyi: Belirsiz ve Bağlamlı İstem Karşılaştırması

### 1. Belirsiz Prompt:
> "Punisher oyuncularını yaz."

### 2. Bağlamlı ve Kısıtlı Prompt:
> "The Punisher dizisinin ana oyuncu kadrosundan en bilinen 4 ismi, oyuncu adı ve canlandırdığı karakter adı formatında ('Oyuncu Adı (Karakter Adı)') Python liste yapısı içinde yaz."

**Neyin Değiştiği:** İlk belirsiz promptta model hem diziden hem filmlerden rastgele 10-15 isimli uzun bir liste ve paragraflarca genel bilgi verdi; ancak ikinci detaylı promptta tam istediğim formatta, sadece 4 elemanlı temiz bir Python listesi üretti. Sorunun detaylandırılması modelin rastgele alanlara sapmasını engelledi.

## Modelin Yanlış Yaptığı Bir Şey (Halüsinasyon)
ChatGPT'ye *"The Punisher dizisinin 3. sezonunun ilk bölümünün adı nedir?"* diye sorduğumda, model bana *"The Punisher 3. Sezon 1. Bölüm adı 'Roadhouse Blues'dur"* şeklinde çok emin bir yanıt verdi. Fakat gerçekte The Punisher dizisi 2. sezondan sonra iptal edilmiştir ve 3. sezonu hiç çekilmemiştir. Model var olmayan bir sezona tamamen uydurma bir bölüm ismi üreterek halüsinasyon görmüştür.

## Halen Anlamadığım Nokta
Transformer modellerinin matematiksel olasılıklarla bir sonraki token'ı tahmin ettiğini anlıyorum, ancak modelin temperature parametresi arttırıldığında tamamen rastgele kelimeler seçmek yerine nasıl hala mantıklı ve yaratıcı hikayeler üretebildiğini tam olarak kavrayabilmiş değilim. Olasılık dağılımındaki alt sıralardaki token'ların nasıl bir anda anlamlı kurgulara dönüştüğü kafamda henüz netleşmedi.