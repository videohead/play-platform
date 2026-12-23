/**
 * Assembly of the shared game description tree (ADR-012).
 *
 * A game that implements `describe` documents itself. Most do not, and an
 * empty answer would be useless to a model, so the platform derives what it
 * can from the manifest and the live snapshot and labels the result honestly
 * through `completeness`. Derived trees are a starting point for an agent,
 * not a substitute for a game that explains its own rules.
 */
import {
  DESCRIPTION_VERSION,
  type ActionDescription,
  type DirectiveSpec,
  type EntityDescription,
  type GameDescription,
  type PublishedGameManifest,
  type PluginManifest,
} from '@play-platform/contracts';

type Manifest = PluginManifest | PublishedGameManifest;

export interface DescribeInput {
  manifest: Manifest;
  /** Whatever the runtime declared, when it implements `describe`. */
  declared?: Omit<GameDescription, 'descriptionVersion' | 'gameId' | 'completeness'>;
  /** Public snapshot state, used only to derive entity hints. */
  snapshotState?: unknown;
  directives?: DirectiveSpec[];
  /** Action types the runtime says are legal for the asking actor now. */
  legalActions?: string[];
}

/** Snapshot keys that are platform plumbing rather than game nouns. */
const UNINTERESTING_KEYS = new Set(['gameInstanceId', 'revision', 'serverTime', 'sessionId', 'seed']);

/**
 * Derives coarse entities from the snapshot's own shape. This cannot invent
 * meaning, so descriptions say what the field *is* rather than pretending to
 * explain why it matters.
 */
function deriveEntities(state: unknown): EntityDescription[] {
  if (!state || typeof state !== 'object' || Array.isArray(state)) return [];
  const entities: EntityDescription[] = [];
  for (const [key, value] of Object.entries(state as Record<string, unknown>)) {
    if (UNINTERESTING_KEYS.has(key)) continue;
    if (Array.isArray(value)) {
      const first = value[0];
      const attributes = first && typeof first === 'object' && !Array.isArray(first)
        ? Object.keys(first as Record<string, unknown>).map((name) => ({ name, description: `${key}[].${name}` }))
        : undefined;
      entities.push({
        name: key,
        description: `Collection of ${value.length} item(s) in the snapshot.`,
        statePath: `${key}[]`,
        ...(attributes && attributes.length > 0 ? { attributes } : {}),
      });
      continue;
    }
    if (value !== null && typeof value === 'object') {
      entities.push({ name: key, description: 'Keyed record in the snapshot.', statePath: key });
      continue;
    }
    entities.push({ name: key, description: `Scalar field (${typeof value}).`, statePath: key });
  }
  return entities;
}

/**
 * Builds the tree, merging what the game declared with what the platform can
 * see. Declared sections always win: derivation never overwrites authorship.
 */
export function buildDescription(input: DescribeInput): GameDescription {
  const { manifest, declared } = input;
  const notes: string[] = [];

  const entities = declared?.entities?.length ? declared.entities : deriveEntities(input.snapshotState);
  if (!declared?.entities?.length && entities.length > 0) {
    notes.push('entities were derived from the snapshot shape, so names are field names rather than game nouns.');
  }

  let actions: ActionDescription[] = declared?.actions ?? [];
  if (actions.length === 0 && input.legalActions?.length) {
    actions = input.legalActions.map((type) => ({ type, description: 'Reported legal by the runtime; payload shape is undocumented.' }));
    notes.push('actions were derived from the runtime\'s legal-action list and carry no payload schema.');
  }
  if (actions.length === 0) {
    notes.push('this game declares no action vocabulary; read its client bundle or probe with play_game_simulate_action.');
  }

  const rules = declared?.rules ?? [];
  const phases = declared?.phases ?? [];
  const termination = declared?.termination ?? [];
  if (rules.length === 0) notes.push('no rules declared: consequences the runtime applies on its own are undocumented.');
  if (termination.length === 0) notes.push('no termination conditions declared.');

  // A tree is only "declared" when the game authored the sections an agent
  // actually needs to act: what it can do, and what happens when it does.
  const authoredCore = Boolean(declared?.actions?.length && declared?.rules?.length && declared?.termination?.length);
  const completeness: GameDescription['completeness'] = authoredCore
    ? 'declared'
    : declared
      ? 'partial'
      : 'derived';

  return {
    descriptionVersion: DESCRIPTION_VERSION,
    gameId: manifest.id,
    title: declared?.title ?? manifest.title ?? manifest.id,
    objective: declared?.objective ?? manifest.description ?? 'This game does not declare an objective.',
    players: declared?.players ?? manifest.players,
    agentRoles: declared?.agentRoles ?? manifest.capabilities.agentRoles,
    entities,
    actions,
    rules,
    phases,
    termination,
    ...(declared?.stateGuide ? { stateGuide: declared.stateGuide } : {}),
    ...(input.directives?.length ? { directives: input.directives } : {}),
    completeness,
    ...(completeness !== 'declared' && notes.length > 0 ? { notes } : {}),
  };
}
