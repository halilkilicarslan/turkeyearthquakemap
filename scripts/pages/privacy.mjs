// The privacy page of each language, in Turkish it is also the notice that the law on personal data (KVKK) asks for.
//   /gizlilik/  Turkish
//   /privacy/   English
// It says what the live site really does. Look at the requests and cookies of the live site again before changing it:
// Cloudflare adds scripts by a setting in its dashboard, not in this repository.
import { PRIVACY_PATHS, layout, translate } from './layout.mjs';

/** Day of the last change of the text, in both languages. */
const UPDATED = '2026-12-30';

/** How to reach the controller. The mailbox is at Google, the text says so. */
const CONTACT = { text: 'info@turkiyedepremharitasi.com', href: 'mailto:info@turkiyedepremharitasi.com' };

const link = (text, href) => `<a href="${href}" rel="noopener">${text}</a>`;
const CLOUDFLARE_POLICY = 'https://www.cloudflare.com/privacypolicy/';
const EMSC = 'https://www.seismicportal.eu/';

export const privacyPath = (language) => PRIVACY_PATHS[language];

export function privacyPage(language) {
  const t = translate(language);
  const updated = new Date(UPDATED).toLocaleDateString(t('tr-TR', 'en-GB'), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  // What is processed, why, and who receives it.
  const processing = [
    [
      t('Sayfayı size ulaştırmak ve siteyi korumak', 'Delivering the page and protecting the site'),
      t(
        "IP adresi, tarayıcı bilgisi, istenen adres ve zamanı. Bağlantı kurulamazsa tarayıcınız Cloudflare'e bir hata bildirimi gönderebilir.",
        'IP address, details of the browser, the address requested and the time. If a connection fails, your browser may send a report of the error to Cloudflare.',
      ),
      'Cloudflare',
    ],
    [
      t('Ziyaretleri saymak ve sayfaların hızını ölçmek', 'Counting visits and measuring the speed of the pages'),
      t(
        'Açılan sayfa, sizi buraya getiren site, ülke, tarayıcı, işletim sistemi, cihaz türü ve yükleme süreleri. Sonuçlar toplu sayılardır.',
        'The page opened, the site that led you here, country, browser, operating system, type of device and loading times. The results are totals.',
      ),
      'Cloudflare Web Analytics',
    ],
    [
      t('Son depremleri göstermek', 'Showing the recent earthquakes'),
      t(
        "Yalnız “Son depremler” görünümünü açarsanız: tarayıcınız listeyi doğrudan EMSC'den ister, EMSC bu sırada IP adresinizi görür. Kaynak olarak SİSMAR'ı seçerseniz liste bu sitenin Cloudflare'deki sunucusundan gelir, SİSMAR IP adresinizi görmez.",
        'Only if you open the view “Recent earthquakes”: your browser asks EMSC for the list directly, and EMSC sees your IP address. If you choose SİSMAR as the source, the list comes from the server of this site at Cloudflare, and SİSMAR does not see your IP address.',
      ),
      link(t('EMSC, Avrupa-Akdeniz Sismoloji Merkezi', 'EMSC, Euro-Mediterranean Seismological Centre'), EMSC),
    ],
    [
      t('Mesajınıza cevap vermek', 'Answering your message'),
      t(
        'Yalnız siz yazarsanız: adresiniz ve mesajınızda yazdıklarınız.',
        'Only if you write: your address and what you say in the message.',
      ),
      t('Google (posta kutusu)', 'Google (mailbox)'),
    ],
  ];
  const rights = t(
    [
      'kişisel verinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi isteme',
      'işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme',
      'yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme',
      'eksik veya yanlış işlenmişse düzeltilmesini isteme',
      'kanundaki şartlarla silinmesini veya yok edilmesini isteme',
      'düzeltme ve silmenin, verinin aktarıldığı üçüncü kişilere bildirilmesini isteme',
      'yalnız otomatik sistemlerle yapılan analizden doğan aleyhinize bir sonuca itiraz etme',
      'kanuna aykırı işleme yüzünden zarara uğrarsanız zararın giderilmesini isteme',
    ],
    [
      'to learn whether your personal data is processed, and to ask for information about it',
      'to learn the purpose, and whether the data is used for it',
      'to know who receives the data, in Türkiye or abroad',
      'to have incomplete or wrong data corrected',
      'to have data erased under the conditions of the law',
      'to have the recipients told about a correction or erasure',
      'to object to a result against you that comes only from automated analysis',
      'to claim compensation for damage caused by unlawful processing',
    ],
  );
  return layout({
    language,
    paths: PRIVACY_PATHS,
    title: t('Gizlilik ve KVKK aydınlatma metni · Türkiye Deprem Haritası', 'Privacy · Türkiye Earthquake Map'),
    heading: t('Gizlilik ve KVKK aydınlatma metni', 'Privacy'),
    description: t(
      'Türkiye Deprem Haritası hangi verileri, neden ve kimin aracılığıyla işler. Sitede üyelik, form, reklam ve çerez yok.',
      'Which data Türkiye Earthquake Map processes, why and through whom. The site has no accounts, forms, advertising or cookies.',
    ),
    body: `<p class="when">${t('Son değişiklik', 'Last changed')}: <time datetime="${UPDATED}">${updated}</time></p>
<h2>${t('Kısaca', 'In short')}</h2>
<p>${t(
      'Bu sitede üyelik, form ve reklam yok. Site tarayıcınıza çerez veya başka bir kayıt bırakmaz. Haritada aradığınız yer cihazınızdan çıkmaz. Ziyaretler, kişileri tanımadan toplu olarak sayılır.',
      'This site has no accounts, forms or advertising. It leaves no cookies or other records in your browser. The place you search for on the map does not leave your device. Visits are counted as totals, without identifying people.',
    )}</p>
<h2>${t('Veri sorumlusu', 'Who is responsible')}</h2>
<p>${t(
      "Bu sitenin sahibi ve 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında veri sorumlusu Halil Kılıçarslan'dır. İletişim",
      'The owner of this site, and the controller of the data, is Halil Kılıçarslan in Türkiye. Contact',
    )}: ${link(CONTACT.text, CONTACT.href)}.</p>
<h2>${t('Hangi veriler, neden işlenir?', 'Which data, and why')}</h2>
<dl class="processing">${processing
      .map(
        ([purpose, data, recipient]) =>
          `<div><dt>${purpose}</dt><dd>${data}</dd><dd class="note">${t('Alıcı', 'Recipient')}: ${recipient}</dd></div>`,
      )
      .join('\n')}</dl>
<p>${t(
      'Veriler, siz sayfayı açtığınızda otomatik yolla, bize yazdığınızda e-postayla toplanır. Hukuki sebep, siteyi çalıştırmak, korumak, kullanımını toplu olarak görmek ve mesajları cevaplamak için duyulan meşru menfaattir (KVKK madde 5/2-f). Verileriniz satılmaz, reklam için kullanılmaz.',
      'The data is collected automatically when you open a page, and by e-mail when you write. The legal basis is the legitimate interest in running and protecting the site, in seeing totals of its use and in answering messages (Article 5/2-f of the Turkish law on personal data, KVKK, and Article 6(1)(f) GDPR). Your data is not sold and not used for advertising.',
    )}</p>
<h2>${t('Çerezler', 'Cookies')}</h2>
<p>${t(
      "Site çerez kullanmaz, bu yüzden onay penceresi de yoktur. Cloudflare'e göre ziyaret ölçümü de çerez veya tarayıcı kaydı kullanmaz. Tek istisna: Cloudflare bir saldırıdan şüphelenir ve doğrulama isterse, bunun sonucunu bir güvenlik çerezinde tutar.",
      'The site uses no cookies, which is why it does not ask for consent. According to Cloudflare, the measurement of visits uses no cookies or records in the browser either. The one exception: if Cloudflare suspects an attack and asks for a verification, it keeps the result in a security cookie.',
    )}</p>
<h2>${t('Yurt dışı ve saklama süresi', 'Other countries and storage')}</h2>
<p>${t(
      `Site, merkezi ABD'de olan Cloudflare'in dünyaya yayılmış sunucularından sunulur. EMSC'nin merkezi Fransa'dadır, yazdığınız e-posta ABD merkezli Google'ın sunucularında durur. Bu yüzden yukarıdaki veriler yurt dışında işlenebilir. Cloudflare'in verileri ne kadar sakladığını ${link('kendi gizlilik politikası', CLOUDFLARE_POLICY)} anlatır. Sitenin ziyaretçi verisi tutan bir veri tabanı yoktur.`,
      `The site is delivered from the servers of Cloudflare around the world, its head office is in the USA. EMSC is based in France. E-mail that you send is kept on the servers of Google, a company based in the USA. The data above can therefore be processed outside your country. How long Cloudflare keeps data is explained in ${link('its privacy policy', CLOUDFLARE_POLICY)}. The site has no database with data of visitors.`,
    )}</p>
<h2>${t('Haklarınız', 'Your rights')}</h2>
<p>${t("KVKK madde 11'e göre şu haklara sahipsiniz:", 'Article 11 of the KVKK gives you these rights:')}</p>
<ul class="rights">
${rights.map((right) => `<li>${right}</li>`).join('\n')}
</ul>
<p>${t(
      "Başvurunuzu yukarıdaki adrese yapabilirsiniz. En geç 30 gün içinde cevaplanır. Cevap yetersiz kalırsa Kişisel Verileri Koruma Kurulu'na şikâyette bulunabilirsiniz.",
      'Write to the address above, you get an answer within 30 days. If it does not satisfy you, you can complain to the Personal Data Protection Authority of Türkiye. In the EU and the UK you also have the rights of the GDPR, among them access, erasure and objection, and can complain to the authority of your country.',
    )}</p>
<h2>${t('Başka siteler', 'Other sites')}</h2>
<p>${t(
      'Kaynaklar, GitHub ve AFAD gibi bağlantılar başka sitelere gider. Orada o sitelerin kendi kuralları geçerlidir.',
      'Links to sources, GitHub or AFAD lead to other sites, which have their own rules.',
    )}</p>`,
  });
}
