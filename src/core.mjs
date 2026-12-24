// Speaking Share Meter core — pure, zero-dependency, runs in browser and Node.
//
// Fair share is role-weighted: a presenter is *expected* to talk more than a
// facilitator, so "equal seconds" is the wrong target. Each participant has a
// weight; fair share = weight / total weight. Dominance factor = actual share
// / fair share (Katrinis et al. 2007 use the same ratio; >=2 means speaking at
// least twice one's fair share).
//
// Inequality is reported two ways that fail differently:
//  - Gini coefficient of talk seconds (0 = equal, max (n-1)/n).
//  - Normalised Shannon entropy of shares (1 = perfectly even) and the
//    "effective number of speakers" exp(H): a 6-person meeting can behave
//    like 2.3 speakers, which is the number people actually feel.

export const ROLE_WEIGHTS = Object.freeze({
  presenter: 2,
  participant: 1,
  facilitator: 0.5,
  observer: 0.25,
});

export function gini(values) {
  const xs = [...values].sort((a, b) => a - b);
  const n = xs.length;
  const total = xs.reduce((s, x) => s + x, 0);
  if (n === 0 || total <= 0) return 0;
  let weighted = 0;
  xs.forEach((x, i) => { weighted += (i + 1) * x; });
  return (2 * weighted) / (n * total) - (n + 1) / n;
}

export function entropy(shares) {
  let h = 0;
  for (const p of shares) if (p > 0) h -= p * Math.log(p);
  return h;
}

/**
 * @param {Array<{id:string,name:string,role?:string,weight?:number}>} participants
 * @param {Array<{speakerId:string,start:number,end:number}>} turns  seconds, end>=start
 * @param {{sessionSeconds?:number}} [opts]
 */
export function analyze(participants, turns, opts = {}) {
  if (!Array.isArray(participants) || participants.length < 2) {
    throw new RangeError('need at least 2 participants');
  }
  const ids = new Set();
  const people = participants.map((p) => {
    if (!p || typeof p.id !== 'string' || !p.id) throw new TypeError('participant id required');
    if (ids.has(p.id)) throw new RangeError(`duplicate participant id: ${p.id}`);
    ids.add(p.id);
    const weight = p.weight ?? ROLE_WEIGHTS[p.role ?? 'participant'];
    if (!(weight > 0) || !Number.isFinite(weight)) throw new RangeError(`weight must be > 0 for ${p.id}`);
    return { id: p.id, name: p.name || p.id, role: p.role || 'participant', weight,
             talkSeconds: 0, turns: 0, longestTurn: 0 };
  });
  const byId = new Map(people.map((p) => [p.id, p]));
  let talkSeconds = 0;
  for (const t of turns ?? []) {
    const person = byId.get(t.speakerId);
    if (!person) throw new RangeError(`unknown speakerId: ${t.speakerId}`);
    const dur = t.end - t.start;
    if (!Number.isFinite(dur) || dur < 0) throw new RangeError('turn end must be >= start');
    person.talkSeconds += dur;
    person.turns += 1;
    person.longestTurn = Math.max(person.longestTurn, dur);
    talkSeconds += dur;
  }
  const totalWeight = people.reduce((s, p) => s + p.weight, 0);
  for (const p of people) {
    p.share = talkSeconds > 0 ? p.talkSeconds / talkSeconds : 0;
    p.fairShare = p.weight / totalWeight;
    p.dominance = p.fairShare > 0 ? p.share / p.fairShare : 0;
    p.expectedSeconds = p.fairShare * talkSeconds;
    p.deficitSeconds = p.expectedSeconds - p.talkSeconds; // >0 = owed airtime
    p.avgTurn = p.turns ? p.talkSeconds / p.turns : 0;
  }
  const shares = people.map((p) => p.share);
  const h = entropy(shares);
  const sessionSeconds = opts.sessionSeconds ?? talkSeconds;
  const silent = people.filter((p) => p.talkSeconds === 0).map((p) => p.id);
  const top = [...people].sort((a, b) => b.share - a.share)[0];
  const inviteNext = [...people].sort((a, b) => b.deficitSeconds - a.deficitSeconds)[0];

  // Verdict refuses to judge tiny samples: under 60s of talk or a single
  // speaker, any "dominance" label would be noise dressed as insight.
  let verdict;
  if (talkSeconds < 60 || people.filter((p) => p.talkSeconds > 0).length < 2) verdict = 'not-enough-data';
  else if (top.dominance >= 2 && top.share >= 0.4) verdict = 'one-voice-dominates';
  else if (silent.length > 0 || inviteNext.deficitSeconds > 0.25 * talkSeconds) verdict = 'quiet-voices';
  else verdict = 'balanced';

  return {
    talkSeconds,
    sessionSeconds,
    silenceSeconds: Math.max(0, sessionSeconds - talkSeconds),
    gini: gini(people.map((p) => p.talkSeconds)),
    entropy: h,
    normalizedEntropy: people.length > 1 ? h / Math.log(people.length) : 0,
    effectiveSpeakers: Math.exp(h),
    verdict,
    topSpeakerId: top.id,
    inviteNextId: verdict === 'not-enough-data' ? null : inviteNext.id,
    silentIds: silent,
    people: [...people].sort((a, b) => b.talkSeconds - a.talkSeconds),
  };
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function summaryText(result, labels = {}) {
  const L = { title: 'Speaking share', verdict: 'Verdict', invite: 'Invite next', ...labels };
  const lines = [`${L.title} — ${formatClock(result.talkSeconds)} of talk, ` +
    `effective speakers ${result.effectiveSpeakers.toFixed(1)}, Gini ${result.gini.toFixed(2)}`];
  for (const p of result.people) {
    lines.push(`${p.name}: ${(p.share * 100).toFixed(0)}% (fair ${(p.fairShare * 100).toFixed(0)}%, ` +
      `${formatClock(p.talkSeconds)}, ${p.turns} turns)`);
  }
  lines.push(`${L.verdict}: ${result.verdict}`);
  if (result.inviteNextId) {
    const p = result.people.find((x) => x.id === result.inviteNextId);
    lines.push(`${L.invite}: ${p.name}`);
  }
  lines.push('Measured by tap-timing only. No recording, no transcript.');
  return lines.join('\n');
}
