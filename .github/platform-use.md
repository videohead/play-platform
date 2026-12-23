# Play Platform: Playing With Friends

## Where Everyone Starts

Open <https://play-platform.videohead.duckdns.org/> in a browser on each player's computer or phone. Everyone can use this same homepage address; no installation or phone is required.

The normal group-play flow is **homepage -> display name -> same game card -> shared room -> game seat -> play**. Agree on the game name before starting. A public game card is both the way to start an empty room and the way to join friends already in it.

## Quick Start: Shared Lobby

1. Everyone opens <https://play-platform.videohead.duckdns.org/> on their own computer or phone.
2. Enter a display name and select **Continue**. This is a local display identity, not an account or password.
3. Agree on a game. Everyone clicks the **same game card / Join room** on the homepage.
4. The first arrival becomes the host. Everyone else joins that game's existing public room. Check the **People** list for your friends.
5. Enable your microphone and camera using their icons under **Media**, and allow the browser permission prompts.
6. In Deck games, everyone selects **Take a Seat** at the top of the game, then the host selects **Start Game**. Other game families use their own controls, such as **Join cast**, **Join stage**, or **Ready**.

No join code, email, phone, or QR scan is required for the shared lobby. Each catalog game has one public room. The card shows room occupancy; a full room rejects extra arrivals rather than silently starting a second room.

Public rooms are open to anyone who can reach this site. Use a private room if you do not want other visitors joining.

## Hosting A Group

1. Open the homepage, choose your display name, and select **Continue**. Returning browsers may remember the name and show the lobby directly.
2. Find the game you want. Expand **How to play** on its card to check the rules, controls, and player limits.
3. Click that game's card or **Join room**. If its public room is empty, you become host. If it already has players, you join their room instead.
4. Tell your friends the game name and ask them to open the same homepage and click that card. You do not need to send individual invitations.
5. In **People**, confirm that everyone's name appears. Your name should show **(host)** if you were first into an empty room.
6. Wait for everyone to take a game seat. In Deck games, **Start Game** stays disabled until the host is seated. **New Round** starts a fresh round and resets progress for that round. Other families retain game-specific start controls; there is no separate platform-wide Start button.

For example, a group playing Charades all selects the Charades card. They first meet in its shared room, then use Charades' own readiness and round controls. They do not each create a private room.

## Joining Friends

1. Open the homepage yourself on the device you will play on.
2. Enter your name if prompted and select **Continue**.
3. Click the same game card as your friends. Its occupancy shows how many room seats are in use, for example **2/8 in public room**.
4. Check **People** for your friends. Seeing your own name there means you joined the room; you do not need a camera to appear in this list.
5. Enable camera/mic if wanted, and take a game seat if the game asks for one.

If you arrive first, you may become host even if someone else organized the gathering. Initial hosting is assigned by arrival, not by display name; another player can take over using **Assume host**. If the room is full, the platform reports that rather than opening a second public room.

## Assuming The Host Role

Every joined human player can take over hosting in either a public or private room. You do not need to be the first person to arrive or ask the current host to leave.

1. Join the room and wait for the **live** connection indicator.
2. Select **Assume host** in the platform header. It is available when you are a player rather than the current host.
3. Confirm **You are host** in the header and **(host)** beside your name under **People**.
4. Use the game's host controls, such as starting a round or choosing its content. You still need a game seat if the game requires one.

There is only one host at a time. The previous host becomes a player and loses host-only controls, but stays in the room and keeps their game seat. They can use **Assume host** to take the role back. No approval or vote is required, so agree within the group who should host rather than repeatedly taking it from one another.

Taking over does not reset the round, create a new room, or turn off anyone's camera/microphone. Room roles update for everyone. Games with no special host actions may look the same after the role changes. Observers and automated agents cannot assume host through this control.

## Understanding The Room

| Item | Meaning |
| --- | --- |
| Public room | One shared room for that game, reachable from its homepage card. |
| People | Platform participants and their host/player roles. |
| Room ID in the header | Identifies the current session; compare it if friends seem separated. It is not a code you need to type. |
| Game seat | Your place in a cast, stage, table, or round. Some games require you to join this separately. |
| Camera and microphone | Optional media devices controlled independently of membership and game readiness. |
| Invite friends | An optional direct link to the room, useful for someone who prefers clicking a link. |

A stable public room means a stable way to meet for that game, not permanent saved game progress. When everyone leaves, the next arrival starts fresh.

## Moving Between Games

1. Agree on the next game before leaving.
2. Use the current game's **Leave cast**, **Leave stage**, or **Leave table** control where available. This frees the game's own seat.
3. Each person selects **Leave room** in the platform header to return to the lobby.
4. Everyone chooses the same next game card. Enable camera/mic again as needed in the new room.

A public room stays assigned to its game. There is no group-wide switch between public rooms: everyone moves through the lobby individually.

### Leaving, Refreshing, And Returning

- **Leave room** releases your room seat immediately. If you were host, another remaining player becomes host; check the role beside their name in **People**.
- Refreshing the same tab resumes your public-room seat rather than creating another participant. Device controls start off on a fresh page load.
- A closed or disconnected tab has a 15-second reconnect grace period before its room seat is released. Occupancy may include that seat during the grace period.
- Closing a tab does not necessarily clear that game's own cast/table immediately. Use its leave control first when possible.
- When the last participant leaves, the room and game reset. The next visitor becomes host of a fresh session.
- Service restarts clear rooms and progress in the current in-memory deployment. The stable game-room URL still works, but starts or joins a new session.

