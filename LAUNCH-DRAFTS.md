# Launch drafts — awaiting Harsh's approval (do not auto-post)

## Reddit r/SideProject / r/coolgithubprojects
Title: I built a meeting speaking-share meter that records nothing — you tap who is talking, it shows role-weighted fair share and who to invite next

Body: AI notetakers measure speaking time by recording and transcribing the
whole meeting. I wanted the fairness signal without the recording. Speaking
Share Meter: tap a name when they start speaking; it computes share vs
role-weighted fair share (presenter expected to talk more than facilitator),
dominance factor, Gini, and "effective number of speakers" — a 4-person
meeting can behave like 1.8 speakers. It refuses to judge under 60 seconds.
Local only, EN/HI/MR, MIT, zero dependencies, tests included.
Demo + repo links to add on approval.

## X / LinkedIn
"4 people in the meeting. 1.8 effective speakers."
Speaking Share Meter measures who actually talked — by tap-timing, with no
recording or transcript. Role-weighted fair share + an invite-next prompt.
Open source, local only. [demo link] [15s clip: tap pads, bars move, stamp]

## dev.to / Hashnode outline
- The dominance evidence (Katrinis 2007; Woolley 2010)
- Why equal seconds is the wrong target: role weights
- Gini vs entropy vs effective speakers — three lenses, one screen
- Refusing to judge small samples as a design feature
- Property tests for inequality metrics

## Product Hunt checklist
- Tagline: "Who actually talked in this meeting? No recording required."
- Gallery: sample-meeting screenshot, invite-next close-up, HI/MR UI
- First comment: maker story + honest limits (tap-timing is approximate)

## Show HN briefing (Harsh hand-writes the text)
Angle: privacy-preserving alternative to AI-notetaker speaking analytics;
role-weighted fairness; refusal-to-judge under 60s. Demo first link.
