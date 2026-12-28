# Mini Risk Online v3.0 — Ekonomik Cepheler

Özgün, 2–10 oyunculu, Node.js + Socket.IO tabanlı sıra stratejisi. Önceki V2.1 ile aynı sunucuda çalışır; yeni hizmet veya API anahtarı gerekmez.

## Mevcut GitHub + Render kurulumunu güncelle

1. ZIP'i ayıkla. İçindeki **tüm dosya ve klasörleri**, mevcut GitHub deposunun köküne yükle (Add file → Upload files). ZIP'i yükleme. public, test ve licenses klasör yapısını koru.
2. Aynı isimli dosyaların üzerine yaz: server.js, game.js, package.json, package-lock.json, README.md, public/index.html, public/client.js, public/style.css. Yeni public/map-data.js ve public/map-sources.html dosyaları da olmalı.
3. Commit changes ile kaydet. Render otomatik dağıtım yapıyorsa bekle; değilse Manual Deploy → Deploy latest commit.
4. Build Command: npm install (değişmez). Start Command: npm start (değişmez).
5. Deploy succeeded olduğunda eski oyun adresini yenile. Sunucu yeniden başlatıldığından eski maçlar kapanır.

## Bilgisayarda test

Node.js 20+ ile ayıklanan klasörün içinde:
    
    npm install
    npm test
    npm start

http://localhost:3000 adresini aç. İkinci kişi için ayrı gizli pencere kullan. Sunucu sağlık adresi: /health.

## Oyun sistemi

- Almanya: 16 eyalet / 4 ekonomik kuşak. Berlin, Bremen, Hamburg ve Saarland küçük bölgeler için bağlantı etiketleriyle seçilebilir.
- ABD: 23 bölge / 6 ekonomik kuşak; 48 bitişik eyalet ve DC, bazıları birleştirilmiştir. Alaska ve Hawaii yoktur. Eyalet sınırları ince, oyun bölge sınırları belirgindir.
- Oda sahibi haritayı ve 0–9 botu seçebilir. Toplam 2–10 kişi. Her bot ayrı ayrı Kolay, Orta, Zor ayarlanabilir. Botlar aynı kurallarla oynar; dış yapay zekâ servisi gerekmez.
- Başlangıç bölgeleri rastgele ve olabildiğince eşit dağıtılır; her bölgede 2 asker bulunur.

### Takviye ve ekonomi

Her turun başındaki asker sayısı = temel + kaynak çeşitliliği + ekonomik kuşak.

- Temel: en az 3 asker veya sahip olunan bölge sayısının 3'e bölünüp aşağı yuvarlanması (hangisi yüksekse).
- Kaynak: altın, su, tarım, petrol, sanayi, turizm. 3 farklı kaynak +1, 6 farklı kaynak +2 asker verir. Aynı kaynak tekrar tekrar bu bonusu artırmaz.
- Ekonomik kuşak: haritada gösterilen kuşağın tüm toprakları sahibindeyse +2 ila +4 asker (kuşağa göre). Bölge kaybıyla bonus kaybedilebilir.
- Ekonomi sonraki turda hesaplanır. Oyuncunun tahmini gelecek tur takviyesi oyuncu listesinde ve ekonomi panelinde görünür. Mevcut turdaki askerler tekrar hesaplanmaz.
- Kaynaklar coğrafyadan esinlenen oyun tasarımıdır; gerçek bölgesel rezerv/üretim verileri değildir.

### Saldırı ve zarlar

Kendi bölgeni, ardından komşu düşman bölgesini seç. 1–3 zar at; kaynak bölgesinde en az 1 asker kalır. Savunan otomatik 1–2 zar atar. Her iki tarafın en yüksek zarları sıralanıp çiftler karşılaştırılır. Savunan eşitlikte kazanır. Eşleşmeyen zar kullanılmaz.

Örnek: saldıran 6, 5, 2; savunan 5, 4.
6 > 5 ve 5 > 4: savunan 2 asker kaybeder. 2 zarı karşılıksız kalır. Savunanın 5 askeri varsa 3 askerle bölgeyi savunmaya devam eder. 2 askeri varsa bölge ele geçirilir. Oyuncu saldırıya devam edebilir veya aşamayı bitirebilir. Fetihte hayatta kalan seçili saldırı askerleri yeni bölgeye otomatik yerleşir.

### Taşıma, galibiyet ve animasyon

Kendi bağlı bölgelerin arasında turda bir kez asker taşıyabilir veya bu aşamayı atlayabilirsin. Tüm bölgeleri alan kazanır, bölgesi kalmayan elenir. Bot ve insan hamleleri sunucu tarafından aynı sırada gösterilir; zar animasyonu tamamlanana kadar yeni hamle kilitlenir. Sınır vurgusu, oklar, sayı değişiklikleri, karşılaştırmalar, fetih ve ekonomi haberi tüm oyuncularda görünür. Ses düğmesi ile zar tıkırtısı, sıra ve fetih sinyalleri açılıp kapatılabilir. Tarayıcı ses için ilk tıklamayı bekleyebilir. 9 botlu maçlarda animasyonların gösterilmesi nedeniyle turlar daha uzun sürebilir.

- Kolay: rastgele takviyeler, daha seyrek ve bazen az zarla saldırı; en fazla 2 saldırı.
- Orta: avantajlı sınırları güçlendirir, kaynak ve kuşakları hesaba katar; en fazla 4 saldırı.
- Zor: kuşak tamamlama, rakip bonusunu bozma, kaynak çeşitliliği ve daha güçlü cephe tercihleri; en fazla 6 saldırı. Zorluklar henüz profesyonel olarak dengelenmedi.

## Sınırlar

Odalar RAM'de tutulur; Render yeniden başlatırsa mevcut maçlar kaybolur. Kalıcı veritabanı henüz yok. Oyuncu bağlantısı kesilirse bot geçici olarak oynayabilir; aynı sekmede yeniden bağlanabilir. Botların stratejisi kural tabanlıdır. Canlı Render yük testi yapılmamıştır. Harita komşulukları gerçek sınırlar temelinde oyun için sadeleştirilmiştir.

## Harita kaynakları

- Almanya SVG eyalet coğrafyası: MapSVG (https://mapsvg.com/maps/germany), Victor Cazanave'nin @svg-maps/germany 2.0.0 paketi; CC BY 4.0. Oyun renkleri, etiketler, kaynak ve kuşaklar eklendi. Lisans: https://creativecommons.org/licenses/by/4.0/
- ABD: U.S. Census Bureau 2017 sınırları, us-atlas 3.x (https://github.com/topojson/us-atlas), ISC. TopoJSON ve D3 ile oyun bölgeleri birleştirildi, projeksiyon uygulandı.
- Lisansların kopyası licenses/ içinde; oyun içinde harita kaynakları bağlantısı bulunmaktadır. Risk'in özgün harita tasarımı veya görsel varlıkları kullanılmamıştır.
