import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { yakinKur } from './closeup.js';
import { dataUrl, preload, NARRATION_URL } from './assets.js';
import { sesKur } from './audio.js';
const $ = (i) => document.getElementById(i),
  az = matchMedia('(prefers-reduced-motion:reduce)').matches,
  tel = innerWidth < 760;
const kl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  tr = (n, k = 0) => n.toLocaleString('tr-TR', { minimumFractionDigits: k, maximumFractionDigits: k });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'),
  eas = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2),
  yum = (t) => t * t * (3 - 2 * t);

/* ölçü: 1 birim = 100 km */
const B = { w: 25.2, e: 45.2, s: 35.3, n: 42.6 },
  KX = 0.86512,
  KZ = 1.1132,
  YUK = 5e-5,
  DER = 0.02,
  VR = 3,
  VS = 3.5,
  NK = 12;
const X = (b) => (b - 35.2) * KX,
  Z = (e) => -(e - 38.95) * KZ,
  bo = (x) => x / KX + 35.2,
  en = (z) => 38.95 - z / KZ;

/* ---------- depremler ve kayıplar ---------- */
const TEK = 'İl dağılımı bulunamadı, ışıklar tek noktada.';
const D = [
  {
    k: '1939',
    ar: [39.42, 39.85, 0.8, 0.74, 0.2],
    y: 1939,
    ad: 'Erzincan',
    m: '7,9',
    bas: [39.5, 39.8],
    o: 'Aralık 1939',
    t: "Zincir burada başladı. Yaklaşık 360 km'lik kırık batıya ilerledi.",
    c: [37.6, 39.9, 6.4],
    k_: {
      o: 32968,
      y: 100000,
      b: [['Yıkılan bina', 116720]],
      i: [
        ['Erzincan', 39.49, 39.74, 15470],
        ['Sivas', 37.02, 39.75, 7583],
        ['Tokat', 36.55, 40.31, 6826],
        ['Giresun', 38.39, 40.91, 1439],
        ['Amasya', 35.83, 40.65, 660],
        ['Ordu', 37.88, 40.98, 463],
        ['Gümüşhane', 39.48, 40.46, 233],
      ],
      n: 'Yaralı sayısı kesin değil, AFAD "en az 100.000" diyor. İl dağılımı 32.741 kişilik bir dökümden.',
    },
  },
  {
    k: '1942',
    y: 1942,
    ad: 'Niksar ve Erbaa',
    kisa: 'Niksar',
    m: '7,0',
    bas: [37.2, 40.55],
    o: 'Aralık 1942',
    t: '1939 kırığının batı ucuna komşu kısa parça.',
    c: [36.8, 40.4, 3.9],
    k_: { o: 3000, y: 6300, b: [['Hasarlı bina', 32000]], i: [['Erbaa', 36.57, 40.67, 3000]], n: TEK },
  },
  {
    k: '1943',
    y: 1943,
    ad: 'Tosya ve Ladik',
    kisa: 'Ladik',
    m: '7,2',
    bas: [33.3, 40.95],
    o: 'Kasım 1943',
    t: 'Batı ucunda başladı, yaklaşık 280 km doğuya ilerledi.',
    c: [34.7, 40.6, 5.6],
    k_: {
      o: 4000,
      y: 5000,
      b: [['Hasarlı bina', 40000]],
      i: [['Ladik', 35.89, 40.91, 4000]],
      n: 'Can kaybı kaynaklarda 2.824 ile 5.000 arasında. ' + TEK,
    },
  },
  {
    k: '1944',
    y: 1944,
    ad: 'Bolu ve Gerede',
    kisa: 'Gerede',
    m: '7,2',
    bas: [33.1, 40.93],
    o: 'Şubat 1944',
    t: "Üç ay sonra kırık, 1943'ün başladığı yerden batıya geçti.",
    c: [31.9, 40.4, 4.7],
    k_: {
      o: 3959,
      y: 7000,
      b: [['Yıkılan ev', 20865]],
      i: [['Gerede', 32.2, 40.8, 3959]],
      n: 'Can kaybı kaynaklarda 2.381 ile 5.000 arasında. ' + TEK,
    },
  },
  {
    k: '1957',
    ar: [31.08, 40.62, 0.72, 1.02, -0.2],
    y: 1957,
    ad: 'Abant',
    m: '7,1',
    bas: [31.1, 40.57],
    o: 'Mayıs 1957',
    t: 'On üç yıllık sessizliğin ardından kısa bir parça.',
    c: [30.9, 40.3, 3.7],
    k_: { o: 52, y: 101, b: [['Hasarlı bina', 5200]], i: [['Abant', 31.1, 40.6, 52]], n: TEK },
  },
  {
    k: '1967',
    ar: [30.72, 40.63, 0.72, 1.02, 0.2],
    y: 1967,
    ad: 'Mudurnu Vadisi',
    kisa: 'Mudurnu',
    m: '7,1',
    bas: [30.7, 40.6],
    o: 'Temmuz 1967',
    t: "Zincir Sakarya'ya dayandı.",
    c: [30.5, 40.3, 3.7],
    k_: {
      o: 89,
      y: 0,
      b: [['Hasarlı bina', 7116]],
      i: [['Mudurnu', 30.8, 40.62, 89]],
      n: 'Bazı kaynaklarda 86. Yaralı sayısı bulunamadı. ' + TEK,
    },
  },
  {
    k: '1992',
    ar: [39.52, 39.84, 0.64, 0.74, 0.2],
    y: 1992,
    ad: 'Erzincan',
    m: '6,6',
    kor: 1,
    ust: 3,
    bas: [39.6, 39.71],
    o: '13 Mart 1992',
    ta: '1992-03-13',
    t: '1939 kırığının doğu ucu 53 yıl sonra yeniden kaydı. Belirgin bir yüzey kırığı görülmedi.',
    c: [39.4, 39.45, 3.6],
    k_: {
      o: 653,
      y: 3850,
      b: [
        ['Yıkık veya onarılamaz konut ve işyeri', 7007],
        ['Orta hasarlı', 9227],
        ['Az hasarlı', 15042],
      ],
      i: [['Erzincan', 39.49, 39.74, 653]],
      n: 'Can kaybı kaynaklarda 498 ile 677 arasında. ' + TEK,
    },
  },
  {
    k: '1999a',
    ar: [29.95, 40.71, 0.9, 1.0, 0.12],
    y: 1999,
    ad: 'İzmit',
    m: '7,6',
    bas: [29.86, 40.75],
    o: '17 Ağustos 1999',
    ta: '1999-08-17',
    t: "145 km'lik kırık iki yöne açıldı, batıda Hersek yakınında durdu.",
    c: [29.9, 40.3, 4.3],
    k_: {
      o: 17480,
      y: 23781,
      b: [
        ['Yıkık veya ağır hasarlı konut ve işyeri', 112735],
        ['Orta hasarlı', 124131],
        ['Az hasarlı', 128042],
      ],
      i: [
        ['Kocaeli', 29.93, 40.76, 9477],
        ['Sakarya', 30.4, 40.76, 3891],
        ['Yalova', 29.27, 40.64, 2504],
        ['İstanbul', 28.95, 41.01, 981],
        ['Bolu', 31.61, 40.74, 270],
        ['Bursa', 29.06, 40.2, 268],
        ['Eskişehir', 30.52, 39.78, 86],
      ],
      n: "Meclis raporunda can kaybı 18.373. Yaralı sayısı AFAD'ın; başka kaynaklar 48.901'e kadar veriyor.",
    },
  },
  {
    k: '1999b',
    ar: [31.2, 40.78, 0.72, 1.0, -0.2],
    y: 1999,
    ad: 'Düzce',
    m: '7,1',
    bas: [31.2, 40.76],
    o: '12 Kasım 1999',
    ta: '1999-11-12',
    t: 'Üç ay sonra, İzmit kırığının doğu ucunda yaklaşık 40 km.',
    c: [31, 40.4, 3.7],
    k_: {
      o: 845,
      y: 4948,
      b: [
        ['Yıkık veya ağır hasarlı konut', 12939],
        ['Yıkık veya ağır hasarlı işyeri', 2450],
      ],
      i: [['Düzce', 31.16, 40.84, 845]],
      n: 'Can kaybı kaynaklarda 710 ile 894 arasında. ' + TEK,
    },
  },
  {
    k: '2011',
    ar: [43.4, 38.72, 1.0, 0.92, 0.12],
    y: 2011,
    ad: 'Van',
    m: '7,1',
    kor: 1,
    ust: 9,
    alt: 25,
    dal: 0.93,
    bas: [43.5, 38.7],
    o: '23 Ekim 2011',
    ta: '2011-10-23',
    t: "Ters fay: kuzey blok güneye doğru yukarı bindi. Asıl kayma 8 km'den derinde kaldı, yüzeye çıkmadı.",
    c: [43.2, 38.6, 2.7],
    k_: {
      o: 604,
      y: 4152,
      b: [
        ['Çöken bina', 2262],
        ['Oturulamaz durumda bina', 6017],
        ['Hasarlı, oturulabilir bina', 5215],
      ],
      i: [['Erciş', 43.36, 39.03, 604]],
      n: "En çok can kaybı Erciş'te. İlçe sayıları kaynaklarda çeliştiği için bütün ışıklar orada. 9 Kasım'daki ikinci depremde 40 kişi daha hayatını kaybetti.",
    },
  },
  {
    k: '2020a',
    ar: [39.0, 38.36, 0.85, 0.95, 0.2],
    y: 2020,
    ad: 'Elazığ, Sivrice',
    kisa: 'Elazığ',
    m: '6,8',
    kor: 1,
    ust: 4,
    bas: [39.06, 38.36],
    o: '24 Ocak 2020',
    ta: '2020-01-24',
    t: "Doğu Anadolu Fayı'nda yaklaşık 40 km. Sürekli bir yüzey kırığı görülmedi. Üç yıl sonra aynı fayın güneybatısı kırılacaktı.",
    c: [38.7, 38.05, 3.8],
    k_: {
      o: 41,
      y: 1631,
      b: [
        ['Yıkılan bina', 633],
        ['Ağır hasarlı veya acil yıkılacak', 11312],
        ['Orta hasarlı', 2161],
      ],
      i: [
        ['Elazığ', 39.22, 38.67, 37],
        ['Malatya', 38.32, 38.35, 4],
      ],
      n: 'Bina sayıları Elazığ ve Malatya tespitlerinin toplamı.',
    },
  },
  {
    k: '2020b',
    ar: [26.95, 38.05, 1.2, 0.88, 0.12],
    y: 2020,
    ad: 'İzmir, Sisam açıkları',
    kisa: 'İzmir',
    m: '6,6',
    kor: 1,
    ist: 'İzmir',
    ust: 1,
    alt: 15,
    dal: 1.15,
    bas: [26.79, 37.86],
    o: '30 Ekim 2020',
    ta: '2020-10-30',
    t: "Normal fay, Sisam'ın kuzeyinde denizin altında. En ağır yıkım kırığın üstünde değil, 70 km uzaktaki Bayraklı'da oldu.",
    c: [26.75, 37.95, 3.8],
    k_: {
      o: 117,
      y: 1034,
      b: [
        ['Ağır hasarlı bina', 679],
        ['Orta hasarlı bina', 789],
      ],
      i: [['Bayraklı', 27.17, 38.46, 117]],
      n: "Sayılar Türkiye için. Sisam'da iki kişi daha hayatını kaybetti. AFAD büyüklüğü 6,6 açıkladı.",
    },
  },
  {
    k: '2023a',
    ar: [36.95, 37.32, 1.2, 0.95, 0.2],
    y: 2023,
    ad: 'Pazarcık',
    m: '7,7',
    bas: [36.99, 37.445],
    o: '6 Şubat 2023, 04.17',
    sonra: 1,
    t: "Doğu Anadolu Fayı. Kırık küçük bir yan fayda başladı, ana faya geçti ve iki yöne 300 km'den uzun yayıldı.",
    c: [36.7, 36.9, 5.6],
  },
  {
    k: '2023b',
    ar: [36.62, 37.05, 1.5, 0.85, 0.12],
    y: 2023,
    ad: 'Pazarcık ve Elbistan',
    m: '7,7 ve 7,6',
    bas: [37.196, 38],
    o: '6 Şubat 2023',
    ta: '2023-02-06',
    es: 1,
    t: 'Dokuz saat sonra kuzeydeki Çardak fayı da kırıldı.',
    c: [36.7, 37.1, 5.8],
    k_: {
      o: 53537,
      y: 107213,
      b: [
        ['Yıkılan bina', 38901],
        ['Ağır hasarlı bina', 200250],
      ],
      i: [
        ['Hatay', 36.2, 36.25, 21910],
        ['Kahramanmaraş', 36.93, 37.58, 12622],
        ['Adıyaman', 38.28, 37.76, 8387],
        ['Gaziantep', 37.2, 37.06, 3897],
        ['Malatya', 38.32, 38.35, 1393],
        ['Osmaniye', 36.25, 37.07, 993],
        ['Adana', 35.33, 36.99, 454],
        ['Diyarbakır', 40.22, 37.91, 414],
      ],
      n: "İki depremin Türkiye toplamı. Suriye'de 8.476 kişi daha hayatını kaybetti. İl sayıları daha eski bir sayımdan.",
    },
  },
];
/* fayın üstü: ölçülmüş en büyük kayma (m), odağa uzaklık (km), yön: 1 sağ yanal, -1 sol yanal */
const YK = {
  1939: { D: 7.5, d: 60, yon: 1 },
  1944: { D: 3.5, d: 50, yon: 1 },
  '1999a': { D: 5, d: 42, yon: 1 },
  '2023a': { D: 7.5, d: 35, yon: -1 },
  '2023b': { D: 8.7, d: 24, yon: -1 },
};
const YAD = { 1939: '1939', 1944: '1944', '1999a': 'İzmit', '2023a': 'Pazarcık', '2023b': 'Elbistan' };
for (const d of D) d.mw = +(d.es ? '7.6' : d.m.replace(',', '.'));
const TOP = D.reduce((a, d) => a + (d.k_?.o || 0), 0);
const SEHIR = [
  ['İstanbul', 28.95, 41.01],
  ['Ankara', 32.85, 39.92],
  ['İzmir', 27.14, 38.41],
  ['Erzincan', 39.49, 39.74],
  ['Kahramanmaraş', 36.93, 37.58],
  ['Bursa', 29.06, 40.2],
  ['Antalya', 30.7, 36.91],
  ['Adana', 35.33, 36.99],
  ['Bolu', 31.61, 40.74],
  ['Konya', 32.48, 37.87],
  ['Gaziantep', 37.38, 37.06],
  ['Samsun', 36.34, 41.28],
  ['Kayseri', 35.49, 38.73],
  ['Trabzon', 39.73, 41.01],
  ['Erzurum', 41.28, 39.91],
  ['Van', 43.38, 38.49],
  ['Malatya', 38.32, 38.35],
  ['Diyarbakır', 40.22, 37.91],
  ['Sivas', 37.02, 39.75],
  ['Tokat', 36.55, 40.31],
  ['İzmit', 29.93, 40.76],
  ['Antakya', 36.16, 36.21],
  ['Düzce', 31.16, 40.84],
  ['Bingöl', 40.49, 38.88],
  ['Kastamonu', 33.78, 41.38],
  ['Eskişehir', 30.52, 39.78],
  ['Tekirdağ', 27.51, 40.98],
  ['Denizli', 29.09, 37.77],
  ['Çanakkale', 26.41, 40.16],
  ['Balıkesir', 27.89, 39.65],
  ['Şanlıurfa', 38.79, 37.17],
  ['Muğla', 28.37, 37.22],
  ['Kars', 43.09, 40.6],
  ['Elazığ', 39.22, 38.67],
  ['Amasya', 35.83, 40.65],
  ['Mersin', 34.64, 36.81],
];

