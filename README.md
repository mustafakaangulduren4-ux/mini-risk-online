# Kuşak Hâkimiyeti — v4.1.0

2–10 oyunculu, gerçek zamanlı bağlantılı, sıra tabanlı tarayıcı strateji oyunu. Node.js, Express, Socket.IO. İnsanlar ve isteğe bağlı üç seviyede bot. Her oda sunucuda bağımsız.

## Mevcut GitHub + Render sunucunu güncelleme

1. ZIP dosyasını çıkart. İçindeki `package.json`, `package-lock.json`, `server.js`, `game.js`, `public`, `test`, `licenses` ve `README.md` dosyalarını **mevcut GitHub deposunun köküne** yükle. Aynı isimli dosyaları değiştir. ZIP'in kendisini depoya yükleme.
2. GitHub'da **Commit changes** ile kaydet. Mevcut Render servisi otomatik dağıtım açıksa yeni commit'i dağıtır; değilse servis üzerinden **Manual Deploy → Deploy latest commit**.
3. Mevcut sunucu ayarları: Build Command `npm install`, Start Command `npm start`. Node.js çalışır. Port olarak sunucunun `PORT` ortam değişkeni kullanılır.
4. Dağıtım başarılı olduğunda eski oyun bağlantısını aç. Gerekirse Ctrl+F5 ile güncelle. Sağlık kontrolü: `/health` adresi `version: 4.1.0` döndürür.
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
