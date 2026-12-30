# Ren Seferi 0.21

## Hızlı başlangıç

Bilgisayarda botlara karşı oynamak için ayrı verilen Ren-Seferi-v0.21.html dosyasını Chrome veya Edge ile aç.

## Çevrim içi kurulum

1. ZIP içeriğini yeni bir Node.js uygulamasının kök dizinine çıkar. package.json ve server.js aynı seviyede olmalı. Eski oyunu korumak için ayrı bir servis kullan.
2. Node.js 18 veya üzeri gerekir. Ek paket yok. Kurulum komutu istenirse npm install yaz. Başlatma komutu npm start. PORT ortam değişkeni desteklenir. Statik dosya barındırma tek başına yetmez.
3. Yerel deneme için bu dizinde npm start çalıştır ve http://localhost:3000 adresini aç. İnternetten katılım için uygulamanın herkese açık HTTPS adresini paylaş.
4. Komutan adını gir ve Çevrim içi oda kur düğmesine bas. Arkadaşların aynı adreste altı haneli kodu girerek katılır. Lobideki bot sayısını kontrol edip Başlat düğmesine bas. Oyuncu ve bot toplamı 2–6 olmalı.
5. Aynı bilgisayarda denemek için farklı tarayıcılar kullan. Sayfayı aynı sekmede yenileyince bağlantı geri gelir. Sekmeyi kapatma veya Çık düğmesi oturumu kaybettirebilir. Oda sahibi 60 saniyedir bağlanmayan başka bir oyuncuyu kalıcı olarak bota devredebilir. Oda sahibi ayrılırsa oda yönetimi devredilmez.

Tek sunucu işlemi kullan. Maçlar bellekte tutulur. Yeniden başlatma veya üç saatlik bağlantısızlık odayı siler. Bu sürüm arkadaş grubu ile deneme amaçlıdır. Otomatik kontroller için npm test çalıştır.

## Oyun

Renkler oyuncuları, çift çizgiler ana bölgeleri gösterir. Bir şehrin üstüne gelerek adını gör. Bölgeler listesindeki bir satıra tıklayarak o bölgeyi vurgula. Fare tekerleğiyle büyüt, sürükleyerek kaydır. Kesikli deniz geçidi iki kıyıyı bağlar.

Şehirler karışık dağıtılır. Herkes eşit sayıda askerle başlar. Takviyeyi bölerek yerleştirebilirsin. Son askeri yerleştirdiğinde saldırı aşaması otomatik başlar. Kart setlerini son askeri yerleştirmeden önce kullan. Saldırıda kendi şehrini ve ardından işaretli komşuyu seç. Sürgüyle savaşa katılacak asker sayısını belirle. Aynı hedefe yeniden saldırmak için yeterli asker kaldığında Tekrar saldır seçeneğini kullan. Otomatik savaş seçilen kuvvet veya savunma tükenene dek standart zarları tekrarlar. Son atış ve toplam kayıplar görünür.

Bir oyuncunun takviye, saldırı ve sevkiyat aşamaları toplam 60 saniye sürer. Son 10 saniyede sayaç kırmızıya döner. Süre dolunca kullanılmamış takviye kaybolur, yapılan hamleler ve kazanılan kartlar korunur. Sıra otomatik olarak bir sonraki aktif oyuncuya geçer. Çevrim içi maçlarda süreyi sunucu yönetir. Süre içinde istediğin kadar sevkiyat yapabilirsin. Tüm hamlelerde kaynakta en az bir asker kalır. Kazanmak için haritanın tamamını al.

Tur başında şehir sayısının üçte biri aşağı yuvarlanır, en az 3 asker gelir. Tam bölgelerin bonusu buna eklenir. Sol paneldeki gelir başlığı altında şehirler ve bölgeler ayrı ayrı gösterilir. Bölgeyi kaybedersen sonraki turda bonus alamazsın.

Bota karşı her saldırı emrinde %25 kart şansın vardır. Otomatik savaş tek emirdir. Fetihte ikinci çekiliş yapılmaz. İnsan oyunculara karşı ve botların kendi saldırılarında yalnızca fetihte %25 kart şansı vardır. Üç tür eşit olasılıklıdır. Takviye aşamasında aynı türden üç kart biriktirdiğinde ilgili düğme açılır. Piyade +4, süvari +6, topçu +8 asker verir. Kartlar tek tek kullanılamaz. Oyun başlangıcında ve sevkiyatta kart verilmez.

Ses menüsünde müzik ve efektleri ayrı ayarlayabilirsin. Müzik ilk etkileşimle başlar. Ayarlar tarayıcıda saklanır. Saldırıdan sonra botlar 3,35 saniye, diğer hamlelerden sonra yaklaşık 2 saniye bekler.

## Harita ve sıra

Harita 2B açılır. Fareyle sürükle, tekerlekle yaklaş ve ⛶ ile haritayı ortala. Yaklaşınca şehir adları görünür. Şehir adları yaklaşık konumları temsil eder.