## Camera And Sound

1. Join the room first. Under **Media**, wait for **LINK**; **WAIT** means the media connection is not ready.
2. Click the microphone icon, whose tooltip says **Unmute microphone**, and allow microphone access when the browser asks.
3. Click the camera icon, whose tooltip says **Turn camera on**, and allow camera access.
4. If **Hear room** appears, click it to permit audio playback.
5. Ask another participant to confirm that they can see and hear you. Your own camera preview alone does not prove they are receiving your media.
6. Use **Mute microphone** or **Turn camera off** to disable either device without leaving the room.

- Microphone and camera start **off**. Browser permission allows access but is separate from switching the device on in the room.
- **live** in the header means the game connection is up. This is separate from the Media **LINK** indicator; gameplay can work even if media cannot connect.
- Use headphones to avoid echo. In the same physical room, keep unused microphones/speakers muted.
- Many games can be played without video. Hand-tracking games require their additional **Track hands** control; manual controls remain an alternative where provided.
- Game-specific rules are under each homepage card's **How to play** disclosure. Camera/mic controls alone do not start the game's round.
- Private-room switches between ordinary games preserve enabled camera and microphone tracks. Entering Graphogram's private-voice mode turns off an already-enabled microphone; re-enable it deliberately and select its voice recipients. This is a privacy boundary, not a device failure.
- **Mute microphone** and **Turn camera off** stop the corresponding capture and publication. Game sound controls such as **Tones off** only silence that game's local audio.

## Optional Direct Links

The in-room **Invite friends** section contains a selectable link and **Copy invite link** button. Paste the full link into a desktop group chat or have someone open it in their browser's address bar. Email and text messages are not required. If copying is blocked, select the link field and use your usual keyboard copy command.

Public-room links contain `?room=<game-id>` and take visitors to that game's shared room. They are stable even after an empty room resets. Guests entering their name are joined automatically. The expandable **QR code** provides an optional phone shortcut; computer users use the link or homepage.

## Private Rooms

Use a private room for a group that should not share the public game's room with other site visitors.

1. The host chooses **Create private room** beneath a game card.
2. The host copies the full link from **Invite friends** and shares it with the group through any convenient channel.
3. Everyone else opens that link and enters a name if asked. They do not select the public game card or create their own private room.
4. Confirm everyone's name under **People**, enable devices as wanted, and take game seats.

Private-room invite links contain both `sessionId` and `invite`. There is no join-code input field: the full URL supplies the information. Share the link only with intended participants; anyone holding it can attempt to join, subject to capacity.

Private rooms have a **Switch game** control that keeps the group and media room together while changing games. Keep the host's tab open; private-session credentials are not restored on a full reload. The public-room refresh/leave behavior described above does not apply to private rooms.

## Ten-Minute Preflight

1. Use two separate devices or browser profiles, with different names. Both choose the same game card and verify both names appear under **People**.
2. Take a game seat on both devices and perform one action. Confirm that the other player sees it.
3. Enable camera/mic on both devices. Check that each sees the other's video and hears them, not just their own preview.
4. Test with a friend on a different network, or a phone on cellular data, before relying on remote media. A successful same-network test does not prove internet TURN forwarding.
5. Leave and rejoin through the lobby. Verify the room count and host role.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Friends are missing | All players must click the same public game card, or all use the same private invite link. Compare the room ID in the header. |
| Room is full | Ask an unused player to leave; a closed tab can take 15 seconds to release its seat. Game-seat limits can also be smaller than room capacity. |
| Name appears, but no game character | Use that game's Join/Ready control. Room membership is not always the same as joining the cast/table. |
| Start Game is disabled | In Deck games, the host must select Take a Seat first. Other players cannot start a round. |
| Media says WAIT or unavailable | Check network access and browser permissions. Gameplay can work while media fails. |
| Camera works locally, not for remote friends | Check TURN/public media routing. Do not assume HTTPS access to the homepage proves camera connectivity. |
| Silence | Unmute the sender's mic; use Hear room if shown; check system audio output and game-specific sound toggles. |
| Wrong or stale screen after deployment | Reload. Reopen the homepage if the session ended; choose the same card again. |

## Operator Verification

Run the lobby regression through the project's shared test image:

```bash
cd /opt/dev-projects/play-platform
docker run --rm --network host -v "$PWD":/app:ro -w /app \
  -e PLAY_PLATFORM_URL=https://play-platform.videohead.duckdns.org \
  test-utilities node scripts/lobby.browser.mjs
```

Set `LOBBY_TEST_MEDIA=1` to include fake-camera frame and remote-audio-track checks. For Chromium on the host LAN, `PLAY_PLATFORM_LOCAL_NETWORK=1` grants the test browser local-network permission. These checks verify browser media tracks, not human audibility or a friend's remote network.

The TURN service requires upstream router forwarding of UDP/TCP 3478 and UDP 49152-49790. Do not alter router/firewall settings during the gathering without a separate network check.