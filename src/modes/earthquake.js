// One earthquake: card, losses and terrain close-up.
import { t } from '../language.js';
import { $, clamp, escapeHtml, formatNumber, reducedMotion, smoothstep } from '../utils.js';
import { distanceKm } from '../geo.js';
import { state } from '../state.js';
import { EARTHQUAKES } from '../content/earthquakes.js';
import { SATELLITE_QUAKES } from '../content/satellite.js';
import { CITIES } from '../content/cities.js';
import { groundY, patchAt } from '../scene/height.js';
import { intensityInfo, loadIntensity } from '../scene/intensity.js';
import { intensityNote } from '../content/intensity.js';
import { EARTHQUAKE_LINKS } from '../content/links.js';
import { AFAD_VALUES } from '../content/afad.js';
import { loadPatch } from '../scene/patches.js';
import { flyTo } from '../camera.js';
import {
  detailsButton,
  detailsPanel,
  setBreadcrumb,
  setPlayButton,
  shareButton,
  updateSpeedButton,
} from '../ui/panel.js';
import { resetView } from './reset.js';
import { startQuake } from '../waves.js';
import { showRecords } from '../recorded-stations.js';
import { placeStation } from '../station.js';
import { listenLabel, soundOn, turnSoundOn } from '../film/sound.js';
import { loadStoryVoice, restartStoryVoice } from '../story-voice.js';
import { canShare } from '../address.js';

const SHARE_BUTTON = shareButton(t('Bu depremin bağlantısını paylaş', 'Share a link to this earthquake'));

/** The page of this earthquake, see scripts/pages. The English map is one folder deeper or at the root of its domain. */
const pageOf = (quake) => t('deprem/', '../earthquake/') + EARTHQUAKE_LINKS[EARTHQUAKES.indexOf(quake)] + '/';

/** Line below the magnitude of the card, empty if AFAD has the same number. */
function afadMagnitudeText({ id, magnitudeText }) {
  const [magnitude, scale, cardScale] = AFAD_VALUES[id]?.magnitude ?? [];
  if (!magnitude) return '';
  const value = `${formatNumber(magnitude, 1)} ${scale}`,
    onCard = `${magnitudeText} ${cardScale}`;
  return t(`AFAD: ${value}, burada ${onCard}`, `AFAD: ${value}, here ${onCard}`);
}

/** Line below the number of deaths, empty if AFAD has the same number. */
function afadDeathsText({ id }) {
  const deaths = AFAD_VALUES[id]?.deaths;
  return deaths ? `AFAD: ${formatNumber(deaths)}` : '';
}

/** Sentence in the details if the two magnitudes are on different scales. */
function scaleNote({ id }) {
  const [, scale, cardScale] = AFAD_VALUES[id]?.magnitude ?? [];
  return scale === cardScale
    ? ''
    : t(
        'Ms ve Mw iki ayrı büyüklük ölçeğidir, aynı deprem için farklı sayı verebilir.',
        'Ms and Mw are two magnitude scales, they can give different numbers for the same earthquake.',
      );
}

