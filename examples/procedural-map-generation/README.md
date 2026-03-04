# Procedural Map Generation Example

Generate voxel maps programmatically for Hytopia games using the **MapBuilder** library.

## Quick Start

```bash
npm install
npm run build:sumo      # Generate a sumo arena map
npm run dev:sumo        # Run the server with the sumo arena
```

## How It Works

1. **Generator scripts** in `generators/` use the MapBuilder library to procedurally create map JSON files
2. **MapBuilder** provides building primitives: `setBlock`, `fillBox`, `fillCircle`, `buildWall`, `buildStairs`, etc.
3. Generated JSON files go into `outputs/` and can be loaded by any Hytopia game server
4. **blockTextures.ts** validates texture URIs against the known SDK texture set

## Available Maps

| Map | Command | Description |
|-----|---------|-------------|
| Sumo Arena | `npm run build:sumo` | Japanese-inspired arena with tiered seating, moat, and domed roof |
| Floating Islands | `npm run build:islands` | Sky archipelago with bridges, trees, waterfalls, and ore deposits |

## Create Your Own Generator

```typescript
import { MapBuilder } from '../lib/MapBuilder';

const builder = new MapBuilder();

// Register block types (validated against SDK textures)
const STONE = builder.addBlockType('Stone', 'blocks/stone.png');
const GRASS = builder.addBlockType('Grass', 'blocks/grass.png');

// Use building primitives
builder.fillBox(0, 0, 0, 20, 0, 20, GRASS);        // Ground plane
builder.fillCircle(10, 1, 10, 5, STONE);             // Circular platform
builder.buildWall(0, 0, 20, 0, 1, 3, STONE);         // Wall along edge
builder.buildStairs(5, 1, 0, 'north', 10, STONE);    // Staircase
builder.buildPillar(10, 1, 10, 8, STONE);             // Tower

// Save to JSON
builder.save('./outputs/my-map.json');
```

## MapBuilder API

### Block Types
- `addBlockType(name, textureUri)` - Register a block type, returns numeric ID

### Placement
- `setBlock(x, y, z, blockId)` - Place a single block
- `deleteBlock(x, y, z)` - Remove a block
- `fillBox(x1, y1, z1, x2, y2, z2, blockId)` - Fill a rectangular volume
- `fillRectangle(x1, z1, x2, z2, y, blockId)` - Fill a flat rectangle at height y

### Geometry
- `fillPlatform(cx, y, cz, halfW, halfD, blockId, borderBlock?)` - Centered rectangular platform
- `fillCircle(cx, y, cz, radius, blockId, borderBlock?)` - Circular disk
- `fillCylinder(cx, yBase, cz, radius, height, blockId)` - Vertical cylinder

### Structures
- `buildWall(x1, z1, x2, z2, yBase, height, blockId)` - Wall between two XZ points
- `buildHollowBox(x1, y1, z1, x2, y2, z2, wallBlock, floorBlock?)` - Room with walls
- `buildPillar(x, yBase, z, height, blockId)` - Vertical column
- `buildStairs(x, y, z, direction, steps, blockId)` - Staircase (north/south/east/west)

### Output
- `save(outputPath)` - Write map JSON with validation stats
- `getMapData()` - Get raw map data object
- `getBlockCount()` - Total blocks placed
- `getHeight(x, z)` - Highest Y at position

## Map JSON Format

```json
{
  "blockTypes": [
    { "id": 1, "name": "Stone", "textureUri": "blocks/stone.png" }
  ],
  "blocks": {
    "0,0,0": 1,
    "1,0,0": 1
  }
}
```

Load in any Hytopia game with `world.loadMap(mapData)`.

## Texture Reference

See `lib/blockTextures.ts` for all 181+ valid texture URIs organized by category:
concrete, stone, wood, leaves, glass, wool, nature, ores, minerals, lava, metal grates.
