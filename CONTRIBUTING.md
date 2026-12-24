# Contributing

Thanks for helping make meetings fairer.

- Run `npm test` before opening a pull request; add known-value or property
  tests for any mathematics change.
- Keep the core (`src/core.mjs`) pure and zero-dependency.
- New UI strings must be added to all three locales in `src/i18n.mjs`
  (the parity test enforces this).
- No recording, transcription, analytics, or network calls — privacy is the
  feature. Proposals that need them belong in an issue first.
- Be kind; see CODE_OF_CONDUCT.md. Security issues: see SECURITY.md.