function renderEarthquakeCard(quake) {
  const losses = quake.losses,
    afadLine = (text) => (text ? `<p class="afad">${escapeHtml(text)}</p>` : ''),
    damageRow = ([label], i) =>
      `<div><span>${escapeHtml(label)}<b id="loss-count-${i}">0</b></span><u><i id="loss-bar-${i}" style="width:0"></i></u></div>`;
  $('card').innerHTML =
    `<div class="card-scroll"><div class="card-head"><h2>${escapeHtml(quake.name)}</h2>${canShare ? SHARE_BUTTON : ''}</div>` +
    `<p id="quake-date" data-message aria-live="polite">${escapeHtml(quake.date)}, ${t(`${escapeHtml(quake.magnitudeText)} büyüklüğünde`, `magnitude ${escapeHtml(quake.magnitudeText)}`)}</p>` +
    afadLine(afadMagnitudeText(quake)) +
    `<div id="story">${quake.story.map((step) => `<p>${escapeHtml(step)}</p>`).join('')}</div>` +
    detailsButton(
      (quake.voice ? `<button class="link-button" data-listen><span>${listenLabel()}</span></button>` : '') +
        (quake.terrainView
          ? `<button class="link-button" data-terrain><span>${t('Araziye yaklaş', 'Closer to the terrain')}</span></button>`
          : '') +
        (quake.hasFollowUp || quake.isFollowUp
          ? `<button class="link-button" data-displacement><span>${t('Yer nasıl kaydı', 'How the ground moved')}</span></button>`
          : '') +
        (SATELLITE_QUAKES.includes(quake.id)
          ? `<button class="link-button" data-satellite><span>${t('Uydu görüntüleri', 'Satellite images')}</span></button>`
          : ''),
    ) +
    (losses
      ? `<div id="losses" style="visibility:hidden"><div class="deaths"><strong id="loss-deaths">0</strong><span>${t('can kaybı', losses.deaths === 1 ? 'death' : 'deaths')}</span></div>${afadLine(afadDeathsText(quake))}${losses.injured ? `<div class="injured"><span id="loss-injured">0</span> ${t('yaralı', 'injured')}</div>` : ''}<div class="bars">${losses.buildings.slice(0, 1).map(damageRow).join('')}</div></div>`
      : '') +
    detailsPanel(
      (quake.slip
        ? `<p>${t(`Yer, fay boyunca en çok ${formatNumber(quake.slip, 1)} metre kaydı.`, `Along the fault, the ground slipped by up to ${formatNumber(quake.slip, 1)} metres.`)}</p>`
        : '') +
        (losses && losses.buildings.length > 1
          ? `<div class="bars">${losses.buildings
              .slice(1)
              .map((item, i) => damageRow(item, i + 1))
              .join('')}</div>`
          : '') +
        (losses && losses.provinces.length > 1
          ? `<h3>${t('Can kaybı, illere göre', 'Deaths by province')}</h3><div class="list">${[...losses.provinces]
              .sort((a, b) => b[3] - a[3])
              .slice(0, 5)
              .map((row) => `<div><span>${escapeHtml(row[0])}</span><b>${formatNumber(row[3])}</b></div>`)
              .join('')}</div>`
          : '') +
        (losses
          ? `<p class="note">${escapeHtml([losses.note, scaleNote(quake)].filter(Boolean).join(' '))} ${t('Her ışık on can.', 'Each light is ten lives.')}</p>`
          : '') +
        `<p class="note">${escapeHtml(intensityNote(intensityInfo(quake)))}</p>` +
        `<p class="note">${t('Haritaya dokun, o noktanın sarsıntısını gör.', 'Choose a point on the map to see how it was shaken.')}</p>`,
    ) +
    `</div><a class="page-link" href="${pageOf(quake)}">${t('Bütün sayılar ve kaynaklar', 'All numbers and sources')}</a>`;
  $('card').hidden = false;
  $('card').scrollTop = 0;
}

export async function toggleTerrainClose(button) {
  const quake = EARTHQUAKES[state.selected],
    index = state.selected,
    patch = patchAt(quake.terrainView[0], quake.terrainView[1]),
    label = button.firstChild;
  if (state.terrainClose) {
    state.terrainClose = false;
    label.textContent = t('Araziye yaklaş', 'Closer to the terrain');
    flyTo(quake.view[0], quake.view[1], quake.view[2], 0.74, 0, 2.4);
    return;
  }
  if (!patch.heights) label.textContent = t('Arazi yükleniyor', 'Loading the terrain');
  try {
    await loadPatch(patch);
  } catch {
    label.textContent = t('Yüklenemedi, yeniden dene', 'Not loaded, try again');
    return;
  }
  if (state.mode !== 'earthquake' || state.selected !== index) return;
  state.terrainClose = true;
  label.textContent = t('Uzaktan bak', 'Back to the overview');
  flyTo(
    quake.terrainView[0],
    quake.terrainView[1],
    quake.terrainView[2],
    quake.terrainView[3],
    quake.terrainView[4],
    3.2,
    groundY(quake.terrainView[0], quake.terrainView[1]) * 0.6,
  );
  if (state.quake && !quake.isFollowUp) replayEarthquake();
}

/** Runs the animation of the selected earthquake again and leaves the camera alone. */
export function replayEarthquake() {
  const quake = EARTHQUAKES[state.selected];
  for (const rupture of quake.ruptures) rupture.uniforms.uE.value = -1;
  followStory(quake);
  state.lossProgress = 0;
  state.aftershockDay = 0;
  state.waited = 0;
  state.playing = false;
  state.paused = false;
  if (reducedMotion) showResult();
  if (quake.aftershocks) quake.aftershocks.material.uniforms.uDay.value = 0;
  if (quake.lights) quake.lights.material.uniforms.uL.value = 0;
  updateLosses();
  updateSpeedButton();
}

/** Without motion: the result at once. */
function showResult() {
  state.quake.time = state.quake.end;
  state.lossProgress = 1;
  state.aftershockDay = 30;
}

/** Seconds of the animation between the first earthquake of 6 February 2023 and the second one. */
export const FOLLOW_UP_DELAY = 34;

