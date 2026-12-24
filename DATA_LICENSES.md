# Veri lisansları

[MIT lisansı](LICENSE) yalnız bu repodaki **kodu** kapsar. Veriler aşağıdaki kaynaklardan gelir ve kendi lisanslarıyla dağıtılır. Bir veri dosyasını kullanırken o satırdaki koşula uyman gerekir.

| Dosya                                                                                                        | İçerik                                                     | Kaynak                                                                                                                       | Lisans                            |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `public/data/faults.json`                                                                                    | Aktif faylar                                               | [GEM GAF-DB](https://github.com/GEMScienceTools/gem-global-active-faults), Styron ve Pagani 2020                             | CC BY-SA 4.0                      |
| `public/data/ruptures.json`                                                                                  | Deprem kırıkları                                           | GEM fay çizgilerinden, yayımlanmış kırık uçlarına göre kesildi                                                               | CC BY-SA 4.0                      |
| `public/data/provinces.json`, `public/data/districts.json`                                                   | İl ve ilçe sınırları                                       | © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıcıları, Overture Maps                                        | ODbL 1.0                          |
| Aynı iki dosyadaki yer ivmesi değerleri, `data/eshm20_pga_475.csv`                                           | 475 yıllık deprem tehlikesi                                | [ESHM20](https://doi.org/10.12686/a15), Danciu ve diğ. 2021, [EFEHR servisi](https://efehr-services.ethz.ch/hazard/api/docs) | CC BY 4.0                         |
| `public/data/earthquakes.csv`                                                                                | 1990 sonrası depremler                                     | USGS ComCat, [turkiye-deprem-verisi](https://github.com/Ayberkrk/turkiye-deprem-verisi) derlemesinden                        | Kamu malı (USGS)                  |
| `public/data/base/color.webp`, `public/data/base/height.png`, `public/data/tiles/*`, `public/data/terrain/*` | Arazi: genel harita, 90 m ülke geneli, 30 m yakın bölgeler | Beş kaynaktan üretildi, [aşağıda](#arazi)                                                                                    | Kaynak başına, aşağıda            |
| `public/data/base/mask.png`                                                                                  | Kırmızı kanal tehlike, yeşil kara, mavi ülke               | Tehlike ESHM20, kara Copernicus DEM, göller ve ülke OpenStreetMap                                                            | Tehlike CC BY 4.0, kalanı aşağıda |

`public/cover.jpg` ve `docs/*.jpg` uygulamanın ekran görüntüleridir (`npm run images`). İçlerindeki veri ve arazi yukarıdaki kaynaklardan gelir, paylaşırken kaynakları belirt.

## Arazi

Arazi dosyaları `scripts/data/terrain` altındaki betiklerle şu kaynaklardan çizildi:

| Kaynak                                                                                                                                                                                                     | Ne için                                        | Lisans                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------- |
| [Copernicus DEM](https://registry.opendata.aws/copernicus-dem/) GLO-90 ve GLO-30. © DLR e.V. 2010-2014, © Airbus Defence and Space GmbH 2014-2018, COPERNICUS kapsamında AB ve ESA tarafından sağlanmıştır | Yükseklik, ışık ve gölge                       | Copernicus DEM lisansı, kaynak zorunlu |
| © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıcıları, [Overture Maps](https://overturemaps.org) 2026-12-16.0                                                                             | Göller, barajlar, geniş akarsular, ülke sınırı | ODbL 1.0                               |
| [NOAA ETOPO 2022](https://www.ncei.noaa.gov/products/etopo-global-relief-model), 15 saniye                                                                                                                 | Deniz tabanı                                   | Kamu malı                              |
| [Natural Earth II](https://www.naturalearthdata.com)                                                                                                                                                       | Bitki örtüsü ve zemin tonu                     | Kamu malı                              |

## Bilinen veri sınırları

- **Tehlike değerleri** EFEHR servisinden alınan ham ESHM20 ızgarasıdır (`data/eshm20_pga_475.csv`): kaya zemin (vs30 800 m/s), ortalama değer, yılda 0,002103 aşılma olasılığı. Izgara aralığı 0,1 derecedir, daha küçük ayrıntı ara değerdir. `hazard` alanı sınır içindeki ortalama, `highestHazard` en yüksek değerdir. Mühendislik hesabında kullanılamaz, resmî değer AFAD'ın Türkiye Deprem Tehlike Haritası'ndadır.
- **1939'un il dağılımı** 32.741 kişilik bir dökümdendir, resmî toplam 32.968'dir.
- **1942, 1943 ve 1944'te kaynaklar ayrışıyor.** 1942: AFAD 3.000, 25 Aralık 1942 tarihli arşiv belgesi 493. 1943: Meclis açıklaması 4.016, AFAD 2.824. 1944: AFAD 3.959, il dökümü 4.270.
- **1957 ve 1967** AFAD'ın can kayıplı depremler tablosunda yok, sayıları ikincil kaynaklardandır.
- **Hangi depremler var?** Kandilli Rasathanesi'nin [Büyük Depremler](http://www.koeri.boun.edu.tr/sismo/2/deprem-bilgileri/buyuk-depremler/) tablosunda can kaybı yazan bütün depremler. Tablonun can kaybı vermediği Temmuz 2004 sonrası için [NOAA NCEI](https://doi.org/10.7289/V5TD9V7K) kaydındaki 5,0 ve üzeri depremler, daha eskiler için yalnız NOAA'da olan ve en az 10 kişinin öldüğü depremler eklendi. Büyüklüğü bilinmeyenler alınmadı.
- **89 depremin kırığı yok** (`src/content/point-earthquakes.js`): yalnız merkez üssü gösterilir. Konum ve yaralı sayısı NOAA'dan, can kaybı ve hasar Kandilli'dendir. On tanesinin merkez üssü bulunamadı, ilçe merkezine konuldu. Kaynaklar ayrışınca kart ikinci sayıyı da yazar.
- **1930** can kaybı sınırın iki yanını kapsar, merkez üssü İran'dadır. **1988** kaydında yalnız Kars tarafının kaybı sayılır.
- **Arazi rengi uydu görüntüsü değildir.** Yükseklik, eğim ve genel bitki örtüsünden hesaplanan bir çizimdir. Dağların yüksekliği haritada yatay ölçeğin beş katıdır.
- **Göl kıyıları** OpenStreetMap'teki hâlidir. Tuz Gölü'nün yazın kuruyan bölümü tuz renginde çizilir. Yükseklik verisi 2011-2015 tarihlidir, sonradan dolan barajların (Ilısu gibi) yüzeyi kıyı yüksekliğine göre düzleştirildi.
- Fay, kırık, sınır ve deprem dosyalarını üreten betikler henüz repoda değil.

## Anlatıcı sesi

Filmin ve deprem kartlarının anlatıcısı Google Gemini ile üretildi. Yeniden dağıtım koşulları net olmadığı için ses dosyaları (`public/narration.mp3` ve `public/narration/`) bu repoda yer almaz ve MIT lisansına dahil değildir.

## Yeni veri eklerken

Dosyayı bu tabloya ekle. `npm run check`, `public/data` altındaki her dosyanın burada geçtiğini doğrular.
