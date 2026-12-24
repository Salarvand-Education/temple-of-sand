# Temple of Sand | معبد شن

A single-player test build for mobile and desktop browsers. Collect 8 golden orbs to grow and unlock boost, then land 3 boosted hits on the red cobra. Follow the warning line and move away before it lunges. Try boosting back during its recovery.

- **Phone:** drag the left joystick to move; hold the right button to boost.
- **Desktop:** arrow keys or WASD to move, Space to boost, Escape to pause.

## Local development

Use Node 22.12 or newer. Run `npm ci` and `npm run dev`. Run `node --test tests/cobra.test.mjs` for the boss simulation checks, or `npm run build` for a static build and a self-contained `dist/temple-offline.html`. The `docs/` directory serves the checked browser build for testing.

Vazirmatn is bundled under the license in `src/Vazirmatn-OFL.txt`.
