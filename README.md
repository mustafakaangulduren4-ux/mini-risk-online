# Kuşak Hâkimiyeti — v4.3.0

2–10 oyunculu, gerçek zamanlı bağlantılı, sıra tabanlı tarayıcı strateji oyunu. Node.js, Express, Socket.IO. İnsanlar ve isteğe bağlı üç seviyede bot. Her oda sunucuda bağımsız.

## Mevcut GitHub + Render sunucunu güncelleme

1. ZIP dosyasını çıkart. İçindeki `package.json`, `package-lock.json`, `server.js`, `game.js`, `balance.js`, `public`, `test`, `licenses` ve `README.md` dosyalarını **mevcut GitHub deposunun köküne** yükle. Aynı isimli dosyaları değiştir. ZIP'in kendisini depoya yükleme.
2. GitHub'da **Commit changes** ile kaydet. Mevcut Render servisi otomatik dağıtım açıksa yeni commit'i dağıtır; değilse servis üzerinden **Manual Deploy → Deploy latest commit**.
3. Mevcut sunucu ayarları: Build Command `npm install`, Start Command `npm start`. Node.js çalışır. Port olarak sunucunun `PORT` ortam değişkeni kullanılır.
4. Dağıtım başarılı olduğunda eski oyun bağlantısını aç. Gerekirse Ctrl+F5 ile güncelle. Sağlık kontrolü: `/health` adresi `version: 4.3.0` döndürür.
5. Yeni oda oluştur; arkadaşına oda kodunu veya davet bağlantısını gönder. Eski sürümde açık oyunlar taşınmaz.

Yerel deneme:
```bash
npm install
npm start
```
Tarayıcı: http://localhost:3000. Testler: `npm test`.

## Haritalar

| Harita | Oynanabilir alt bölge | Ekonomik kuşak |
|---|---:|---:|
| Almanya | 50 | 16 eyalet |
| ABD | 111 | 50 eyalet |
| Avrupa | 32 | 8 coğrafi grup |

Almanya'da 401 gerçek Kreis/Landkreis ve bağımsız şehir, ABD'de gerçek county sınırları oynanabilir gruplara birleştirilmiştir. Berlin ve Hamburg gibi şehir eyaletleri tek idari birim olarak temsil edilir. ABD'de District of Columbia oyun dengesi için Maryland grubunda temsil edilir. Alaska ve Hawaii dahil. Alt bölgelerin içerdiği idari birimlerin listesi, bölge seçimiyle açılır. Kuşak seçimi haritaya yakınlaşır; tüm haritayı görmek için "Tüm harita" düğmesini kullan. Siyaha yakın kalın çizgi bölünmüş kuşak, oyuncu renginde ışıklı çizgi bütün bir kuşağın tek sahibi olduğunu gösterir. Kesik bağlantılar uzak veya deniz üzerinden geçişlerdir.

## Geliştirici modu (v4.3)

Oda sahibi lobide **Geliştirici modu** kutusunu açıp maçı başlatır. Maç görünümünde sağda geliştirici konsolu görünür. Mod varsayılan olarak kapalıdır; maç başladıktan sonra değiştirilemez. Bütün katılımcılar test modu uyarısını ve test komutlarının günlüğünü görür; komut paneli yalnızca oda sahibine görünür. Oda sahibi değişirse yetki yeni sahibine geçer. Sunucu her komutta yetkiyi ve modun açık olduğunu doğrular; tarayıcıdan yetki taklidi yapılamaz.

| Komut | Açıklama |
|---|---|
| `/asker 100` | Haritadan seçili **kendi** bölgesine 100 asker ekler. Kendi sıran olması gerekmez. |
| `/takviye 100` | Kendi takviye aşamanda yerleştirilebilir asker havuzuna 100 ekler. |
| `/fethet` | Seçili düşman veya tarafsız bölgeyi 2 askerle ele geçirir. |
| `/fethet 10` | Aynı işlemi 10 askerle yapar. |
| `/turbitir` | Mevcut oyuncunun turunu, kalan takviye ve fetih yerleşimi dahil, test amaçlı bitirir. |
| `/pasifbot` | Botları ve bağlantısı kesilmiş oyuncuların bot devralmasını durdurur. |
| `/aktifbot` | Bot hamlelerini yeniden başlatır. |

Asker komutu başına 1–1000, doğrudan test bölgesinde toplam 10.000 asker sınırı vardır. Komutlar rastgele JavaScript çalıştırmaz. Bot kontrolü haricindeki değişiklikler devam eden hamle animasyonu bittikten sonra yapılabilir. Normal odalarda komutlar hiçbir oyuncu tarafından kullanılamaz. Botlar yeni maçta tekrar aktif olur.

## Ortak ve eşit başlangıç (v4.2)

Tüm haritalarda aynı oyuncu sayısı için aynı başlangıç bütçesi uygulanır. En küçük harita 32 bölge olduğundan herkes `floor(32 / oyuncu sayısı)` bölge ve bölge başına 2 asker alır. Kalan bölgeler **tarafsızdır** ve iki savunma askeri içerir. Tarafsızlar oyuncu değildir, takviye almaz ve sıra kullanmaz; diğer topraklar gibi fethedilir. Maçın kazanılması için tarafsız bölgeler de ele geçirilmelidir.

| Oyuncu | Kişi başı bölge | Kişi başı asker | İlk takviye |
|---:|---:|---:|---:|
| 2 | 16 | 32 | 6 |
| 3 | 10 | 20 | 4 |
| 4 | 8 | 16 | 4 |
| 5 | 6 | 12 | 4 |
| 6 | 5 | 10 | 4 |
| 7–8 | 4 | 8 | 4 |
| 9–10 | 3 | 6 | 4 |

