import type { Persona, PluginManifest } from '@play-platform/contracts';
import { PersonaAvatar } from './PersonaAvatar.js';
import { helpFor, type GameHelp } from './game-help.js';

interface HomeScreenProps {
  persona: Persona | null;
  games: PluginManifest[];
  rooms: { gameId: string; players: number; maxPlayers: number }[];
  error?: string;
  /** Start a session in the chosen game. */
  onPick(gameId: string): void;
  onPrivate(gameId: string): void;
  onChangeIdentity(): void;
}

/** Fallback copy for catalog entries without title/description. */
function titleFor(manifest: PluginManifest): string {
  return manifest.title ?? manifest.id.split('.').slice(-1)[0] ?? manifest.id;
}

function descriptionFor(manifest: PluginManifest): string {
  if (manifest.description) return manifest.description;
  return `${manifest.players.max} players · ${manifest.capabilities.rendering.join(', ')} rendering.`;
}

/** Collapsible how-to-play guide under a game card. */
function GameHelpDisclosure({ help }: { help: GameHelp | undefined }): JSX.Element {
  if (!help) return <div className="home-card-help home-card-help-empty" aria-hidden="true" />;
  return (
    <details className="home-card-help">
      <summary style={styles.helpSummary}>How to play</summary>
      <div style={styles.helpBody}>
        <p style={styles.helpGoal}>{help.goal}</p>
        <ol style={styles.helpList}>
          {help.steps.map((step, i) => <li key={i}>{step}</li>)}
        </ol>
        {help.controls && help.controls.length > 0 && (
          <>
            <p style={styles.helpLabel}>Controls</p>
            <ul style={styles.helpList}>
              {help.controls.map((c, i) => <li key={i}>{c}</li>)}
            </ul>
          </>
        )}
        {help.tips && help.tips.length > 0 && (
          <>
            <p style={styles.helpLabel}>Good to know</p>
            <ul style={styles.helpList}>
              {help.tips.map((t, i) => <li key={i}>{t}</li>)}
            </ul>
          </>
        )}
      </div>
    </details>
  );
}

/**
 * Home screen: the game catalog as selectable cards. Shown after login (and
 * after a session ends), before the Create-a-Session flow.
 */
export function HomeScreen({ persona, games, rooms, error, onPick, onPrivate, onChangeIdentity }: HomeScreenProps): JSX.Element {
  return (
    <main style={styles.center}>
      <div className="home-catalog">
        <header style={styles.header}>
          <div>
            <h1 style={styles.h1}>Play Platform</h1>
            <p style={styles.muted}>Shared lobby</p>
          </div>
          {persona && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <PersonaAvatar persona={persona} size={30} />
              <span style={{ fontSize: 13 }}>{persona.displayName}</span>
              <button type="button" onClick={onChangeIdentity} title="Change identity" style={{ fontSize: 12 }}>
                Change
              </button>
            </div>
          )}
        </header>

        <div className="home-grid">
          {games.length === 0 && <p style={styles.muted}>Loading games…</p>}
          {games.map((g) => (
            <div key={g.id} className="home-card">
              <button data-game-card={g.id} type="button" className="home-card-start" onClick={() => onPick(g.id)} title={`Join public room for ${titleFor(g)}`}>
                <span className="home-card-title">{titleFor(g)}</span>
                <span className="home-card-desc">{descriptionFor(g)}</span>
                <span className="home-card-meta">
                  {rooms.find(room => room.gameId === g.id)?.players ?? 0}/{g.players.max} in public room
                </span>
                <span>Join room</span>
              </button>
              <button data-private-game-card={g.id} type="button" onClick={() => onPrivate(g.id)} style={{ margin: '0 16px 8px', fontSize: 12 }}>
                Create private room
              </button>
              <GameHelpDisclosure help={helpFor(g.id)} />
            </div>
          ))}
        </div>

        {error && <p style={styles.error}>{error}</p>}
      </div>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  center: { flex: 1, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '48px 24px' },
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 },
  h1: { margin: 0, fontSize: 26 },
  muted: { color: 'var(--muted)', margin: '6px 0 0', fontSize: 14 },
  helpSummary: {
    cursor: 'pointer', padding: '6px 16px', color: 'var(--muted)', fontSize: 12,
    userSelect: 'none',
  },
  helpBody: { padding: '0 16px 12px', display: 'flex', flexDirection: 'column', gap: 6 },
  helpGoal: { margin: 0, fontSize: 13, lineHeight: 1.4 },
  helpLabel: { margin: '4px 0 0', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted)' },
  helpList: { margin: 0, paddingLeft: 18, fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.45 },
  error: { color: '#f87171', margin: 0, fontSize: 14 },
};