export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface ParticleState {
  positions: Point3D[];
  color: string;
}

export enum ShapeType {
  SPHERE = 'SPHERE',
  CUBE = 'CUBE',
  TORUS = 'TORUS',
  TEXT = 'TEXT'
}

export interface HandMetrics {
  isOpen: boolean;
  openness: number; // 0 to 1
  detected: boolean;
  position: { x: number; y: number }; // Normalized -1 to 1 coordinates for 3D space
}