# Türkiye Deprem Atlası

Türkiye'nin faylarını, 1939'dan bugüne büyük depremlerini ve deprem tehlikesini üç boyutlu bir harita üzerinde anlatan açık kaynak bir proje. [three.js](https://threejs.org) ile yazıldı, tarayıcıda çalışır.

## Çalıştırma

Node.js 22.12 ya da üzeri gerekir.

```sh
npm ci
npm run dev
```

Yayın için `npm run build`, çıktı `dist/` klasörüne yazılır ve her statik sunucuda, alt klasörde de çalışır.

Filmin anlatıcı sesi repoda yoktur ([nedeni](DATA_LICENSES.md#anlatıcı-sesi)). `public/narration.mp3` dosyası eklenirse çalar, eklenmezse film sessiz anlatımla oynar.

> **Durum:** Uygulama çalışan bir prototipten taşındı. Kod modüllere ayrıldı, modül ve dışa açılan adlar İngilizce. Dosyaların içindeki kısa Türkçe değişken ve veri alanı adları dosya dosya yenilenecek.

## Neler var

- 81 il ve ilçeler için beklenen yer ivmesi
- 14 büyük depremin kırılma canlandırması, can kaybı ve hasar bilgisi
- Yerin altındaki 14 binden fazla deprem
- Sekiz bölgede 30 metre çözünürlüklü gerçek arazi
- 1939'dan Marmara'ya uzanan kısa belgesel film

## Bu harita ne değildir

Harita olmuş depremleri ve yayımlanmış bilimsel hesapları gösterir. Deprem tahmini yapmaz, bir binanın güvenli olup olmadığını söylemez. Resmî bilgi için [AFAD](https://www.afad.gov.tr) kaynaklarını kullan.

## Katkı

Hata bildirmek, veri düzeltmek ya da kod yazmak için [CONTRIBUTING.md](CONTRIBUTING.md) dosyasına bak. `master` dalına doğrudan push kapalıdır, bütün değişiklikler pull request ile gelir.

## Lisans

Kod [MIT](LICENSE) lisanslıdır. **Veriler MIT değildir**, her veri kaynağının kendi koşulu vardır: [DATA_LICENSES.md](DATA_LICENSES.md).

## In English

An open source, interactive 3D atlas of earthquakes in Türkiye: active faults, 14 major earthquakes since 1939, seismic hazard by province and district, and a short documentary film. Built with three.js.

Run it with `npm ci && npm run dev`. The code was ported from a working prototype: `src/main.js` is still one large file with Turkish identifiers and will be split and renamed in upcoming pull requests. Issues and pull requests in English are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md#in-english). Code is MIT, data is not: see [DATA_LICENSES.md](DATA_LICENSES.md).