Üst şeritte sıra sahibi, oyuncu numarası, tur ve aşama görünür. Önce saldıran ve savunan şehirler vurgulanır. Oyuncu saldırıları 0,99–1,37 saniye sürer. Hedef direnirse ve şehirde en az iki asker kalırsa Tekrar saldır düğmesi çıkar. Son zar seçimi ve eldeki kuvvete göre son asker sayısı korunur. Piyade ileri atılıp kılıç savurur. Süvari at üstünde kılıçla saldırır. Topçu simgeli, en az 7 askerli bir şehirden saldırdığında top ateşlenir. Bu efekt savaş gücünü değiştirmez.

Ren Yürüyüşü ve Şafak Nöbeti sırayla çalar. Ses menüsünden parçayı değiştirebilir, efektleri dinleyebilir ve müzik ile efekt düzeylerini ayrı ayarlayabilirsin.

## Asker yönetimi

Oda sahibi maç sırasında sol paneldeki Asker yönet düğmesinden kendisine, arkadaşlarına veya botlara asker ekleyebilir. Oyuncuyu, ona ait şehri ve pozitif tam sayı olarak miktarı seç. Önizlemede yeni toplamı kontrol edip Asker ver düğmesine bas. Savaş animasyonu sırasında düğme geçici olarak kapanır. Tur sırası ve mevcut takviye hakkı değişmez. Asker sil seçeneğiyle oyuncudan veya bottan asker düşebilirsin. Şehirde en az 1 asker kalır. Her işlem sefer günlüğünde görünür. Tek oyunculu oyunda yetki sendedir.

## Görünüm

Haritanın sağ alt köşesindeki Sadece sayılar düğmesi asker figürlerini gizler ve sayı rozetlerini büyütür. Askerleri göster ile geri dönebilirsin. Bu ayar yalnızca senin ekranını etkiler. Kartların altındaki üç çizgi set ilerlemesini gösterir. Gelir ayrıntılarına bakmak için Şu anki gelir satırını aç.

## Bot zorluğu

Tek oyunculu oyunda ana menüden, çevrim içi oyunda oda sahibi olarak lobiden seçim yapabilirsin. Seçim tüm botlara uygulanır. Botlar şehirde kalacak askerleri düşüp otomatik savaşın kazanılma olasılığını hesaplar. 120 askerin üzerindeki savaşlarda oran yaklaşık hesaplanır.

- Kolay en az %70 şans arar. Güvenli seçenekler arasında bazen daha az kazançlı bir hedef seçer ve erken durabilir. Tur başına en fazla dört, iki kişilik oyunda sekiz saldırı yapabilir.
- Normal bölgeyi tamamlayacak şehirleri ve ilerleme kaydettiği bölgeleri tercih eder. Genel eşiği %70, bölgeyi tamamlayacaksa %64.
- Zor ayrıca sınırdaki tehdide göre asker bırakır, bonuslu bölgeleri takviye eder ve düşman bonusunu kesmek için de %64 eşiğini kullanır.

Başlangıç asker sayısı, zarlar ve kart ihtimalleri zorluktan etkilenmez.

## Sıra bildirimi

Tur devredildiğinde renkli bildirim 1,7 saniye görünür. Bildirim oyun süresini durdurmaz ve haritaya tıklamayı engellemez. Sekme başlığı sıranın kimde olduğunu gösterir. Ses menüsünde sıra değişim sesini her oyuncuda, yalnızca kendi sıranda veya kapalı olarak ayarlayabilirsin.

## Botsuz oyun ve beyaz bayrak

Çevrim içi odalar botsuz açılır. En az iki kişi olduğunda Başlat düğmesi etkinleşir. İstersen lobide bot sayısını artırabilirsin. Aynı bilgisayarda 2–6 kişi sırayla oynamak için Aynı cihazda oyna seçeneğini aç. İlk oyuncu komutan adını kullanır, diğerleri numarayla gösterilir.

Kendi sıranda orduların altındaki beyaz bayrağa bas. Oyunda kalan başka bir oyuncuyu veya botu seç. Devret ve çekil düğmesiyle tüm şehirlerini, üzerlerindeki askerlerle birlikte bırakırsın. Kartlar ve dağıtılmamış takviyeler silinir. Çevrim içi oyuncu maçı izlemeye devam edebilir. Tek ordu kalırsa zafer ekranı açılır.

## Barış anlaşması

Haritada yalnızca iki ordu kaldığında kendi sıranda orduların altındaki Barış teklif et düğmesini kullan. Turda bir teklif gönderebilirsin. Karşı taraf kabul ederse oyun biter. Ret, teklifin geri çekilmesi veya tur süresinin dolması durumunda savaş devam eder. Teklif beklerken hamle yapılamaz. Aynı cihazda yanıt sırasını diğer oyuncuya ver.

Puan, şehirlerin yüzde payı ile haritadaki askerlerin yüzde payının ortalamasıdır. Örneğin şehirlerin %60'ı ve askerlerin %50'si sende ise puanın 55 olur. Küsuratlar sıralamadan sonra yuvarlanır. Tam eşitlikte daha fazla şehri olan kazanır. Botlar kazanacaklarsa veya kendi puanları 35 ve altındaysa teklifi kabul eder.
