/**
 * Sumo Arena Map Generator
 *
 * Generates a Japanese-inspired sumo arena with:
 * - Circular fighting platform with white border
 * - Tiered amphitheater seating with entrance corridors
 * - Water moat and wooden walkway
 * - Central pagoda with tiered roof
 * - Domed roof with open oculus
 *
 * Demonstrates: circular geometry, distance calculations, tiered structures
 *
 * Run: npx tsx generators/sumo-arena.ts
 */

import { MapBuilder } from '../lib/MapBuilder';

const builder = new MapBuilder();

// Register block types
const SAND = builder.addBlockType('Sand', 'blocks/sand.png');
const WATER = builder.addBlockType('Water', 'blocks/water.png');
const ORANGE = builder.addBlockType('Orange Concrete', 'blocks/orange-concrete.png');
const WHITE = builder.addBlockType('White Concrete', 'blocks/white-concrete.png');
const CYAN = builder.addBlockType('Cyan Concrete', 'blocks/cyan-concrete.png');
const LIGHT_BLUE = builder.addBlockType('Light Blue Concrete', 'blocks/light-blue-concrete.png');
const RED = builder.addBlockType('Red Concrete', 'blocks/red-concrete.png');
const GOLD = builder.addBlockType('Gold Block', 'blocks/gold-block.png');
const OAK = builder.addBlockType('Oak Planks', 'blocks/oak-planks.png');
const GRASS = builder.addBlockType('Grass', 'blocks/grass.png');

// Arena dimensions
const HALF_SIZE = 50;
const PLATFORM_RADIUS = 12;
const BORDER_RADIUS = 15;
const SEATING_INNER = 17;
const SEATING_OUTER = 28;
const MOAT_RADIUS = 29;
const WALKWAY_RADIUS = 38;
const CORRIDOR_WIDTH = 5;

const dist = (x: number, z: number) => Math.sqrt(x * x + z * z);
const inCorridor = (x: number, z: number) =>
  Math.abs(x) <= Math.floor(CORRIDOR_WIDTH / 2) || Math.abs(z) <= Math.floor(CORRIDOR_WIDTH / 2);

console.log('Generating Sumo Arena...');

// Base terrain
for (let x = -HALF_SIZE; x <= HALF_SIZE; x++) {
  for (let z = -HALF_SIZE; z <= HALF_SIZE; z++) {
    const d = dist(x, z);
    if (d > WALKWAY_RADIUS && d <= HALF_SIZE) builder.setBlock(x, 0, z, SAND);
    else if (d <= SEATING_OUTER || (d > MOAT_RADIUS && d <= WALKWAY_RADIUS)) builder.setBlock(x, 0, z, GRASS);
  }
}

// Water moat
for (let x = -HALF_SIZE; x <= HALF_SIZE; x++)
  for (let z = -HALF_SIZE; z <= HALF_SIZE; z++) {
    const d = dist(x, z);
    if (d > SEATING_OUTER && d <= MOAT_RADIUS) {
      builder.setBlock(x, 0, z, WATER);
      builder.setBlock(x, 1, z, WATER);
    }
  }

// Wooden walkway
for (let x = -HALF_SIZE; x <= HALF_SIZE; x++)
  for (let z = -HALF_SIZE; z <= HALF_SIZE; z++) {
    const d = dist(x, z);
    if (d > MOAT_RADIUS + 1 && d <= WALKWAY_RADIUS) {
      builder.setBlock(x, 0, z, OAK);
      builder.setBlock(x, 1, z, OAK);
    }
  }

// Bridges over moat at 4 cardinal directions
const bridges = [
  { xR: [-3, 3], zR: [SEATING_OUTER, WALKWAY_RADIUS] },
  { xR: [-3, 3], zR: [-WALKWAY_RADIUS, -SEATING_OUTER] },
  { xR: [SEATING_OUTER, WALKWAY_RADIUS], zR: [-3, 3] },
  { xR: [-WALKWAY_RADIUS, -SEATING_OUTER], zR: [-3, 3] },
];
for (const b of bridges)
  for (let x = b.xR[0]; x <= b.xR[1]; x++)
    for (let z = b.zR[0]; z <= b.zR[1]; z++)
      builder.setBlock(x, 1, z, OAK);

