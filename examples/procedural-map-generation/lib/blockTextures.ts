/**
 * Block Texture Registry for Hytopia SDK
 *
 * All 181+ block textures from @hytopia.com/assets, organized by category.
 * Used by MapBuilder for validation and by generators for texture discovery.
 *
 * Single-face textures use "blocks/name.png" format.
 * Multi-face textures use "blocks/name" (folder with +x.png, -x.png, etc.).
 */

export const TEXTURES = {
  concrete: [
    'blocks/black-concrete.png', 'blocks/blue-concrete.png', 'blocks/brown-concrete.png',
    'blocks/cyan-concrete.png', 'blocks/gray-concrete.png', 'blocks/green-concrete.png',
    'blocks/light-blue-concrete.png', 'blocks/light-gray-concrete.png', 'blocks/lime-concrete.png',
    'blocks/magenta-concrete.png', 'blocks/orange-concrete.png', 'blocks/pink-concrete.png',
    'blocks/purple-concrete.png', 'blocks/red-concrete.png', 'blocks/white-concrete.png',
    'blocks/yellow-concrete.png',
  ],
  stone: [
    'blocks/stone.png', 'blocks/cobblestone.png', 'blocks/mossy-cobblestone.png',
    'blocks/stone-bricks.png', 'blocks/mossy-stone-bricks.png', 'blocks/smooth-stone.png',
    'blocks/bricks.png', 'blocks/andesite.png', 'blocks/diorite.png', 'blocks/granite.png',
    'blocks/deepslate.png', 'blocks/cobbled-deepslate.png',
  ],
  wood: [
    'blocks/oak-planks.png', 'blocks/oak-planks-vine.png', 'blocks/birch-planks.png',
    'blocks/birch-planks-vine.png', 'blocks/spruce-planks.png', 'blocks/spruce-planks-vine.png',
  ],
  leaves: [
    'blocks/oak-leaves.png', 'blocks/birch-leaves.png', 'blocks/spruce-leaves.png',
    'blocks/jungle-leaves.png', 'blocks/dark-oak-leaves.png', 'blocks/azalea-leaves.png',
    'blocks/azalea-flowering-leaves.png', 'blocks/cherry-leaves.png',
  ],
  glass: [
    'blocks/glass.png', 'blocks/glass-aqua.png', 'blocks/glass-black.png',
    'blocks/glass-blue.png', 'blocks/glass-brown.png', 'blocks/glass-dark-gray.png',
    'blocks/glass-green.png', 'blocks/glass-light-blue.png', 'blocks/glass-light-gray.png',
    'blocks/glass-lime.png', 'blocks/glass-magenta.png', 'blocks/glass-orange.png',
    'blocks/glass-pink.png', 'blocks/glass-purple.png', 'blocks/glass-red.png',
    'blocks/glass-white.png', 'blocks/glass-yellow.png',
  ],
  wool: [
    'blocks/wool-black.png', 'blocks/wool-blue.png', 'blocks/wool-brown.png',
    'blocks/wool-cyan.png', 'blocks/wool-dark-gray.png', 'blocks/wool-green.png',
    'blocks/wool-light-blue.png', 'blocks/wool-light-gray.png', 'blocks/wool-lime.png',
    'blocks/wool-magenta.png', 'blocks/wool-orange.png', 'blocks/wool-pink.png',
    'blocks/wool-purple.png', 'blocks/wool-red.png', 'blocks/wool-white.png',
    'blocks/wool-yellow.png',
  ],
  nature: [
    'blocks/dirt.png', 'blocks/dirt-arcade.png', 'blocks/grass.png', 'blocks/grass-arcade.png',
    'blocks/grass-pine.png', 'blocks/grass-flower.png', 'blocks/grass-flower-pine.png',
    'blocks/sand.png', 'blocks/sand-wet.png', 'blocks/snow.png', 'blocks/snow-rocky.png',
    'blocks/ice.png', 'blocks/water.png', 'blocks/slime.png',
  ],
  ores: [
    'blocks/coal-ore.png', 'blocks/iron-ore.png', 'blocks/gold-ore.png',
    'blocks/diamond-ore.png', 'blocks/emerald-ore.png', 'blocks/ruby-ore.png',
    'blocks/sapphire-ore.png', 'blocks/deepslate-coal-ore.png', 'blocks/deepslate-iron-ore.png',
    'blocks/deepslate-gold-ore.png', 'blocks/deepslate-diamond-ore.png',
    'blocks/deepslate-emerald-ore.png', 'blocks/deepslate-ruby-ore.png',
    'blocks/deepslate-sapphire-ore.png',
  ],
  minerals: [
    'blocks/coal-block.png', 'blocks/iron-block.png', 'blocks/gold-block.png',
    'blocks/diamond-block.png', 'blocks/emerald-block.png', 'blocks/ruby-block.png',
    'blocks/sapphire-block.png',
  ],
  lava: ['blocks/lava.png', 'blocks/lava-stone.png', 'blocks/magma-block.png'],
  metalGrates: [
    'blocks/grid-copper.png', 'blocks/grid-gold.png', 'blocks/grid-iron.png',
    'blocks/mesh-copper.png', 'blocks/mesh-gold.png', 'blocks/mesh-iron.png',
  ],
} as const;

export const MULTI_FACE_TEXTURES = {
  logs: ['blocks/oak-log', 'blocks/birch-log', 'blocks/spruce-log'],
  grassBlocks: [
    'blocks/grass-block', 'blocks/grass-block-pine', 'blocks/grass-flower-block',
    'blocks/grass-flower-block-pine', 'blocks/grass-snow-block',
  ],
  other: ['blocks/sandstone', 'blocks/cobblestone-snow', 'blocks/hay-block', 'blocks/TNT'],
} as const;

// Flat set for O(1) validation
const _all = new Set<string>();
for (const cat of Object.values(TEXTURES)) for (const tex of cat) _all.add(tex);
for (const cat of Object.values(MULTI_FACE_TEXTURES)) for (const tex of cat) _all.add(tex);

/** Combined set of ALL valid block texture URIs */
export const ALL_BLOCK_TEXTURES: ReadonlySet<string> = _all;
