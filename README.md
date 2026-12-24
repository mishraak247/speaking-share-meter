# Speaking Share Meter

**Who actually talked in this meeting — measured without recording anyone.**

[![CI](https://github.com/mishraak247/speaking-share-meter/actions/workflows/ci.yml/badge.svg)](https://github.com/mishraak247/speaking-share-meter/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Version](https://img.shields.io/badge/version-0.1.0-blue)

![Speaking Share Meter preview](docs/social-preview.svg)

▶ **Live demo:** https://mishraak247.github.io/speaking-share-meter/

Tap a person's name when they start speaking (keys `1`–`9`, `Space` for
silence). The meter shows each person's share against a **role-weighted fair
share** — a presenter is expected to talk more than a facilitator, so equal
seconds is the wrong target — plus a dominance factor, Gini coefficient,
"effective number of speakers", and an **invite-next** prompt naming who is
owed airtime. No microphone, no recording, no transcript, no account, no
analytics. Names and timings never leave the device. Interface in English,
Hindi, and Marathi.

## Why

Meetings are routinely dominated by one voice, and nobody in the room can
reliably feel by how much. Katrinis, Hjálmtýsson & Plattner (2007), analysing
tens of hours of recorded meetings, found a single dominating speaker in
every meeting; the top speaker held at least 40% of session time in about
74% of meetings, and spoke at least twice their fair share in most of them.
Woolley et al. (*Science*, 2010) found groups performed better when
conversation was shared more evenly rather than dominated by a few.

Existing options either record/transcribe the meeting (privacy cost, paid
AI notetakers) or time two groups with no notion of role. This tool is the
missing middle: a facilitator taps, and the arithmetic is honest.

## 30-second demo

Open the live demo, press **Load sample meeting**. A 12-minute meeting where
the presenter took 10 minutes:

```text
Speaking share — 12:00 of talk, effective speakers 1.8, Gini 0.63
Ravi: 83% (fair 44%, 10:00, 2 turns)
Asha: 8% (fair 11%, 1:00, 1 turns)
Meera: 8% (fair 22%, 1:00, 1 turns)
Kabir: 0% (fair 22%, 0:00, 0 turns)
Verdict: quiet-voices
Invite next: Kabir
```

Four people in the room, **1.8 effective speakers**. That is the number to
fix — by inviting Kabir in, not by scoring Ravi.

## How it works

- **Fair share** = role weight ÷ total weight (presenter 2, participant 1,
  facilitator 0.5, observer 0.25; weights are editable in the library API).
- **Dominance factor** = actual share ÷ fair share. The
  `ONE VOICE DOMINATES` stamp needs dominance ≥ 2 *and* share ≥ 40%.
- **Gini coefficient** of talk seconds (0 = equal) and **normalised Shannon
  entropy** of shares; **effective speakers** = exp(entropy).
- **Invite next** = largest airtime deficit versus fair share.
- **Refusal to judge:** under 60 seconds of talk, or with only one speaker
  so far, the verdict is `NOT ENOUGH DATA YET` — a label there would be
  noise dressed as insight.

## Use as a library

```js
import { analyze, summaryText } from './src/core.mjs';

const result = analyze(
  [{ id: 'asha', name: 'Asha', role: 'facilitator' },
   { id: 'ravi', name: 'Ravi', role: 'presenter' },
   { id: 'meera', name: 'Meera' }],
  [{ speakerId: 'ravi', start: 0, end: 420 },
   { speakerId: 'asha', start: 420, end: 480 },
   { speakerId: 'meera', start: 480, end: 540 }],
);
console.log(result.verdict, result.effectiveSpeakers, result.inviteNextId);
console.log(summaryText(result));
```

Or run the demo locally: `python3 -m http.server` and open `index.html`.
Tests: `npm test` (Node ≥ 18, zero dependencies).

## Honest limits

- Tap-timing is approximate; a distracted facilitator undercounts short
  turns and interruptions. It measures airtime, not quality, correctness,
  or whether speaking more was the right thing.
- Role weights are a starting convention, not a law. A decision-maker may
  legitimately need more airtime; adjust weights to your meeting.
- Equal share is not always the goal. Use the meter to invite people in,
  never to score or shame them.

## Roadmap

- Import turn timings from a CSV/JSON export of other timers.
- Per-agenda-item segments (share can flip between topics).
- Optional vibration nudge when one turn passes a chosen length.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md),
and [SECURITY.md](SECURITY.md). Launch drafts awaiting maintainer approval are
in [LAUNCH-DRAFTS.md](LAUNCH-DRAFTS.md).

## Licence

MIT — see [LICENSE](LICENSE).
