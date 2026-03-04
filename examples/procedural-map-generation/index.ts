/**
 * Procedural Map Generation Example
 *
 * Demonstrates loading procedurally generated maps into a Hytopia game server.
 * Set the MAP_NAME environment variable to load a specific map:
 *
 *   MAP_NAME=sumo-arena npx tsx index.ts
 *   MAP_NAME=floating-islands npx tsx index.ts
 *
 * Generate maps first with:
 *   npx tsx generators/sumo-arena.ts
 *   npx tsx generators/floating-islands.ts
 */

import {
  startServer,
  Audio,
  DefaultPlayerEntity,
  PlayerEvent,
} from 'hytopia';

import fs from 'fs';
import path from 'path';

const mapName = process.env.MAP_NAME || 'sumo-arena';
const mapPath = path.resolve(`./outputs/${mapName}.json`);

if (!fs.existsSync(mapPath)) {
  console.error(`Map file not found: ${mapPath}`);
  console.error(`Generate it first: npx tsx generators/${mapName}.ts`);
  process.exit(1);
}

const worldMap = JSON.parse(fs.readFileSync(mapPath, 'utf-8'));

const SPAWN_POINTS: Record<string, { x: number; y: number; z: number }> = {
  'sumo-arena': { x: 0, y: 3, z: -33 },
  'floating-islands': { x: 0, y: 22, z: 0 },
};

startServer(world => {
  world.loadMap(worldMap);

  world.on(PlayerEvent.JOINED_WORLD, ({ player }) => {
    const playerEntity = new DefaultPlayerEntity({
      player,
      name: player.username,
    });

    const spawn = SPAWN_POINTS[mapName] || { x: 0, y: 10, z: 0 };
    playerEntity.spawn(world, spawn);

    player.ui.load('ui/index.html');
    world.chatManager.sendPlayerMessage(player, `Welcome! Map: ${mapName}`, '00FF00');
    world.chatManager.sendPlayerMessage(player, 'Use WASD to move, SPACE to jump, SHIFT to sprint.');
  });

  world.on(PlayerEvent.LEFT_WORLD, ({ player }) => {
    world.entityManager.getPlayerEntitiesByPlayer(player).forEach(e => e.despawn());
  });

  world.chatManager.registerCommand('/rocket', player => {
    world.entityManager.getPlayerEntitiesByPlayer(player).forEach(e => {
      e.applyImpulse({ x: 0, y: 20, z: 0 });
    });
  });

  new Audio({
    uri: 'audio/music/hytopia-main-theme.mp3',
    loop: true,
    volume: 0.1,
  }).play(world);
});
