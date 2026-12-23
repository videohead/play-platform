# Signal Lost

A cooperative communication puzzle built on a deliberately broken channel. Every
round one player is the **encoder** and another is the **decoder**. The runtime
shows the encoder a secret sequence of glyphs; the decoder never sees it. The
encoder's only way to share it is to transmit a handful of glyphs over a lossy
line that drops some of them at random. The decoder watches what actually
arrives and must reconstruct the full code before the carrier tone runs out.

- **Players:** 2–8
- **Rendering:** canvas2d
- **Networking:** server-authoritative (authoritative-ws)

## How to play

1. Everyone joins the team in the lobby; the host starts the match.
2. Each round the server picks an encoder and a decoder and rolls a secret code.
3. The encoder taps the glyphs they can see to send them. The channel budget is
   small and some transmissions are silently lost, so choose what to repeat.
4. The decoder watches the surviving glyphs land on their receiver and submits a
   full reconstruction, in order, before the timer expires.
5. A fully correct reconstruction is a clean contact (+1 toward the team goal).
   After the rounds are done, the host advances to the next round; three rounds
   make a match.

## Controls

- Encoder: click a glyph button to transmit it. The budget counter shows how many
  transmissions remain this round.
- Decoder: click glyphs to build a reconstruction, then submit it.
- Everyone else is an observer for that round; roles rotate each round.

## Design notes

- The secret code, the drop pattern, and the encoder's raw transmission tape are
  private server state. They are stripped from the public snapshot and from any
  player who is not the current encoder, so the decoder can only work from the
  glyphs that genuinely survived the channel.
- The drop rule is a pure function of `(seed, round, slot)`, so replays and
  session restores reproduce identical outcomes.
