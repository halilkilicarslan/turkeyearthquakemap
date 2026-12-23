# Veri lisansları

[MIT lisansı](LICENSE) yalnız bu repodaki **kodu** kapsar. Veriler aşağıdaki kaynaklardan gelir ve kendi lisanslarıyla dağıtılır. Bir veri dosyasını kullanırken o satırdaki koşula uyman gerekir.

| Dosya                                                              | İçerik                                       | Kaynak                                                                                                                                      | Lisans                                 |
| ------------------------------------------------------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `public/data/faults.json`                                          | Aktif faylar                                 | [GEM GAF-DB](https://github.com/GEMScienceTools/gem-global-active-faults), Styron ve Pagani 2020                                            | CC BY-SA 4.0                           |
| `public/data/ruptures.json`                                        | Deprem kırıkları                             | GEM fay çizgilerinden, yayımlanmış kırık uçlarına göre kesildi                                                                              | CC BY-SA 4.0                           |
| `public/data/provinces.json`, `public/data/districts.json`         | İl ve ilçe sınırları                         | © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıcıları, Overture Maps                                                       | ODbL 1.0                               |
| Aynı iki dosyadaki yer ivmesi değerleri, `data/eshm20_pga_475.csv` | 475 yıllık deprem tehlikesi                  | [ESHM20](https://doi.org/10.12686/a15), Danciu ve diğ. 2021, [EFEHR servisi](https://efehr-services.ethz.ch/hazard/api/docs)                | CC BY 4.0                              |
| `public/data/earthquakes.csv`                                      | 1990 sonrası depremler                       | USGS ComCat, [turkiye-deprem-verisi](https://github.com/Ayberkrk/turkiye-deprem-verisi) derlemesinden                                       | Kamu malı (USGS)                       |
| `public/data/base/height.png`                                      | Genel yükseklik                              | NASA Visible Earth, NOAA ETOPO1                                                                                                             | Kamu malı                              |
| `public/data/base/color.webp`                                      | Genel arazi rengi                            | Natural Earth ve NASA verisinden türetildi                                                                                                  | Kamu malı                              |
| `public/data/base/mask.png`                                        | Kırmızı kanal tehlike, yeşil kara, mavi ülke | Tehlike ESHM20, kara ve ülke Natural Earth                                                                                                  | Tehlike CC BY 4.0, kalanı kamu malı    |
| `public/data/terrain/*`                                            | 30 m yakın arazi                             | Copernicus GLO-30. © DLR e.V. 2010-2014, © Airbus Defence and Space GmbH 2014-2018, COPERNICUS kapsamında AB ve ESA tarafından sağlanmıştır | Copernicus DEM lisansı, kaynak zorunlu |

## Bilinen veri sınırları

- **Tehlike değerleri** EFEHR servisinden alınan ham ESHM20 ızgarasıdır (`data/eshm20_pga_475.csv`): kaya zemin (vs30 800 m/s), ortalama değer, yılda 0,002103 aşılma olasılığı. Izgara aralığı 0,1 derecedir, daha küçük ayrıntı ara değerdir. `hazard` alanı sınır içindeki ortalama, `highestHazard` en yüksek değerdir. Mühendislik hesabında kullanılamaz, resmî değer AFAD'ın Türkiye Deprem Tehlike Haritası'ndadır.
- **1939'un il dağılımı** 32.741 kişilik bir dökümdendir, resmî toplam 32.968'dir.
- **1942, 1943 ve 1944'te kaynaklar ayrışıyor.** 1942: AFAD 3.000, 25 Aralık 1942 tarihli arşiv belgesi 493. 1943: Meclis açıklaması 4.016, AFAD 2.824. 1944: AFAD 3.959, il dökümü 4.270.
- **1957 ve 1967** AFAD'ın can kayıplı depremler tablosunda yok, sayıları ikincil kaynaklardandır.
- Tehlike katmanı dışındaki verileri üreten betikler henüz repoda değil.

## Anlatıcı sesi

Filmin anlatıcısı Google Gemini ile üretildi. Yeniden dağıtım koşulları net olmadığı için ses dosyası bu repoda yer almaz ve MIT lisansına dahil değildir.

## Yeni veri eklerken

Dosyayı bu tabloya ekle. `npm run check`, `public/data` altındaki her dosyanın burada geçtiğini doğrular.
