import { Point3D } from '../types';

// This service is now purely local client-side logic.
// No external AI API keys are required.

export const generateTextPoints = (text: string): Point3D[] => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return generateSpherePoints(800);

  const width = 200;
  const height = 100;
  canvas.width = width;
  canvas.height = height;

  // Draw text
  ctx.fillStyle = 'black';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = 'white';
  ctx.font = 'bold 60px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2);

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const points: Point3D[] = [];

  // Scan pixel data
  for (let y = 0; y < height; y += 2) { // Step 2 for density control
    for (let x = 0; x < width; x += 2) {
      const index = (y * width + x) * 4;
      // If pixel is bright (white text)
      if (data[index] > 128) {
        points.push({
          x: (x - width / 2) * 0.05, // Center and scale down
          y: -(y - height / 2) * 0.05, // Flip Y and scale
          z: 0
        });
      }
    }
  }
  
  // If text is too short, add some noise particles to make it look fuller
  if (points.length < 500) {
      const remaining = 500 - points.length;
      for(let i=0; i<remaining; i++) {
          const randomIdx = Math.floor(Math.random() * points.length);
          if (points[randomIdx]) {
              points.push({
                  x: points[randomIdx].x + (Math.random() - 0.5) * 0.2,
                  y: points[randomIdx].y + (Math.random() - 0.5) * 0.2,
                  z: (Math.random() - 0.5) * 0.2
              });
          }
      }
  }

  return points;
};

// Fallback / Standard Shapes
export const generateSpherePoints = (count: number): Point3D[] => {
  const points: Point3D[] = [];
  for (let i = 0; i < count; i++) {
    const phi = Math.acos(-1 + (2 * i) / count);
    const theta = Math.sqrt(count * Math.PI) * phi;
    points.push({
      x: 2 * Math.cos(theta) * Math.sin(phi),
      y: 2 * Math.sin(theta) * Math.sin(phi),
      z: 2 * Math.cos(phi)
    });
  }
  return points;
};

export const generateCubePoints = (count: number): Point3D[] => {
  const points: Point3D[] = [];
  const side = Math.cbrt(count);
  const step = 4 / side;
  for(let x = 0; x < side; x++) {
    for(let y = 0; y < side; y++) {
      for(let z = 0; z < side; z++) {
        points.push({
          x: -2 + x * step,
          y: -2 + y * step,
          z: -2 + z * step
        });
      }
    }
  }
  return points;
};

export const generateTorusPoints = (count: number): Point3D[] => {
  const points: Point3D[] = [];
  const R = 2; // Major radius
  const r = 0.8; // Minor radius
  for (let i = 0; i < count; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.random() * Math.PI * 2;
    points.push({
      x: (R + r * Math.cos(v)) * Math.cos(u),
      y: (R + r * Math.cos(v)) * Math.sin(u),
      z: r * Math.sin(v)
    });
  }
  return points;
};