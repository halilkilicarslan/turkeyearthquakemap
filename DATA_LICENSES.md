# Veri lisansları

[MIT lisansı](LICENSE) yalnız bu repodaki **kodu** kapsar. Veriler aşağıdaki kaynaklardan gelir ve kendi lisanslarıyla dağıtılır. Bir veri dosyasını kullanırken o satırdaki koşula uyman gerekir.

Yollar, dosyaların repoya eklenince duracağı yerdir. Henüz hiçbiri eklenmedi.

| Dosya                                                      | İçerik                      | Kaynak                                                                                                                                      | Lisans                                 |
| ---------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `public/data/faults.json`                                  | Aktif faylar                | [GEM GAF-DB](https://github.com/GEMScienceTools/gem-global-active-faults), Styron ve Pagani 2020                                            | CC BY-SA 4.0                           |
| `public/data/ruptures.json`                                | Deprem kırıkları            | GEM fay çizgilerinden, yayımlanmış kırık uçlarına göre kesildi                                                                              | CC BY-SA 4.0                           |
| `public/data/provinces.json`, `public/data/districts.json` | İl ve ilçe sınırları        | © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıcıları, Overture Maps                                                       | ODbL 1.0                               |
| Aynı dosyalardaki yer ivmesi değerleri                     | 475 yıllık deprem tehlikesi | [ESHM20](https://hazard.efehr.org), Danciu ve diğ. 2021                                                                                     | CC BY 4.0                              |
| `public/data/earthquakes.csv`                              | 1990 sonrası depremler      | USGS ComCat, [turkiye-deprem-verisi](https://github.com/Ayberkrk/turkiye-deprem-verisi) derlemesinden                                       | Kamu malı (USGS)                       |
| `public/data/base/*`                                       | Genel arazi, renk ve maske  | NASA Visible Earth, NOAA ETOPO1, Natural Earth                                                                                              | Kamu malı                              |
| `public/data/terrain/*`                                    | 30 m yakın arazi            | Copernicus GLO-30. © DLR e.V. 2010-2014, © Airbus Defence and Space GmbH 2014-2018, COPERNICUS kapsamında AB ve ESA tarafından sağlanmıştır | Copernicus DEM lisansı, kaynak zorunlu |

## Anlatıcı sesi

Filmin anlatıcısı Google Gemini ile üretildi. Yeniden dağıtım koşulları net olmadığı için ses dosyası bu repoda yer almaz ve MIT lisansına dahil değildir.

## Yeni veri eklerken

Dosyayı bu tabloya ekle. `npm run check`, `public/data` altındaki her dosyanın burada geçtiğini doğrular.
