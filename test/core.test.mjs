import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, gini, entropy, formatClock, summaryText } from '../src/core.mjs';
import { STRINGS } from '../src/i18n.mjs';

const P = (...names) => names.map((n) => ({ id: n, name: n }));
const turn = (speakerId, start, end) => ({ speakerId, start, end });
const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test('known values: Gini equal=0, one-takes-all (n=4)=0.75', () => {
  close(gini([10, 10, 10, 10]), 0);
  close(gini([0, 0, 0, 40]), 0.75);
  close(gini([0, 10]), 0.5);
});

test('known values: entropy of 4 equal shares = ln4, effective speakers = 4', () => {
  close(entropy([0.25, 0.25, 0.25, 0.25]), Math.log(4));
  const r = analyze(P('a', 'b', 'c', 'd'),
    [turn('a', 0, 60), turn('b', 60, 120), turn('c', 120, 180), turn('d', 180, 240)]);
  close(r.normalizedEntropy, 1);
  close(r.effectiveSpeakers, 4);
  assert.equal(r.verdict, 'balanced');
});

test('role-weighted fair share: presenter expected to talk 2x a participant', () => {
  const r = analyze(
    [{ id: 'lead', name: 'Lead', role: 'presenter' }, { id: 'dev', name: 'Dev' },
     { id: 'fac', name: 'Fac', role: 'facilitator' }],
    [turn('lead', 0, 200), turn('dev', 200, 300), turn('fac', 300, 350)]);
  const lead = r.people.find((p) => p.id === 'lead');
  close(lead.fairShare, 2 / 3.5);
  close(lead.share, 200 / 350);
  close(lead.dominance, (200 / 350) / (2 / 3.5)); // = 1.0 exactly: on fair share
  assert.equal(r.verdict, 'balanced');
});

test('dominance verdict needs dominance>=2 AND share>=40% (Katrinis factor)', () => {
  const r = analyze(P('a', 'b', 'c', 'd'),
    [turn('a', 0, 400), turn('b', 400, 460), turn('c', 460, 520), turn('d', 520, 580)]);
  assert.equal(r.verdict, 'one-voice-dominates');
  assert.equal(r.topSpeakerId, 'a');
  assert.ok(r.effectiveSpeakers < 2.7, `effective ${r.effectiveSpeakers}`);
});

test('refuses to judge under 60s of talk', () => {
  const r = analyze(P('a', 'b'), [turn('a', 0, 30)]);
  assert.equal(r.verdict, 'not-enough-data');
  assert.equal(r.inviteNextId, null);
});

test('invite-next is the person owed the most airtime vs fair share', () => {
  const r = analyze(P('a', 'b', 'c'),
    [turn('a', 0, 180), turn('b', 180, 300)]); // c silent, owed 100s
  assert.equal(r.inviteNextId, 'c');
  assert.deepEqual(r.silentIds, ['c']);
  assert.equal(r.verdict, 'quiet-voices');
});

test('turn stats, silence, clock, summary', () => {
  const r = analyze(P('a', 'b'), [turn('a', 0, 90), turn('a', 100, 130), turn('b', 130, 250)],
    { sessionSeconds: 300 });
  const a = r.people.find((p) => p.id === 'a');
  assert.equal(a.turns, 2); assert.equal(a.longestTurn, 90); close(a.avgTurn, 60);
  assert.equal(r.silenceSeconds, 60);
  assert.equal(formatClock(125), '2:05');
  assert.match(summaryText(r), /No recording/);
});

test('validation: duplicates, unknown speaker, negative turn, bad weight', () => {
  assert.throws(() => analyze(P('a', 'a'), []), /duplicate/);
  assert.throws(() => analyze(P('a', 'b'), [turn('z', 0, 1)]), /unknown/);
  assert.throws(() => analyze(P('a', 'b'), [turn('a', 5, 1)]), />= start/);
  assert.throws(() => analyze([{ id: 'a', weight: 0 }, { id: 'b' }], []), /weight/);
  assert.throws(() => analyze(P('a'), []), /at least 2/);
});

test('property (seeded, 300 cases): shares sum to 1, Gini/entropy in bounds', () => {
  let seed = 42;
  const rand = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
  for (let i = 0; i < 300; i++) {
    const n = 2 + Math.floor(rand() * 7);
    const people = Array.from({ length: n }, (_, k) => ({ id: `p${k}`, name: `P${k}`,
      weight: 0.25 + rand() * 2 }));
    const turns = [];
    let t = 0;
    for (let k = 0; k < 20; k++) {
      const dur = Math.floor(rand() * 120);
      turns.push(turn(`p${Math.floor(rand() * n)}`, t, t + dur));
      t += dur;
    }
    const r = analyze(people, turns);
    if (r.talkSeconds > 0) close(r.people.reduce((s, p) => s + p.share, 0), 1, 1e-9);
    assert.ok(r.gini >= -1e-12 && r.gini <= (n - 1) / n + 1e-12, `gini ${r.gini}`);
    assert.ok(r.normalizedEntropy >= 0 && r.normalizedEntropy <= 1 + 1e-12);
    assert.ok(r.effectiveSpeakers >= 1 - 1e-9 && r.effectiveSpeakers <= n + 1e-9);
    close(r.people.reduce((s, p) => s + p.deficitSeconds, 0), 0, 1e-6);
  }
});

test('i18n parity: en/hi/mr have identical keys, none empty', () => {
  const keys = Object.keys(STRINGS.en).sort();
  for (const lang of ['hi', 'mr']) assert.deepEqual(Object.keys(STRINGS[lang]).sort(), keys);
  for (const lang of Object.keys(STRINGS))
    for (const k of keys) assert.ok(STRINGS[lang][k].trim().length > 0, `${lang}.${k}`);
});
