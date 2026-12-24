# Türkiye Deprem Haritası

![Türkiye'nin üç boyutlu haritası, Kuzey ve Doğu Anadolu fayları turuncu parlıyor](public/cover.jpg)

Türkiye'nin faylarını, 1900'den bugüne yıkıcı depremlerini ve deprem tehlikesini üç boyutlu bir harita üzerinde anlatan açık kaynak bir proje. [three.js](https://threejs.org) ile yazıldı, tarayıcıda çalışır.

| 1900'den bugüne                                                          | Deprem canlandırması                                                       |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| ![Genel harita: tehlike renkleri, faylar ve depremler](docs/map.jpg)     | ![6 Şubat 2023 depreminin dalgası haritada yayılıyor](docs/earthquake.jpg) |
| **Fayın şekillendirdiği yerler**                                         | **Belgesel**                                                               |
| ![İzmit Körfezi ve Sapanca Gölü fay boyunca diziliyor](docs/terrain.jpg) | ![Belgeselde Marmara'daki sessiz fay](docs/film.jpg)                       |

Görüntülerdeki veri ve arazi: GEM, ESHM20, USGS, Copernicus DEM, © OpenStreetMap katkıcıları, Overture Maps, NOAA, Natural Earth. Ayrıntı: [DATA_LICENSES.md](DATA_LICENSES.md).

## Çalıştırma

Node.js 22.12 ya da üzeri gerekir.

```sh
npm ci
npm run dev
```

Yayın için `npm run build`, çıktı `dist/` klasörüne yazılır ve her statik sunucuda, alt klasörde de çalışır.

Anlatıcı sesi repoda yoktur ([nedeni](DATA_LICENSES.md#anlatıcı-sesi)). Film `public/narration.mp3`, deprem kartları `public/narration/<deprem kimliği>.mp3` dosyasını bulursa çalar, bulamazsa anlatım yazılı kalır.

> **Durum:** Uygulama çalışan bir prototipten taşındı. Kod modüllere ayrıldı, değişken ve veri alanı adları İngilizce. Gölgelendirici (GLSL) kodunun içindeki kısa adlar ile HTML kimlikleri ve CSS sınıfları hâlâ Türkçe.

## Neler var

- 81 il ve ilçeler için beklenen yer ivmesi
- 1900'den bugüne can kaybı olan 103 deprem: 14'ünün kırılma canlandırması, ötekilerin merkez üssü, can kaybı ve hasarı
- Yerin altındaki 14 binden fazla deprem
- Bütün ülkede 90 metre, sekiz bölgede 30 metre çözünürlüklü gerçek arazi, göller ve deniz tabanı
- Her depremin kendi bağlantısı: adresin sonuna `#1999-izmit` ya da `#2023-pazarcik` yazınca harita o depremde açılır
- Fayların şekillendirdiği yerlerde on iki duraklı arazi turu
- "Deprem Kuşağı: Türkiye", 1939'dan Marmara'ya uzanan dört buçuk dakikalık belgesel

## Bu harita ne değildir

Harita olmuş depremleri ve yayımlanmış bilimsel hesapları gösterir. Deprem tahmini yapmaz, bir binanın güvenli olup olmadığını söylemez. Bağımsız bir projedir, AFAD'ın Türkiye Deprem Tehlike Haritası değildir. Resmî bilgi için [AFAD](https://www.afad.gov.tr) kaynaklarını kullan.

## Katkı

Hata bildirmek, veri düzeltmek ya da kod yazmak için [CONTRIBUTING.md](CONTRIBUTING.md) dosyasına bak. `master` dalına doğrudan push kapalıdır, bütün değişiklikler pull request ile gelir.

## Lisans

Kod [MIT](LICENSE) lisanslıdır. **Veriler MIT değildir**, her veri kaynağının kendi koşulu vardır: [DATA_LICENSES.md](DATA_LICENSES.md).

## In English

An open source, interactive 3D map of earthquakes in Türkiye: active faults, 103 deadly earthquakes since 1900, seismic hazard by province and district, and a short documentary film. Built with three.js.

Run it with `npm ci && npm run dev`. The code was ported from a working prototype. Names in the code and in the data files are English, short names inside the GLSL shaders, HTML ids and CSS classes are still Turkish. Issues and pull requests in English are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md#in-english). Code is MIT, data is not: see [DATA_LICENSES.md](DATA_LICENSES.md).