/** index: position in EARTHQUAKES or the id of an earthquake */
export function showEarthquake(index, playAll = false) {
  if (typeof index === 'string') index = EARTHQUAKES.findIndex((quake) => quake.id === index);
  state.terrainClose = false;
  resetView();
  state.mode = 'earthquake';
  state.selected = index;
  state.playing = playAll;
  const quake = EARTHQUAKES[index];
  EARTHQUAKES.forEach((other, otherIndex) =>
    other.ruptures.forEach((rupture) => {
      rupture.group.visible = true;
      if (otherIndex > index || (quake.blind && otherIndex < index)) rupture.uniforms.uE.value = -1;
    }),
  );
  const buttonIndex = quake.isFollowUp ? index - 1 : index;
  const button = $('quake-' + buttonIndex);
  button.setAttribute('aria-current', 'true');
  $('quake-list').scrollTo({
    left: button.offsetLeft - $('quake-list').offsetLeft - 90,
    behavior: reducedMotion ? 'auto' : 'smooth',
  });
  setBreadcrumb([
    quake.isFollowUp || quake.hasFollowUp
      ? t('2023 depremleri', '2023 earthquakes')
      : `${quake.year} ${quake.shortName || quake.name}`,
  ]);
  renderEarthquakeCard(quake);
  flyTo(quake.view[0], quake.view[1], quake.view[2], 0.74, ((index % 3) - 1) * 0.2, 2.6);
  loadIntensity(quake);
  startQuake(quake.ruptures, quake.magnitude, undefined, quake.ruptureKm);
  followStory(quake);
  if (quake.isFollowUp) EARTHQUAKES[index - 1].ruptures.forEach((rupture) => (rupture.uniforms.uSelected.value = 1));
  quake.dust.visible = true;
  {
    const nearestCity = [...CITIES]
      .map((city) => [distanceKm([city[1], city[2]], quake.epicentre), city])
      .sort((a, b) => a[0] - b[0])
      .find((entry) => (quake.stationCity ? entry[1][0] === quake.stationCity : entry[0] > 70))[1];
    placeStation(nearestCity[1], nearestCity[2], nearestCity[0]);
    showRecords(quake.id);
  }
  if (quake.lights) quake.lights.visible = true;
  if (quake.aftershocks) {
    quake.aftershocks.visible = true;
    quake.aftershocks.material.uniforms.uDay.value = 0;
  }
  if (reducedMotion) showResult();
  setPlayButton('pause');
  updateSpeedButton();
}

/** The visitor chose an earthquake: its narrator starts, unless the sound was turned off before. */
export function selectEarthquake(index, playAll) {
  turnSoundOn();
  showEarthquake(index, playAll);
}

const READING_SPEED = 3.2; // words per second

const BREATH = 0.6; // seconds between two steps of the narrator

const readingTime = (text) => Math.max(2.6, text.split(' ').length / READING_SPEED);

/** The animation takes as long as the text: one step before the rupture, one while it grows, one afterwards. */
function followStory({ id, story, voice, hasFollowUp, pointOnly }) {
  const times = soundOn && voice ? voice.map(([, duration]) => duration + BREATH) : story.map(readingTime),
    // Without a rupture there is nothing to tell before it.
    [before, during, after] = pointOnly ? [0.5, ...times] : times,
    { quake } = state;
  restartStoryVoice();
  if (soundOn) {
    loadStoryVoice(id);
    const next = EARTHQUAKES[state.selected + 1];
    if (next && (hasFollowUp || state.playing)) loadStoryVoice(next.id);
  }
  quake.speedAfter = hasFollowUp
    ? FOLLOW_UP_DELAY / after
    : pointOnly
      ? (quake.end - quake.ruptureEnd) / 3
      : quake.end / 8;
  quake.playbackSpeed = quake.ruptureEnd / during;
  quake.time = -quake.playbackSpeed * before;
}

/** Each step of the story appears with the part of the animation it tells. */
export function updateStory() {
  const { time, ruptureEnd } = state.quake,
    phase = state.lossProgress > 0 || time > ruptureEnd ? 2 : time > 0 ? 1 : 0,
    step = EARTHQUAKES[state.selected].pointOnly ? Math.max(0, phase - 1) : phase;
  state.storyStep = step;
  if (phase === 2 && state.quake.speedAfter) {
    state.quake.playbackSpeed = state.quake.speedAfter;
    state.quake.speedAfter = 0;
    updateSpeedButton();
  }
  [...($('story')?.children ?? [])].forEach((paragraph, i) => {
    paragraph.classList.toggle('shown', i <= step);
    paragraph.classList.toggle('current', i === step);
  });
}

export function updateLosses() {
  const losses = EARTHQUAKES[state.selected].losses;
  if (!losses || !$('losses')) return;
  $('losses').style.visibility = state.lossProgress > 0 ? 'visible' : 'hidden';
  const progress = smoothstep(clamp(state.lossProgress));
  $('loss-deaths').textContent = formatNumber(Math.round(losses.deaths * progress));
  if ($('loss-injured')) $('loss-injured').textContent = formatNumber(Math.round(losses.injured * progress));
  const largest = Math.max(...losses.buildings.map((item) => item[1]));
  losses.buildings.forEach(([, count], i) => {
    $('loss-count-' + i).textContent = formatNumber(Math.round(count * progress));
    $('loss-bar-' + i).style.width = (count / largest) * progress * 100 + '%';
  });
}
