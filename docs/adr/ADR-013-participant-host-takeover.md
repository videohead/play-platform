# ADR-013: Participant Host Takeover

Status: implemented.

## Decision

Any authenticated human player in a public or private room may explicitly assume the single host role. The caller supplies their own participant token to `POST /api/session/:sessionId/host`; clients cannot nominate another participant. Agents, observers, revoked tokens and cross-session tokens are denied. The former host becomes a player. No approval is required.

The manager serializes competing requests and public-room membership changes with the same queue. It updates membership and host identity, then uses the existing participant-change event. WebSocket actions resolve current membership before authorization. The shell refreshes the active game's role-dependent controls while keeping session media mounted. Game and media identifiers, game state and seats are unchanged.

## Alternatives And Consequences

Keeping first-arrival ownership prevents a later organizer from hosting. Host approval would leave groups blocked when the original host is absent. Multiple simultaneous hosts complicate game authority and were not selected. Explicit takeover keeps one host, but any eligible player may take over again; groups must coordinate socially. No new operator or administrative permissions are granted.

## Migration And Verification

This is an additive REST endpoint; the frozen WebSocket envelope is unchanged. In-memory membership needs no schema migration. The UI control is available in public and private rooms. Manager tests cover promotion, demotion, concurrency, rejection, unchanged room IDs and host-only game authorization. Playwright checks role labels, host-control visibility, round actions, switched private games and media continuity.