// Fighting platform + border
for (let x = -BORDER_RADIUS; x <= BORDER_RADIUS; x++)
  for (let z = -BORDER_RADIUS; z <= BORDER_RADIUS; z++) {
    const d = dist(x, z);
    if (d <= PLATFORM_RADIUS) builder.setBlock(x, 1, z, ORANGE);
    else if (d <= BORDER_RADIUS) builder.setBlock(x, 1, z, WHITE);
  }

// Tiered seating (5 tiers)
const TIERS = 5;
const TIER_W = (SEATING_OUTER - SEATING_INNER) / TIERS;
for (let x = -SEATING_OUTER; x <= SEATING_OUTER; x++)
  for (let z = -SEATING_OUTER; z <= SEATING_OUTER; z++) {
    const d = dist(x, z);
    if (inCorridor(x, z) || d <= SEATING_INNER || d > SEATING_OUTER) continue;
    const tier = Math.floor((d - SEATING_INNER) / TIER_W);
    const h = 2 + tier;
    for (let y = 1; y <= h; y++) builder.setBlock(x, y, z, CYAN);
  }

// Entrance corridors (clear seating, lay white path)
for (let x = -SEATING_OUTER; x <= SEATING_OUTER; x++)
  for (let z = -SEATING_OUTER; z <= SEATING_OUTER; z++) {
    const d = dist(x, z);
    if (inCorridor(x, z) && d > BORDER_RADIUS && d <= SEATING_OUTER) {
      for (let y = 1; y <= 10; y++) builder.deleteBlock(x, y, z);
      builder.setBlock(x, 1, z, WHITE);
    }
  }

// Central pagoda
const pillars = [[-3, -3], [3, -3], [-3, 3], [3, 3]];
for (const [px, pz] of pillars)
  for (let y = 2; y <= 7; y++)
    builder.setBlock(px, y, pz, y % 2 === 0 ? RED : WHITE);

// Pagoda tiered roof
for (let x = -5; x <= 5; x++)
  for (let z = -5; z <= 5; z++)
    if (Math.abs(x) + Math.abs(z) <= 6) builder.setBlock(x, 8, z, CYAN);
for (let x = -3; x <= 3; x++)
  for (let z = -3; z <= 3; z++)
    if (Math.abs(x) + Math.abs(z) <= 4) builder.setBlock(x, 10, z, LIGHT_BLUE);
for (let x = -1; x <= 1; x++)
  for (let z = -1; z <= 1; z++)
    builder.setBlock(x, 12, z, CYAN);
builder.setBlock(0, 13, 0, GOLD);
builder.setBlock(0, 14, 0, GOLD);

// Domed roof
const DOME_BASE = 7, DOME_H = 12, OCULUS_R = 8;
for (let y = DOME_BASE; y <= DOME_BASE + DOME_H; y++) {
  const progress = (y - DOME_BASE) / DOME_H;
  const r = SEATING_OUTER * Math.cos(progress * Math.PI / 2);
  if (r <= OCULUS_R) continue;
  for (let x = -SEATING_OUTER; x <= SEATING_OUTER; x++)
    for (let z = -SEATING_OUTER; z <= SEATING_OUTER; z++) {
      const d = dist(x, z);
      if (inCorridor(x, z)) continue;
      if (d >= r - 1.5 && d <= r) {
        const block = (Math.floor(x / 2) + Math.floor(z / 2) + y) % 2 === 0 ? LIGHT_BLUE : WHITE;
        builder.setBlock(x, y, z, block);
      }
    }
}
// Gold oculus ring
for (let x = -OCULUS_R - 1; x <= OCULUS_R + 1; x++)
  for (let z = -OCULUS_R - 1; z <= OCULUS_R + 1; z++) {
    const d = dist(x, z);
    if (d >= OCULUS_R - 1 && d <= OCULUS_R + 1)
      builder.setBlock(x, DOME_BASE + DOME_H, z, GOLD);
  }

builder.save('./outputs/sumo-arena.json');
console.log('Sumo Arena generated!');
