# SDK Bug #34 - Model URI Path Corruption Analysis

> **Issue**: https://github.com/hytopiagg/sdk/issues/34
> **Symptom**: Character duplication in model URIs (e.g., `dino_body` → `dino_bodyy`, `granite` → `grranite`)

---

## Root Causes Identified

### Cause 1: `.optimized/` Directory Included in Model Scanning (Confirmed)

**File**: `server/src/models/ModelRegistry.ts`, line 417

The glob pattern `**/*.{gltf,glb}` scans ALL model files recursively, **including files inside `.optimized/` subdirectories** created by the optimization pipeline.

**What happens:**
1. Server starts, scans for models: finds `models/dino_test/dino_body_hytopia_green.gltf`
2. Optimization creates: `models/dino_test/.optimized/dino_body_hytopia_green/dino_body_hytopia_green.glb`
3. On next startup, glob finds BOTH the original AND the optimized version
4. The optimized version is registered in ModelRegistry with URI including `.optimized/`
5. The optimizer then tries to optimize the already-optimized file, creating nested `.optimized/.optimized/` paths
6. This cascading path construction corrupts the model URI path structure

**Fix applied:**
```typescript
// Before:
const files = await glob('**/*.{gltf,glb}', { cwd: dirPath, follow: true });

// After:
const files = await glob('**/*.{gltf,glb}', { cwd: dirPath, follow: true, ignore: '**/.optimized/**' });
```

### Cause 2: msgpackr Shared Buffer Corruption (Likely)

**File**: `server/src/networking/Connection.ts`, line 184

The `msgpackr.pack()` method returns a `Buffer` that is a **view into a shared internal buffer**. When `pack()` is called again, the shared buffer is rewritten, **corrupting any previously returned views** that haven't been consumed or copied.

In `Connection.serializePackets()`, the packed buffer was cached without copying:
```typescript
let outputBuffer = msgpackr.pack(packets);  // Returns a shared buffer VIEW
Connection._cachedPacketsSerializedBuffer.set(packets, outputBuffer);  // Caches the VIEW
```

When multiple different packet batches are serialized in the same tick:
1. Batch A is packed → `outputBuffer` is a view at offset 0 of the shared buffer
2. Batch B is packed → **overwrites the shared buffer**, corrupting A's cached view
3. A is sent to a player using the corrupted cached buffer
4. String bytes in A are partially overwritten by B's data, causing character duplication

**Fix applied:**
```typescript
// Before:
let outputBuffer = msgpackr.pack(packets);

// After - copy the buffer immediately:
let outputBuffer = Buffer.from(msgpackr.pack(packets));
```

This ensures each cached buffer owns its own memory and is not affected by subsequent `pack()` calls.

---

## Why Character Duplication Specifically?

The character duplication pattern (`body` → `bodyy`, `granite` → `grranite`) is characteristic of buffer overlap corruption. When two strings are serialized into the same shared buffer region:

1. String A writes: `...d i n o _ b o d y _ h y t o p i a...`
2. String B partially overwrites: the byte at position N gets written with a new value
3. When the overlapping regions align with repeated characters, the result looks like character duplication

The specific characters that get "duplicated" depend on the exact byte offsets of the strings in the msgpackr buffer and what other data was packed in between.

---

## Testing the Fix

1. Create a model with a multi-word name (e.g., `dino_body_hytopia_green.gltf`)
2. Start the server → optimization creates `.optimized/` files
3. Restart the server → verify the model URI is NOT corrupted
4. Connect multiple clients → verify model URIs transmitted correctly
5. Check that `.optimized/` files are not re-scanned or re-optimized

---

## Files Modified

| File | Change |
|------|--------|
| `server/src/models/ModelRegistry.ts:417` | Added `ignore: '**/.optimized/**'` to glob pattern |
| `server/src/networking/Connection.ts:184` | Added `Buffer.from()` to copy packed buffer before caching |

---

*Both fixes should be submitted together as they address two different manifestations of the same reported bug.*
