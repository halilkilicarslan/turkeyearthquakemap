// Draws the picture of a post on the 3D map, from a test build: the view "Recent earthquakes" with this one earthquake.
import { launch, openPage, serve, showScene } from '../lib/render.mjs';

// The labels of the map are made for this size. The picture is twice as large, 1600 × 900.
const VIEW = { viewport: { width: 800, height: 450 }, deviceScaleFactor: 2 };

const STYLE = `
  body > :not(#scene, #labels, #post, #nearest) { visibility: hidden !important; }
  #labels span, #nearest { font-size: 15px; }
  #nearest { position: absolute; font-weight: 600; transform: translate(-50%, -50%); text-shadow: 0 0 3px #000, 0 1px 5px #000; }
  #post { position: absolute; inset: auto 0 0; z-index: 9; display: flex; gap: 20px; align-items: end; padding: 70px 28px 20px;
    background: linear-gradient(transparent, rgb(0 0 0 / 0.82) 55%); }
  #post b { display: block; font-size: 60px; font-weight: 750; line-height: 0.95; letter-spacing: -0.03em; }
  #post b + span { font-size: 12px; }
  #post div { flex: 1; font-size: 14px; line-height: 1.3; }
  #post strong { display: block; font-size: 19px; font-weight: 600; }
  #post div span { display: block; }
  #post span { color: rgb(255 255 255 / 0.8); }
  #post > span { font-size: 13px; line-height: 1.4; text-align: right; white-space: pre; }`;

/** The camera stays a little inside the map, around it everything is black. */
const cameraFor = ({ lon, lat }) => [Math.min(42.6, Math.max(28, lon)), Math.min(41.2, Math.max(36, lat - 0.35))];

/** Runs in the page. */
function writeCaption({ words, nearest }) {
  for (const label of document.querySelectorAll('#labels span'))
    if (/^M \d/.test(label.textContent)) label.style.display = 'none'; // the caption has the magnitude
  const add = (parent, tag, text = '') => {
    const element = document.createElement(tag);
    element.textContent = text;
    parent.append(element);
    return element;
  };
  const post = add(document.body, 'section');
  post.id = 'post';
  const magnitude = add(post, 'p');
  magnitude.style.margin = 0;
  add(magnitude, 'b', words.magnitudeTr);
  add(magnitude, 'span', 'büyüklük / magnitude');
  const place = add(post, 'div');
  add(place, 'strong', words.tr);
  add(place, 'span', words.en);
  add(place, 'span', `${words.dayTr} / ${words.dayEn} ${words.time} (UTC+3)`);
  add(post, 'span', 'turkeyearthquakemap.app\nVeri / Data: EMSC');
  if (!nearest) return;
  // The district that the text names, if the map has no label for it.
  if ([...document.querySelectorAll('#labels span')].some((label) => label.firstChild?.textContent === nearest.name))
    return;
  const { camera, groundY, lonToX, latToZ } = __test,
    { lon, lat } = nearest,
    { x, y } = camera.position.clone().set(lonToX(lon), groundY(lon, lat), latToZ(lat)).project(camera);
  const label = add(document.body, 'div', nearest.name);
  label.id = 'nearest';
  label.style.left = `${((x + 1) / 2) * innerWidth}px`;
  label.style.top = `${((1 - y) / 2) * innerHeight}px`;
}

/** A JPEG of about half a megabyte. X takes up to 5 MB. */
export async function drawPicture(build, quake, words) {
  const server = await serve({ build });
  const browser = await launch();
  try {
    const page = await openPage(browser, `${server.origin}/build/index.html`, { ...VIEW, webFonts: true });
    // Drawn as one of the last 24 hours, also when the trial takes an older one.
    await page.clock.setFixedTime(quake.time + 60_000);
    const { id, lon, lat, depth, magnitude, time, type } = quake;
    const properties = { lon, lat, depth, mag: magnitude, time: new Date(time).toISOString(), evtype: type };
    await page.route('https://www.seismicportal.eu/**', (route) =>
      route.fulfill({ json: { features: [{ id, properties }] } }),
    );
    await showScene(
      page,
      `await __test.showRecent();
      __test.finishTransitions();
      __test.step(.05);
      document.querySelector('[data-recent]').click();
      __test.flyTo(${cameraFor(quake)}, 6.2, .55, 0, 0);`,
    );
    await page.addStyleTag({ content: STYLE });
    await page.evaluate(writeCaption, { words, nearest: words.nearest });
    await page.evaluate(() => document.fonts.ready);
    return await page.screenshot({ type: 'jpeg', quality: 88 });
  } finally {
    await browser.close();
    server.close();
  }
}
