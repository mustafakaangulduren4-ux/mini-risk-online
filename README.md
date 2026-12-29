# Ren Seferi 0.4

## Hızlı başlangıç

Bilgisayarda botlara karşı oynamak için ayrı verilen Ren-Seferi-v0.4.html dosyasını Chrome veya Edge ile aç.

## Çevrim içi kurulum

1. ZIP içeriğini yeni bir Node.js uygulamasının kök dizinine çıkar. package.json ve server.js aynı seviyede olmalı. Eski oyunu korumak için ayrı bir servis kullan.
2. Node.js 18 veya üzeri gerekir. Ek paket yok. Kurulum komutu istenirse npm install yaz. Başlatma komutu npm start. PORT ortam değişkeni desteklenir. Statik dosya barındırma tek başına yetmez.
3. Yerel deneme için bu dizinde npm start çalıştır ve http://localhost:3000 adresini aç. İnternetten katılım için uygulamanın herkese açık HTTPS adresini paylaş.
4. Komutan adını gir ve Çevrim içi oda kur düğmesine bas. Arkadaşların aynı adreste altı haneli kodu girerek katılır. Lobideki bot sayısını kontrol edip Başlat düğmesine bas. Oyuncu ve bot toplamı 2–6 olmalı.
5. Aynı bilgisayarda denemek için farklı tarayıcılar kullan. Sayfayı aynı sekmede yenileyince bağlantı geri gelir. Sekmeyi kapatma veya Çık düğmesi oturumu kaybettirebilir. Oda sahibi 60 saniyedir bağlanmayan başka bir oyuncuyu kalıcı olarak bota devredebilir. Oda sahibi ayrılırsa oda yönetimi devredilmez.

Tek sunucu işlemi kullan. Maçlar bellekte tutulur. Yeniden başlatma veya üç saatlik bağlantısızlık odayı siler. Bu sürüm arkadaş grubu ile deneme amaçlıdır. Otomatik kontroller için npm test çalıştır.

## Oyun

Renkler oyuncuları, çift çizgiler ana bölgeleri gösterir. Bir şehrin üstüne gelerek adını gör. Bölgeler listesindeki bir satıra tıklayarak o bölgeyi vurgula. Fare tekerleğiyle büyüt, sürükleyerek kaydır. Kesikli deniz geçidi iki kıyıyı bağlar.

Şehirler karışık dağıtılır. Herkes eşit sayıda askerle başlar. Takviyeyi bölerek yerleştirebilirsin. Saldırıda kendi şehrini ve ardından işaretli komşuyu seç. Sürgüyle savaşa katılacak asker sayısını belirle. Tek atıştan sonra saldırıyı yenilemek için şehirleri tekrar seç. Otomatik savaş seçilen kuvvet veya savunma tükenene dek standart zarları tekrarlar. Son atış ve toplam kayıplar görünür.

Sevkiyat sınırsızdır. Tüm hamlelerde kaynakta en az bir asker kalır. Kazanmak için haritanın tamamını al.

Tur başında şehir sayısının üçte biri aşağı yuvarlanır, en az 3 asker gelir. Tam bölgelerin bonusu buna eklenir. Sol paneldeki gelir başlığı altında şehirler ve bölgeler ayrı ayrı gösterilir. Bölgeyi kaybedersen sonraki turda bonus alamazsın.

Her şehir fethinde %20 olasılıkla bir kart kazanırsın. Üç tür eşit olasılıklıdır. Takviye aşamasında aynı türden üç kart biriktirdiğinde ilgili düğme açılır. Piyade +4, süvari +6, topçu +8 asker verir. Kartlar tek tek kullanılamaz. Oyun başlangıcında ve sevkiyatta kart verilmez.

Ses menüsünde müzik ve efektleri ayrı ayarlayabilirsin. Müzik ilk etkileşimle başlar. Ayarlar tarayıcıda saklanır. Saldırıdan sonra botlar 3,4 saniye, diğer hamlelerden sonra yaklaşık 2 saniye bekler.

Görseldeki sınırlar elle çizildi. Şehir adları yaklaşık konumları temsil eder. Arazi, gerçek coğrafyayı temsilen çizilmiştir. 3B haritada piyade, süvari ve topçu geometrik modellerdir. Kartlarda ve 2B haritada çizimler kullanılır. Yakınlaştırınca şehir isimleri görünür. Sağ alttan Siyasi ve Arazi görünümleri arasında geçiş yapabilirsin. Haritayı public/map.js, kuralları public/rules.js, arayüzü public/app.js ve public/style.css üzerinden değiştirebilirsin.

## 3B kamera

WebGL destekli bir tarayıcıda oyun 3B açılır. Sol tuşla sürükleyerek haritayı kaydır, sağ tuşla yatay sürükleyerek döndür, dikey sürükleyerek eğ. Fare tekerleği işaretçiye doğru yakınlaştırır. Üstteki oklar aynı işi yapar. Sağ altta ⛶ ile başlangıç açısına dön. Şehir, figür veya sayı üzerine tıklayarak seç.

2B düğmesi eski haritayı açar. WebGL başlatılamazsa oyun otomatik olarak 2B açılır. Seçilen görünüm oyuncuya özeldir. Görünümü değiştirmek devam eden maçı etkilemez.

Arazi, bina, bitki ve birlik modelleri public/world.js dosyasında oluşturulur. Yükseklikler temsili olup gerçek topoğrafik ölçüm değildir. Three.js r160 yerel olarak paketlenmiştir. Lisans THREE-LICENSE.txt içindedir.
