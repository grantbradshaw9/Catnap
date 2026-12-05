<img src="icon.png" width="96" align="right" alt="">

# Catnap

A cosy, ad-free cat logic puzzle for Android. Place one cat in every row, every column and every coloured room, and never let two cats touch, not even at the corners.

- 1,000 hand-checked levels from 5×5 to 10×10, each with exactly one answer and solvable by logic alone
- A daily puzzle with a streak, and endless free play (Hard, Expert, Fiendish)
- You cross out every square yourself; hints explain the next deduction without making it for you
- Stars, fish, player levels and ranks, 13 cats to unlock, 21 trophies and a daily treat (switch off under Settings → Celebrations)
- Three hearts per puzzle (or turn them off), undo, drag to cross out many squares
- No ads, no tracking, no accounts. The app has **no internet permission**, so it can't reach the network at all

## Install

Download **Catnap.apk** from the [latest release](../../releases/latest) on your Android phone and open it. Android will ask you to allow installs from your browser or file manager the first time.

## How it's built

- `web/` is the whole game (plain HTML, CSS and JavaScript, fonts bundled)
- `web/js/engine.js` generates puzzles, checks they have exactly one answer, and grades them with a step-by-step logic solver that also powers hints
- `tools/make-levels.js` builds the 1,000-level pack; `tools/check.js` re-verifies every level in CI
- `android/` is a tiny WebView wrapper that loads the game from the app's own files
- `.github/workflows/build.yml` builds, signs and publishes the APK on every push to `main`

The signing key in `android/signing/` is deliberately public so any build of this repo can update an existing install. Only install APKs from this repo's own Releases page.

Fonts: Fredoka and Nunito, SIL Open Font License (see `web/fonts/OFL.txt`).
