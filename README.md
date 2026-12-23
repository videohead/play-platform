# Play Platform Agent Development Kit v0.1.0

Browser-native multiplayer games with shared public rooms, private invitations,
LiveKit camera and voice, and authenticated agent tools. The deployed catalog
contained 49 entries on 2026-12-22, including 24 Game Deck games. The live
`/api/games` catalog is authoritative; directories under `games/` can include
unfinished projects that are not published.

Open <https://play-platform.videohead.duckdns.org/>.

## Play

1. Enter a display name and select **Continue**.
2. Choose the same game card as your friends to join its shared public room,
	or create a private room and share its invite link.
3. For Deck games, use **Take a Seat** above the board. The host then selects
	**Start Game**, or **New Round** to restart. Other game families retain
	their own enrollment and start controls.
4. Camera and microphone are optional and start off. Enable them using the
	session's **Media** controls.

Private-room game switches preserve the session and media room. Ordinary
switches preserve enabled microphones and cameras; entering Graphogram's
private-voice mode deliberately turns off an already-published microphone.
Public rooms stay assigned to one game; leave through the lobby to change rooms.

See [Playing With Friends](.github/platform-use.md) for hosting, invitations,
host takeover, device permissions and troubleshooting.

## Implementation

- React/TypeScript/Vite browser shell with native game plugins.
- Node.js authoritative session service with validated actions and private views.
- LiveKit SFU and TURN for session-owned media.
- MCP gateway and OpenAI-compatible agent API over authorized platform tools.

Session state is currently **in memory**. Restarting the session service clears
rooms and progress. PostgreSQL/Redis persistence is not implemented. Synthetic
browser tests do not certify real microphones, human audibility or connectivity
from a friend's external network.

## Develop And Operate

Read [architecture](docs/architecture.md), [contracts](docs/contracts.md), and
[repository guidance](.github/copilot-instructions.md) before changing behavior.
Use the shared `test-utilities` Docker image for Node tooling and browser tests.

On the configured deployment host, from this repository:

```sh
./start.sh
docker compose ps
docker compose logs --tail=100 web session-service
./stop.sh
```

Compose requires local configuration and media credentials; do not commit the
local environment file. Public routing is managed separately by Traefik, not by
the game build. Web images serve checked-in browser bundles: rebuild affected
game bundles explicitly before deploying game-client changes.

## Documentation

- [Gameplay tests](docs/gameplay-testing.md): selective host/guest checks and media coverage.
- [Game registration](docs/game-registration.md): manifests, publication and agent surfaces.
- [Game authoring](.github/game-authoring.md): native game development requirements.
- [UI refresh](.github/game-design-ui-refresh.md): control ownership, bundling and release checks.
- [Original integration report](docs/little-games-integration.md): historical trial evidence and limitations at the time.
