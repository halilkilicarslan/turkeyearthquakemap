// Consistency of the texts and numbers in src/content. Runs without a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CLOSEUPS, CLOSEUP_NAMES, EARTHQUAKES } from '../../src/content/earthquakes.js';
import { CAMERA_KEYS, CAPTIONS, CHAPTERS, FILM_LENGTH, NARRATION_CUES } from '../../src/content/film.js';
import { distanceKm, insideMap } from './helpers.mjs';

const ruptures = JSON.parse(readFileSync('public/data/ruptures.json', 'utf8'));
const number = (value) => value.toLocaleString('tr-TR');

test('earthquakes are in order of time and have unique ids', () => {
  assert.equal(new Set(EARTHQUAKES.map((quake) => quake.id)).size, EARTHQUAKES.length);
  const years = EARTHQUAKES.map((quake) => quake.year);
  assert.deepEqual(
    years,
    [...years].sort((a, b) => a - b),
  );
});

for (const quake of EARTHQUAKES)
  test(`${quake.id} ${quake.name}: record is complete`, () => {
    for (const field of ['name', 'magnitudeText', 'date']) assert.ok(quake[field], `${field} is missing`);
    assert.equal(quake.story.length, 3, 'the story has three steps');
    for (const step of quake.story) assert.ok(step.length < 230 && /[.]$/.test(step), `"${step}"`);
    assert.ok(quake.magnitude > 6 && quake.magnitude < 8, `magnitude ${quake.magnitude}`);
    assert.ok(insideMap(...quake.epicentre), 'epicentre is outside the map');

    const rupture = ruptures.find((entry) => entry.id === quake.id);
    assert.ok(rupture, 'has no line in ruptures.json');
    const distance = Math.min(...rupture.paths.flat().map((point) => distanceKm(point, quake.epicentre)));
    assert.ok(distance < 30, `epicentre is ${Math.round(distance)} km away from the rupture`);

    if (!quake.losses) return assert.ok(quake.hasFollowUp, 'losses are missing');
    const { deaths, buildings, provinces, note } = quake.losses;
    for (const [label, count] of buildings) assert.ok(label && count > 0, `building count "${label}"`);
    for (const [name, longitude, latitude, count] of provinces)
      assert.ok(name && count > 0 && insideMap(longitude, latitude), `province "${name}"`);
    const sum = provinces.reduce((total, province) => total + province[3], 0);
    assert.ok(Math.abs(sum / deaths - 1) < 0.1, `provinces add up to ${sum}, total is ${deaths}`);
    assert.ok(note, 'the note that explains the sources is missing');
  });

test('close-ups belong to an earthquake and have a name', () => {
  assert.deepEqual(Object.keys(CLOSEUPS).sort(), Object.keys(CLOSEUP_NAMES).sort());
  for (const id of Object.keys(CLOSEUPS)) assert.ok(EARTHQUAKES.some((quake) => quake.id === id));
});

test('the narrator reads every step of a story in one go', () => {
  for (const { id, story, voice } of EARTHQUAKES) {
    assert.equal(voice.length, story.length, id);
    voice.forEach(([start, duration], i) => {
      if (i) assert.ok(start >= voice[i - 1][0] + voice[i - 1][1], `${id}: step ${i} starts too early`);
      const speed = story[i].split(' ').length / duration;
      assert.ok(speed > 1 && speed < 3.5, `${id}: step ${i} has ${speed.toFixed(1)} words per second`);
    });
  }
});

test('film: camera keys and chapters move forward and end with the film', () => {
  for (const times of [CAMERA_KEYS.map((key) => key[0]), CHAPTERS])
    times.forEach((time, index) => index && assert.ok(time > times[index - 1], `${time} follows ${times[index - 1]}`));
  assert.equal(CAMERA_KEYS.at(-1)[0], FILM_LENGTH);
});

test('film: captions and narration do not overlap', () => {
  CAPTIONS.forEach(([start, end], index) => {
    assert.ok(start < end && end <= FILM_LENGTH, `caption at ${start}`);
    if (index) assert.ok(start >= CAPTIONS[index - 1][1], `caption at ${start} overlaps the previous one`);
  });
  NARRATION_CUES.forEach(([start, , duration], index) => {
    const next = NARRATION_CUES[index + 1]?.[0] ?? FILM_LENGTH;
    assert.ok(start + duration <= next, `narration at ${start} runs into the next one`);
  });
});

test('film: numbers in the captions match the earthquake cards', () => {
  const text = CAPTIONS.map((caption) => caption.slice(2).join(' ')).join('\n');
  const find = (id) => EARTHQUAKES.find((quake) => quake.id === id);
  for (const id of ['1999a', '2023b']) assert.ok(text.includes(`${number(find(id).losses.injured)} yaralı`), id);
  for (const id of ['1942', '1943', '1944', '1957', '1967']) {
    const quake = find(id);
    const line = `${quake.shortName ?? quake.name}, ${quake.magnitudeText}`;
    assert.ok(text.includes(line), `"${line}" is not in the film`);
  }
});
