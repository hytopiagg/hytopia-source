/**
 * MapBuilder — Reusable voxel map building library for Hytopia
 *
 * Provides primitives for procedural map generation: setBlock, fillBox,
 * fillCircle, buildWall, buildStairs, and more. Includes texture validation
 * against the known @hytopia.com/assets block texture set.
 *
 * Usage:
 *   import { MapBuilder } from '../lib/MapBuilder';
 *   const builder = new MapBuilder();
 *   const STONE = builder.addBlockType('Stone', 'blocks/stone.png');
 *   builder.fillBox(0, 0, 0, 10, 0, 10, STONE);
 *   builder.save('./outputs/my-map.json');
 */

import fs from 'fs';
import path from 'path';
import { ALL_BLOCK_TEXTURES } from './blockTextures';

export interface BlockType {
  id: number;
  name: string;
  textureUri: string;
}

export interface MapData {
  blockTypes: BlockType[];
  blocks: Record<string, number>;
}

export class MapBuilder {
  private mapData: MapData = { blockTypes: [], blocks: {} };
  private nextBlockId = 1;
  private warnings: string[] = [];
  private heights: Map<string, number> = new Map();

  /**
   * Register a new block type. Returns the assigned numeric ID.
   * Warns if textureUri is not in the known SDK texture set.
   */
  addBlockType(name: string, textureUri: string): number {
    if (!ALL_BLOCK_TEXTURES.has(textureUri)) {
      const msg = `Unknown texture "${textureUri}" for block "${name}". This may crash the client.`;
      this.warnings.push(msg);
      console.warn(`  WARNING: ${msg}`);
    }
    const id = this.nextBlockId++;
    this.mapData.blockTypes.push({ id, name, textureUri });
    return id;
  }

  /** Place a single block. Coordinates are rounded to integers. */
  setBlock(x: number, y: number, z: number, blockId: number): void {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rz = Math.round(z);
    this.mapData.blocks[`${rx},${ry},${rz}`] = blockId;
    const key = `${rx},${rz}`;
    const prev = this.heights.get(key);
    if (prev === undefined || ry > prev) this.heights.set(key, ry);
  }

  /** Remove a block at a position. */
  deleteBlock(x: number, y: number, z: number): void {
    delete this.mapData.blocks[`${Math.round(x)},${Math.round(y)},${Math.round(z)}`];
  }

  /** Fill a solid box between two corners (inclusive). */
  fillBox(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, blockId: number): void {
    const [minX, maxX] = [Math.min(x1, x2), Math.max(x1, x2)];
    const [minY, maxY] = [Math.min(y1, y2), Math.max(y1, y2)];
    const [minZ, maxZ] = [Math.min(z1, z2), Math.max(z1, z2)];
    for (let x = minX; x <= maxX; x++)
      for (let y = minY; y <= maxY; y++)
        for (let z = minZ; z <= maxZ; z++)
          this.setBlock(x, y, z, blockId);
  }

  /** Fill a flat rectangle at a fixed Y level. */
  fillRectangle(x1: number, z1: number, x2: number, z2: number, y: number, blockId: number): void {
    this.fillBox(x1, y, z1, x2, y, z2, blockId);
  }

  /** Fill a rectangular platform centered at (cx, y, cz) with optional border. */
  fillPlatform(cx: number, y: number, cz: number, halfW: number, halfD: number, blockId: number, borderBlock?: number): void {
    for (let x = cx - halfW; x <= cx + halfW; x++)
      for (let z = cz - halfD; z <= cz + halfD; z++) {
        const isEdge = x === cx - halfW || x === cx + halfW || z === cz - halfD || z === cz + halfD;
        this.setBlock(x, y, z, borderBlock && isEdge ? borderBlock : blockId);
      }
  }

  /** Fill a circular disk centered at (cx, y, cz) with optional border. */
  fillCircle(cx: number, y: number, cz: number, radius: number, blockId: number, borderBlock?: number): void {
    for (let x = cx - radius; x <= cx + radius; x++)
      for (let z = cz - radius; z <= cz + radius; z++) {
        const dist = Math.sqrt((x - cx) ** 2 + (z - cz) ** 2);
        if (dist <= radius) {
          const isEdge = dist > radius - 1.2;
          this.setBlock(x, y, z, borderBlock && isEdge ? borderBlock : blockId);
        }
      }
  }