Dağıtım algoritması kaynak çeşitliliğini, tamamlanmış başlangıç kuşağı olmamasını, tarafsız ve düşman cephelerine erişim dengesini optimize eder. Gerçek coğrafi sınırlar ve kaynak temaları korunur. Berlin/Hamburg gibi tek bölgeli bazı kuşaklar tarafsız başlar. İlk turda, sıra gelene kadar toprak kaybedilmiş olsa bile her yaşayan oyuncu aynı sabit açılış takviyesini alır; ikinci kişisel turundan itibaren standart kaynak ve kuşak ekonomisi geçerlidir. İlk oyuncu kurayla seçilir. İnsanlar ve botlar aynı bütçeye tabidir.

Haritaların fiziksel büyüklüğü ve toplam bölge sayısı değişmez; ABD gibi daha büyük haritalarda daha çok tarafsız bölge bulunduğundan maçlar daha uzun sürebilir. Başlangıç güçleri eşit olsa da coğrafi konumlar birebir simetrik değildir.

## Savaş matematiği

Tek savaş kuralı kullanılır: saldıran 1–3, savunan mevcut askerine göre en fazla 2 zar atar. 3×3 modu kaldırıldı.

- **Seri saldırı (varsayılan):** tüm kullanılabilir saldırı ordusuyla, savunma tükenene veya kaynakta yalnızca bir asker kalana kadar azami zarla devam eder. Her zar turu gerçekten hesaplanır; ekranda son atış ve toplam kayıplar gösterilir.
- **Tek zar turu:** saldıran 1–3 zar seçer; bir tur sonra saldırıya devam edip etmeme kararını verir.

Her zar adil, bağımsız 6 yüzlüdür. İki tarafın zarları büyükten küçüğe sıralanır; eşleşen çiftlerde büyük zar kazanır, eşitlik savunmanın lehinedir. Kaybeden her çift için bir asker silinir. Saldırı kaynağında en az bir garnizon askeri kalır. Bölge ancak savunma sıfır olduğunda el değiştirir. Son zar sayısı kadar zorunlu yerleşim yapılır; kalan askerlerin bir kısmı isteğe bağlı gönderilebilir. Saldırı bitince bağlı kendi bölgelerin arasında bir taşıma yapabilirsin.

Fetih olasılığı, seri saldırıda bütün kullanılabilir saldırı ordusunun azami zarla savaşa devam ettiği durumda tam dinamik programlama hesaplamasıdır. Tek turda ilk seçili zar sayısı ve sonraki azami atışlar varsayılır. Seri saldırı için sunucu güvenlik amacıyla tek hamlede en fazla 100.000 gerçek zar turu çözer; sınırda savaşı durdurur. Büyük ordularda tarayıcı ve sunucuyu korumak için 300.000 durumluk sınır bulunmaktadır; arayüz bu durumda kesin yüzde sunmaz. Bot büyük durumlarda tahmini oran kullanır. Zar sonuçları asker sayısına göre ağırlıklandırılmaz; daha büyük saldırı ordusunun bütün savaşı kazanma olasılığı gerçek hesapla artar. Kuralları doğrulamak için Hasbro yayımlanmış kuralları (https://www.hasbro.com/common/instruct/risk.pdf) ve Wolfram kesin savaş olasılıkları (https://blog.wolfram.com/2017/11/20/how-to-win-at-risk-exact-probabilities/) incelendi. Özgün kod kullanıldı.

## Ekonomi

Her yeni sırada:
- Temel takviye = en az 3, sahip olunan toprak sayısının üçe bölümünün aşağı yuvarlanmış hali.
- Kaynak çeşitliliği = her üç **farklı** kaynak başına +1. Aynı kaynağı tekrar elde etmek tek başına bu bonusu yükseltmez.
- Kuşak = bir eyaletin/grubun **bütün alt bölgelerini** kontrol edersen, kuşağın gösterilen sabit bonusu gelir. Kuşak başına +1 ila +4 (haritanın bölgelenmesine göre). Örneğin üç alt bölgeli bir eyalet +3 asker verir. Kaynak kombinasyonları eyalet kuşağı oluşturmaz. Kuşak kaybedilirse bonus bir sonraki turdan itibaren yok olur.

Botlar aynı kurallara tabidir. Zor botlar olasılık ve coğrafi bonusları değerlendirir; kolay botlar daha az hamle yapar. Botlar gizli zar avantajına sahip değildir.

## Ses ve animasyon

Sunucu oyun durumunu doğrular, hamle sırasında yeni hamleyi engeller ve bütün bağlı tarayıcılara animasyon penceresini bildirir. Varsayılan ayrıntılı hız, her saldırı için yaklaşık altı saniye ve kuşak tamamlamada daha uzun bir gösterim verir. Zar yuvarlama, fetih patlaması, kuşak tamamlama sesi, oklar ve asker sayı değişimleri görünür. Tarayıcı ses izni ilk tıklamadan sonra açılır. Üstteki Ses düğmesiyle kapatılabilir.

## Notlar

Bu oyun özgün bir coğrafi strateji prototipidir. Kurallar ve görseller ayrı bir tasarımdır; başka bir oyunun özel varlıkları veya kaynak kodu kullanılmamıştır. Haritalar gerçek açık coğrafi verilerden sadeleştirilmiş, kaynak dağılımı tematik ve dengelenebilir bir oyun kurgusudur. Ayrıntılar `public/map-sources.html` ve `licenses/` içinde. Yerel odalar bellekte tutulur: sunucu yeniden başladığında maçlar silinir. Yük denemeleri 10 bağlantılı tek odayı doğrular; büyük ölçek için ek kapasite testi gerekir.
