# Arazi verisi

`public/data/base`, `public/data/tiles` ve `public/data/terrain` altındaki arazi dosyalarını üretir. Yalnız araziyi değiştirmek isteyen çalıştırır, siteyi geliştirmek için gerekmez.

```sh
pip install -r scripts/data/terrain/requirements.txt
python3 scripts/data/terrain/fetch.py          # 1,7 GB indirir, .cache/terrain içine
python3 scripts/data/terrain/build.py preview  # üç bölgeyi .cache/terrain/preview içine çizer, yarım dakika
python3 scripts/data/terrain/build.py          # hepsini üretir, iki çekirdekte yaklaşık 10 dakika, 6 GB bellek
```

Bütün ülke tek yöntemle çizilir. Genel harita bu resmin küçültülmüşüdür, 30 metrelik yakın bölgelerin kenarı da ona karışır. Bu yüzden yaklaşırken renk değişmez.

| Düzey                            | Renk          | Yükseklik    | Ne zaman görünür          |
| -------------------------------- | ------------- | ------------ | ------------------------- |
| Genel harita (`base`)            | derecede 180  | derecede 75  | her zaman, ilk açılışta   |
| Ülke geneli (`tiles`, 58 kare)   | derecede 1200 | derecede 200 | yaklaşınca, bakılan yerde |
| Yakın bölge (`terrain`, 9 parça) | derecede 2400 | derecede 400 | bölgeye girince           |

Kare ızgarası `common.py` ve `src/scene/height.js` içinde aynı olmalıdır, `npm run test:data` bunu dosyalar üzerinden denetler. `mask.png` dosyasının kırmızı kanalı tehlikedir, onu `npm run data:hazard` yazar.
