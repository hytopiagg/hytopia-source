/**
 * Floating Islands Map Generator
 *
 * Generates a sky archipelago with:
 * - Main island with grass surface and dirt core
 * - Smaller satellite islands connected by bridges
 * - Trees and ore deposits
 * - Waterfall feature
 *
 * Demonstrates: fillCircle, fillCylinder, buildWall, buildPillar, terrain noise
 *
 * Run: npx tsx generators/floating-islands.ts
 */

import { MapBuilder } from '../lib/MapBuilder';

const builder = new MapBuilder();

// Register block types
const DIRT = builder.addBlockType('Dirt', 'blocks/dirt.png');
const GRASS = builder.addBlockType('Grass', 'blocks/grass.png');
const STONE = builder.addBlockType('Stone', 'blocks/stone.png');
const OAK_PLANKS = builder.addBlockType('Oak Planks', 'blocks/oak-planks.png');
const OAK_LEAVES = builder.addBlockType('Oak Leaves', 'blocks/oak-leaves.png');
const WATER = builder.addBlockType('Water', 'blocks/water.png');
const IRON_ORE = builder.addBlockType('Iron Ore', 'blocks/iron-ore.png');
const GOLD_ORE = builder.addBlockType('Gold Ore', 'blocks/gold-ore.png');
const COBBLESTONE = builder.addBlockType('Cobblestone', 'blocks/cobblestone.png');
const SAND = builder.addBlockType('Sand', 'blocks/sand.png');

const dist = (x: number, z: number, cx: number, cz: number) =>
  Math.sqrt((x - cx) ** 2 + (z - cz) ** 2);

// Simple hash for pseudo-random placement
const hash = (x: number, z: number) => Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;

console.log('Generating Floating Islands...');

// Island definitions: { cx, cz, baseY, radius, height }
const islands = [
  { cx: 0, cz: 0, baseY: 20, radius: 18, height: 6, name: 'Main Island' },
  { cx: 30, cz: 15, baseY: 25, radius: 10, height: 4, name: 'East Island' },
  { cx: -25, cz: 20, baseY: 22, radius: 12, height: 5, name: 'West Island' },
  { cx: 10, cz: -30, baseY: 28, radius: 8, height: 3, name: 'North Island' },
  { cx: -15, cz: -20, baseY: 18, radius: 9, height: 4, name: 'South Island' },
];

// Generate each island
for (const island of islands) {
  console.log(`  Building ${island.name}...`);
  const { cx, cz, baseY, radius, height } = island;

  for (let x = cx - radius; x <= cx + radius; x++) {
    for (let z = cz - radius; z <= cz + radius; z++) {
      const d = dist(x, z, cx, cz);
      if (d > radius) continue;

      // Island profile: thicker in center, tapers at edges
      const edgeFactor = 1 - (d / radius);
      const localHeight = Math.round(height * edgeFactor);

      // Top surface: grass
      builder.setBlock(x, baseY, z, GRASS);

      // Body: dirt then stone
      for (let dy = 1; dy <= localHeight; dy++) {
        builder.setBlock(x, baseY - dy, z, dy <= 2 ? DIRT : STONE);
      }

      // Bottom tip: stone stalactite
      if (edgeFactor > 0.5) {
        const tipLength = Math.round(edgeFactor * 3);
        for (let dy = localHeight + 1; dy <= localHeight + tipLength; dy++) {
          builder.setBlock(x, baseY - dy, z, STONE);
        }
      }

      // Scatter ore deposits in stone layers
      if (d < radius * 0.6 && localHeight > 3) {
        const r = hash(x, z);
        if (r < 0.05) builder.setBlock(x, baseY - 3, z, GOLD_ORE);
        else if (r < 0.15) builder.setBlock(x, baseY - 3, z, IRON_ORE);
      }
    }
  }

  // Place trees on each island
  const treeCount = Math.floor(radius / 4);
  for (let t = 0; t < treeCount; t++) {
    const angle = (t / treeCount) * Math.PI * 2 + hash(cx + t, cz) * 0.5;
    const treeDist = radius * 0.3 + hash(t, cx) * radius * 0.4;
    const tx = Math.round(cx + Math.cos(angle) * treeDist);
    const tz = Math.round(cz + Math.sin(angle) * treeDist);
    const trunkHeight = 3 + Math.round(hash(tx, tz) * 3);

    // Trunk (using dirt as wood substitute - logs are multi-face)
    builder.buildPillar(tx, baseY + 1, tz, trunkHeight, DIRT);

    // Canopy (sphere of leaves)
    const canopyY = baseY + 1 + trunkHeight;
    const canopyR = 2 + Math.round(hash(tx + 1, tz) * 1);
    for (let lx = -canopyR; lx <= canopyR; lx++)
      for (let ly = -canopyR; ly <= canopyR; ly++)
        for (let lz = -canopyR; lz <= canopyR; lz++)
          if (lx * lx + ly * ly + lz * lz <= canopyR * canopyR)
            builder.setBlock(tx + lx, canopyY + ly, tz + lz, OAK_LEAVES);
  }
}

// Build bridges between islands
console.log('  Building bridges...');
const bridgePairs = [[0, 1], [0, 2], [0, 3], [0, 4]]; // All connect to main island
for (const [a, b] of bridgePairs) {
  const ia = islands[a], ib = islands[b];
  const midY = Math.max(ia.baseY, ib.baseY) + 1;
  builder.buildWall(ia.cx, ia.cz, ib.cx, ib.cz, midY, 1, OAK_PLANKS);
  // Add railings
  builder.buildWall(ia.cx + 1, ia.cz, ib.cx + 1, ib.cz, midY + 1, 1, COBBLESTONE);
  builder.buildWall(ia.cx - 1, ia.cz, ib.cx - 1, ib.cz, midY + 1, 1, COBBLESTONE);
}

// Waterfall on main island edge
console.log('  Adding waterfall...');
const wfX = 18, wfZ = 0;
for (let y = islands[0].baseY; y >= islands[0].baseY - 15; y--)
  for (let dx = -1; dx <= 1; dx++)
    builder.setBlock(wfX + dx, y, wfZ, WATER);

// Sand beach on main island
for (let x = -18; x <= 18; x++)
  for (let z = -18; z <= 18; z++) {
    const d = dist(x, z, 0, 0);
    if (d > 16 && d <= 18)
      builder.setBlock(x, 20, z, SAND);
  }

builder.save('./outputs/floating-islands.json');
console.log('Floating Islands generated!');
