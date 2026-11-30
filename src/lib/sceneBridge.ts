/**
 * The only link from the 2D UI to the 3D scene. The scene registers these functions once it mounts,
 * so UI code never imports three.js (which stays in the lazily loaded scene chunk).
 */
export interface ScreenPoint {
  x: number;
  y: number;
  visible: boolean;
}

export const sceneBridge = {
  /** Screen position (CSS px) of a fish by id, optionally lifted above it (world metres). */
  fishScreen: (_id: string, _lift = 0): ScreenPoint | null => null,
  /** Distance from the camera to a fish, for "nearest fish" hints. */
  fishDistance: (_id: string): number => Infinity,
  /** Ids of all fish in the lake. */
  fishIds: (): string[] => [],
};