  /** Fill a vertical cylinder. */
  fillCylinder(cx: number, yBase: number, cz: number, radius: number, height: number, blockId: number): void {
    for (let y = yBase; y < yBase + height; y++)
      this.fillCircle(cx, y, cz, radius, blockId);
  }

  /** Build a wall between two XZ positions using Bresenham-like interpolation. */
  buildWall(x1: number, z1: number, x2: number, z2: number, yBase: number, height: number, blockId: number): void {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(z2 - z1));
    for (let i = 0; i <= steps; i++) {
      const t = steps === 0 ? 0 : i / steps;
      const x = Math.round(x1 + (x2 - x1) * t);
      const z = Math.round(z1 + (z2 - z1) * t);
      for (let y = yBase; y < yBase + height; y++)
        this.setBlock(x, y, z, blockId);
    }
  }

  /** Build a hollow box (walls + optional floor, no ceiling). */
  buildHollowBox(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, wallBlock: number, floorBlock?: number): void {
    const [minX, maxX] = [Math.min(x1, x2), Math.max(x1, x2)];
    const [minY, maxY] = [Math.min(y1, y2), Math.max(y1, y2)];
    const [minZ, maxZ] = [Math.min(z1, z2), Math.max(z1, z2)];
    for (let x = minX; x <= maxX; x++)
      for (let y = minY; y <= maxY; y++)
        for (let z = minZ; z <= maxZ; z++) {
          const isWall = x === minX || x === maxX || z === minZ || z === maxZ;
          const isFloor = y === minY;
          const isCeiling = y === maxY;
          if (isFloor && floorBlock) this.setBlock(x, y, z, floorBlock);
          else if (isWall || isCeiling) this.setBlock(x, y, z, wallBlock);
        }
  }

  /** Build a vertical pillar. */
  buildPillar(x: number, yBase: number, z: number, height: number, blockId: number): void {
    for (let y = yBase; y < yBase + height; y++)
      this.setBlock(x, y, z, blockId);
  }

  /** Build stairs in a cardinal direction. */
  buildStairs(startX: number, startY: number, startZ: number, direction: 'north' | 'south' | 'east' | 'west', steps: number, blockId: number): void {
    const dx = direction === 'east' ? 1 : direction === 'west' ? -1 : 0;
    const dz = direction === 'south' ? 1 : direction === 'north' ? -1 : 0;
    for (let i = 0; i < steps; i++)
      this.setBlock(startX + dx * i, startY + i, startZ + dz * i, blockId);
  }

  /** Get the highest Y value at (x, z). */
  getHeight(x: number, z: number): number | undefined {
    return this.heights.get(`${Math.round(x)},${Math.round(z)}`);
  }

  /** Get total number of blocks placed. */
  getBlockCount(): number {
    return Object.keys(this.mapData.blocks).length;
  }

  /** Get the raw map data object. */
  getMapData(): MapData {
    return this.mapData;
  }

  /**
   * Save the map to a JSON file. Prints summary stats on completion.
   */
  save(outputPath: string): void {
    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

    const blockCount = this.getBlockCount();
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const key of Object.keys(this.mapData.blocks)) {
      const [x, y, z] = key.split(',').map(Number);
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }

    fs.writeFileSync(outputPath, JSON.stringify(this.mapData, null, 2));
    console.log(`\nMap saved to: ${outputPath}`);
    console.log(`  Block types: ${this.mapData.blockTypes.length}`);
    console.log(`  Total blocks: ${blockCount}`);
    if (blockCount > 0)
      console.log(`  Bounding box: (${minX},${minY},${minZ}) to (${maxX},${maxY},${maxZ})`);
    if (this.warnings.length > 0)
      console.log(`  ${this.warnings.length} warning(s) during build`);
  }
}
