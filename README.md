# GranbauTy

Tarayıcıda çalışan piksel çiftlik oyunu. Ürünleri topla, çantan dolunca sat, kazancınla yeni tarlalar, bahçeler ve hayvanlar aç. Bilgisayarda ve telefonda oynanır, uygulama olarak kurulabilir ve ilk açılıştan sonra internetsiz de çalışır.

Unity ile yapılmış GranbauTy 0.1.3'ün sıfırdan yazılmış yeniden yapımıdır.

![Buğday tarlası](docs/oyun.png)

## Kontroller

| | Bilgisayar | Telefon / tablet |
|---|---|---|
| Yürü | WASD veya ok tuşları | Ekrana basılı tutup sürükle |
| Topla, konuş, sat | Boşluk, E veya fare tıklaması | Sağdaki büyük düğme |
| Kahve, bal, mayonez | Z, X, C | Sol alttaki eşya düğmeleri |
| Mola | Esc | Sağ üstteki düğme |

Ekin, meyve ve hayvan ürünlerini toplarken düğmeyi basılı tutabilirsin.

## Kayıt

Oyun kendini tarayıcıya otomatik kaydeder. Mola menüsündeki **Kaydı dosyaya aktar** ile yedek alabilir, ana menüde **Ayarlar > Kaydı dosyadan yükle** ile başka bir cihazda devam edebilirsin.

## Yerelde çalıştırma

Kurulum ya da derleme adımı yok. JavaScript modülleri ve service worker, dosyaya çift tıklayınca çalışmaz; klasörü bir yerel sunucuyla aç. Örneğin VS Code'da *Live Server* eklentisi ya da:

```
python -m http.server
```

## GitHub Pages'te yayınlama

Depoda **Settings > Pages > Deploy from a branch** seç, dal olarak `main`, klasör olarak `/ (root)` ver.

Her yeni sürümde `sw.js` içindeki `CACHE` değerini ve `js/data.js` içindeki `VERSION` değerini artır. Artırmazsan daha önce oynayanlar eski dosyaları görmeye devam eder.

## Kod düzeni

| Dosya | Görevi |
|---|---|
| `js/data.js` | Fiyatlar, süreler, konuşmalar, konumlar |
| `js/state.js` | Oyun durumu, ekonomi, kayıt |
| `js/world.js` | Harita, duvarlar, kapılar |
| `js/sprites.js` | Kodla çizilen bütün grafikler |
| `js/audio.js` | Web Audio ile üretilen sesler ve müzik |
| `js/input.js` | Klavye, fare, dokunmatik |
| `js/ui.js` | Menüler, marketler, göstergeler |
| `js/main.js` | Oyun döngüsü ve çizim |

Kütüphane kullanılmaz. Grafik ve seslerin tamamı bu proje için kodla üretilmiştir.

## Yapımcı

Tarık Hurma
