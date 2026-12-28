# Mini Risk Online — v2.1

2–10 oyunculu, tarayıcı tabanlı, özgün bir sıra tabanlı strateji prototipi.

## Mevcut GitHub + Render kurulumunu güncelle

1. ZIP'i ayıkla. Klasörün **içindeki** dosyaları ve public ile test klasörlerini mevcut GitHub deposunun kök dizinine yükle (Add file → Upload files). ZIP'in kendisini veya kapsayıcı klasörü yükleme.
2. server.js, package.json, README.md, public/index.html üzerine yazılmalı. game.js, package-lock.json, public/client.js, public/style.css ve test/ dosyaları yeni eklenmeli.
3. Commit changes ile kaydet.
4. Render otomatik dağıtım yapıyorsa bekle. Aksi halde Manual Deploy → Deploy latest commit seç.
5. Mevcut Build Command: npm install; Start Command: npm start. Bunları değiştirmeye gerek yok.
6. Deploy succeeded sonrasında mevcut oyun adresini açıp sayfayı yenile. Eski maçlar sunucu belleğindeyse güncelleme sırasında kapanır.

## Bilgisayarda test

Node.js 20+ ile klasörün içinde:

    npm install
    npm test
    npm start

http://localhost:3000 adresini aç. İki ayrı tarayıcı oturumuyla (normal + gizli pencere) test et.

## Nasıl oynanır?

- Oda sahibi 0–9 bot ekleyebilir, toplam koltuk sayısı 10'u aşamaz. En az 2 oyuncu gerekir (ör. 1 insan + 1 bot).
- Tüm 30 bölge rastgele ve olabildiğince eşit dağıtılır; her bölge 2 askerle başlar.
- **Takviye**: her tur max(3, aşağı yuvarlanmış bölge sayısı / 3) asker kazanırsın. Kendi bölgelerine yerleştir, hepsi bitince saldırı başlar.
- **Saldırı**: kendi bölgeni ve kenar komşusu düşman bölgesini seç. 1–3 saldırı zarı seç; en az 1 asker geride kalır. Savunanın en fazla 2 zarı vardır. En yüksek zarlar karşılaştırılır; eşitlik savunanındır. Sadece kayıplar askerleri azaltır. Savunan sıfıra düşünce saldıran kazanır ve kalan saldırı askerleri yeni bölgeye otomatik geçer. Aynı turda istediğin kadar geçerli saldırı yapabilir veya aşamayı bitirebilirsin.
- **Taşıma**: kendi bağlı bölgelerin arasından kaynak ve hedef seç, kaç asker taşıyacağını belirle. Turda bir kez taşıma yapılabilir; kaynakta en az 1 asker kalır. İstersen taşımadan turu bitir.
- Bütün bölgeleri alan kazanır. Toprağı kalmayan oyuncunun sırası atlanır.
- Botlar kendi sınırlarını takviye eder, avantajlı saldırıları seçer ve fırsat varsa asker taşır. Basit kural tabanlı AI'dır; bir turda en fazla 4 saldırı yapar.
- Bağlantı kesilirse maçta oyuncu üzerinden basit bot hamleleri yapılabilir; aynı sekmeyi yenileyerek sunucu hâlâ çalışıyorsa geri dönülebilir. Açıkça odadan ayrılan oyuncuyu bot devralır.

## Sınırlar

- Odalar RAM'de tutulur; Render yeniden başlatırsa veya uyku nedeniyle süreç kapanırsa mevcut odalar ve maçlar kaybolur. Kalıcı veritabanı ve oyuncu hesapları henüz yok.
- Kıtalar, bölge bonusları, kartlar, gelişmiş AI ve görsel coğrafya henüz yok.
- 10 oyuncu oyun kapasitesidir; canlı Render performansı ve yoğun yük sınırı bu sürümde ölçülmedi.
- Harita 30 kare bölgeden oluşur; ortak kenarlar bağlantı demektir. Dünya haritası kullanılmaz.
