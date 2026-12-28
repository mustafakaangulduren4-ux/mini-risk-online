# Mini Risk – başlangıç prototipi

## Bilgisayarında çalıştırma
1. Node.js LTS sürümünü https://nodejs.org adresinden kur.
2. Bu klasörü aç ve klasörün içinde terminal aç.
3. `npm install` komutunu çalıştır.
4. `npm start` komutunu çalıştır.
5. Tarayıcıda `http://localhost:3000` adresini aç.

## İnternetten iki kişi oynamak
En kolay başlangıç dağıtımı Render üzerinden yapılabilir:
1. Bu klasörü GitHub hesabında yeni bir depoya (repository) yükle.
2. Render'da New → Web Service seçip GitHub deposunu bağla.
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Deploy tamamlanınca Render'ın verdiği `https://....onrender.com` adresini iki oyuncu da açar.

Render ücretsiz hizmetlerinde boşta kalma/uyku ve ilk açılışta gecikme olabilir. Ücretsiz plan koşulları değişebilir.

## Şu an çalışanlar
- Oda oluşturma ve 4 karakterli oda kodu
- İkinci oyuncunun kodla katılması
- İki oyuncu bağlanınca oyunu başlatma
- İki tarayıcı arasında ortak oyun durumu ve sıra değişimi
- Basit 6 bölgeli taslak harita

Henüz gerçek Risk kuralları, zar/savaş, asker üretimi, kazanma koşulu ve yapay zekâ yok. Bunları sonraki aşamalarda ekleyeceğiz.
