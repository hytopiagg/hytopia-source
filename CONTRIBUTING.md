# Contributing to HYTOPIA Game Engine

Thank you for your interest in contributing to the HYTOPIA game engine! This guide will help you get started.

## Table of Contents

- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Project Structure](#project-structure)
- [Making Changes](#making-changes)
- [Submitting a Pull Request](#submitting-a-pull-request)
- [Code Style](#code-style)
- [Testing](#testing)
- [Community](#community)

## Getting Started

This is the publicly available source of the HYTOPIA game engine. Merged contributions are consolidated into a private deployment repository for scheduled releases to [hytopia.com](https://hytopia.com) and the public SDK on npm.

### Prerequisites

- **Node.js** (v18+)
- **npm** (v9+)
- **Bun** (for server builds)
- A modern browser with WebTransport support (Chrome/Edge recommended)

## Development Setup

### 1. Clone the Repository

```bash
git clone https://github.com/hytopiagg/hytopia-source.git
cd hytopia-source
```

### 2. Install Dependencies

```bash
# Server
cd server && npm install

# Client
cd ../client && npm install
```

### 3. Start Development Servers

**Terminal 1 - Game Server** (runs on `localhost:8080` with hot reload):
```bash
cd server && npm run dev
```

**Terminal 2 - Client** (runs on `localhost:5173`):
```bash
cd client && npm run dev
```

### 4. Open the Game

Navigate to `http://localhost:5173` in your browser. Game logic is in `server/src/playground.ts` and hot-reloads on save.

### 5. Testing with SDK Examples

To test server changes against real games:

```bash
# Build server into sdk/
cd server && npm run build

# Run an example
cd ../sdk-examples/<example-name>
npm install && npm run dev
```

## Project Structure

```
hytopia-source/
├── assets/        # Default game assets → @hytopia.com/assets
├── client/        # Browser game client
│   └── src/
│       ├── main.ts              # Entry point → Game.instance.start()
│       ├── NetworkManager.ts    # WebTransport + WebSocket
│       ├── Renderer.ts          # Three.js rendering
│       ├── ChunkMeshManager.ts  # Voxel mesh generation
│       └── EntityManager.ts     # Entity lifecycle
├── protocol/      # Packet schema definitions → @hytopia.com/server-protocol
├── sdk/           # Git submodule → hytopiagg/sdk (build output)
├── sdk-examples/  # Reference games (FPS, RPG, battle royale, etc.)
└── server/        # Server source → sdk/server.mjs
    └── src/
        ├── index.ts             # SDK entry point
        ├── playground.ts        # Dev playground (hot-reload)
        ├── GameServer.ts        # Bootstrap: physics, assets, connections
        ├── WorldManager.ts      # Multi-world support
        ├── World.ts             # Physics, entities, networking per world
        ├── WorldLoop.ts         # 60 Hz game loop
        ├── Simulation.ts        # Rapier3D physics wrapper
        └── NetworkSynchronizer.ts # 30 Hz state updates
```

## Making Changes

### Choosing What to Work On

1. **Check open issues** on [hytopiagg/sdk](https://github.com/hytopiagg/sdk/issues) for bugs and feature requests
2. **Check open PRs** on this repository to avoid duplicate work
3. **Start small** - Bug fixes and documentation improvements are great first contributions
4. **Discuss first** - For significant changes, open an issue or discuss in Discord before coding

### Branch Naming

Use descriptive branch names:
- `fix/model-uri-corruption` - Bug fixes
- `feat/rts-camera-mode` - New features
- `docs/contributing-guide` - Documentation
- `perf/chunk-meshing-optimization` - Performance improvements
- `security/input-rate-limiting` - Security enhancements

### Key Architecture Notes

- **Server is authoritative**: All game state lives server-side. Never add game logic to the client.
- **60 Hz physics, 30 Hz network**: The server runs physics at 60 Hz but syncs to clients at 30 Hz.
- **WebTransport preferred**: WebSocket is a fallback. New networking code should support both.
- **No dynamic Three.js lighting**: The client uses custom ambient/block lighting via shader uniforms.
- **Chunks are 16x16x16**: The ChunkLattice system stores blocks in these fixed-size chunks.

## Submitting a Pull Request

### PR Checklist

- [ ] Changes compile without errors (`cd server && npm run build`)
- [ ] Client changes work in browser (`cd client && npm run dev`)
- [ ] Tested with at least one sdk-example
- [ ] No new TypeScript/ESLint warnings introduced
- [ ] PR description explains the "why" not just the "what"
- [ ] Breaking changes are clearly documented

### PR Description Template

```markdown
## What

Brief description of the change.

## Why

Why is this change needed? Link to relevant issues.

## How

Technical approach taken and key decisions made.

## Testing

How was this tested? Which sdk-examples were used?

## Breaking Changes

List any breaking changes to the SDK API (if applicable).
```

## Code Style

### TypeScript
- Use strict TypeScript (`strict: true`)
- Prefer `const` over `let`; avoid `var`
- Use meaningful variable and function names
- Export types alongside their implementations
- Use `interface` for object shapes, `type` for unions/intersections

### Server Code
- All public APIs should have JSDoc comments
- Event handlers should clean up on disconnect
- Physics operations should respect the 60 Hz tick rate
- Network-visible state changes should go through NetworkSynchronizer

### Client Code
- Heavy computation goes in Web Workers (see ChunkMeshManager pattern)
- Avoid creating objects in render loops (use object pools)
- Respect the MeshBasicMaterial constraint - no dynamic Three.js lights

## Testing

### Manual Testing

1. Start the dev server and client
2. Test your changes in the browser
3. Verify with multiple browser tabs (multiplayer)
4. Test with at least one sdk-example:
   ```bash
   cd server && npm run build
   cd ../sdk-examples/<example> && npm install && npm run dev
   ```

### Performance Testing

For performance-sensitive changes:
- Test with large worlds (MapTopia-generated maps are good for this)
- Monitor the server's `Telemetry` output for tick rate drops
- Check browser DevTools Performance tab for client-side regressions
- Use the debug panel WebGL statistics

## Community

- **Discord**: [HYTOPIA Developers](https://discord.gg/hytopia-developers) - Best place for discussion
- **Issues**: [SDK Issues](https://github.com/hytopiagg/sdk/issues) - Bug reports and feature requests
- **Docs**: [Developer Documentation](https://dev.hytopia.com/) - SDK reference and guides

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
