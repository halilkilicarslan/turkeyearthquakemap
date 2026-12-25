// The shaking at a point: the light wave first, longer for a large earthquake, never regular. Runs without a browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groundMotion, groundSway, noise, quakeSize } from '../../src/shaking.js';

/** An earthquake that breaks at one point, seen from the given number of kilometres away. */
const motionAt = (time, magnitude = 7, km = 60) =>
  groundMotion({ time, end: 90, strength: 1, size: quakeSize(magnitude), sources: [[0, 0, 0]] }, km / 100, 0);

test('shaking: the light tremor arrives before the strong wave', () => {
  // 60 km: the P wave needs 10 seconds, the S wave 17.
  assert.deepEqual([motionAt(9).tremor, motionAt(9).shaking], [0, 0]);
  const { tremor, shaking, peak } = motionAt(14);
  assert.equal(shaking, 0);
  assert.ok(tremor > 0 && tremor < peak / 4);
  assert.ok(motionAt(21).shaking > 3 * tremor);
  assert.ok(motionAt(30).tremor < tremor / 20, 'the tremor gives way to the strong wave');
});

test('shaking: a large earthquake shakes for longer', () => {
  const left = (magnitude) => motionAt(50, magnitude).shaking / motionAt(21, magnitude).shaking;
  assert.ok(left(7.9) > 2 * left(5.3));
});

test('shaking: nothing moves before the rupture and after the end', () => {
  for (const time of [-5, 0, 90, 200]) assert.equal(motionAt(time).shaking + motionAt(time).tremor, 0);
});

test('shaking: the movement stays within bounds and does not repeat', () => {
  const values = Array.from({ length: 4000 }, (_, i) => noise(i / 10, 3));
  assert.ok(values.every((value) => Math.abs(value) <= 1));
  assert.ok(Math.abs(values.reduce((a, b) => a + b) / values.length) < 0.1, 'the camera does not drift');
  for (let shift = 20; shift < 400; shift++) {
    let product = 0,
      power = 0;
    for (let i = 0; i < 3000; i++) {
      product += values[i] * values[i + shift];
      power += values[i] ** 2;
    }
    assert.ok(product / power < 0.5, `repeats after ${shift / 10}`);
  }
  assert.deepEqual(groundSway(3, { tremor: 0, shaking: 0 }, 1).map(Math.abs), [0, 0, 0]);
});
