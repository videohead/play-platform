# Horse Trade

Native Play Platform port. Server-owned rounds and per-player snapshots use the shared deck-games runtime. The client is a corporate trading-desk layout: CSS grid, real commodity photographs, and session-owned LiveKit video in each seat. Microphone playback remains in the persistent shell. No PeerJS room or standalone launch.

Rules, controls, scoring and solo bots are preserved from Game Deck revision 65eda333a0bdeca0e77177237356fb5663c2a733. Upstream provenance is in UPSTREAM.md. Photograph credits are in ATTRIBUTION.md.

Validation: npm run test:gameplay -- horse-trade; node --test scripts/deck-games.test.mjs; npm test.
