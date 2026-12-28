# Ren Seferi 0.1

## Hızlı başlangıç

Bilgisayarda botlara karşı oynamak için ayrı verilen Ren-Seferi.html dosyasını Chrome veya Edge ile aç.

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

Ana bölge bonusu, 0,52 × şehir sayısı ile çizimdeki alanın 26.000'e bölümünün toplamının yuvarlanmış değeridir. En az +2 gelir. Bonus tur başında tam kontrol gerektirir. Başlangıç dağılımında kart verilmez. Yeniden fetihte yeniden çekiliş yapılır. Her tipin toplam olasılığı 1/6. Kartlar takviyede +2 verir.

Görseldeki sınırlar elle çizildi. Şehir adları yaklaşık konumları temsil eder. Figürler iki boyutlu minyatürlerdir. Haritayı public/map.js, kuralları public/rules.js, arayüzü public/app.js ve public/style.css üzerinden değiştirebilirsin.
