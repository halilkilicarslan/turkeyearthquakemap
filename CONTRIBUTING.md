# Katkı rehberi

Katkın için teşekkürler. Bu proje gerçek insanların kaybını anlatıyor, bu yüzden iki şey özellikle önemli: **her sayının kaynağı olmalı** ve **anlatım saygılı olmalı**.

## Akış

1. Küçük düzeltmeler dışında önce bir issue aç. Boşa emek harcamamış olursun.
2. Repoyu fork'la, `master` dalından yeni bir dal aç.
3. Değişikliğini yap, `npm run check` ile kontrol et.
4. `master` dalına pull request aç ve şablonu doldur.
5. Kontroller geçip konuşmalar çözülünce PR tek commit olarak (squash) birleştirilir.

`master` dalına kimse doğrudan push yapamaz, proje sahibi de buna dahildir.

## Dal adları

`tür/kısa-açıklama` biçiminde: `feat/district-scenario`, `fix/mobile-menu`, `data/1939-casualties`.

## Commit ve PR başlığı

[Conventional Commits](https://www.conventionalcommits.org) kullanıyoruz. PR başlığı birleşince commit mesajı olur, bu yüzden otomatik kontrol edilir.

| Tür                         | Ne zaman                               |
| --------------------------- | -------------------------------------- |
| `feat`                      | Yeni özellik                           |
| `fix`                       | Hata düzeltmesi                        |
| `data`                      | Veri ekleme, düzeltme, kaynak değişimi |
| `docs`                      | Yalnız belge                           |
| `perf`                      | Hız ve bellek iyileştirmesi            |
| `refactor`, `style`, `test` | Davranışı değiştirmeyen kod işleri     |
| `build`, `ci`, `chore`      | Araçlar ve bakım                       |
| `revert`                    | Geri alma                              |

Örnek: `data(1999): use the AFAD number of injured`

Commit mesajları, PR başlığı ve açıklaması ile README İngilizce yazılır. Issue'lar Türkçe ya da İngilizce olabilir. İngilizcen yeterli değilse PR'ı yine aç, metni birlikte düzeltiriz.

## Veri kuralları

- Her yeni ya da değişen sayı için PR'da kaynağın bağlantısını ver.
- Büyüklüklerde öncelik AFAD'ındır. Başka bir kaynak kullanıyorsan nedenini yaz.
- Kaynaklar çelişiyorsa birini sessizce seçme, aralığı ve kaynakları belirt.
- **Büyüklük** ile **şiddet** ayrı şeylerdir. 7,7 bir büyüklüktür.
- Yeni bir veri dosyası eklersen [DATA_LICENSES.md](DATA_LICENSES.md) dosyasına kaynağını ve lisansını yaz. Lisansı belirsiz veri kabul edilmez.

## İçerik kuralları

- Deprem tahmini ya da tarih veren içerik eklenmez.
- Bir binanın, mahallenin ya da ilçenin "güvenli" olduğu söylenmez.
- Temsilî ya da varsayımsal her görsel açıkça öyle etiketlenir.
- Kayıplar eğlence unsuruna dönüştürülmez. Yıkılan binaları ve insanları canlandırmıyoruz.

## Kod kuralları

- Dosya, değişken ve fonksiyon adları ile kod yorumları İngilizce, arayüz metinleri Türkçe.
- Biçim için Prettier: `npm run format`
- 5 MB'den büyük dosya eklenmez.
- Anahtar, parola, `.env` gibi gizli bilgiler repoya girmez.
- Görsel değişikliklerde PR'a masaüstü ve telefon ekran görüntüsü ekle.
- Yeni bağımlılık eklemeden önce issue'da konuşalım.

## Yerelde çalıştırma

Node.js 22.12 ya da üzeri gerekir.

```sh
npm ci
npm run dev      # geliştirme sunucusu
npm run check    # biçim, veri ve lisans kontrolü
npm run build    # yayın derlemesi
npm test         # veri testleri ve tarayıcı testleri, Google Chrome gerekir
npm run data:hazard  # tehlike verisini kaynağından indirir ve haritaya işler
```

## Testler

- **Veri testleri** (`tests/data/`): sayılar tutarlı mı, dosyalar eksiksiz mi. Tarayıcı istemez, `npm run test:data`.
- **Tarayıcı testleri** (`tests/browser/`): menü, harita, arama, klavye, film.
- **Metin dökümü** (`tests/browser/snapshots/`): bütün ekranlardaki yazılar. Bir metni ya da sayıyı bilerek değiştirdiysen `npm run test:update` çalıştır ve değişen dosyaları PR'a ekle.
- **Görsel karşılaştırma**: her PR'da eski ve yeni sürüm yan yana çizilir. Sonuç, PR'ın "visual" kontrolünün özetindedir. Birleştirmeyi engellemez, yalnız neyin değiştiğini gösterir.

## Kod düzeni

| Klasör         | İçerik                                                                  |
| -------------- | ----------------------------------------------------------------------- |
| `src/content/` | Depremler, şehirler, film metni ve arazi durakları. Yazı burada değişir |
| `src/scene/`   | three.js sahnesi: harita, faylar, kırıklar, ışıklar, artçılar           |
| `src/modes/`   | Ekranlar: genel bakış, deprem, derinlik, tetikleme, arazi turu, il      |
| `src/ui/`      | Etiketler, grafik, düğmeler, arama, fare ve klavye                      |
| `src/film/`    | Film ve ses                                                             |
| `src/state.js` | Birden çok modülün değiştirdiği durum                                   |
| `src/app.js`   | Başlangıç. Buradaki import sırası sahnenin kuruluş sırasıdır            |

## Yapay zekâ ile yazılan katkılar

Kabul edilir. Ne gönderdiğini anladığından ve verileri kaynağından doğruladığından emin ol, kullandığını PR'da belirt.

## Lisans

Gönderdiğin kod [MIT](LICENSE) lisansıyla yayımlanır. Göndermeye hakkın olmayan kod, veri, görsel ya da ses ekleme.

## In English

Commit messages, pull requests and the README are in English. Issues can be in Turkish or English.

- Never push to `master`. Fork, branch off `master`, open a pull request.
- PR titles follow Conventional Commits, plus a `data` type for data changes.
- Every number needs a linked source. AFAD magnitudes take priority. If sources disagree, say so.
- No earthquake prediction, and no claim that a building or district is safe.
- Identifiers and comments in English, user interface text in Turkish.
- Run `npm run check` before you open the pull request.
