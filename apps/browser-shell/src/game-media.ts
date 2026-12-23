import type { GameMedia, GameMediaTrack } from '@play-platform/contracts';

export class SessionGameMedia implements GameMedia {
  private policy = { restricted: true, targets: [] as string[], instance: '' };
  private policyListeners = new Set<() => void>();
  voicePolicy() { return this.policy; }
  onVoicePolicy(listener: () => void): () => void { this.policyListeners.add(listener); return () => this.policyListeners.delete(listener); }
  setGame(id: string, instance: string) {
    this.policy = { restricted: id === 'org.little-games.graphogram', targets: [], instance };
    for (const listener of this.policyListeners) listener();
  }
  updateVoiceRoutes(instance: string, actor: string | undefined, state: unknown) {
    if (!this.policy.restricted || instance !== this.policy.instance) return;
    const routes = (state as { voiceRoutes?: Record<string, unknown> } | null)?.voiceRoutes;
    const targets = actor ? routes?.[actor] : undefined;
    this.policy = { ...this.policy, targets: Array.isArray(targets) ? targets.filter((id): id is string => typeof id === 'string' && id !== actor).slice(0, 7) : [] };
    for (const listener of this.policyListeners) listener();
  }
  private audioLeases = new Set<object>();
  private audioListeners = new Set<() => void>();
  audioSuppressed(): boolean { return this.audioLeases.size > 0; }
  onAudioChange(listener: () => void): () => void {
    this.audioListeners.add(listener);
    return () => this.audioListeners.delete(listener);
  }
  claimAudioPlayback(): () => void {
    const lease = {};
    this.audioLeases.add(lease);
    for (const listener of this.audioListeners) listener();
    return () => {
      if (!this.audioLeases.delete(lease)) return;
      for (const listener of this.audioListeners) listener();
    };
  }
  private current: readonly GameMediaTrack[] = [];
  private listeners = new Set<() => void>();
  tracks(): readonly GameMediaTrack[] { return this.current; }
  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  update(tracks: readonly GameMediaTrack[]): void {
    this.current = Object.freeze(tracks.map(track => Object.freeze({ ...track })));
    for (const listener of this.listeners) listener();
  }
}