/* ---------- yükleme ---------- */
const BOY = 3.1e6;
let inen = 0;
async function al(u, tip, say = 1) {
  const r = await (preload[u] || fetch(dataUrl(u)));
  if (!r.ok) throw new Error(u);
  const o = r.body.getReader(),
    p = [];
  for (;;) {
    const { done, value } = await o.read();
    if (done) break;
    p.push(value);
    if (say && $('yuk')) {
      inen += value.length;
      $('yuk').textContent = `Harita yükleniyor, ${tr(inen / 1e6, 1)} / ${tr(BOY / 1e6, 1)} MB`;
    }
  }
  const b = new Blob(p, { type: tip });
  return tip[0] === 'i' ? createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) : b.text();
}
async function basla(kayit) {
  const [yk, rk, mk, kr, fy, dp, ils] = await Promise.all([
    al('base/height.png', 'image/png'),
    al('base/color.webp', 'image/webp'),
    al('base/mask.png', 'image/png'),
    al('ruptures.json', 'text/plain'),
    al('faults.json', 'text/plain'),
    al('earthquakes.csv', 'text/plain'),
    al('provinces.json', 'text/plain'),
  ]);
  const kirik = Object.fromEntries(JSON.parse(kr).map((o) => [o.k, o.p])),
    fay = JSON.parse(fy),
    IL = JSON.parse(ils);
  let ILCE = [];
  const ilceSoz = al('districts.json', 'text/plain', 0)
    .then((t) => {
      ILCE = JSON.parse(t);
    })
    .catch(() => {});
  const HW = yk.width,
    HH = yk.height,
    cv = new OffscreenCanvas(HW, HH),
    cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(yk, 0, 0);
  const px = cx.getImageData(0, 0, HW, HH).data,
    H = new Float32Array(HW * HH);
  for (let i = 0; i < H.length; i++) H[i] = px[i * 4] * 256 + px[i * 4 + 1] - 5000;
  const yuk = (b, e) => {
    const u = kl(((b - B.w) / 20) * (HW - 1), 0, HW - 1.01),
      v = kl(((B.n - e) / 7.3) * (HH - 1), 0, HH - 1.01),
      i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      q = j * HW + i;
    return (H[q] * (1 - f) + H[q + 1] * f) * (1 - g) + (H[q + HW] * (1 - f) + H[q + HW + 1] * f) * g;
  };
  /* 30 m'lik gerçek arazi: istenince yüklenir, haritanın içine oturur */
  const YAMA = [
    ['marmara', 'kb', 28, 29, 40.4, 41.6, '1011'],
    ['bosphorus', 'kb', 29, 30, 41, 41.6, '0101'],
    ['izmit', 'kb', 29, 31.7, 40.4, 41, '0110'],
    ['maras', 'maras', 36, 38, 37, 38, '1101'],
    ['hatay', 'maras', 35.7, 37, 36, 37, '1110'],
    ['erzincan', 'erzincan', 38.9, 40.6, 39.605, 40.1, '1111'],
    ['elazig', 'elazig', 38.1, 39.9, 38, 38.9, '1111'],
    ['van', 'van', 43, 44, 38.2, 39.3, '1111'],
    ['izmir', 'izmir', 26.2, 27.9, 37.5, 38.7, '1111'],
  ].map(([k, g, a, b, c, d, i]) => ({
    k,
    g,
    b: [a, b, c, d],
    i: [...i].map(Number),
    n: [Math.round((b - a) * 400), Math.round((d - c) * 400)],
  }));
  const yamaBul = (b, e) => YAMA.find((q) => b >= q.b[0] && b <= q.b[1] && e >= q.b[2] && e <= q.b[3]);
  const yamaH = (q, b, e) => {
    const [w, h] = q.n,
      u = kl(((b - q.b[0]) / (q.b[1] - q.b[0])) * w, 0, w - 0.01),
      v = kl(((q.b[3] - e) / (q.b[3] - q.b[2])) * h, 0, h - 0.01),
      i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      o = j * (w + 1) + i,
      H = q.H;
    return (H[o] * (1 - f) + H[o + 1] * f) * (1 - g) + (H[o + w + 1] * (1 - f) + H[o + w + 2] * f) * g;
  };
  const Y = (b, e) => {
    const q = yamaBul(b, e);
    return q?.H ? Math.max(yamaH(q, b, e), -100) * YUK : Math.max(yuk(b, e), -300) * YUK;
  };

  /* ---------- sahne ---------- */
  const cz = new THREE.WebGLRenderer({ canvas: $('sahne'), antialias: true, powerPreference: 'high-performance' });
  cz.setPixelRatio(Math.min(devicePixelRatio, tel ? 1.75 : 2));
  cz.outputColorSpace = THREE.LinearSRGBColorSpace;
  cz.setClearColor(0, 1);
  const sh = new THREE.Scene(),
    kam = new THREE.PerspectiveCamera(34, 1, 0.05, 90),
    kon = new MapControls(kam, cz.domElement);
  Object.assign(kon, {
    enableDamping: true,
    dampingFactor: 0.08,
    minDistance: 1.1,
    maxDistance: 44,
    zoomToCursor: true,
  });
  const ort = {
    uT: { value: -1 },
    uN: { value: 0 },
    uS: { value: Array.from({ length: NK }, () => new THREE.Vector3()) },
    uG: { value: 0 },
    uU: { value: 0 },
    uW: { value: 0.03 },
    uYil: { value: 9999 },
    uZ: { value: 0 },
    uHaz: { value: 0 },
    uYak: { value: 0 },
    uB: { value: 600 },
    uAc: { value: 0 },
    uBy: { value: 1 },
    uDel: { value: Array.from({ length: 8 }, () => new THREE.Vector4(9, 9, 9, 9)) },
  };
  const F = (a, k) => new THREE.Float32BufferAttribute(a, k);
  const DALGA = `uniform float uT,uG;uniform int uN;uniform vec3 uS[${NK}];
float dalga(vec2 p){ if(uT<0.||uG<=0.) return 0.; float s=0.;
 for(int i=0;i<${NK};i++){ if(i>=uN) break; float d=length(p-uS[i].xy)*100., t=uT-uS[i].z;
  float a=(t-d/3.5)/5., b=(t-d/6.)/4.; float z=1./sqrt(1.+d/80.);
  s+=z*(exp(-a*a)*sin(a*3.6+1.2)+.3*exp(-b*b)*sin(b*4.)); }
 return s*uG/sqrt(float(max(uN,1))); }`;
  const dok = (b) => {
    const t = new THREE.Texture(b);
    t.flipY = false;
    t.anisotropy = 8;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.needsUpdate = true;
    return t;
  };
  const sx = tel ? 520 : 900,
    sz = tel ? 190 : 329,
    ag = new THREE.PlaneGeometry(1, 1, sx, sz),
    ap = ag.attributes.position,
    au = ag.attributes.uv;
  for (let i = 0; i < ap.count; i++) {
    const u = au.getX(i),
      v = 1 - au.getY(i),
      b = B.w + u * 20,
      e = B.n - v * 7.3,
      h = yuk(b, e);
    ap.setXYZ(i, X(b), h < 0 ? Math.max(h, -2600) * YUK * 0.35 : h * YUK, Z(e));
    au.setXY(i, u, v);
  }
  ag.computeBoundingSphere();
  const am = new THREE.ShaderMaterial({
    uniforms: { ...ort, uD: { value: dok(rk) }, uM: { value: dok(mk) } },
    transparent: true,
    side: THREE.DoubleSide,
    vertexShader: `${DALGA}uniform float uBy; varying vec2 vU,vP;varying float vH,vW,vD;
 void main(){vU=uv;vec3 p=position;vP=p.xz;vH=p.y/${YUK};vW=dalga(p.xz);p.y+=vW*.05*uBy;vec4 q=modelViewMatrix*vec4(p,1.);vD=-q.z;gl_Position=projectionMatrix*q;}`,
    fragmentShader: `${tel ? '' : DALGA}uniform sampler2D uD,uM;uniform float uU,uHaz,uYak,uAc,uW;\n #ifdef YAMA\n uniform vec4 uKut;\n #else\n uniform vec4 uDel[8];\n #endif\n varying vec2 vU,vP;varying float vH,vW,vD;
 float ciz(float h,float a){float f=abs(fract(h/a-.5)-.5)/fwidth(h/a);return 1.-min(f,1.);}
 float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float gr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
 void main(){float w=${tel ? 'vW' : 'dalga(vP)'};
  #ifdef YAMA
  vec3 k=texture2D(uD,(vU-uKut.xy)*uKut.zw).rgb,m=texture2D(uM,vU).rgb;float kara=smoothstep(1.,6.,vH)*(1.-smoothstep(.07,.14,k.b-k.r)),tk=1.-smoothstep(.35,.65,m.g-m.b);k=mix(k,vec3(dot(k,vec3(.3,.5,.2)))*vec3(.27,.29,.36)+vec3(.035,.038,.05),(1.-tk)*kara);
  #else
  for(int i=0;i<8;i++)if(vU.x>uDel[i].x&&vU.x<uDel[i].z&&vU.y>uDel[i].y&&vU.y<uDel[i].w)discard;
  vec3 k=texture2D(uD,vU).rgb,m=texture2D(uM,vU).rgb;float kara=smoothstep(.42,.58,m.g),tk=smoothstep(.4,.6,m.b);
  #endif

  
  #ifdef YAMA
  {vec2 q=vP*620.;float n=gr(q)*.5+gr(q*2.3+7.)*.3+gr(q*5.1+19.)*.2;k*=mix(1.,.86+n*.28,smoothstep(.006,.0012,fwidth(vP.x))*kara);}
  #else
  if(uYak>.01){vec2 q=vU*vec2(3100.,1130.);float n=gr(q)*.45+gr(q*2.17+7.)*.33+gr(q*4.7+19.)*.22;k*=mix(1.,.68+n*.66,uYak*kara);}
  #endif

  float l=dot(k,vec3(.3,.5,.2)),a=smoothstep(.40,.84,m.r);
  vec3 kir=mix(vec3(.92,.36,.17),vec3(.66,.035,.03),smoothstep(.35,.95,a))*(.10+l*1.9);
  k=mix(k,kir,a*.88*uHaz*tk*kara);
  k*=mix(.0,1.,uAc);
  ${tel ? '' : 'vec2 gd=vec2(dFdx(w),dFdy(w))/max(fwidth(vP.x)+fwidth(vP.y),1e-5);k*=1.+clamp((gd.x*.8-gd.y)*.055,-.5,.7);'}
  k=k*(1.-clamp(-w*.34,0.,.45))+max(w,0.)*vec3(1.,.44,.14)*(.24+l*1.25)*.72;
  k=mix(k,vec3(.02,.045,.065)*uAc,smoothstep(uW*95.,uW*250.,vD)*.55);
  vec2 q=min(vU,1.-vU);float ken=smoothstep(.0,.07,q.x)*smoothstep(.0,.11,q.y);
  float kon=ciz(vH,250.)*kara*(.2+.8*tk),kiyi=1.-smoothstep(0.,1.5,abs(m.g-.5)/fwidth(m.g)),sn=1.-smoothstep(0.,1.4,abs(m.b-.5)/max(fwidth(m.b),1e-4));
  float ga=clamp(kon*.26+kiyi*.5+sn*.5+.13*kara*tk+abs(w)*.6,0.,1.);
  vec3 ge=vec3(.95,.80,.68)*(kon*.30+kiyi*.5+sn*.55)+k*.22*kara*tk+max(w,0.)*vec3(1.,.42,.2)*.9;
  float u=smoothstep(0.,.75,uU);
  gl_FragColor=vec4(mix(k*ken,ge/max(ga,.05),u),mix(1.,ga*ken,u));}`,
  });
  const arazi = new THREE.Mesh(ag, am);
  arazi.renderOrder = 1;
  sh.add(arazi);
  const oturt = (g, ofs, kutu) => {
    const p = g.attributes.position;
    let v = 0;
    for (let i = 0; i < p.count; i++) {
      const b = bo(p.getX(i)),
        e = en(p.getZ(i));
      if (
        kutu.some((q) => b >= q.b[0] && b <= q.b[1] && e >= q.b[2] && e <= q.b[3]) &&
        (!g.userData.perde || i % 2 === 0)
      ) {
        p.setY(i, Y(b, e) + ofs);
        v = 1;
      }
    }
    if (v) p.needsUpdate = true;
  };
  const otur = [],
    GRP = {},
    grSira = [];
  function yamaKur(q, hb, rb) {
    const [w, h] = q.n,
      c = new OffscreenCanvas(w + 1, h + 1),
      x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(hb, 0, 0);
    const d = x.getImageData(0, 0, w + 1, h + 1).data,
      H = new Float32Array((w + 1) * (h + 1));
    for (let i = 0; i < H.length; i++) H[i] = (d[i * 4] * 65536 + d[i * 4 + 1] * 256 + d[i * 4 + 2]) / 8 - 5000;
    q.H = H;
    const ad = tel ? 2 : 1,
      g = new THREE.PlaneGeometry(1, 1, w / ad, h / ad),
      p = g.attributes.position,
      t = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const b = q.b[0] + t.getX(i) * (q.b[1] - q.b[0]),
        e = q.b[2] + t.getY(i) * (q.b[3] - q.b[2]);
      p.setXYZ(i, X(b), yamaH(q, b, e) * YUK + 0.0003, Z(e));
      t.setXY(i, (b - B.w) / 20, (B.n - e) / 7.3);
    }
    g.computeBoundingSphere();
    g.boundingSphere.radius += 0.2;
    const m = am.clone();
    m.defines = { YAMA: 1 };
    m.uniforms = {
      ...am.uniforms,
      uD: { value: dok(rb) },
      uKut: {
        value: new THREE.Vector4(
          (q.b[0] - B.w) / 20,
          (B.n - q.b[3]) / 7.3,
          20 / (q.b[1] - q.b[0]),
          7.3 / (q.b[3] - q.b[2]),
        ),
      },
    };
    q.a = new THREE.Mesh(g, m);
    q.a.renderOrder = 1;
    q.m = m;
    sh.add(q.a);
  }
  function yamaYaz(l) {
    let n = 0;
    for (const v of ort.uDel.value) v.set(9, 9, 9, 9);
    for (const q of YAMA)
      if (q.H) {
        const [a, b, c, d] = q.i;
        ort.uDel.value[n++].set(
          (q.b[0] + a * 0.008 - B.w) / 20,
          (B.n - q.b[3] + d * 0.006) / 7.3,
          (q.b[1] - b * 0.008 - B.w) / 20,
          (B.n - q.b[2] - c * 0.006) / 7.3,
        );
      }
    for (const [g, o] of otur) oturt(g, o, l);
    for (const e of [...LB, ...FA, ...IC])
      if (e.v) {
        const b = bo(e.v.x),
          n = en(e.v.z);
        if (l.includes(yamaBul(b, n))) e.v.y = Y(b, n) + 0.004;
      }
    icA = null;
  }
  /* bir bölgenin bitişik parçaları birlikte yüklenir; bellekte telefonda bir, bilgisayarda üç bölge kalır */
  function yamaAc(q) {
    const k = q.g,
      l = YAMA.filter((o) => o.g === k),
      i = grSira.indexOf(k);
    if (i >= 0) {
      grSira.splice(i, 1);
      grSira.push(k);
    }
    if (GRP[k]) return GRP[k];
    return (GRP[k] = (async () => {
      const v = await Promise.all(
        l.map(async (o) => {
          let [h, r] = await Promise.all([
            al(`terrain/${o.k}_height.png`, 'image/png', 0),
            al(`terrain/${o.k}_color.webp`, 'image/webp', 0),
          ]);
          if (tel) {
            const y = await createImageBitmap(r, {
              resizeWidth: r.width >> 1,
              resizeHeight: r.height >> 1,
              resizeQuality: 'high',
            });
            r.close();
            r = y;
          }
          return [o, h, r];
        }),
      );
      while (grSira.length >= (tel ? 1 : 3)) {
        const e = grSira.shift(),
          el = YAMA.filter((o) => o.g === e);
        for (const o of el) {
          sh.remove(o.a);
          o.a.geometry.dispose();
          const b = o.m.uniforms.uD.value;
          b.image.close?.();
          b.dispose();
          o.m.dispose();
          o.H = o.m = o.a = null;
        }
        GRP[e] = null;
        yamaYaz(el);
      }
      for (const o of v) yamaKur(...o);
      grSira.push(k);
      yamaYaz(l);
      return q;
    })().catch((e) => {
      GRP[k] = null;
      throw e;
    }));
  }

  /* faylar: kalınlık kayma hızından, oklar kayma yönünden gelir */
  const FN = [],
    GUR = `float hs1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gu(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs1(i),hs1(i+vec2(1,0)),f.x),mix(hs1(i+vec2(0,1)),hs1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return gu(p)*.55+gu(p*2.3+5.)*.3+gu(p*5.1+11.)*.15;}`;
  const fayU = { ...ort, uF: { value: -1 }, uKis: { value: 1 } };
  {
    const V = [],
      Nn = [],
      A = [],
      K = [],
      I = [],
      TUR = { 'sağ yanal': 1, 'sol yanal': -1, normal: 2, ters: 3 };
    let n = 0;
    fay.forEach((f, id) => {
      const p = sik(f.p),
        L = [0];
      for (let i = 1; i < p.length; i++) L.push(L[i - 1] + km(p[i - 1], p[i]));
      f.uz = L.at(-1);
      const t = TUR[f.t] || 0,
        s0 = (id * 37) % 200;
      p.forEach((a, i) => {
        const q = p[Math.max(0, i - 3)],
          w = p[Math.min(p.length - 1, i + 3)],
          dx = (w[0] - q[0]) * KX,
          dz = -(w[1] - q[1]) * KZ,
          l = Math.hypot(dx, dz) || 1;
        if (i % 2 === 0) FN.push([a[0], a[1], id]);
        for (const y of [-1, 1]) {
          V.push(X(a[0]), Y(...a) + 0.014, Z(a[1]));
          Nn.push(-dz / l, dx / l);
          A.push(L[i] + s0, f.v || 0.4, t, id);
          K.push(y, Math.min(L[i], L.at(-1) - L[i]));
        }
        if (i) I.push(n + 2 * i - 2, n + 2 * i - 1, n + 2 * i, n + 2 * i - 1, n + 2 * i + 1, n + 2 * i);
      });
      n += p.length * 2;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', F(V, 3));
    g.setAttribute('aN', F(Nn, 2));
    g.setAttribute('aA', F(A, 4));
    g.setAttribute('aK', F(K, 2));
    g.setIndex(I);
    otur.push([g, 0.0016]);
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: fayU,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: `attribute vec2 aN,aK;attribute vec4 aA;uniform float uW,uF;varying vec4 vA;varying vec2 vK;varying float vG;void main(){vA=aA;vK=aK;vG=.32+.68*sqrt(clamp(aA.y/22.,0.,1.));vec3 p=position;p.xz+=aN*aK.x*uW*2.6*(.55+.45*vG);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader: `uniform float uW,uU,uZ,uAc,uYak,uF,uKis;varying vec4 vA;varying vec2 vK;varying float vG;${GUR}
  void main(){float w=uW*100.,s=vA.x/w,y=vK.x,b=abs(y),uc=smoothstep(0.,w*1.6,vK.y),sec=step(abs(vA.w-uF),.5);
   float yy=y+(fb(vec2(s*1.1,vA.w))-.5)*.20,c0=abs(yy),kal=(.012+.088*vG*vG)*(.55+.9*fb(vec2(s*2.7,vA.w+3.)))*(.35+.65*uc);
   float c=1.-smoothstep(kal,kal+.055,c0),h=exp(-c0*c0*40.)*(.04+.36*vG*vG);
   float f=fract((vA.x-uZ*(5.+vA.y*1.8))/(w*26.)),n=smoothstep(.72,1.,f)*(.3+.7*vG);
   vec3 k=mix(vec3(.82,.33,.13),vec3(1.,.50,.18),vG);k=mix(k,vec3(.70,.93,1.),sec);
   vec3 r=k*c*(.62+n*.9+sec*.6)+vec3(1.,.27,.07)*h*(.55+n)+vec3(.62,.89,.96)*sec*h*1.4;float a=clamp(c*.80+h*.5,0.,1.);
   /* oklar: yanal atımda iki yaka ters yöne, normal fayda dışa, ters fayda içe */
   float gor=clamp(smoothstep(.10,.34,uYak)*step(.25,vA.y)+smoothstep(12.,17.,vA.y)*.85,0.,1.)*smoothstep(0.,w*3.,vK.y),ok=0.;
   if(gor>.01&&vA.z!=0.){float P=8.5,yn=vA.z<1.5?-sign(y)*vA.z:0.,u,v;
    if(yn!=0.){float q=s-yn*uZ*.38;u=(fract(q/P)-.5)*P*yn;v=(b-.60)*3.;}
    else{float q=s;v=(fract(q/P)-.5)*P*.8;float d=vA.z<2.5?1.:-1.;u=((b-.60)*4.6-d*(fract(uZ*.35)-.5)*.5)*d;}
    float go=smoothstep(-1.30,-1.18,u)*(1.-smoothstep(.10,.20,u))*(1.-smoothstep(.07,.15,abs(v))),ba=smoothstep(.0,.1,u)*(1.-smoothstep(-.06,.06,abs(v)-(1.05-u)*.46));ok=max(go,ba)*gor;}
   r+=vec3(1.,.86,.66)*ok*.95;a=max(a,ok*.95);float al=uAc*mix(1.,.8,uU)*uKis*mix(mix(.34,1.,smoothstep(.45,.85,vG)),mix(.72,1.,vG),smoothstep(0.,.4,uYak));al=max(al,sec*uAc);gl_FragColor=vec4(r*al,a*al);}`,
      }),
    );
    m.renderOrder = 3;
    m.frustumCulled = false;
    sh.add(m);
  }

  function km(a, b) {
    return Math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KZ) * 100;
  }
  function sik(p) {
    const o = [p[0]];
    for (let i = 1; i < p.length; i++) {
      const n = Math.max(1, Math.ceil(km(p[i - 1], p[i]) / 2));
      for (let j = 1; j <= n; j++)
        o.push([p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * j) / n, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * j) / n]);
    }
    return o;
  }
  function yakin(p, c) {
    let q = 0,
      m = 1e9;
    p.forEach((a, i) => {
      const d = km(a, c);
      if (d < m) {
        m = d;
        q = i;
      }
    });
    return [q, m];
  }
  const SER_V = `attribute vec2 aN;attribute float aS,aY;uniform float uW;varying float vS,vY;void main(){vS=aS;vY=aY;vec3 p=position;p.xz+=aN*aY*uW;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
  const SER_F = `uniform float uE,uOf,uSec,uU,uZ,uW,uKor;varying float vS,vY;${GUR}void main(){float yas=uE-uOf-abs(vS)/${VR}.;if(yas<0.)discard;
 float w=uW*100.,s=vS/w,sc=exp(-yas/10.),yy=vY+(fb(vec2(s*1.3,3.))-.5)*.34+(gu(vec2(s*6.5,9.))-.5)*.09,y=abs(yy);
 if(uKor>.5){float yk=abs(vY),f=abs(fract(s/2.3)-.5),t=(1.-smoothstep(.28,.36,f))*(1.-smoothstep(.30,.38,yk)),n=.8+.2*sin(s*1.6-uZ*1.5),h=exp(-yk*yk*5.)*(.26+.75*sc);
  vec3 c=mix(vec3(1.,.74,.42),vec3(1.,.95,.78),clamp(sc*1.2,0.,1.))*t*n*(1.+sc*.4)+vec3(1.,.27,.07)*h;float g=mix(.6,1.,uSec);gl_FragColor=vec4(c*g,clamp(t+h*.45,0.,1.)*g);return;}
 float en=(.075+.17*fb(vec2(s*1.9,21.)))*(1.+1.5*sc),ic=1.-smoothstep(en*.45,en*.75,y),ke=1.-smoothstep(en,en+.07,y);
 float ak=.72+.28*sin(s*2.6-uZ*1.7+fb(vec2(s*.8,uZ*.25))*6.),g=mix(.60,1.,uSec);
 /* ana çatlaktan ayrılan ince kollar */
 float kol=fract(s*.62+yy*1.15+fb(vec2(s*.5,40.))*.9),kl_=(1.-smoothstep(.0,.055*(1.-y*.8),abs(kol-.5)))*smoothstep(.86,.18,y)*step(.42,gu(vec2(floor(s*.62+yy*1.15+fb(vec2(s*.5,40.))*.9),7.)))*smoothstep(0.,7.,yas);
 float ha=exp(-y*y*7.)*(.20+.9*sc)+exp(-y*y*2.2)*.28*sc;
 vec3 koy=mix(vec3(.10,.018,.006),vec3(1.,.90,.66),clamp(sc*1.3-.1,0.,1.)),kor=mix(vec3(1.,.42,.10),vec3(1.,.86,.52),clamp(sc*1.2,0.,1.))*(ak+sc*.5);
 vec3 r=mix(kor*ke,koy,ic*.85)+vec3(1.,.36,.09)*kl_*(.55+.8*sc)*ak*(1.-ke)+vec3(1.,.24,.05)*ha*ak;
 gl_FragColor=vec4(r*g,clamp(max(ke,kl_*.75)+ha*.45,0.,1.)*g);}`;
  const PER_V = `attribute float aS,aY;varying float vS,vY;void main(){vS=aS;vY=aY;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const PER_F = `uniform float uE,uOf,uSec,uU,uZ;uniform vec2 uDer;varying float vS,vY;${GUR}float iz(float v,float a){float f=abs(fract(v/a-.5)-.5)/fwidth(v/a);return 1.-min(f,1.);}
 void main(){float r0=length(vec2(vS,(vY-mix(uDer.x,uDer.y,.61))*1.2)),yas=uE-uOf-r0/${VR}.;if(yas<0.)discard;float s=exp(-yas/8.),d=fb(vec2(vS*.055+3.,vY*.16)),pa=smoothstep(.36,.72,d),al=(1.-smoothstep(uDer.y-5.,uDer.y,vY+d*3.-1.5))*(uDer.x>0.?smoothstep(uDer.x-1.5,uDer.x+1.5,vY+d*2.-1.):1.),cz=smoothstep(.55,.95,gu(vec2(vS*.05,vY*3.1)))*.16;
 float ha=exp(-pow((yas-1.2)/1.6,2.));vec3 k=mix(vec3(.50,.08,.03),vec3(1.,.55,.20),pa)+vec3(1.,.82,.5)*(s*.9+ha*.8)+cz;
 gl_FragColor=vec4(k,uU*al*(.20+.42*pa+.5*s+.4*ha+cz+iz(vY,6.)*.10)*mix(.5,1.,uSec));}`;
  function serit(p) {
    const n = p.length,
      V = [],
      N = [],
      K = [],
      I = [];
    p.forEach((a, i) => {
      const q = p[Math.max(0, i - 2)],
        r = p[Math.min(n - 1, i + 2)],
        dx = (r[0] - q[0]) * KX,
        dz = -(r[1] - q[1]) * KZ,
        l = Math.hypot(dx, dz) || 1;
      for (const y of [-1, 1]) {
        V.push(X(a[0]), Y(...a) + 0.018, Z(a[1]));
        N.push(-dz / l, dx / l);
        K.push(y);
      }
      if (i) I.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', F(V, 3));
    g.setAttribute('aN', F(N, 2));
    g.setAttribute('aY', F(K, 1));
    g.setIndex(I);
    return g;
  }
  function kur(yol, bas, of = 0, sinir = 1e9, q = {}) {
    const alt = q.alt || 18,
      dal = q.dal || 0;
    const p0 = sik(yol);
    let [i0] = yakin(p0, bas),
      s = [0];
    for (let i = 1; i < p0.length; i++) s.push(s[i - 1] + km(p0[i - 1], p0[i]));
    const bi = [...p0.keys()].filter((i) => Math.abs(s[i] - s[i0]) <= sinir),
      p = bi.map((i) => p0[i]),
      S = bi.map((i) => s[i] - s[i0]);
    const uni = {
        ...ort,
        uE: { value: -1 },
        uOf: { value: of },
        uSec: { value: 0 },
        uKor: { value: q.kor || 0 },
        uDer: { value: new THREE.Vector2(q.ust || 0, alt) },
      },
      gr = new THREE.Group(),
      g = serit(p),
      h = new THREE.BufferGeometry(),
      PV = [],
      PA = [],
      PK = [];
    g.setAttribute(
      'aS',
      F(
        S.flatMap((v) => [v, v]),
        1,
      ),
    );
    p.forEach((a, i) => {
      for (const d of [0, alt]) {
        PV.push(X(a[0]), d ? -d * DER : Y(...a), Z(a[1]) - (d * dal) / 100);
        PA.push(S[i]);
        PK.push(d);
      }
    });
    h.setAttribute('position', F(PV, 3));
    h.setAttribute('aS', F(PA, 1));
    h.setAttribute('aY', F(PK, 1));
    h.setIndex(g.index.clone());
    h.userData.perde = 1;
    if (sinir > 1e8) otur.push([g, 0.002], [h, 0]);
    else
      oturt(
        g,
        0.002,
        YAMA.filter((q) => q.H),
      );
    const o = { uniforms: uni, transparent: true, depthWrite: false, side: THREE.DoubleSide };
    const a = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          ...o,
          depthTest: false,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          vertexShader: SER_V,
          fragmentShader: SER_F,
        }),
      ),
      b = new THREE.Mesh(h, new THREE.ShaderMaterial({ ...o, vertexShader: PER_V, fragmentShader: PER_F }));
    a.renderOrder = q.kor ? 7 : 5;
    b.renderOrder = 2;
    a.frustumCulled = b.frustumCulled = false;
    gr.add(a, b);
    sh.add(gr);
    return { gr, uni, p, S, of, perde: b, son: of + Math.max(...S.map(Math.abs)) / VR };
  }
  for (const d of D) {
    const [ana, yan] = kirik[d.k];
    d.g = [];
    let of = 0;
    if (yan) {
      const a = kur(yan, yan[0]);
      d.g.push(a);
      of = a.son;
    }
    d.g.unshift(kur(ana, d.bas, of, 1e9, d));
  }
  function kaynak(gs) {
    const t = [];
    for (const g of gs) g.p.forEach((a, i) => t.push([X(a[0]), Z(a[1]), g.of + Math.abs(g.S[i]) / VR]));
    t.sort((a, b) => a[2] - b[2]);
    const n = Math.min(NK, t.length);
    return Array.from({ length: n }, (_, i) => t[Math.round((i * (t.length - 1)) / Math.max(1, n - 1))]);
  }

  /* kırık ilerlerken kalkan toz */
  const tozM = [];
  for (const d of D) {
    const P = [],
      A = [];
    for (const g of d.g) {
      const n = Math.round(g.p.length * (tel ? 3 : 9) * (d.kor ? 0.3 : 1));
      for (let i = 0; i < n; i++) {
        const j = Math.floor(Math.random() * g.p.length),
          a = g.p[j];
        P.push(X(a[0]), Y(...a) + 0.02, Z(a[1]));
        A.push(g.of + Math.abs(g.S[j]) / VR, Math.random(), Math.random(), Math.random());
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', F(P, 3));
    g.setAttribute('aA', F(A, 4));
    d.toz = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: { ...ort, uE: { value: -1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute vec4 aA;uniform float uE,uB,uW;varying float vA,vI;void main(){float y=uE-aA.x,o=14.+aA.y*34.;vec3 p=position;float k=1.-exp(-max(y,0.)*.07),b=uW*1.6;p.y+=k*b*(1.+aA.z*5.);p.x+=(aA.w-.5)*k*b*7.;p.z+=(aA.z-.5)*k*b*7.;vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=y<=0.||y>o?vec4(9.,9.,9.,1.):projectionMatrix*q;gl_PointSize=clamp(uW*(.35+aA.y*.8)*(1.+k*2.)*uB/-q.z,1.5,60.);vI=exp(-y*.13);vA=(1.-y/o)*(.07+.34*vI);}`,
        fragmentShader: `varying float vA,vI;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(mix(vec3(.75,.42,.22),vec3(1.,.78,.42),vI),vA*pow(1.-r,1.8));}`,
      }),
    );
    d.toz.frustumCulled = false;
    d.toz.renderOrder = 6;
    d.toz.visible = false;
    sh.add(d.toz);
  }

  /* ışıklar: her biri on can */
  for (const d of D) {
    if (!d.k_) continue;
    const P = [],
      R = [],
      O = [];
    d.kume = [];
    for (const [ad, b, e, n] of d.k_.i) {
      const u = n / 22000,
        r = 0.035 + 0.27 * u ** 0.5,
        h = 0.1 + 0.95 * u ** 0.62,
        s = Math.max(1, Math.round(n / 10)),
        y = Y(b, e) + 0.03;
      d.kume.push({ ad, n, y, h, v: new THREE.Vector3(X(b), y + h * 0.96, Z(e)) });
      for (let i = 0; i < s; i++) {
        const q = Math.random() ** 1.5,
          a = Math.random() * 6.283,
          c = r * Math.sqrt(Math.random()) * (0.42 + 0.58 * Math.sin(Math.PI * (0.18 + 0.82 * q)));
        P.push(X(b) + Math.cos(a) * c, y, Z(e) + Math.sin(a) * c);
        O.push(Math.cos(a) * c, Math.sin(a) * c);
        R.push(i / s, q * h, Math.random());
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', F(P, 3));
    g.setAttribute('aR', F(R, 3));
    g.setAttribute('aO', F(O, 2));
    d.isik = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: { ...ort, uL: { value: 0 }, uK: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute vec3 aR;attribute vec2 aO;uniform float uL,uZ,uB,uK,uBy;varying float vA;void main(){float g=clamp((uL-aR.x*.8)/.2,0.,1.);g=g*g*(3.-2.*g);vec3 p=position;p.xz-=aO*(1.-uBy)*.72;p.y+=(aR.y*g+sin(uZ*.5+aR.z*40.)*.012)*uBy-.028*(1.-uBy);p.x+=sin(uZ*.31+aR.z*70.)*.008;
    vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=g<=0.?vec4(9.,9.,9.,1.):projectionMatrix*q;gl_PointSize=clamp(.021*uBy*uB/-q.z,1.5,15.);vA=g*uK*(.62+.38*sin(uZ*1.4+aR.z*50.));}`,
        fragmentShader: `varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(1.,.90,.70,(exp(-r*r*9.)+.22*(1.-r))*vA);}`,
      }),
    );
    d.isik.frustumCulled = false;
    d.isik.renderOrder = 7;
    d.isik.visible = false;
    sh.add(d.isik);
  }

  /* 14 bin deprem */
  const st = dp
      .trim()
      .split('\n')
      .slice(1)
      .map((s) => s.split(',')),
    N = st.length,
    dv = [],
    dm = new Float32Array(N),
    dt = new Float32Array(N),
    df = new Float32Array(N),
    dg = new Float64Array(N);
  st.forEach((r, i) => {
    const [b, e, d, m, t] = r,
      q = +d;
    dv.push(X(+b), -q * DER, Z(+e));
    dm[i] = +m;
    const g = Date.parse(t + 'T00:00Z'),
      y = new Date(g).getUTCFullYear();
    dg[i] = g / 864e5;
    dt[i] = y + (g - Date.UTC(y, 0, 1)) / 3.156e10;
    df[i] = [0, 5, 10, 33].includes(q) ? 1 : 0;
  });
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', F(dv, 3));
  pg.setAttribute('aM', new THREE.BufferAttribute(dm, 1));
  pg.setAttribute('aT', new THREE.BufferAttribute(dt, 1));
  pg.setAttribute('aF', new THREE.BufferAttribute(df, 1));
  const NOK_F = `varying vec3 vC;varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(vC,(smoothstep(1.,.75,r)*.45+exp(-r*r*7.)*.9)*vA);}`;
  const pm = new THREE.ShaderMaterial({
    uniforms: { ...ort, uO: { value: 0 }, uK: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aM,aT,aF;uniform float uB,uYil,uU,uO,uK;varying vec3 vC;varying float vA;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float yas=uYil-aT,f=yas<0.?0.:exp(-yas*5.);
  float d=-position.y/${DER};vec3 c=mix(vec3(1.,.86,.58),vec3(1.,.45,.22),smoothstep(3.,16.,d));c=mix(c,vec3(.95,.22,.42),smoothstep(16.,42.,d));c=mix(c,vec3(.50,.42,1.),smoothstep(42.,95.,d));c=mix(c,vec3(.32,.78,1.),smoothstep(95.,160.,d));
  float s=pow(max(aM-2.2,.3),1.75)*.0075*(1.+2.2*f);gl_PointSize=clamp(s*uB/-p.z,1.7,90.);
  float g=step(0.,yas)*(1.-uO*aF);vC=mix(c,vec3(1.,.95,.85),f*.6);vA=g*uU*uK*mix(.9,.32,aF)*(1.+1.5*f);if(g*uU<.01)gl_Position=vec4(9.,9.,9.,1.);}`,
    fragmentShader: NOK_F,
  });
  const nok = new THREE.Points(pg, pm);
  nok.frustumCulled = false;
  sh.add(nok);

  /* artçılar: ilk 30 gün, kırığa 70 km'den yakın */
  for (const d of D) {
    if (!d.ta) continue;
    const g0 = Date.parse(d.ta + 'T00:00Z') / 864e5,
      yol = (d.es ? [...D[D.indexOf(d) - 1].g, ...d.g] : d.g).flatMap((g) => g.p.filter((_, i) => i % 6 === 0)),
      P = [],
      A = [];
    for (let i = 0; i < N; i++) {
      const g = dg[i] - g0;
      if (g < 0 || g >= 30 || dm[i] >= Math.min(7.1, d.mw - 0.15)) continue;
      const c = [+st[i][0], +st[i][1]];
      if (yakin(yol, c)[1] > 70) continue;
      P.push(X(c[0]), Y(...c) + 0.03, Z(c[1]));
      A.push(g + Math.random(), dm[i]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', F(P, 3));
    g.setAttribute('aA', F(A, 2));
    d.arS = A.length / 2;
    d.arG = A.filter((_, i) => !(i % 2)).sort((a, b) => a - b);
    d.art = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: {
          ...ort,
          uGun: { value: 0 },
          uSik: { value: kl(((yol.length * 14) / Math.max(1, A.length / 2)) ** 0.5, 0.3, 1) },
        },
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute vec2 aA;uniform float uGun,uB,uSik,uBy;varying vec3 vC;varying float vA;void main(){float y=uGun-aA.x,f=y<0.?0.:exp(-y*.9);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=y<0.?vec4(9.,9.,9.,1.):projectionMatrix*p;gl_PointSize=clamp(pow(aA.y-2.,1.5)*.012*(1.+1.6*f)*uSik*uBy*uB/-p.z,2.,46.);vC=mix(vec3(1.,.45,.16),vec3(1.,.9,.7),f);vA=(.42+.6*f)*mix(.12,1.,uSik);}`,
        fragmentShader: NOK_F,
      }),
    );
    d.art.renderOrder = 6;
    d.art.frustumCulled = false;
    d.art.visible = false;
    sh.add(d.art);
  }

  /* il sınırları ve seçim */
  {
    const v = [];
    for (const o of IL)
      for (const r of o.p)
        for (let i = 2; i < r.length; i += 2)
          v.push(
            X(r[i - 2]),
            Y(r[i - 2], r[i - 1]) + 0.014,
            Z(r[i - 1]),
            X(r[i]),
            Y(r[i], r[i + 1]) + 0.014,
            Z(r[i + 1]),
          );
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', F(v, 3));
    otur.push([g, 0.001]);
    const l = new THREE.LineSegments(
      g,
      new THREE.ShaderMaterial({
        uniforms: ort,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        vertexShader: `void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `uniform float uU,uYak,uAc;void main(){gl_FragColor=vec4(1.,1.,1.,(.07+.30*smoothstep(0.,.35,uYak))*(1.-uU*.7)*uAc);}`,
      }),
    );
    l.renderOrder = 3;
    sh.add(l);
  }
  const secG = new THREE.Group();
  sh.add(secG);
  const secM = new THREE.ShaderMaterial({
    uniforms: ort,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `attribute vec2 aN;attribute float aY;uniform float uW;varying float vY;void main(){vY=aY;vec3 p=position;p.xz+=aN*aY*uW*.62;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying float vY;void main(){float y=abs(vY);gl_FragColor=vec4(.62,.89,.96,(1.-smoothstep(.16,.32,y))*.95+exp(-y*y*6.)*.22);}`,
  });
  const altM = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthTest: false });
  function cerceve(o, alt) {
    for (const c of [...secG.children]) {
      secG.remove(c);
      c.geometry.dispose();
    }
    if (!o) return;
    const ik = (r) => {
      const p = [];
      for (let i = 0; i < r.length; i += 2) p.push([r[i], r[i + 1]]);
      return p;
    };
    for (const r of o.p) {
      const m = new THREE.Mesh(serit(sik(ik(r))), secM);
      m.renderOrder = 6;
      m.frustumCulled = false;
      secG.add(m);
    }
    if (alt) {
      const v = [];
      for (const c of ILCE)
        if (c.i === alt)
          for (const r of c.p)
            for (let i = 2; i < r.length; i += 2)
              v.push(
                X(r[i - 2]),
                Y(r[i - 2], r[i - 1]) + 0.015,
                Z(r[i - 1]),
                X(r[i]),
                Y(r[i], r[i + 1]) + 0.015,
                Z(r[i + 1]),
              );
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', F(v, 3));
      const l = new THREE.LineSegments(g, altM);
      l.renderOrder = 4;
      secG.add(l);
    }
  }
  const icinde = (r, x, y) => {
    let k = false;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) k = !k;
    }
    return k;
  };
  const bul = (L, x, y) => L.find((o) => o.p.some((r) => icinde(r, x, y)));

  /* derinlik çerçevesi */
  const KAT = [50, 100, 150],
    cer = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xe9c9b8, transparent: true, opacity: 0, depthWrite: false }),
    );
  {
    const v = [],
      a = X(26),
      b = X(44.8),
      c = Z(42.1),
      d = Z(35.8);
    for (const k of KAT) {
      const y = -k * DER;
      v.push(a, y, c, b, y, c, b, y, c, b, y, d, b, y, d, a, y, d, a, y, d, a, y, c);
    }
    for (const [x, z] of [
      [a, c],
      [b, c],
      [b, d],
      [a, d],
    ])
      v.push(x, 0, z, x, -3, z);
    cer.geometry.setAttribute('position', F(v, 3));
    sh.add(cer);
  }

  /* sismograf noktası */
  const ism = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { ...ort, uV: { value: 0 } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float uZ,uV;varying vec2 vU;void main(){float r=length(vU),h=fract(uZ*(.5+uV)),a=(1.-smoothstep(.10,.15,r))+(1.-smoothstep(.02,.06,abs(r-.24)))+(1.-smoothstep(.0,.07,abs(r-.24-h*.7)))*(1.-h)*(.35+uV);gl_FragColor=vec4(.62,.89,.96,clamp(a,0.,1.));}`,
    }),
  );
  ism.renderOrder = 8;
  ism.visible = false;
  sh.add(ism);
  /* parlama: yalnız masaüstünde */
  let bes = null,
    bl = null;
  if (!tel) {
    const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
    bes = new EffectComposer(cz, rt);
    bes.addPass(new RenderPass(sh, kam));
    bl = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.34, 0.5, 0.93);
    bes.addPass(bl);
  }

  /* ---------- durum ---------- */
  let mod = 'ozet',
    sec = 0,
    oynar = !az,
    ev = null,
    u = 0,
    uH = 0,
    haz = 0,
    hazAcik = true,
    ozel = null,
    uc = null,
    bekle = 0,
    oz = 0,
    L = 0,
    gun = 0,
    yer = null,
    sonC = 0,
    dokundu = false,
    acil = az ? 1 : 0,
    dur = false,
    hizK = 1,
    ist = null,
    sarsinti = !az,
    yp = null,
    yo = '1999a',
    yz = 'kaya',
    yh = 1,
    surukle = false,
    vurus = 0;
  const OZ = 0.92,
    OZS = D.length * OZ + 1.2;
  function ucus(b, e, d, egim, yon = 0, sure = 2.4, yy = 0) {
    const o = kam.aspect,
      dar = W < 700,
      r = d * Math.max(1, (d > 13 ? (o < 0.8 ? 1.28 : 1.72) : 1.4) / o),
      hd = new THREE.Vector3(X(b), yy, Z(e));
    if (!dar && d < 13) hd.x -= r * 0.08;
    if (dar) hd.z -= r * 0.02;
    const hp = new THREE.Vector3(Math.sin(yon) * Math.sin(egim), Math.cos(egim), Math.cos(yon) * Math.sin(egim))
      .multiplyScalar(r)
      .add(hd);
    if (az || !sure) {
      kam.position.copy(hp);
      kon.target.copy(hd);
      uc = null;
      return;
    }
    uc = { t: 0, s: sure, p0: kam.position.clone(), h0: kon.target.clone(), hp, hd };
  }
  const genel = (s = 2.4) => ucus(35.15, 38.45, 13.6, 0.6, 0, s);
  function yolYaz(...p) {
    const y = $('yol');
    y.replaceChildren();
    if (!p.length) {
      const b = document.createElement('b');
      b.textContent = "1939'dan bugüne";
      y.append(b);
      return;
    }
    [['Türkiye', () => ozet(false)], ...p].forEach(([a, f], i, l) => {
      if (i) y.append('/');
      if (f && i < l.length - 1) {
        const b = document.createElement('button'),
          s = document.createElement('span');
        b.className = 'lk';
        s.textContent = a;
        b.append(s);
        b.onclick = f;
        y.append(b);
      } else {
        const b = document.createElement('b');
        b.textContent = a;
        y.append(b);
      }
    });
  }
  function temiz() {
    if (mod === 'yakin' && yp) yp.kapat();
    if (document.body.classList.contains('film')) filmKapa();
    kon.enabled = true;
    dur = false;
    ist = null;
    ism.visible = false;
    $('sism').hidden = true;
    $('hiz').hidden = true;
    $('b-yakin').setAttribute('aria-pressed', 'false');
    $('kart').classList.remove('fu');
    $('in').style.visibility = '';
    for (const d of D) d.toz.visible = false;
    ev = null;
    L = 0;
    gun = 0;
    bekle = 0;
    ort.uT.value = -1;
    if (ozel) {
      for (const g of ozel) {
        sh.remove(g.gr);
        g.gr.children.forEach((c) => {
          c.geometry.dispose();
          c.material.dispose();
        });
      }
      ozel = null;
    }
    $('kart').hidden = true;
    $('ipucu').hidden = true;
    $('yil').hidden = $('olcl').hidden = true;
    $('sahne').classList.remove('dokun');
    yer = null;
    cerceve(null);
    uH = 0;
    for (const d of D) {
      for (const g of d.g) {
        g.uni.uE.value = 1e6;
        g.uni.uSec.value = 0;
      }
      if (d.isik) {
        d.isik.visible = false;
        d.isik.material.uniforms.uL.value = 0;
        d.isik.material.uniforms.uK.value = 1;
      }
      if (d.art) d.art.visible = false;
    }
    for (const b of $('yillar').children) b.setAttribute('aria-current', 'false');
    $('b-derin').setAttribute('aria-pressed', 'false');
    $('b-tetik').setAttribute('aria-pressed', 'false');
    $('b-arazi').setAttribute('aria-pressed', 'false');
  }
  const gecis = (f) => {
    if (az) return f();
    $('kara').classList.add('ac');
    setTimeout(() => {
      f();
      requestAnimationFrame(() => $('kara').classList.remove('ac'));
    }, 430);
  };
  const hizYaz = () => {
    const h = $('hiz');
    h.hidden = !(mod === 'olay' || mod === 'tetik' || mod === 'yakin');
    h.firstChild.textContent =
      mod === 'yakin'
        ? yh === 1
          ? '1×'
          : yh === 0.5
            ? '½×'
            : '¼×'
        : hizK === 0
          ? '1×'
          : tr(Math.round((ev?.hiz || 20) * hizK)) + '×';
    h.title = 'Oynatma hızı';
    h.setAttribute('aria-label', 'Oynatma hızı ' + h.firstChild.textContent);
  };
  const oynYaz = (t) => {
    const o = $('oyn');
    o.firstChild.textContent = t;
    o.title = t;
    o.hidden = !t;
    o.querySelector('path').setAttribute(
      'd',
      /^Du/.test(t)
        ? 'M8 5.5v13M16 5.5v13'
        : /^Yen/.test(t)
          ? 'M5 12a7 7 0 1 0 2.4-5.3M5 4.5v4h4'
          : 'M8 5.2v13.6L19 12z',
    );
    o.classList.toggle('cz', /^(Du|Yen)/.test(t));
  };
  let ayrA = false;
  const ayr = (ic, on = '') =>
      `<div class="dug">${on}<button class="lk" data-ayr aria-expanded="${ayrA}"><span>${ayrA ? 'Kısalt' : 'Ayrıntı'}</span></button></div>`,
    ayrG = (ic) => `<div class="ayr"${ayrA ? '' : ' hidden'}>${ic}</div>`;

  function ozet(oynat = true, s) {
    temiz();
    mod = 'ozet';
    oz = oynat && !az ? -0.6 : OZS;
    oynar = oynat && !az;
    yolYaz();
    genel(s);
    oynYaz(oynar ? 'Durdur' : 'Sırayla izle');
  }
  function patlat(gs, m, hiz) {
    const k = kaynak(gs);
    ort.uN.value = k.length;
    k.forEach((q, i) => ort.uS.value[i].set(...q));
    ev = { t: -1e-3, gs, k, g: 0.8 + (m - 5) * 0.52, son: Math.max(...gs.map((g) => g.son)) };
    ev.top = ev.son + 62;
    ev.hiz = hiz || ev.top / 8;
    ev.var = SEHIR.map(([, b, e]) =>
      Math.min(...k.map((q) => q[2] + (Math.hypot(X(b) - q[0], Z(e) - q[1]) * 100) / VS)),
    );
    const t = gs.flatMap((g) => g.S.map((s) => g.of + Math.abs(s) / VR)).sort((a, b) => a - b),
      uz = gs.reduce((a, g) => a + Math.max(...g.S) - Math.min(...g.S), 0);
    ev.bir = t;
    ev.uz = uz;
    ev.km = (s) => {
      let a = 0,
        b = t.length;
      while (a < b) {
        const m = (a + b) >> 1;
        t[m] <= s ? (a = m + 1) : (b = m);
      }
      return (a / t.length) * uz;
    };
    for (const g of gs) {
      g.uni.uE.value = -1;
      g.uni.uSec.value = 1;
    }
    dur = false;
    if (ist) istKur(ist.b, ist.e, ist.ad);
  }
  function istKur(b, e, ad) {
    if (!ad) {
      let m = 1e9,
        q;
      for (const [a, x, y] of SEHIR) {
        const d = km([x, y], [b, e]);
        if (d < m) {
          m = d;
          q = a;
        }
      }
      ad = m < 6 ? q : `${q} yakını`;
    }
    const x = X(b),
      z = Z(e);
    let ts = 1e9,
      tp = 1e9,
      dm_ = 1e9;
    for (const q of ev.k) {
      const d = Math.hypot(x - q[0], z - q[1]) * 100;
      ts = Math.min(ts, q[2] + d / VS);
      tp = Math.min(tp, q[2] + d / 6);
      dm_ = Math.min(dm_, d);
    }
    ist = { b, e, ad, ts, tp, d: dm_, g: kl(1.25 / (1 + dm_ / 55), 0.07, 1), tur: ist?.tur || Math.random() * 99 };
    ism.position.set(x, Y(b, e) + 0.03, z);
    ism.visible = true;
    $('sism').hidden = false;
    IE.s.textContent = ad;
    IE.w = ad.length * 8.6;
  }
  const istF = (t) => {
    const { ts, tp, g, tur: q } = ist,
      gu = (a, b, c) => Math.sin(t * a + q) * 0.5 + Math.sin(t * b + q * 2.1) * 0.32 + Math.sin(t * c + q * 0.7) * 0.28;
    let v = 0;
    if (t > tp) v += gu(5.1, 7.7, 3.9) * Math.min(1, (t - tp) / 1.5) * Math.exp(-(t - tp) / 22) * 0.26;
    if (t > ts)
      v += gu(1.9, 3.1, 2.4) * Math.min(1, (t - ts) / 2.5) * Math.exp(-Math.max(0, t - ts - ev.son * 0.35) / 17);
    return v * g;
  };
  function kartDeprem(d) {
    const k = d.k_,
      bn = ([a, n], i) =>
        `<div><span>${esc(a)}<b id="kb${i}">0</b></span><u><i id="kc${i}" style="width:0"></i></u></div>`;
    $('kart').innerHTML =
      `<h2>${esc(d.ad)}</h2><p>${esc(d.o)}, ${esc(d.m)} büyüklüğünde</p>` +
      ayr('', d.ar ? `<button class="lk" data-arazi><span>Araziye yaklaş</span></button>` : '') +
      (k
        ? `<div id="kay" style="visibility:hidden"><div class="dev"><strong id="ko">0</strong><span>can kaybı</span></div>${k.y ? `<div class="yar"><span id="ky">0</span> yaralı</div>` : ''}<div class="bina">${bn(k.b[0], 0)}</div></div>`
        : '') +
      ayrG(
        (k && k.b.length > 1
          ? `<div class="bina">${k.b
              .slice(1)
              .map((b, i) => bn(b, i + 1))
              .join('')}</div>`
          : '') +
          (k && k.i.length > 1
            ? `<h3>Can kaybı, illere göre</h3><div class="lis">${[...k.i]
                .sort((a, b) => b[3] - a[3])
                .slice(0, 5)
                .map((q) => `<div><span>${esc(q[0])}</span><b>${tr(q[3])}</b></div>`)
                .join('')}</div>`
            : '') +
          `<p style="margin-top:14px">${esc(d.t)}</p>` +
          (k ? `<p class="s">${esc(k.n)} Her ışık on can.</p>` : '') +
          `<p class="s">Haritaya dokun, o noktanın sarsıntısını gör.</p>`,
      );
    $('kart').hidden = false;
    $('kart').scrollTop = 0;
  }
  let arz = false,
    grT = 0;
  async function araziye(b) {
    const d = D[sec],
      i = sec,
      q = yamaBul(d.ar[0], d.ar[1]),
      y = b.firstChild;
    if (arz) {
      arz = false;
      y.textContent = 'Araziye yaklaş';
      ucus(d.c[0], d.c[1], d.c[2], 0.74, 0, 2.4);
      return;
    }
    if (!q.H) y.textContent = 'Arazi yükleniyor';
    try {
      await yamaAc(q);
    } catch (e) {
      y.textContent = 'Yüklenemedi, yeniden dene';
      return;
    }
    if (mod !== 'olay' || sec !== i) return;
    arz = true;
    y.textContent = 'Uzaktan bak';
    ucus(d.ar[0], d.ar[1], d.ar[2], d.ar[3], d.ar[4], 3.2, Y(d.ar[0], d.ar[1]) * 0.6);
    if (ev && !d.es) {
      for (const g of d.g) g.uni.uE.value = -1;
      ev.t = -ev.hiz * 2.4;
      L = 0;
      gun = 0;
      bekle = 0;
      oynar = false;
      dur = false;
      if (d.art) d.art.material.uniforms.uGun.value = 0;
      if (d.isik) d.isik.material.uniforms.uL.value = 0;
      kayipYaz();
    }
  }
  const BOL = [
    [
      'İstanbul',
      28.95,
      40.95,
      1.05,
      0.98,
      0.1,
      "Ana fay kentin güneyinde, Marmara'nın altından geçiyor. Bu parça 1766'dan beri sessiz.",
    ],
    ['İzmit', 29.95, 40.71, 0.9, 1, 0.12, 'Körfez ile Sapanca Gölü fay boyunca diziliyor.'],
    ['Maraş', 36.95, 37.4, 1.1, 0.95, 0.2, "2023'teki ilk kırılma bu bölgede, Narlı yakınında başladı."],
    ['Hatay', 36.35, 36.45, 1.05, 0.95, 0.15, "Amanos Dağları'nın eteğindeki uzun çukur fay boyunca uzanıyor."],
    ['Erzincan', 39.52, 39.84, 0.7, 0.8, 0.2, 'Ova, fayın açtığı bir çöküntü.'],
    ['Elazığ', 39.2, 38.45, 0.85, 0.95, 0.2, 'Hazar Gölü fayın üstündeki bir çöküntüde.'],
    ['Van', 43.4, 38.72, 1, 0.92, 0.12, "2011'de kırılan fay gölün doğusunda. Kayma yüzeye çıkmadı."],
    [
      'İzmir',
      27.12,
      38.36,
      0.8,
      0.95,
      0.1,
      'Körfezin ucundaki yumuşak zemin, uzaktaki depremin sarsıntısını da büyütür.',
    ],
  ];
  let bolS = 0;
  async function bolge(i) {
    const o = BOL[i],
      q = yamaBul(o[1], o[2]);
    if (mod !== 'yer' || yer) {
      temiz();
      mod = 'yer';
    }
    bolS = i;
    arz = false;
    $('b-arazi').setAttribute('aria-pressed', 'true');
    yolYaz(['Arazi', () => bolge(bolS)], [o[0]]);
    oynYaz('');
    $('kart').innerHTML =
      `<h2>${o[0]}</h2><p id="bolm">${esc(o[6])}</p><div class="cip" style="margin-top:14px">${BOL.map((b, j) => `<button class="lk" data-bol="${j}" aria-pressed="${j === i}"><span>${b[0]}</span></button>`).join('')}</div>`;
    $('kart').hidden = false;
    if (!q.H) $('bolm').textContent = 'Arazi yükleniyor';
    try {
      await yamaAc(q);
    } catch (e) {
      if ($('bolm')) $('bolm').textContent = 'Arazi yüklenemedi. Yeniden dene.';
      return;
    }
    if (mod !== 'yer' || yer || bolS !== i) return;
    $('bolm').textContent = o[6];
    ucus(o[1], o[2], o[3], o[4], o[5], 2.8, Y(o[1], o[2]) * 0.6);
  }
  function olay(i, hepsi = false) {
    arz = false;
    temiz();
    mod = 'olay';
    sec = i;
    oynar = hepsi;
    const d = D[i];
    D.forEach((q, j) =>
      q.g.forEach((g) => {
        g.gr.visible = true;
        if (j > i || (d.kor && j < i)) g.uni.uE.value = -1;
      }),
    );
    const by = d.es ? i - 1 : i;
    const b = $('d' + by);
    b.setAttribute('aria-current', 'true');
    $('yillar').scrollTo({ left: b.offsetLeft - $('yillar').offsetLeft - 90, behavior: az ? 'auto' : 'smooth' });
    yolYaz([d.es || d.sonra ? '2023 depremleri' : `${d.y} ${d.kisa || d.ad}`]);
    kartDeprem(d);
    ucus(d.c[0], d.c[1], d.c[2], 0.74, ((i % 3) - 1) * 0.2, 2.6);
    patlat(d.g, d.mw);
    ev.t = -ev.hiz * 1.7;
    if (d.es) D[i - 1].g.forEach((g) => (g.uni.uSec.value = 1));
    d.toz.visible = true;
    {
      const c = [...SEHIR]
        .map((q) => [km([q[1], q[2]], d.bas), q])
        .sort((a, b) => a[0] - b[0])
        .find((q) => (d.ist ? q[1][0] === d.ist : q[0] > 70))[1];
      istKur(c[1], c[2], c[0]);
    }
    if (d.isik) d.isik.visible = true;
    if (d.art) {
      d.art.visible = true;
      d.art.material.uniforms.uGun.value = 0;
    }
    if (az) {
      ev.t = ev.top;
      L = 1;
      gun = 30;
    }
    oynYaz('Duraklat');
    hizYaz();
  }
  function kayipYaz() {
    const k = D[sec].k_;
    if (!k || !$('kay')) return;
    $('kay').style.visibility = L > 0 ? 'visible' : 'hidden';
    const s = yum(kl(L));
    $('ko').textContent = tr(Math.round(k.o * s));
    if ($('ky')) $('ky').textContent = tr(Math.round(k.y * s));
    const mx = Math.max(...k.b.map((b) => b[1]));
    k.b.forEach(([, n], i) => {
      $('kb' + i).textContent = tr(Math.round(n * s));
      $('kc' + i).style.width = (n / mx) * s * 100 + '%';
    });
  }
  function derin() {
    temiz();
    mod = 'derin';
    uH = 1;
    yolYaz(['Derinlik']);
    ucus(35.4, 38.3, tel ? 12 : 15, 1.2, -0.3, 2.6, -1.5);
    $('yil').hidden = $('olcl').hidden = false;
    $('b-derin').setAttribute('aria-pressed', 'true');
    $('kart').innerHTML =
      '<h2>Derinlik</h2><p>14.220 deprem. Açık renk sığ, mor derin.</p>' +
      ayr() +
      ayrG(
        '<p class="s">Noktalar depremin kaydedildiği derinlikte. Güneybatıda, Ege ve Akdeniz\'in altına dalan levhayla aşağı iner. Bir noktaya dokun.</p>',
      );
    $('kart').hidden = false;
    yilAta(az ? 2026.7 : 1990);
    oynar = !az;
    oynYaz(oynar ? 'Durdur' : 'Oynat');
  }
  const yilAta = (y) => {
    ort.uYil.value = y;
    $('yil').value = y;
  };
  function tetik() {
    temiz();
    mod = 'tetik';
    $('sahne').classList.add('dokun');
    $('b-tetik').setAttribute('aria-pressed', 'true');
    yolYaz(['Tetikle']);
    $('kart').innerHTML =
      '<h2 id="tm"></h2><label for="mag" class="giz">Büyüklük</label><input class="yatay" id="mag" type="range" min="5" max="7.8" step="0.1" value="7"><p>Haritaya dokun. Varsayımsaldır, tahmin değil.</p>' +
      ayr() +
      ayrG('<p id="tb"></p><p class="s" id="tf"></p>');
    $('kart').hidden = false;
    $('mag').oninput = (e) => ($('tm').textContent = 'M ' + tr(+e.target.value, 1));
    tetikle(31.9, 40.8);
    ucus(32.6, 39.7, 8, 0.7);
    hizYaz();
  }
  let sonT = null;
  function tetikle(b, e) {
    sonT = [b, e];
    if (ozel) {
      for (const g of ozel) {
        sh.remove(g.gr);
        g.gr.children.forEach((c) => {
          c.geometry.dispose();
          c.material.dispose();
        });
      }
    }
    const m = +$('mag').value,
      U = 10 ** (-3.55 + 0.74 * m);
    let q = null,
      mn = 22;
    for (const f of fay) {
      const p = sik(f.p),
        [i, d] = yakin(p, [b, e]);
      if (d < mn) {
        mn = d;
        q = { f, p, c: p[i] };
      }
    }
    ozel = [
      kur(
        q
          ? q.p
          : [
              [b - U / 173, e],
              [b + U / 173, e],
            ],
        q ? q.c : [b, e],
        0,
        Math.max(U / 2, 2),
      ),
    ];
    ist = null;
    patlat(ozel, m, 18);
    oynYaz('Duraklat');
    {
      const c = [...SEHIR]
        .map((q) => [km([q[1], q[2]], [b, e]), q])
        .sort((x, y) => x[0] - y[0])
        .find((q) => q[0] > 60)[1];
      istKur(c[1], c[2], c[0]);
    }
    const il = bul(IL, b, e);
    $('tm').textContent = 'M ' + tr(m, 1);
    $('tb').textContent = `${il ? il.a + ', ' : ''}kırık yaklaşık ${tr(Math.round(ev.uz))} km`;
    $('tf').textContent = q
      ? `En yakın fay ${q.f.t || 'bilinmeyen'} atımlı${q.f.v ? `, yılda yaklaşık ${tr(q.f.v, 1)} mm kayıyor` : ''}.` +
        (ev.uz < U * 0.8 ? ` Bu parça, bu büyüklüğün gerektirdiği ${tr(Math.round(U))} km'den kısa.` : '')
      : 'Yakında haritalanmış fay yok, kırık temsilîdir.';
  }
  function fayUstu(k, gor) {
    const gir = mod !== 'yakin';
    if (gir) {
      temiz();
      mod = 'yakin';
    }
    if (!yp) {
      yp = yakinKur(cz, $('etiket'), tel, az);
      yp.boyut(W, Hh);
    }
    yo = k || yo;
    const d = D.find((q) => q.k === yo);
    kon.enabled = false;
    yp.ac(YK[yo], yz);
    yp.sars(sarsinti);
    dur = false;
    $('b-yakin').setAttribute('aria-pressed', 'true');
    $('kart').classList.add('fu');
    $('in').style.visibility = 'hidden';
    yolYaz([`${d.y} ${YAD[yo] === String(d.y) ? d.kisa || d.ad : YAD[yo]}`, () => olay(D.indexOf(d))], ['Fayın üstü']);
    for (const b of $('yillar').children) b.setAttribute('aria-current', 'false');
    const c = (ad, l, s) =>
      `<div class="cip"><span class="bas">${ad}</span>${l.map(([a, v]) => `<button class="lk" data-${s}="${v}" aria-pressed="${v === (s === 'dep' ? yo : s === 'zem' ? yz : '')}"><span>${a}</span></button>`).join('')}</div>`;
    $('kart').innerHTML =
      `<h2>Fayın üstü</h2><p class="s">En çok ${tr(YK[yo].D, 1)} m kayma</p>` +
      c(
        'Deprem',
        Object.entries(YAD).map(([a, b]) => [b, a]),
        'dep',
      ) +
      c(
        'Zemin',
        [
          ['Kaya', 'kaya'],
          ['Yumuşak', 'yumusak'],
        ],
        'zem',
      ) +
      c(
        'Kamera',
        [
          ['Genel', 'genel'],
          ['Yol', 'iz'],
          ['Binalar', 'bina'],
          ['Kesit', 'kesit'],
        ],
        'gor',
      ) +
      ayr() +
      ayrG(`<p class="s">Yer temsilî, kayma ölçülmüş değer.</p>`);
    $('kart').hidden = false;
    yp.bak(gor || 'genel', gir ? 0 : 1.6);
    if (az) yp.t = yp.SURE;
    oynYaz('Duraklat');
    hizYaz();
  }
  function yerSec(o, ucur = true) {
    const ilce = !!o.i;
    temiz();
    mod = 'yer';
    yer = o;
    const il = ilce ? IL.find((q) => q.a === o.i) : o;
    yolYaz(...(ilce ? [[il.a, () => yerSec(il)], [o.a]] : [[o.a]]));
    cerceve(o, il.a);
    const mx = Math.max(1, ...o.b),
      cb = (a, v) =>
        `<div><span>${a}<b>${tr(v, 2)} g</b></span><u><i style="width:${kl(v / 0.8) * 100}%"></i></u></div>`;
    $('kart').innerHTML =
      `<h2>${esc(o.a)}</h2><div class="pu"><strong>${tr(o.g, 2)} g</strong><span>beklenen yer ivmesi,<br>${ilce ? '973 ilçe' : '81 il'} içinde ${o.s}. sırada</span></div>` +
      (ilce
        ? `<div class="lis" style="margin-top:14px"><div><span>En yakın fay</span><b>${o.f < 1 ? 'içinden geçiyor' : o.f + ' km'}</b></div></div>`
        : '<div id="ilc"></div>') +
      `<h3>Yer ivmesi</h3><div class="bina" style="margin-top:4px">${cb('Ortalama', o.g)}${cb('En yüksek yeri', o.x)}</div>` +
      `<h3>1990'dan beri 4 ve üzeri ${tr(o.n)} deprem</h3><div class="sut">${o.b.map((n, i) => `<div><b>${n}</b><i style="height:${Math.max(1, (n / mx) * 30)}px"></i><em>${1990 + i * 5}</em></div>`).join('')}</div>` +
      (o.e
        ? `<p class="s" style="font-size:13px">En büyüğü M ${tr(o.e[0], 1)}, ${o.e[1].split('-').reverse().join('.')}. Sayım 30 km çevreyi de kapsar.</p>`
        : '');
    $('kart').hidden = false;
    $('kart').scrollTop = 0;
    oynYaz('');
    if (!ilce)
      ilceSoz.then(() => {
        const y = $('ilc');
        if (yer !== o || !y) return;
        const l = ILCE.filter((c) => c.i === o.a)
          .sort((a, b) => b.g - a.g)
          .slice(0, 5);
        y.innerHTML = `<h3>Tehlikesi en yüksek ilçeler</h3><div class="lis">${l.map((c) => `<button data-ilce="${ILCE.indexOf(c)}"><span>${esc(c.a)}</span><b>${tr(c.g, 2)}</b></button>`).join('')}</div>`;
      });
    if (ucur) {
      let a = 1e9,
        b = -1e9,
        c = 1e9,
        d = -1e9;
      for (const r of o.p)
        for (let i = 0; i < r.length; i += 2) {
          a = Math.min(a, r[i]);
          b = Math.max(b, r[i]);
          c = Math.min(c, r[i + 1]);
          d = Math.max(d, r[i + 1]);
        }
      const uz = kl(Math.max((b - a) * KX, (d - c) * KZ * 1.5) * 2.1, yamaBul((a + b) / 2, (c + d) / 2) ? 0.6 : 1.7, 8);
      ucus((a + b) / 2 - (W > 1000 ? uz * 0.11 : 0), (c + d) / 2 - 0.05, uz, 0.8, 0.12, 2.2);
      const ym = yamaBul(...o.c);
      if (ym && uz < 3.4) yamaAc(ym).catch(() => {});
    }
  }

  /* ---------- etiketler ---------- */
  const ek = $('etiket'),
    yap = (a, c, v) => {
      const s = document.createElement('span');
      if (c) s.className = c;
      s.textContent = a;
      ek.append(s);
      return { s, v, a };
    };
  const LB = SEHIR.map(([a, b, e]) => {
    const l = yap(a, '', new THREE.Vector3(X(b), Y(b, e) + 0.02, Z(e))),
      k = document.createElement('b');
    l.s.append(k);
    l.k = k;
    return l;
  });
  const DZ = [
    ['Karadeniz', 34.4, 42.32],
    ['Akdeniz', 31.4, 35.95],
    ['Ege Denizi', 25.75, 38.5],
  ].map(([a, b, e]) => yap(a, 'd', new THREE.Vector3(X(b), 0, Z(e))));
  const KL = KAT.map((k) => yap(k + ' km', 'd', new THREE.Vector3(X(26), -k * DER, Z(35.8)))),
    KY = Array.from({ length: 8 }, () => yap('', 'k', new THREE.Vector3()));
  const FL = [
    ["Marmara, 1766'dan beri sessiz", 28.2, 40.9],
    ["Yedisu, 1784'ten beri sessiz", 40.3, 39.55],
  ].map(([a, b, e]) => yap(a, 'f', new THREE.Vector3(X(b), 0.05, Z(e))));
  const FA = [
    ['Kuzey Anadolu Fayı', 34.6, 41.12],
    ['Doğu Anadolu Fayı', 39.2, 38.62],
    ['Kuzey Anadolu Fayı', 38.6, 40.08],
  ].map(([a, b, e]) => yap(a, 'n', new THREE.Vector3(X(b), Y(b, e) + 0.03, Z(e))));
  const IE = yap('', 'f', ism.position);
  IE.w = 0;
  const IC = Array.from({ length: 40 }, () => yap('', '', new THREE.Vector3()));
  let icSon = null,
    icA = null;
  const tumE = [...LB, ...DZ, ...KL, ...KY, ...FL, ...FA, ...IC];
  const _v = new THREE.Vector3();
  let W = innerWidth,
    Hh = 1,
    yasak = [];
  function etiketle() {
    const dolu = [...yasak];
    const kt = $('kart');
    if (!kt.hidden) {
      const r = kt.getBoundingClientRect();
      dolu.push([r.left, r.top, r.right, r.bottom]);
    }
    const koy = (l, g, w, orta = 1, dy = 0) => {
      if (g) {
        _v.copy(l.v).project(kam);
        const cx = ((_v.x + 1) / 2) * W,
          y = ((1 - _v.y) / 2) * Hh + dy,
          x = orta ? cx - w / 2 : cx + 7;
        g = _v.z < 1 && x > 4 && x + w < W - 4 && y > 10 && y < Hh - 12;
        if (g)
          for (const q of dolu)
            if (x < q[2] && x + w > q[0] && y - 9 < q[3] && y + 9 > q[1]) {
              g = false;
              break;
            }
        if (g) {
          dolu.push([x - 3, y - 10, x + w + 3, y + 10]);
          l.s.style.transform = `translate(${x.toFixed(1)}px,${(y - 10).toFixed(1)}px)`;
        }
      }
      const q = g ? '' : 'none';
      if (l.s.style.display !== q) l.s.style.display = q;
    };
    const ku = (mod === 'olay' || mod === 'film') && L > 0.15 ? D[sec].kume : [];
    KY.forEach((l, i) => {
      const k = ku[i];
      if (k) {
        const t = k.ad + ' ' + tr(Math.round(k.n * yum(kl(L))));
        if (l.s.textContent !== t) l.s.textContent = t;
        l.v.copy(k.v);
        l.v.y = k.y + k.h * 0.96 * ort.uBy.value;
      }
      koy(l, !!k, k ? k.ad.length * 8.4 + 56 : 0, 1, -12);
    });
    koy(IE, !!ist && !SEHIR.some((q) => q[0] === ist.ad), IE.w, 1, -24);
    FL.forEach((l) =>
      koy(
        l,
        ((mod === 'ozet' && oz >= OZS) || (mod === 'film' && ft > 141 && l === FL[0])) && u < 0.3,
        l.a.length * 7.6,
      ),
    );
    FA.forEach((l, i) =>
      koy(
        l,
        u < 0.3 &&
          ((mod === 'ozet' && oz >= OZS && i < 2) ||
            (mod === 'film' && ft > 5 && ft < 20 && i < 2) ||
            (mod === 'olay' && !(L > 0.15) && (i === 1 ? /^(2020a|2023)/.test(D[sec].k) : D[sec].y < 2000))),
        l.a.length * 7.4,
        1,
        i === 2 ? -22 : -20,
      ),
    );
    KL.forEach((l) => koy(l, u > 0.6, 50, 0));
    if (icSon !== yer) {
      icSon = yer;
      const L_ = yer ? ILCE.filter((c) => c.i === (yer.i || yer.a)) : [];
      IC.forEach((l, i) => {
        const c = L_[i];
        l.on = !!c;
        if (c) {
          l.s.textContent = c.a;
          l.w = c.a.length * 7.4;
          l.v.set(X(c.c[0]), Y(...c.c) + 0.015, Z(c.c[1]));
        }
      });
    }
    if (mod !== 'yer' || !yer) {
      const yk = kam.position.distanceTo(kon.target) < 1.5 && u < 0.3 && ILCE.length && YAMA.some((q) => q.H),
        a = yk ? Math.round(kon.target.x * 6) + ',' + Math.round(kon.target.z * 6) : null;
      if (a !== icA) {
        icA = a;
        icSon = null;
        const L_ = yk
          ? ILCE.map((c) => [km(c.c, [bo(kon.target.x), en(kon.target.z)]), c])
              .filter((c) => c[0] < 75 && !SEHIR.some((q) => q[0] === c[1].a || q[0] + ' Merkez' === c[1].a))
              .sort((a, b) => a[0] - b[0])
              .slice(0, W < 700 ? 7 : kam.position.distanceTo(kon.target) < 0.7 ? 20 : 14)
          : [];
        IC.forEach((l, i) => {
          const c = L_[i]?.[1];
          l.on = !!c;
          if (c) {
            const a = c.a.replace(/ Merkez$/, '').replace('Elâzığ', 'Elazığ');
            l.s.textContent = a;
            l.w = a.length * 7.4;
            l.v.set(X(c.c[0]), Y(...c.c) + 0.004, Z(c.c[1]));
          }
        });
      }
    } else icA = null;
    IC.forEach((l) => koy(l, ((mod === 'yer' && yer) || icA) && l.on, l.w || 0));
    const uz = kam.position.distanceTo(kon.target),
      kac = W < 700 ? (uz > 14 ? 6 : 10) : uz > 11 ? 10 : uz > 6.5 ? 16 : 26;
    LB.forEach((l, i) => {
      const v =
          ev && !(mod === 'film' && L > 0) && ev.t >= ev.var[i] && ev.t < ev.top && ev.var[i] < ev.son + 34
            ? ev.var[i]
            : 0,
        m = v ? Math.max(1, Math.round(v)) + ' sn' : '';
      if (l.k.textContent !== m) {
        l.k.textContent = m;
        if (m && !az) {
          l.s.classList.add('vur');
          setTimeout(() => l.s.classList.remove('vur'), 1000);
        }
      }
      koy(l, (mod !== 'yer' || !yer) && i < kac && !ku.some((k) => k.ad === l.a), l.a.length * 7.5 + (m ? 42 : 0));
    });
    DZ.forEach((l) => koy(l, uz > 9 && u < 0.4, l.a.length * 7));
  }

  /* ---------- gösterge ---------- */
  const say = new Array(147).fill(0);
  dt.forEach((t, i) => {
    if (dm[i] >= 4) say[Math.min(146, Math.floor((t - 1990) * 4))]++;
  });
  function gosterge() {
    if (mod === 'film') return;
    $('zaman').hidden = mod === 'yer';
    const c = $('cizim'),
      d = Math.min(devicePixelRatio || 1, 2),
      w = c.clientWidth,
      h = c.clientHeight;
    if (w && c.width !== Math.round(w * d)) {
      c.width = Math.round(w * d);
      c.height = Math.round(h * d);
    }
    const g = c.getContext('2d');
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    let a = '',
      b = '',
      e1 = '',
      e2 = '';
    const alan = (f, x1, x2, im, rk) => {
      const pt = new Path2D();
      pt.moveTo(0, h - 1);
      for (let x = 0; x <= w; x += 2) pt.lineTo(x, h - 1 - f(x1 + (x / w) * (x2 - x1)) * (h - 7));
      pt.lineTo(w, h - 1);
      pt.closePath();
      g.fillStyle = 'rgba(255,255,255,.17)';
      g.fill(pt);
      const X_ = kl((im - x1) / (x2 - x1)) * w;
      g.save();
      g.beginPath();
      g.rect(0, 0, X_, h);
      g.clip();
      g.fillStyle = rk;
      g.fill(pt);
      g.restore();
      g.beginPath();
      for (let x = 0; x <= w; x += 2) {
        const y = h - 1 - f(x1 + (x / w) * (x2 - x1)) * (h - 7);
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.strokeStyle = 'rgba(255,255,255,.65)';
      g.lineWidth = 1.2;
      g.stroke();
      if (X_ > 0 && X_ < w) {
        g.fillStyle = '#fff';
        g.fillRect(X_ - 0.75, 0, 1.5, h);
      }
    };
    if (mod === 'ozet') {
      const i = Math.floor(oz / OZ),
        bit = oz >= OZS,
        y = bit
          ? 2026
          : oz < 0
            ? 1939
            : i >= D.length
              ? 2023
              : D[i].y + ((D[i + 1]?.y || 2023) - D[i].y) * kl(oz / OZ - i - 0.75, 0, 0.25) * 4;
      const top = (t) => D.reduce((s, q) => s + (q.k_ && q.y + (q.k === '1999b' ? 0.3 : 0) <= t ? q.k_.o : 0), 0);
      a = bit ? '1939–2023' : String(Math.floor(y));
      b = bit ? `14 deprem, ${tr(TOP)} can kaybı` : `${tr(top(Math.floor(y) + 0.9))} can kaybı`;
      alan((t) => top(t) / TOP, 1935, 2026, y, 'rgba(255,138,69,.62)');
      e1 = '1935';
      e2 = '2026';
    } else if (ev) {
      const s = kl(ev.t, 0, ev.top);
      a =
        L > 0 || gun > 0
          ? gun > 0 && D[sec].art && mod === 'olay'
            ? `${Math.min(30, Math.ceil(gun))}. gün`
            : `${Math.round(ev.top)}. saniye`
          : `${Math.round(s)}. saniye`;
      b =
        mod === 'olay' && gun > 0 && D[sec].art
          ? `${tr(D[sec].arG.filter((q) => q <= gun).length)} artçı`
          : s < ev.son
            ? `${tr(Math.round(ev.km(s)))} km kırıldı`
            : `${tr(Math.round(ev.uz))} km kırıldı`;
      if (ev.t >= ev.top && !(gun > 0 && D[sec].art && mod === 'olay')) b = `${tr(Math.round(ev.uz))} km kırıldı`;
      alan((t) => ev.km(t) / ev.uz, 0, ev.top, s, 'rgba(255,138,69,.62)');
      e1 = '0 sn';
      e2 = Math.round(ev.top) + ' sn';
    } else if (mod === 'yakin') {
      const t = yp.t,
        p = yp.P,
        k = yp.kayma(),
        sn = (x) => tr(Math.max(0, x), 0);
      a = `${tr(t, 1)}. saniye`;
      b =
        t < p.tP
          ? `Kırılma ${p.d} km ötede başladı`
          : t < p.tS
            ? `Yıkıcı dalgaya ${sn(Math.ceil(p.tS - t))} saniye`
            : t < p.tF
              ? 'Güçlü sarsıntı'
              : k < p.D - 0.02
                ? `Fay kırılıyor: ${tr(k, 1)} m`
                : `Zemin ${tr(p.D, 1)} m kaydı`;
      const X_ = (v) => (v / yp.SURE) * w,
        o = h / 2,
        mx = yp.mx || (yp.mx = 1);
      g.fillStyle = 'rgba(255,255,255,.16)';
      g.fillRect(0, o - 0.5, w, 1);
      let m = 1e-6;
      for (let i = 0; i < yp.iv.length; i += 9) m = Math.max(m, Math.abs(yp.iv[i]));
      for (const [v, rk] of [
        [yp.SURE, 'rgba(255,255,255,.26)'],
        [t, '#ffb27a'],
      ]) {
        g.beginPath();
        for (let x = 0; x <= X_(v); x += 0.5) {
          const i = Math.min(yp.iv.length - 1, Math.floor((x / w) * yp.iv.length));
          const y = o - (yp.iv[i] / m) * (o - 3);
          x ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.strokeStyle = rk;
        g.lineWidth = 1.1;
        g.stroke();
      }
      g.font = '600 12px "Plus Jakarta Sans",sans-serif';
      for (const [v, n] of [
        [p.tP, 'P'],
        [p.tS, 'S'],
        [p.tF, 'Fay'],
      ]) {
        g.fillStyle = '#9fe3f5';
        g.fillRect(X_(v) - 0.5, 0, 1, h);
        g.fillText(n, X_(v) + (n === 'S' ? -11 : 4), 10);
      }
      g.fillStyle = '#fff';
      g.fillRect(X_(t) - 0.75, 0, 1.5, h);
      e1 = '0 sn';
      e2 = yp.SURE + ' sn';
    } else if (mod === 'derin') {
      const y = ort.uYil.value,
        mx = Math.max(...say);
      a = String(Math.floor(y));
      b = '';
      say.forEach((n, i) => {
        const t = 1990 + i / 4,
          x = 9 + ((t - 1990) / 36.7) * (w - 18),
          q = Math.max(1.5, Math.sqrt(n / mx) * (h - 12));
        g.fillStyle = t <= y ? '#ff8a45' : 'rgba(255,255,255,.28)';
        g.fillRect(x, h - 10 - q, Math.max(1.4, (w - 18) / 147 - 1), q);
      });
    } else if (mod === 'yer') {
      a = '';
      b = '';
    }
    if ($('buyuk').textContent !== a) $('buyuk').textContent = a;
    if ($('alt1').textContent !== b) $('alt1').textContent = b;
    const s = $('eks').children;
    s[0].textContent = e1;
    s[1].textContent = e2;
    c.classList.toggle('sar', mod === 'olay' || mod === 'tetik' || mod === 'yakin' || mod === 'ozet');
    if (ist && ev && !$('sism').hidden) {
      const q = $('sis'),
        w = q.clientWidth,
        h = q.clientHeight;
      if (!w) return;
      if (q.width !== Math.round(w * d)) {
        q.width = Math.round(w * d);
        q.height = Math.round(h * d);
      }
      const g = q.getContext('2d');
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, w, h);
      const o = h / 2,
        t = Math.min(ev.t, ev.top);
      g.fillStyle = 'rgba(255,255,255,.16)';
      g.fillRect(0, o - 0.5, w, 1);
      g.beginPath();
      for (let x = 0; x <= (w * Math.max(0, t)) / ev.top; x += 0.5) {
        const y = o - istF((x / w) * ev.top) * (o - 2);
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.strokeStyle = '#9fe3f5';
      g.lineWidth = 1.1;
      g.stroke();
      const m =
        ist.ad +
        (t < ist.tp
          ? `, dalga ${tr(Math.round(ist.d))} km ötede`
          : t < ist.ts
            ? `, güçlü dalgaya ${tr(Math.ceil(ist.ts - t))} saniye`
            : `, ${tr(Math.max(1, Math.round(ist.ts)))}. saniyede sarsıldı`);
      if ($('siset').textContent !== m) $('siset').textContent = m;
    }
  }
  /* grafiği sürükle: zamanda ileri geri git */
  {
    const c = $('cizim'),
      git_ = (e) => {
        const r = c.getBoundingClientRect(),
          f = kl((e.clientX - r.left) / r.width);
        if (mod === 'yakin') yp.t = f * yp.SURE;
        else if (mod === 'ozet') {
          const y = 1935 + f * 91;
          let i = D.findIndex((d, j) => y < (D[j + 1]?.y ?? 2025));
          oz =
            y < 1939
              ? 0
              : y >= 2024
                ? OZS
                : kl(
                    (i + 0.75 + 0.25 * kl((y - D[i].y) / Math.max(1, (D[i + 1]?.y ?? 2025) - D[i].y))) * OZ,
                    0,
                    OZS - 0.01,
                  );
        } else if (ev) {
          ev.t = f * ev.top;
          if (ev.t < ev.son + 40) {
            L = 0;
            gun = 0;
            const d = D[sec];
            if (mod === 'olay') {
              if (d.isik) d.isik.material.uniforms.uL.value = 0;
              if (d.art) d.art.material.uniforms.uGun.value = 0;
              kayipYaz();
            }
          }
        }
        gosterge();
      };
    c.onpointerdown = (e) => {
      if (!c.classList.contains('sar')) return;
      surukle = true;
      c.setPointerCapture(e.pointerId);
      git_(e);
    };
    c.onpointermove = (e) => {
      if (surukle) git_(e);
    };
    c.onpointerup = c.onpointercancel = () => {
      if (surukle && mod === 'ozet' && oz < OZS) {
        oynar = true;
        oynYaz('Durdur');
      }
      surukle = false;
    };
  }

  /* ---------- olaylar ---------- */
  $('yillar').innerHTML = D.map((d, i) =>
    d.es
      ? ''
      : `<button id="d${i}" aria-current="false" aria-label="${d.y} ${esc(d.sonra ? 'Maraş' : d.kisa || d.ad)}"><span>${d.y}</span><small aria-hidden="true">${esc(d.sonra ? 'Maraş' : d.kisa || d.ad)}</small></button>`,
  ).join('');
  $('yillar').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) olay(+b.id.slice(1));
  };
  $('oyn').onclick = () => {
    if (mod === 'ozet') {
      if (oynar && oz < OZS) ((oz = OZS), (oynar = false), oynYaz('Sırayla izle'));
      else olay(0, true);
    } else if (mod === 'yakin') {
      if (yp.t >= yp.SURE) {
        yp.t = 0;
        dur = false;
      } else dur = !dur;
    } else if (mod === 'olay') {
      if (L >= 1) olay(D[sec].es ? sec - 1 : sec);
      else dur = !dur;
    } else if (mod === 'derin') {
      oynar = !oynar;
      if (oynar && ort.uYil.value >= 2026.6) yilAta(1990);
      oynYaz(oynar ? 'Durdur' : 'Oynat');
    } else if (mod === 'tetik' && sonT) {
      if (ev.t >= ev.top) tetikle(...sonT);
      else dur = !dur;
    }
  };
  $('hiz').onclick = () => {
    if (mod === 'yakin') yh = yh === 1 ? 0.5 : yh === 0.5 ? 0.25 : 1;
    else hizK = hizK === 1 ? 2.5 : hizK === 2.5 ? 0 : 1;
    hizYaz();
  };
  $('yil').oninput = (e) => {
    oynar = false;
    ort.uYil.value = +e.target.value;
    oynYaz('Oynat');
  };
  $('olculu').onchange = (e) => (pm.uniforms.uO.value = e.target.checked ? 1 : 0);
  $('derinlik').oninput = (e) => {
    uH = u = e.target.value / 100;
  };
  $('derinlik').onchange = () => {
    if (uH > 0.5 && !uc && kam.position.y - kon.target.y > kam.position.distanceTo(kon.target) * 0.55) {
      const r = kam.position.distanceTo(kon.target);
      uc = {
        t: 0,
        s: 1.4,
        p0: kam.position.clone(),
        h0: kon.target.clone(),
        hd: kon.target.clone(),
        hp: new THREE.Vector3(0, Math.cos(1.2), Math.sin(1.2)).multiplyScalar(r).add(kon.target),
      };
    }
  };
  $('b-renk').onclick = () => {
    hazAcik = !hazAcik;
    $('b-renk').setAttribute('aria-checked', hazAcik);
    $('olcek').classList.toggle('so', !hazAcik);
  };
  const sarsAyar = (a) => {
    sarsinti = a;
    yp?.sars(a);
    $('b-sars').setAttribute('aria-checked', a);
  };
  $('b-sars').setAttribute('aria-checked', sarsinti);
  $('b-sars').onclick = () => sarsAyar(!sarsinti);
  const menuAc = (a) => {
    const m = $('menu'),
      b = $('b-menu');
    m.classList.toggle('ac', a);
    m.inert = !a;
    b.setAttribute('aria-expanded', a);
    b.title = a ? 'Kapat' : 'Menü';
    b.setAttribute('aria-label', b.title);
    if (a) {
      $('b-ev').setAttribute('aria-pressed', mod === 'ozet');
    }
  };
  $('b-menu').onclick = () => menuAc(!$('menu').classList.contains('ac'));
  $('b-ev').onclick = () => {
    const f = () => ozet(false);
    mod === 'yakin' ? gecis(f) : f();
  };
  $('menu').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-k]');
    if (b) {
      menuAc(false);
      $('b-menu').focus({ preventScroll: true });
    }
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('menu').classList.contains('ac')) {
      menuAc(false);
      $('b-menu').focus();
    }
  });
  $('sahne').addEventListener('pointerdown', () => menuAc(false));
  $('b-derin').onclick = () => derin();
  $('b-tetik').onclick = () => tetik();
  $('b-arazi').onclick = () => bolge(bolS);
  $('b-yakin').onclick = () => gecis(() => fayUstu(mod === 'olay' && YK[D[sec].k] ? D[sec].k : '1999a'));
  $('kart').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const q = b.dataset;
    if ('arazi' in q) {
      araziye(b);
      return;
    }
    if ('ayr' in q) {
      ayrA = !ayrA;
      $('kart').querySelector('.ayr').hidden = !ayrA;
      b.setAttribute('aria-expanded', ayrA);
      b.firstChild.textContent = ayrA ? 'Kısalt' : 'Ayrıntı';
      return;
    }
    if ('ilce' in q) {
      yerSec(ILCE[+q.ilce]);
      return;
    }
    if ('bol' in q) {
      bolge(+q.bol);
      return;
    }
    if (q.dep) gecis(() => fayUstu(q.dep));
    else if (q.zem) {
      yz = q.zem;
      const t = yp.t;
      yp.zemin(yz);
      yp.t = Math.min(t, yp.P.tP);
      for (const x of $('kart').querySelectorAll('[data-zem]')) x.setAttribute('aria-pressed', x.dataset.zem === yz);
    } else if (q.gor) yp.bak(q.gor);
  });
  const sade_ = (a) => {
    document.body.classList.toggle('sade', a);
    $('goster').hidden = !a;
  };
  $('gizle').onclick = () => sade_(true);
  $('goster').onclick = () => sade_(false);
  $('tam').onclick = () => {
    (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(
      () => {},
    );
  };
  document.addEventListener('fullscreenchange', () => {
    $('tam').textContent = document.fullscreenElement ? 'Tam ekrandan çık' : 'Tam ekran';
  });
  const araAc = (a) => {
    $('arak').classList.toggle('ac', a);
    $('b-ara').setAttribute('aria-expanded', a);
    $('ara').tabIndex = a ? 0 : -1;
    if (a) $('ara').focus();
    else {
      $('ara').value = '';
      $('sonuc').innerHTML = '';
    }
  };
  $('b-ara').onpointerdown = (e) => e.preventDefault();
  $('b-ara').onclick = () => araAc(!$('arak').classList.contains('ac'));
  $('ara').onblur = () =>
    setTimeout(() => {
      if (!$('arak').contains(document.activeElement) && !$('ara').value) araAc(false);
    }, 120);
  $('b-yontem').onclick = () => $('yontem').showModal();
  $('kapat').onclick = () => $('yontem').close();
  const zum = (k) => {
    if (mod === 'yakin') {
      yp.yaklas(k);
      return;
    }
    uc = {
      t: 0,
      s: 0.5,
      p0: kam.position.clone(),
      h0: kon.target.clone(),
      hd: kon.target.clone(),
      hp: kam.position
        .clone()
        .sub(kon.target)
        .multiplyScalar(k)
        .clampLength(Math.min(1.2, kon.minDistance * 1.08), 43)
        .add(kon.target),
    };
  };
  $('z1').onclick = () => zum(0.68);
  $('z2').onclick = () => zum(1.47);
  const sade = (s) =>
    s
      .toLocaleLowerCase('tr')
      .replace(/[ıİ]/g, 'i')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  let bulunan = [];
  $('ara').oninput = () => {
    const q = sade($('ara').value.trim());
    bulunan = !q
      ? []
      : [...IL, ...ILCE]
          .filter((o) => sade(o.a).includes(q))
          .sort((a, b) => sade(b.a).startsWith(q) - sade(a.a).startsWith(q) || !!a.i - !!b.i || a.a.length - b.a.length)
          .slice(0, 6);
    $('sonuc').innerHTML =
      bulunan.map((o, i) => `<li><button data-i="${i}">${esc(o.a)}<i>${esc(o.i || 'il')}</i></button></li>`).join('') ||
      (q ? '<li style="padding:10px">Böyle bir yer yok</li>' : '');
  };
  const araSec = (i) => {
    const o = bulunan[i];
    if (!o) return;
    $('ara').value = '';
    $('sonuc').innerHTML = '';
    araAc(false);
    $('ara').blur();
    yerSec(o);
  };
  $('ara').onkeydown = (e) => {
    if (e.key === 'Enter') araSec(0);
    if (e.key === 'Escape') {
      araAc(false);
      $('b-ara').focus();
    }
  };
  $('sonuc').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) araSec(+b.dataset.i);
  };
  $('sahne').addEventListener(
    'wheel',
    () => {
      uc = null;
      dokundu = true;
    },
    { passive: true },
  );
  let bas0 = null;
  $('sahne').addEventListener('pointerdown', (e) => {
    bas0 = [e.clientX, e.clientY];
    $('ipucu').hidden = true;
    $('sonuc').innerHTML = '';
  });
  $('sahne').addEventListener('pointermove', (e) => {
    if (bas0 && e.buttons && Math.hypot(e.clientX - bas0[0], e.clientY - bas0[1]) > 6) {
      uc = null;
      dokundu = true;
    }
  });
  $('sahne').addEventListener('pointerup', (e) => {
    if (mod === 'film') {
      if (!fbas && bas0 && !e.button && Math.hypot(e.clientX - bas0[0], e.clientY - bas0[1]) < 6) filmDur(false);
      fbas = false;
      return;
    }
    if (!bas0 || e.button || mod === 'yakin' || Math.hypot(e.clientX - bas0[0], e.clientY - bas0[1]) > 6) return;
    const r = $('sahne').getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top;
    if (u > 0.4) {
      let q = -1,
        m = 18;
      for (let i = 0; i < N; i++) {
        if (dt[i] > ort.uYil.value || (df[i] && $('olculu').checked)) continue;
        _v.fromArray(dv, i * 3).project(kam);
        const d = Math.hypot(((_v.x + 1) / 2) * W - x, ((1 - _v.y) / 2) * Hh - y) - (dm[i] - 3) * 3;
        if (d < m) {
          m = d;
          q = i;
        }
      }
      if (q >= 0) {
        const s = st[q],
          p = $('ipucu');
        p.textContent = `M ${tr(+s[3], 1)}, ${tr(+s[2], 1)} km derinde${df[q] ? ' (varsayılan)' : ''}, ${s[4].split('-').reverse().join('.')}`;
        p.hidden = false;
        p.style.transform = `translate(${kl(x + 12, 8, W - p.offsetWidth - 8)}px,${Math.max(8, y - 48)}px)`;
      }
      return;
    }
    _v.set((x / W) * 2 - 1, 1 - (y / Hh) * 2, 0.5)
      .unproject(kam)
      .sub(kam.position);
    let t = (0.05 - kam.position.y) / _v.y;
    if (t < 0) return;
    const yon = _v.clone();
    for (let i = 0; i < 4; i++) {
      const q = yon.clone().multiplyScalar(t).add(kam.position);
      t = (Math.max(0, Y(bo(q.x), en(q.z))) - kam.position.y) / yon.y;
    }
    const q = yon.multiplyScalar(t).add(kam.position),
      b = bo(q.x),
      n = en(q.z);
    if (mod === 'tetik') {
      if (b > B.w + 0.3 && b < B.e - 0.3 && n > B.s + 0.2 && n < B.n - 0.2) tetikle(b, n);
      return;
    }
    if (mod === 'olay') {
      if (ev && b > B.w + 0.3 && b < B.e - 0.3 && n > B.s + 0.2 && n < B.n - 0.2) {
        istKur(b, n);
        gosterge();
      }
      return;
    }
    const il = bul(IL, b, n);
    if (!il) return;
    if (mod === 'yer' && (yer.i || yer.a) === il.a) {
      const c = bul(
        ILCE.filter((o) => o.i === il.a),
        b,
        n,
      );
      if (c && c !== yer) {
        yerSec(c);
        return;
      }
    }
    yerSec(il);
  });
  let hv = 0;
  $('sahne').addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || e.buttons || mod === 'film' || mod === 'yakin' || u > 0.3 || hv) return;
    hv = 1;
    requestAnimationFrame(() => {
      hv = 0;
      const r = $('sahne').getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      _v.set((x / W) * 2 - 1, 1 - (y / Hh) * 2, 0.5)
        .unproject(kam)
        .sub(kam.position);
      const t = (0.05 - kam.position.y) / _v.y,
        p = $('ipucu');
      let id = -1;
      if (t > 0) {
        const q = _v.multiplyScalar(t).add(kam.position),
          b = bo(q.x),
          n = en(q.z);
        let m = ort.uW.value * 100 * 2.4;
        for (const f of FN) {
          const d = km(f, [b, n]);
          if (d < m) {
            m = d;
            id = f[2];
          }
        }
      }
      fayU.uF.value = id;
      if (id < 0) {
        p.hidden = true;
        return;
      }
      const f = fay[id];
      p.textContent = `${f.t ? f.t[0].toLocaleUpperCase('tr') + f.t.slice(1) + (f.t.includes('yanal') ? ' atımlı' : '') + ' fay' : 'Fay'}, ${tr(Math.round(f.uz))} km${f.v ? `, yılda ${tr(f.v, 1)} mm` : ''}`;
      p.hidden = false;
      p.style.transform = `translate(${kl(x + 16, 8, W - p.offsetWidth - 8)}px,${Math.max(8, y - 44)}px)`;
    });
  });
  $('sahne').addEventListener('pointerleave', () => {
    fayU.uF.value = -1;
    if (u < 0.3) $('ipucu').hidden = true;
  });
  addEventListener('keydown', (e) => {
    if ($('yontem').open || (/INPUT/.test(e.target.tagName) && e.target.id !== 'f-sur')) return;
    if (!$('son').hidden) {
      if (e.key === 'Escape') $('son-ev').click();
      return;
    }
    if (mod === 'film') {
      if (e.key === 'Escape') {
        ozet(false);
        $('izle').focus();
      } else if (e.key === ' ' && e.target.tagName !== 'BUTTON') {
        filmDur();
        e.preventDefault();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const i = FB.findIndex((q, j) => ft < (FB[j + 1] ?? 1e9) - 0.01);
        filmGit(
          e.key === 'ArrowRight' ? FB[Math.min(i + 1, FB.length - 1)] : ft - FB[i] > 2 ? FB[i] : FB[Math.max(0, i - 1)],
        );
        e.preventDefault();
      }
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const s = D.map((d, i) => (d.es ? -1 : i)).filter((i) => i >= 0),
        c = mod === 'olay' ? s.indexOf(D[sec].es ? sec - 1 : sec) : -1;
      olay(s[kl(c + (e.key === 'ArrowRight' ? 1 : -1), 0, s.length - 1)]);
      e.preventDefault();
    }
    if (e.key === 'Escape') {
      if (document.body.classList.contains('sade')) sade_(false);
      else if (mod === 'yakin') gecis(() => ozet(false));
      else if (mod !== 'ozet') ozet(false);
    }
    if (e.key === ' ' && e.target.tagName !== 'BUTTON') {
      $('oyn').click();
      e.preventDefault();
    }
    if (e.key === 'h' || e.key === 'H') sade_(!document.body.classList.contains('sade'));
  });
  const YS = ['fyaz', 'fkont', 'izle', 'ust', 'b-menu', 'arac', 'in', 'yak', 'sol', 'sag'],
    yasakla = () => {
      yasak = YS.map((i) => {
        const r = $(i).getBoundingClientRect();
        return [r.left, r.top, r.right, r.bottom];
      });
    };
  {
    const o = new ResizeObserver(yasakla);
    for (const i of YS) o.observe($(i));
  }
  const boy = new ResizeObserver(() => {
    W = innerWidth;
    Hh = document.body.clientHeight;
    cz.setSize(W, Hh, false);
    kam.aspect = W / Hh;
    kam.updateProjectionMatrix();
    if (bes) {
      bes.setPixelRatio(cz.getPixelRatio());
      bes.setSize(W, Hh);
    }
    yp?.boyut(W, Hh);
    ort.uB.value = (Hh * cz.getPixelRatio()) / (2 * Math.tan((kam.fov * Math.PI) / 360));
    yasakla();
  });
  boy.observe(document.body);

  /* ---------- ses ---------- */
  let sesK = false,
    sesA = false,
    sk = null,
    sesC = 0,
    sesO = 0;
  function sesAc(a) {
    sesA = a;
    $('b-ses').setAttribute('aria-checked', a);
    $('f-ses').setAttribute('aria-pressed', a);
    $('f-ses').lastElementChild.textContent = a ? 'Ses açık' : 'Sesi aç';
    if (a && !sk) {
      const K = self.AudioContext || self.webkitAudioContext;
      if (!K) return;
      const c = new K(),
        g = c.createGain();
      g.gain.value = 0;
      g.connect(c.destination);
      sk = { c, g, m: sesKur(c, g) };
    }
    if (!sk) return;
    const c = sk.c;
    if (a) {
      c.resume();
      anYuk();
    }
    sk.g.gain.setTargetAtTime(a ? 0.9 : 0, c.currentTime, 0.25);
    if (!a)
      setTimeout(() => {
        if (!sesA) c.suspend();
      }, 1200);
  }
  /* anlatıcı: [film saniyesi, dosyada başlangıç, süre] */
  const AN = [
    [1.2, 0, 18.2],
    [20.4, 19.14, 16.39],
    [37.4, 36.16, 4.97],
    [44.2, 41.91, 14.16],
    [59, 56.59, 3.83],
    [63.8, 61.27, 11.47],
    [81.6, 73.52, 6.35],
    [88.4, 80.36, 5.48],
    [99.6, 86.8, 12.01],
    [112.4, 99.32, 5.18],
    [119.6, 105.35, 13.28],
    [137, 118.92, 17.29],
    [155.4, 137.11, 5.63],
  ];
  let anB = null,
    anS = null,
    anP = null;
  const anYuk = () =>
    anP ||
    (anP = fetch(NARRATION_URL)
      .then((q) => q.arrayBuffer())
      .then((q) => sk.c.decodeAudioData(q))
      .then((b) => {
        anB = b;
      })
      .catch(() => {
        anP = null;
      }));
  function anSus() {
    if (!anS) return;
    const { n, g } = anS,
      t = sk.c.currentTime;
    g.gain.setTargetAtTime(0, t, 0.04);
    n.stop(t + 0.25);
    anS = null;
  }
  function anlat() {
    if (!sk || !anB) return 0;
    const i =
      sesA && mod === 'film' && !(dur && ft < FS) && !fg
        ? AN.findIndex((a) => ft >= a[0] && ft < a[0] + a[2] + (a === AN[AN.length - 1] ? 9 : 0))
        : -1;
    if (i < 0) {
      anSus();
      return 0;
    }
    const a = AN[i],
      c = sk.c,
      k = anS && anS.i === i ? c.currentTime - anS.t : 0;
    if (anS && anS.i === i && (ft >= FS || Math.abs(k - (ft - a[0])) < 0.7)) return k < a[2] ? 1 : 0;
    if (ft >= FS) return 0;
    anSus();
    const o = ft - a[0];
    if (a[2] - o < 0.3) return 0;
    const n = c.createBufferSource(),
      g = c.createGain();
    n.buffer = anB;
    g.gain.setValueAtTime(0, c.currentTime);
    g.gain.linearRampToValueAtTime(1, c.currentTime + (o > 0.2 ? 0.12 : 0.02));
    n.connect(g).connect(sk.g);
    n.start(0, a[1] + o, a[2] - o);
    anS = { i, t: c.currentTime - o, n, g };
    return 1;
  }
  document.addEventListener('visibilitychange', () => {
    if (sk && sesA) document.hidden ? sk.c.suspend() : sk.c.resume();
  });
  function sesAdim(g, y, sus) {
    if (!sk || !sesA) {
      sesO = g;
      return;
    }
    g = dur || surukle ? 0 : kl(g);
    if (g > 0.04 && sesO <= 0.012 && !sus) sk.m.vur(kl(0.45 + g));
    sesO = g;
    const n = performance.now();
    if (n - sesC < 45) return;
    sesC = n;
    const k = anlat();
    sk.m.durum({
      sars: g * (1 - 0.45 * k),
      yir: y && !dur ? 1 - 0.6 * k : 0,
      sus: sus && !dur ? 1 : 0,
      ac: (mod === 'film' && ft >= FS ? 0.5 : 1) * (1 - 0.55 * k),
    });
  }

  /* ---------- film: tek kamera, 162 saniye, anlatıcıya göre kurgulandı. Her şey yalnız ft'ye bağlı, bu yüzden ileri geri sarılabilir ---------- */
  const FS = 162,
    FE = [
      ['1939', 25.6, 5],
      ['1942', 52.2, 1.5],
      ['1943', 54, 1.3],
      ['1944', 55.4, 1.1],
      ['1957', 56.6, 0.8],
      ['1967', 57.5, 1],
      ['1999a', 74.7, 4.2],
      ['2023a', 104, 6.5],
      ['2023b', 114.6, 2.8],
    ].map(([k, t, s]) => {
      const i = D.findIndex((d) => d.k === k),
        d = D[i];
      return { i, d, t, h: Math.max(...d.g.map((g) => g.son)) / s };
    });
  /* saniye, boylam, enlem, uzaklık, eğim, yön */
  const FK = [
    [0, 37.6, 36.8, 6.5, 1.12, 0.12],
    [6, 36.2, 37.6, 8, 1, 0.05],
    [12.5, 34.6, 38.5, 11, 0.72, -0.05],
    [20, 37.5, 39.3, 7, 0.86, 0.05],
    [24.8, 39.2, 39.75, 3.2, 0.96, 0.22],
    [28, 38.4, 39.85, 4.6, 0.84, 0.12],
    [31.2, 37.6, 40, 5.8, 0.8, 0.08],
    [37, 38, 40.05, 6, 0.84, 0.16],
    [43.4, 37.8, 40.05, 6, 0.84, 0.24],
    [48, 36.4, 40.3, 6.2, 0.82, 0.1],
    [52.5, 34.2, 40.4, 7, 0.78, 0.02],
    [58.6, 33.2, 40.4, 6.6, 0.8, -0.04],
    [62.8, 31.8, 40.5, 4.6, 0.88, -0.08],
    [68.5, 30.2, 40.65, 1.7, 1, 0.02],
    [74.5, 29.98, 40.71, 1.05, 1.02, 0.08],
    [80.5, 29.9, 40.72, 0.98, 1, 0.2],
    [84.5, 29.9, 40.55, 3.2, 0.86, 0.24],
    [95.9, 29.8, 40.55, 3.5, 0.84, 0.34],
    [95.91, 37.2, 37.5, 1.5, 0.98, 0.36],
    [103, 37.02, 37.45, 1.15, 0.98, 0.2],
    [106, 37.1, 37.45, 1.5, 0.95, 0.16],
    [110.5, 36.4, 36.65, 1.2, 0.97, 0],
    [114.5, 36.9, 37.6, 4.4, 0.82, 0.05],
    [120, 36.3, 37, 4.5, 0.86, 0.1],
    [134, 36.2, 37, 4.8, 0.84, 0.22],
    [139.5, 31.6, 39.4, 6.4, 0.8, 0.05],
    [144, 28.75, 40.78, 2.4, 1, 0],
    [152, 28.65, 40.82, 1.8, 1.04, -0.07],
    [162, 28.6, 40.82, 1.5, 1.07, -0.14],
  ];
  const FB = [0, 20.2, 43.9, 63.6, 98.6, 134.6],
    FZ = [17, 41, 61, 93, 132, 158];
  const kay_ = [
    ['1939', 31.8, 43.2],
    ['1999a', 82, 94.8],
    ['2023b', 119.8, 134],
  ].map(([k, a, b]) => ({ i: D.findIndex((d) => d.k === k), a, b }));
  const uzn_ = (k) =>
    tr(Math.round(D.find((d) => d.k === k).g.reduce((a, g) => a + Math.max(...g.S) - Math.min(...g.S), 0) / 5) * 5);
  const FY = [
    [1.2, 5.3, '', "Arabistan levhası kuzeye ilerliyor ve Anadolu'yu sıkıştırıyor."],
    [5.5, 12.2, '', 'Anadolu, iki büyük fay boyunca her yıl yaklaşık 2 santimetre batıya hareket ediyor.'],
    [12.4, 19.7, '', 'Faylar çoğu zaman kilitli. Gerilim yüzyıllarca birikiyor, saniyeler içinde boşalıyor.'],
    [20.4, 25, '1939', 'Bir aralık gecesi, Erzincan'],
    [25, 31, '1939', "7,9 büyüklüğünde. Fay, Erzincan'dan Amasya'ya 360 kilometre kırıldı."],
    [31, 36.9, '1939', "Sivas, Tokat ve Giresun'da da yıkım oldu."],
    [
      36.9,
      43.6,
      '*',
      'can kaybı, 1939. Yaklaşık 100.000 yaralı.',
      'Her ışık on can. Yaralı sayısı kesin değil, AFAD "en az 100.000" diyor.',
    ],
    [44.2, 47.8, '', 'Bu, altmış yıl sürecek bir zincirin ilk halkasıydı.'],
    [48, 52, '', 'Kırılan bölüm rahatlarken, batısındaki bölümün yükü arttı.'],
    [52, 54, '1942', 'Niksar, 7,0'],
    [54, 55.4, '1943', 'Ladik, 7,2'],
    [55.4, 56.6, '1944', 'Gerede, 7,2'],
    [56.6, 57.5, '1957', 'Abant, 7,1'],
    [57.5, 58.9, '1967', 'Mudurnu, 7,1'],
    [58.9, 63.2, '', 'Beş depremde yaklaşık 11 bin kişi daha hayatını kaybetti.'],
    [63.8, 68.7, '', "Sıradaki halka İzmit'ti. Fay burada 32 yıl daha sessiz kaldı."],
    [68.9, 74.8, '1999', '17 Ağustos gecesi, saat 03.02'],
    [74.8, 81.3, '1999', 'İzmit, 7,6 büyüklüğünde'],
    [81.6, 88.1, '1999', 'En çok Kocaeli, Sakarya, Yalova ve İstanbul etkilendi.'],
    [
      88.1,
      95,
      '*',
      'can kaybı, 1999. 23.781 yaralı.',
      "Yaralı sayısı kesin değil: AFAD 23.781, başka kaynaklar 48.901'e kadar veriyor.",
    ],
    [99.8, 103, '2023', 'Bu kez Doğu Anadolu Fayı kırıldı.'],
    [103, 112, '2023', "Pazarcık, 7,7 büyüklüğünde. Kırık Adıyaman'a ve Hatay'a uzandı."],
    [112.3, 119.4, '2023', 'Dokuz saat sonra Elbistan, 7,6 büyüklüğünde'],
    [119.6, 126.9, '2023', 'Kahramanmaraş, Hatay, Adıyaman, Gaziantep ve Malatya başta, 11 il ağır yıkım yaşadı.'],
    [126.9, 134.4, '*', 'can kaybı, 2023. 107.213 yaralı.', 'AFAD, Şubat 2024. Yalnız Türkiye.'],
    [137, 141.4, '', 'Kuzeydeki zincirde hâlâ kırılmayı bekleyen bir halka var:'],
    [141.4, 146.4, '', "İstanbul'un güneyinde, Marmara Denizi'nin altından geçen fay."],
    [146.7, 154.8, '', "Burada son büyük deprem 1766'da oldu. 260 yıldır gerilim birikiyor."],
    [155.3, 162, '', 'Ne zaman kırılacağını kimse bilmiyor. Ama o güne hazırlanmak bizim elimizde.'],
  ];
  let ft = 0,
    fe = -1,
    fc = -2,
    fg = false,
    fb = null,
    fbas = false,
    fMar = [...Array(fay.length).keys()].reduce((a, i) => {
      const p = fay[i].p,
        s =
          p.some((q) => q[0] > 28 && q[0] < 28.2 && q[1] > 40.7 && q[1] < 40.9) &&
          /sağ/.test(fay[i].t || '') &&
          fay[i].v > 15 &&
          p[p.length - 1][0] > 29;
      return s ? i : a;
    }, -1);
  /* takılmadan geçen, taşmayan eğri */
  const FT = FK.map((k, i) =>
    k.map((v, c) => {
      const a = FK[i - 1],
        b = FK[i + 1];
      if (!c || !a || !b || b[0] - k[0] < 0.1 || k[0] - a[0] < 0.1) return 0;
      const f = c === 3 ? Math.log : (x) => x,
        p = (f(v) - f(a[c])) / (k[0] - a[0]),
        q = (f(b[c]) - f(v)) / (b[0] - k[0]);
      return p * q <= 0 ? 0 : Math.sign(p) * Math.min(Math.abs(p + q) / 2, 2 * Math.abs(p), 2 * Math.abs(q));
    }),
  );
  function filmPoz(t, P, H) {
    let i = 0;
    while (i < FK.length - 2 && t >= FK[i + 1][0]) i++;
    const a = FK[i],
      b = FK[i + 1],
      g = b[0] - a[0],
      x = kl((t - a[0]) / g),
      x2 = x * x,
      x3 = x2 * x,
      o = [1, 2, 3, 4, 5].map((c) => {
        const f = c === 3 ? Math.log : (v) => v;
        return (
          (2 * x3 - 3 * x2 + 1) * f(a[c]) +
          (x3 - 2 * x2 + x) * g * FT[i][c] +
          (3 * x2 - 2 * x3) * f(b[c]) +
          (x3 - x2) * g * FT[i + 1][c]
        );
      });
    const d = Math.exp(o[2]),
      r = d * Math.max(1, 1.4 / kam.aspect);
    H.set(X(o[0]), Y(o[0], o[1]) * 0.6 * kl((3 - d) / 1.6), Z(o[1]));
    P.set(Math.sin(o[4]) * Math.sin(o[3]), Math.cos(o[3]), Math.cos(o[4]) * Math.sin(o[3]))
      .multiplyScalar(r)
      .add(H);
    if (W < 700) H.z += r * 0.07;
    else if (d < 2) H.z += r * 0.03;
  }
  const fP = new THREE.Vector3(),
    fH = new THREE.Vector3();
  function filmAdim(s) {
    if (!dur && !surukle) ft = Math.min(FS, ft + s);
    let t = ft;
    if (az) {
      let i = 0;
      while (i < FB.length - 1 && ft >= FB[i + 1]) i++;
      t = FZ[i];
    }
    /* hangi deprem */
    let n = -1;
    FE.forEach((q, i) => {
      if (t >= q.t) n = i;
    });
    if (t >= 95.9 && t < 104) n = -1;
    if (n !== fe) {
      fe = n;
      const d = dur;
      ev = null;
      ort.uT.value = -1;
      for (const q of D) {
        q.toz.visible = false;
        for (const g of q.g) g.uni.uSec.value = 0;
      }
      if (n >= 0) {
        const q = FE[n];
        patlat(q.d.g, q.d.mw, q.h);
        ev.g0 = ev.g * (ev.son < 45 && n < 6 ? 0.42 : 1);
        q.d.toz.visible = true;
      }
      dur = d;
    }
    for (const q of D) {
      const f = FE.find((o) => o.d === q);
      for (const g of q.g)
        g.uni.uE.value = f
          ? t < f.t
            ? -1
            : (t - f.t) * f.h > g.son + 60
              ? 1e6
              : (t - f.t) * f.h
          : t > 95.9 && q.y < 2023
            ? 1e6
            : -1;
    }
    if (ev) {
      const q = FE[n],
        so = n < FE.length - 1 ? FE[n + 1].t : 1e9;
      ev.t = Math.min(ev.top, (t - q.t) * q.h);
      ev.g = ev.g0 * kl((so - t) / 0.5) * kl((n === 6 ? 82 : n === 0 ? 32 : n === 8 ? 120 : 1e9) - t);
      q.d.toz.material.uniforms.uE.value = ev.t;
    }
    /* kayıplar */
    L = 0;
    for (const k of kay_) {
      const d = D[k.i],
        m = d.isik.material.uniforms,
        a = t >= k.a && t <= k.b + 0.8;
      d.isik.visible = a;
      if (a) {
        sec = k.i;
        L = kl((t - k.a) / 4);
        m.uL.value = L;
        m.uK.value = kl((k.b + 0.8 - t) / 0.8);
      }
    }
    fayU.uF.value = t > 141 ? fMar : -1;
    /* yazı */
    let c = FY.findIndex((q) => ft >= q[0] && ft < q[1]);
    if (ft >= FS) c = FY.length - 1;
    const y = $('fyaz');
    if (c !== fc) {
      fc = c;
      if (c >= 0) {
        $('fh').textContent = FY[c][2] === '*' ? '' : FY[c][2];
        $('fm').textContent = FY[c][3];
        $('fn').textContent = FY[c][4] || '';
        $('fyaz').setAttribute('aria-live', FY[c][2] === '*' ? 'off' : 'polite');
      }
    }
    if (c >= 0) {
      const q = FY[c];
      y.style.opacity = az
        ? 1
        : Math.min(
            q[2] && FY[c - 1]?.[1] === q[0] ? 1 : kl((ft - q[0]) / 0.5),
            ft >= FS ? 1 : q[2] && FY[c + 1]?.[0] === q[1] ? 1 : kl((q[1] - ft) / 0.4),
          );
      if (q[2] === '*') $('fh').textContent = tr(Math.round(D[sec].k_.o * yum(kl(L))));
    } else y.style.opacity = 0;
    const k = $('fkara'),
      ka = ft > 94 && ft < 102 ? kl((ft - 95) / 0.8) * kl((99.9 - ft) / 1) : kl(1 - ft / 1.4) * (ft < 1.4 ? 1 : 0);
    k.style.opacity = ka;
    if (ft > 90) {
      k.firstElementChild.textContent = '6 Şubat 2023';
      k.lastElementChild.textContent = '04.17';
    } else if (ft > 0) k.firstElementChild.textContent = k.lastElementChild.textContent = '';
    for (const e of k.children) e.style.opacity = ft > 90 ? kl((ft - 95.9) / 0.6) * kl((99.2 - ft) / 0.5) : 1;
    if (tel && ft > 95.9 && ft < 106) yamaAc(yamaBul(36.95, 37.4)).catch(() => {});
    const i = $('f-sur');
    if (document.activeElement !== i || !dur) i.value = ft;
    i.style.setProperty('--f', (ft / FS) * 100 + '%');
    /* kamera */
    if (!fg) {
      filmPoz(t, fP, fH);
      if (fb) {
        fb.k = Math.min(1, fb.k + s / 1.3);
        const e = 1 - eas(fb.k);
        fP.addScaledVector(fb.p, e);
        fH.addScaledVector(fb.h, e);
        if (fb.k >= 1) fb = null;
      }
      kam.position.copy(fP);
      kon.target.copy(fH);
      kam.lookAt(fH);
    }
    if (ft >= FS && !dur && $('son').hidden) sonAc();
  }
  function filmDur(d = !dur) {
    if (mod !== 'film') return;
    if (!d && ft >= FS) ft = 0;
    if (!d && fg) {
      filmPoz(ft, fP, fH);
      fb = { k: az ? 1 : 0, p: kam.position.clone().sub(fP), h: kon.target.clone().sub(fH) };
      fg = false;
      kon.enabled = false;
    }
    dur = d;
    const o = $('f-oyn'),
      y = d ? 'Sürdür' : 'Duraklat';
    o.title = y;
    o.setAttribute('aria-label', y);
    o.querySelector('path').setAttribute('d', d ? 'M8 5.2v13.6L19 12z' : 'M8 5.5v13M16 5.5v13');
  }
  function filmGit(t) {
    ft = kl(t, 0, FS);
    fg = false;
    fb = null;
    kon.enabled = false;
    fc = -2;
  }
  function filmKapa() {
    document.body.classList.remove('film');
    $('film').hidden = $('son').hidden = true;
    fayU.uF.value = -1;
    fg = false;
    fb = null;
    fe = -1;
    for (const d of D) for (const g of d.g) g.uni.uSec.value = 0;
  }
  let fbek = 0;
  async function filmBasla() {
    const no = ++fbek;
    temiz();
    mod = 'film';
    oynar = false;
    haz = 0;
    document.body.classList.add('film');
    $('film').hidden = false;
    $('fyaz').style.opacity = 0;
    uc = null;
    ft = 0;
    fc = -2;
    fe = -1;
    L = 0;
    kon.enabled = false;
    filmDur(false);
    dur = true;
    filmAdim(0);
    const k = $('fkara');
    k.style.opacity = 1;
    k.lastElementChild.style.opacity = 1;
    k.lastElementChild.textContent = 'Film hazırlanıyor';
    $('f-oyn').focus({ preventScroll: true });
    const yuk = (async () => {
      for (const c of tel
        ? [[29.95, 40.71]]
        : [
            [29.95, 40.71],
            [36.95, 37.4],
          ])
        await yamaAc(yamaBul(...c));
    })().catch(() => {});
    await Promise.race([Promise.all([yuk, sesA ? anYuk() : 0]), new Promise((q) => setTimeout(q, 9000))]);
    if (mod !== 'film' || no !== fbek) return;
    k.lastElementChild.textContent = '';
    dur = false;
  }
  function sonAc() {
    $('son').hidden = false;
    $('film').hidden = true;
    $('sonb').focus({ preventScroll: true });
  }
  function filmBag() {
    $('izle').onclick =
      $('b-film').onclick =
      $('son-yen').onclick =
        () => {
          if (!sesK && !sesA) sesAc(true);
          gecis(filmBasla);
        };
    $('b-hazir').onclick = () => {
      $('son').hidden = false;
      $('sonb').focus({ preventScroll: true });
    };
    $('son-ev').onclick = () => {
      const f = mod === 'film';
      $('son').hidden = true;
      if (f) gecis(() => ozet(false));
    };
    $('f-cik').onclick = () => gecis(() => ozet(false));
    $('f-oyn').onclick = () => filmDur();
    $('f-ses').onclick = $('b-ses').onclick = () => {
      sesAc(!sesA);
      sesK = !sesA;
    };
    $('f-sur').oninput = (e) => filmGit(+e.target.value);
    const el = (e) => {
      if (mod !== 'film' || e.target !== $('sahne')) return;
      if (e.type === 'pointerdown') fbas = !dur;
      if (!dur) filmDur(true);
      if (!fg) {
        fg = true;
        fb = null;
        kon.enabled = true;
      }
    };
    addEventListener('pointerdown', el, true);
    addEventListener('wheel', el, { capture: true, passive: true });
  }

  /* ---------- döngü ---------- */
  function adim(s) {
    $('izle').hidden = mod !== 'ozet';
    $('olcek').hidden = mod !== 'ozet' && mod !== 'yer';
    $('perde').style.opacity = mod === 'yakin' ? 0.6 : 1;
    if (mod === 'yakin') {
      ort.uZ.value += s;
      if (!dur && !surukle) yp.t = yp.t + s * yh;
      const bt = yp.t >= yp.SURE,
        m = bt ? 'Yeniden izle' : dur ? 'Sürdür' : 'Duraklat';
      if ($('oyn').firstChild.textContent !== m) oynYaz(m);
      yp.ciz(s);
      {
        const v = yp.iv,
          n = v.length,
          i = Math.floor((yp.t / yp.SURE) * n),
          g = Math.round((0.25 / yp.SURE) * n);
        let m = 0;
        for (let j = Math.max(0, i - g); j < Math.min(n, i + g); j += 5) m = Math.max(m, Math.abs(v[j]));
        const k = yp.kayma();
        sesAdim(bt ? 0 : m * 0.9, !bt && yp.t >= yp.P.tF && k < yp.P.D - 0.02, false);
      }
      for (const l of tumE) if (l.s.style.display !== 'none') l.s.style.display = 'none';
      if ((sonC += s) > 0.04 || !s) {
        sonC = 0;
        gosterge();
      }
      return;
    }
    ort.uZ.value += s;
    acil = Math.min(1, acil + s / 1.6);
    ort.uAc.value = yum(acil);
    u += (uH - u) * Math.min(1, s * 2.6);
    if (Math.abs(uH - u) < 0.002) u = uH;
    ort.uU.value = u;
    if (document.activeElement !== $('derinlik') || Math.abs(uH - u) > 0.01) $('derinlik').value = u * 100;
    const hh = !hazAcik ? 0 : mod === 'yer' ? 0.55 : mod === 'ozet' ? (oz >= OZS ? 1 : 0.12) : 0;
    haz += (hh - haz) * Math.min(1, s * 1.8);
    ort.uHaz.value = haz;
    fayU.uKis.value +=
      ((mod === 'olay' || mod === 'tetik' || (mod === 'film' && ft > 20 && ft < 139) ? 0.3 : 1) - fayU.uKis.value) *
      Math.min(1, s * 3);
    if (mod === 'film') filmAdim(s);
    const uz = kam.position.distanceTo(kon.target);
    {
      ort.uBy.value = kl(uz / 2, 0.07, 1);
      const nr = kl(uz * 0.05, 0.006, 0.05);
      if (Math.abs(nr / kam.near - 1) > 0.08) {
        kam.near = nr;
        kam.updateProjectionMatrix();
      }
      const b = bo(kon.target.x),
        e = en(kon.target.z),
        q = yamaBul(b, e);
      if (q && mod !== 'film' && uz < (uc ? 0 : 3.4) && !GRP[q.g] && u < 0.3 && (grT -= s) < 0) {
        grT = 4;
        yamaAc(q).catch(() => {});
      }
      let uk = 9;
      for (const q of YAMA) if (q.H) uk = Math.min(uk, Math.max(0, q.b[0] - b, b - q.b[1], q.b[2] - e, e - q.b[3]));
      kon.minDistance = uc ? 0.1 : 0.17 + 0.93 * kl(uk / 0.6);
      for (const q of YAMA) if (q.m) q.m.depthWrite = am.depthWrite;
    }
    ort.uYak.value = kl((7.5 - uz) / 5);
    ort.uW.value = uz * 0.0092;
    am.depthWrite = u < 0.15;
    cer.material.opacity = kl(u * 1.4 - 0.4) * 0.3;
    cer.visible = u > 0.3;
    kon.maxPolarAngle = 1.22 + u * 0.5;
    pm.uniforms.uK.value = mod === 'derin' ? 1 : 0.5;
    if (mod !== 'derin') ort.uYil.value = 9999;
    nok.visible = u > 0.01;
    if (mod === 'olay' && D[sec].art) D[sec].art.visible = u < 0.4;
    for (const d of D) for (const g of d.g) g.perde.visible = u > 0.05;
    if (uc) {
      uc.t += s / uc.s;
      const k = eas(kl(uc.t));
      kam.position.lerpVectors(uc.p0, uc.hp, k);
      kon.target.lerpVectors(uc.h0, uc.hd, k);
      if (uc.t >= 1) uc = null;
    } else if (!az && !dokundu && (mod === 'ozet' || mod === 'olay')) {
      const a = Math.cos(ort.uZ.value * 0.22) * 0.00022 * s * 60,
        p = kam.position.clone().sub(kon.target).applyAxisAngle(THREE.Object3D.DEFAULT_UP, a);
      kam.position.copy(kon.target).add(p);
    }
    if (mod !== 'film' || fg) kon.update();
    if (mod === 'ozet') {
      if (oz < OZS) {
        oz = Math.min(OZS, oz + s);
        if (oz >= OZS) {
          oynar = false;
          oynYaz('Sırayla izle');
        }
      }
      D.forEach((d, i) => {
        const p = oz / OZ - i;
        for (const g of d.g)
          g.uni.uE.value = oz >= OZS ? 1e6 : p < 0 ? -1 : p < 1 ? p * g.son * 1.02 : g.son + (p - 1) * 30;
        if (d.isik) {
          d.isik.visible = p > 0.5 || oz >= OZS;
          const m = d.isik.material.uniforms;
          m.uL.value = oz >= OZS ? 1 : kl((p - 0.5) / 1.1);
          m.uK.value = oz >= OZS ? 0.62 : 0.9;
        }
      });
    }
    if (ev) {
      if (mod !== 'film' && ev.t < ev.top && !dur && !surukle)
        ev.t += s * (hizK === 0 && ev.t > 0 ? 1 : ev.hiz * (hizK || 1));
      {
        const bt = mod === 'olay' ? L >= 1 : ev.t >= ev.top,
          m = bt ? 'Yeniden izle' : dur ? 'Sürdür' : 'Duraklat';
        if ($('oyn').firstChild.textContent !== m) oynYaz(m);
        if (mod === 'olay') D[sec].toz.material.uniforms.uE.value = ev.t;
      }
      ort.uT.value = ev.t;
      ort.uG.value = ev.g * kl((ev.top - ev.t) / 16);
      if (mod !== 'film') for (const g of ev.gs) g.uni.uE.value = ev.t;
      if (mod === 'olay') {
        const d = D[sec];
        if (d.sonra) {
          if (ev.t >= ev.son + 34) {
            const o = oynar;
            olay(sec + 1, o);
          }
        } else if ((ev.t >= ev.son + 40 || ev.t >= ev.top) && !dur && !surukle) {
          L = Math.min(1, L + s / (d.k_.o > 9000 ? 5 : 3.2));
          if (d.art) gun = Math.min(30, gun + s * 5);
          d.isik.material.uniforms.uL.value = L;
          if (d.art) d.art.material.uniforms.uGun.value = gun;
          kayipYaz();
          if (oynar && L >= 1 && (bekle += s) > 3.2) {
            if (sec < D.length - 1) olay(sec + 1, true);
            else ozet(false);
          }
        }
      }
    }
    if (mod === 'derin' && oynar) {
      const y = Math.min(2026.7, ort.uYil.value + s * 1.7);
      yilAta(y);
      if (y >= 2026.7) {
        oynar = false;
        oynYaz('Oynat');
      }
    }
    if ((sonC += s) > 0.05 || !s) {
      sonC = 0;
      gosterge();
    }
    /* S dalgası bakılan yere varınca kamera sarsılır */
    let gv = 0;
    if (ev && ev.t > 0 && ev.t < ev.top) {
      const h = kon.target;
      let ts = 1e9,
        dd = 1e9;
      for (const q of ev.k) {
        const d = Math.hypot(h.x - q[0], h.z - q[1]) * 100;
        ts = Math.min(ts, q[2] + d / VS);
        dd = Math.min(dd, d);
      }
      const y = ev.t - ts;
      gv = y > 0 ? (Math.min(1, y / 3) * Math.exp(-y / 22) * ev.g) / (1 + dd / 90) : 0;
      if (ist) {
        const y = ev.t - ist.ts;
        ism.material.uniforms.uV.value = y > 0 ? 1.6 * Math.exp(-y / 25) : 0;
      }
    }
    sesAdim(gv / 1.5, !!ev && ev.t > 0 && ev.t < ev.son, (mod === 'olay' || mod === 'film') && L > 0);
    {
      const c = $('cet'),
        z = kam.position.distanceTo(kon.target),
        y = u > 0.02 ? 70 + u * 26 : kl(1 - Math.log(z / 0.17) / Math.log(44 / 0.17)) * 66 + 3,
        k = y.toFixed(1) + '%';
      if (c.dataset.y !== k) {
        c.dataset.y = k;
        c.style.setProperty('--y', k);
      }
      const m = u > 0.3 ? 'var(--sec)' : 'var(--hot)';
      if (c.dataset.r !== m) {
        c.dataset.r = m;
        c.style.setProperty('--r', m);
      }
      const t =
        gv > 0.02 && sarsinti && !dur ? `translateX(${(gv * 5 * Math.sin(ort.uZ.value * 47)).toFixed(1)}px)` : '';
      if (c.style.transform !== t) c.style.transform = t;
    }
    if (ist) ism.scale.setScalar(kam.position.distanceTo(ism.position) * 0.055);
    const kp = kam.position.clone();
    if (gv > 0.002 && sarsinti && !dur && !surukle) {
      const z = ort.uZ.value,
        k = gv * uz * 0.0032;
      kam.position.x += k * (Math.sin(z * 41) + 0.6 * Math.sin(z * 67 + 1));
      kam.position.y += k * 0.7 * Math.sin(z * 53 + 2);
      kam.position.z += k * 0.6 * Math.sin(z * 37 + 4);
      kam.updateMatrixWorld();
    }
    etiketle();
    if (bes) bes.render();
    else cz.render(sh, kam);
    kam.position.copy(kp);
  }
  let on = 0;
  let sayK = 0,
    topK = 0,
    kade = 0;
  const dongu = (t) => {
    const dt_ = t - on;
    if (on && dt_ < 400 && !document.hidden) {
      topK += dt_;
      if (++sayK === 70) {
        const o = topK / 70;
        sayK = topK = 0;
        if (o > 26 && kade < 3) {
          kade++;
          if (kade === 2 && bes) {
            bes = null;
          } else cz.setPixelRatio(Math.max(1, cz.getPixelRatio() * 0.72));
          cz.setSize(W, Hh, false);
          if (bes) {
            bes.setPixelRatio(cz.getPixelRatio());
            bes.setSize(W, Hh);
          }
          yp?.boyut(W, Hh);
          ort.uB.value = (Hh * cz.getPixelRatio()) / (2 * Math.tan((kam.fov * Math.PI) / 360));
        }
      }
    }
    adim(Math.min(mod === 'film' ? 0.12 : 0.05, (t - on) / 1000 || 0));
    on = t;
    if (!self.__dur) requestAnimationFrame(dongu);
  };
  W = innerWidth;
  Hh = document.body.clientHeight;
  kam.aspect = W / Hh;
  $('yuk').remove();
  ucus(35.15, 37.2, 19, 0.28, 0, 0);
  if (kayit.mod === 'olay') olay(kayit.sec | 0);
  else ozet(true, 4);
  if (import.meta.env.DEV || import.meta.env.MODE === 'test')
    self.__t = {
      get an() {
        return [anS && anS.i, anB && anB.duration, sesA, sk && sk.c.state];
      },
      filmBasla,
      filmGit,
      filmDur,
      get ft() {
        return ft;
      },
      FE,
      sesAc,
      yamaAc,
      bolge,
      BOL,
      GRP,
      grSira,
      YAMA,
      araziye,
      ucus,
      Y,
      kam,
      kon,
      yakin: fayUstu,
      istKur,
      get yp() {
        return yp;
      },
      sade_,
      adim,
      olay,
      ozet,
      derin,
      tetik,
      tetikle,
      yerSec,
      yilAta,
      IL,
      ilce: () => ILCE,
      ilceSoz,
      D,
      set u(v) {
        u = uH = v;
      },
      set oz(v) {
        oz = v;
      },
      get ev() {
        return ev;
      },
      kay(l, g) {
        L = l;
        gun = g;
      },
      bit() {
        if (uc) {
          uc.t = 1;
        }
        acil = 1;
      },
      hz() {
        haz = hazAcik && mod === 'ozet' ? 1 : mod === 'yer' ? 0.55 : 0;
      },
    };
  filmBag();
  requestAnimationFrame(dongu);
}
const git = (k) =>
  basla(k || {}).catch((e) => {
    console.error(e);
    if ($('yuk')) $('yuk').textContent = 'Harita açılamadı. Tarayıcında WebGL 2 açık mı? Sayfayı yenilemeyi dene.';
  });
git();
