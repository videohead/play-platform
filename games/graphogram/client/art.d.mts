export interface Seat {
  id: string;
  number: number;
  angle: number;
  near: number;
  far: number;
}
export interface Layout {
  width: number;
  radius: number;
  eyeRadius: number;
  portraitDegrees: number;
  scale: number;
}
export interface Room {
  project(player: Seat, others: Seat[]): { x: number; foot: number; width: number; visible: boolean; depth: number };
}
export function portrait(index: number, control: undefined, number: number, skin: string): string;
export function circleLayout(size: number, count: number, scale: number): Layout;
export function drawFields(canvas: HTMLCanvasElement, players: Seat[], layout: Layout, blend: string, light: number): void;
export function unit(angle: number): { x: number; y: number };
export function mix(mask: number): { fill: string };
export function interior(viewer: Seat, width: number, height: number, layout: Layout): Room;
export function drawRoom(canvas: HTMLCanvasElement, room: Room, players: Seat[], options: { blend: string; light: number; grid: boolean }): void;