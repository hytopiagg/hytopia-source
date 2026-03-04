# HYTOPIA Engine Security Audit Report

> **Date**: March 3, 2026
> **Scope**: Protocol schemas, server networking, client networking, WebTransport/WebSocket transport
> **Repository**: https://github.com/hytopiagg/hytopia-source
> **Auditor**: Community Security Review

---

## Executive Summary

This report documents a security audit of the HYTOPIA game engine's networking stack, protocol schemas, and transport layer. The audit identified **12 security findings** across critical, high, medium-high, and medium severity levels.

The engine benefits from a **server-authoritative architecture** that prevents most client-side cheating. However, several **denial-of-service (DoS) vectors** and **input validation gaps** were identified that could affect server stability and client reliability.

### Severity Summary

| Severity | Count | Primary Risk |
|----------|-------|-------------|
| Critical | 2 | Unbounded data acceptance enabling memory exhaustion |
| High | 3 | DoS via packet flooding, gzip bombs, buffer growth |
| Medium-High | 2 | Invalid physics values, oversized chunk data |
| Medium | 4 | Path traversal, auth timeouts, flow control, file limits |
| Low-Medium | 1 | UUID collision (theoretical) |

---

## Critical Findings

### VULN-001: UIData Schema Accepts Arbitrary Unbounded Data

**Severity**: CRITICAL
**File**: `protocol/schemas/UIData.ts` (Lines 3-11)
**Type**: Schema Design / Memory Exhaustion

**Description**: The `UIDataSchema` uses `additionalProperties: true` with no constraints on property count, value types, or total payload size. A malicious client sending `UI_DATA_SEND` packets with extremely large or deeply nested objects could exhaust server memory.

**Current Code**:
```typescript
export const uiDataSchema: JSONSchemaType<UIDataSchema> = {
  type: 'object',
  properties: {},
  additionalProperties: true,  // Accepts ANY key-value pairs
}
```

**Attack Vector**: Send `UI_DATA_SEND` packets with payloads containing millions of keys or deeply nested objects. When multiplied across connections, this can exhaust server memory.

**Recommended Fix**:
```typescript
export const uiDataSchema: JSONSchemaType<UIDataSchema> = {
  type: 'object',
  properties: {},
  additionalProperties: true,
  maxProperties: 100,  // Limit number of fields
}
```

Additionally, consider adding a server-side byte-length check before AJV validation to reject oversized payloads early.

---

### VULN-002: ChatMessage Field Has No Maximum Length

**Severity**: CRITICAL
**File**: `protocol/schemas/ChatMessage.ts` (Lines 11-20)
**Type**: Schema Design / Amplification Attack

**Description**: The `m` (message) field in the chat message schema has no `maxLength` constraint. A client can send arbitrarily large chat messages that get broadcast to all connected clients, creating an amplification attack.

**Current Code**:
```typescript
properties: {
  m: { type: 'string' },  // NO maxLength!
  c: { ...hexColorSchema, nullable: true },
  p: { type: 'string', nullable: true },
},
```

**Attack Vector**: Send a 100MB chat message. The server validates it (passes since no length check), then broadcasts to all N clients. A 100MB message to 50 players = 5GB of outbound bandwidth from a single inbound packet.

**Recommended Fix**:
```typescript
m: { type: 'string', maxLength: 500 },
p: { type: 'string', nullable: true, maxLength: 64 },
```

---

## High Severity Findings

### VULN-003: No Decompression Size Limits (Gzip Bomb Vulnerability)

**Severity**: HIGH
**Files**:
- Server: `server/src/networking/Connection.ts` (Line 182-184)
- Client: `client/src/network/NetworkManager.ts` (Lines 380-381)

**Description**: The server compresses packets larger than 64KB with gzip before sending. The client decompresses with `gunzipSync()` from fflate with **no output size limit**. A malicious server (or man-in-the-middle) could send a crafted gzip payload that decompresses to gigabytes, crashing the client browser tab.

On the server side, while the server doesn't currently decompress inbound packets, the `_deserialize` method directly unpacks msgpackr data without size validation.

**Current Client Code**:
```typescript
if (this._isGzip(dataUint8Array)) {
  dataUint8Array = new Uint8Array(gunzipSync(dataUint8Array));  // No size limit
}
```

**Recommended Fix** (client-side):
```typescript
if (this._isGzip(dataUint8Array)) {
  try {
    const decompressed = gunzipSync(dataUint8Array);
    if (decompressed.byteLength > 64 * 1024 * 1024) { // 64MB max
      console.error('Decompressed packet exceeds maximum size');
      return;
    }
    dataUint8Array = new Uint8Array(decompressed);
  } catch (error) {
    console.error('Decompression failed:', error);
    return;
  }
}
```

---

### VULN-004: No Rate Limiting on Inbound Packets

**Severity**: HIGH
**Files**:
- `server/src/networking/Connection.ts` (Lines 441-454) - `_onMessage` handler
- `server/src/networking/Socket.ts` - Connection acceptance

**Description**: The server processes every inbound packet immediately with no per-connection rate limiting. A malicious client can send thousands of packets per second (input packets, chat messages, UI data, etc.) consuming 100% of the server's CPU on deserialization and validation.

**Current Code**:
```typescript
private _onMessage = (data: Buffer): void => {
  try {
    const packet = this._deserialize(data);
    if (!packet) return;
    this.emitWithGlobal(ConnectionEvent.PACKET_RECEIVED, {
      connection: this,
      packet,
    });
  } catch (error) {
    ErrorHandler.error(`Connection._ws.onmessage(): Error: ${error as Error}`);
  }
};
```

**Attack Vector**: Flood the server with 10,000+ Input packets/second per connection. With 10 malicious connections, this consumes the server's tick budget causing lag for all players.

**Recommended Fix**: Add a simple token-bucket or sliding-window rate limiter per connection:
```typescript
private _packetCount = 0;
private _packetWindowStart = Date.now();
private static readonly MAX_PACKETS_PER_SECOND = 200;

private _onMessage = (data: Buffer): void => {
  const now = Date.now();
  if (now - this._packetWindowStart > 1000) {
    this._packetCount = 0;
    this._packetWindowStart = now;
  }
  if (++this._packetCount > Connection.MAX_PACKETS_PER_SECOND) {
    return; // Rate limited, drop packet
  }
  // ... existing processing
};
```

---

### VULN-005: Unframer Buffer Can Grow to 32MB Per Connection

**Severity**: HIGH
**File**: `protocol/packets/PacketCore.ts` (Lines 107-163)

**Description**: Each WebTransport connection creates an unframer with a buffer that starts at 512KB and doubles up to 32MB. With many connections, this creates a significant memory exhaustion vector. The buffer resets silently on overflow, losing data without notifying the connection handler.

**Current Behavior**:
- Initial: 512KB per connection
- Growth: doubles on demand (512KB → 1MB → 2MB → ... → 32MB)
- 100 connections at max: 3.2GB of buffer memory alone
- On overflow: silently discards data (`used = 0`) with only a console.error

**Attack Vector**: Establish many WebTransport connections and send partial frames that force buffer growth without completing messages. Each connection consumes up to 32MB.

**Recommended Fix**:
1. Reduce MAX_FRAME_BUFFER_SIZE to a more reasonable limit (e.g., 4MB)
2. Disconnect the client on buffer overflow rather than silently discarding
3. Add buffer shrinking when usage drops below 25% of allocated size

---

## Medium-High Severity Findings

### VULN-006: No Validation on Camera Angle Values

**Severity**: MEDIUM-HIGH
**File**: `protocol/schemas/Input.ts` (Lines 87-88)

**Description**: Camera pitch (`cp`) and yaw (`cy`) fields accept any `number` value, including `NaN`, `Infinity`, `-Infinity`, and extremely large values. These flow into server physics calculations and can cause undefined behavior or crashes in Rapier3D.

**Current Code**:
```typescript
cp: { type: 'number', nullable: true },
cy: { type: 'number', nullable: true },
```

**Recommended Fix**:
```typescript
cp: { type: 'number', nullable: true, minimum: -6.283185, maximum: 6.283185 },
cy: { type: 'number', nullable: true, minimum: -6.283185, maximum: 6.283185 },
```

Also add `isFinite()` checks before using these values in physics calculations.

---

### VULN-007: Chunk Rotation Array Size

**Severity**: MEDIUM-HIGH
**File**: `protocol/schemas/Chunk.ts` (Lines 27-33)

**Description**: The chunk rotation array allows up to 8,192 number entries per chunk. While this is documented as intentional (4,096 blocks x 2 entries per rotation), a malicious client could repeatedly send chunk update packets with maximally-sized rotation arrays to increase server processing load.

**Note**: This is partially mitigated by the server-authoritative architecture (clients don't normally send chunk data). However, if any SDK game logic accepts client-influenced chunk modifications, this could be exploited.

**Recommendation**: Monitor chunk data sizes in production and add alerting for unusually large chunk payloads.

---

## Medium Severity Findings

### VULN-008: Path Traversal Protection Incomplete

**Severity**: MEDIUM
**File**: `server/src/networking/WebServer.ts` (Lines 220-226, 230-233)

**Description**: The path traversal check uses `decodeURIComponent` once and checks for `..` strings. However, double-encoded sequences like `%252e%252e` would decode to `%2e%2e` on first pass and `..` only on a second decode. The secondary check (`absoluteFilePath.startsWith(dir)`) provides a defense-in-depth layer but may have edge cases on Windows with case-insensitive paths.

**Current Code**:
```typescript
const urlPath = decodeURIComponent(reqPath.split('?')[0]);
if (urlPath.includes('..')) {
  respond(400);
  res.end();
  return;
}

// Secondary check
const absoluteFilePath = path.join(dir, urlPath);
if (!absoluteFilePath.startsWith(dir)) continue;
```

**Recommended Fix**:
```typescript
// Decode until stable (handle double-encoding)
let urlPath = reqPath.split('?')[0];
let decoded = decodeURIComponent(urlPath);
while (decoded !== urlPath) {
  urlPath = decoded;
  decoded = decodeURIComponent(urlPath);
}

if (decoded.includes('..') || decoded.includes('\\')) {
  respond(400);
  res.end();
  return;
}
```

---

### VULN-009: No Authentication Token Validation Timeout

**Severity**: MEDIUM
**File**: `server/src/networking/Socket.ts` (Lines 122-142)

**Description**: The `_authorizeConnection` method calls `PlatformGateway.instance.getPlayerSession(sessionToken)` without a timeout. If the PlatformGateway service is slow or unresponsive, connections will hang indefinitely, potentially exhausting server resources.

**Recommended Fix**:
```typescript
const AUTH_TIMEOUT_MS = 5000;

const sessionResult = await Promise.race([
  PlatformGateway.instance.getPlayerSession(sessionToken),
  new Promise<null>((resolve) => setTimeout(() => resolve(null), AUTH_TIMEOUT_MS))
]);

if (!sessionResult) {
  return { error: 'Authentication timeout' };
}
```

---

### VULN-010: WebTransport Flow Control Windows Are Large

**Severity**: MEDIUM
**File**: `server/src/networking/Socket.ts` (Lines 69-82)

**Description**: The WebTransport server is configured with generous flow control windows (6MB per-stream, 15MB per-session) with auto-tuning enabled. While these follow Chrome standards, they allow large amounts of data in-flight per connection, which could be exploited for memory pressure attacks.

**Current Configuration**:
| Setting | Value |
|---------|-------|
| initialStreamFlowControlWindow | 1 MB |
| streamFlowControlWindowSizeLimit | 6 MB |
| initialSessionFlowControlWindow | 2 MB |
| sessionFlowControlWindowSizeLimit | 15 MB |
| Auto-tuning | Enabled |

**Recommendation**: Consider disabling auto-tuning and reducing limits for game servers where typical payload sizes are well-known. Monitor actual throughput to find appropriate limits.

---

### VULN-011: No Maximum File Size for Static Asset Serving

**Severity**: MEDIUM
**File**: `server/src/networking/WebServer.ts` (Lines 240-295)

**Description**: The static file server streams files without validating maximum file size. While this is primarily a self-hosted concern, a game developer could accidentally place a very large file in their `assets/` directory, and multiple concurrent requests for it could exhaust server bandwidth.

**Recommendation**: Add a configurable maximum file size limit (e.g., 500MB) and return HTTP 413 for files exceeding it.

---

## Low-Medium Severity Findings

### VULN-012: Connection ID Collision Not Detected

**Severity**: LOW-MEDIUM
**File**: `server/src/networking/Connection.ts` (Line 95)

**Description**: Connection IDs are generated with `uuidv4()` without collision detection against the existing connection map. While UUID v4 collisions are astronomically improbable (~2^-122), a collision would corrupt connection state by overwriting an existing connection's entry in the map.

**Recommendation**: Low priority, but a simple collision check adds negligible overhead:
```typescript
do {
  this.id = uuidv4();
} while (Socket.instance._connectionIdConnections.has(this.id));
```

---

## Positive Security Observations

The audit also identified several strong security practices already in place:

1. **Server-Authoritative Architecture**: All game logic executes server-side. Clients only send input, preventing most cheating vectors.
2. **AJV Schema Validation**: All packets are validated against schemas before processing, preventing malformed data injection.
3. **Transport Encryption**: WebTransport uses TLS; WebSocket connections are over HTTPS.
4. **Reconnection Window**: 30-second reconnection window is appropriately sized.
5. **Packet Caching**: Serialized packets are cached to avoid redundant encoding per player.
6. **Secondary Path Check**: `absoluteFilePath.startsWith(dir)` provides defense-in-depth for path traversal.
7. **Nagle Disabled**: `socket.setNoDelay(true)` reduces latency for real-time gaming.
8. **Duplicate Connection Handling**: Existing user connections are killed when a new connection from the same user is established.

---

## Remediation Priority

### Immediate (< 1 week)
1. **VULN-002**: Add `maxLength: 500` to ChatMessage `m` field
2. **VULN-001**: Add `maxProperties: 100` to UIData schema
3. **VULN-006**: Add min/max bounds to camera angle fields

### Short-Term (1-2 weeks)
4. **VULN-003**: Add decompression size limits on client
5. **VULN-004**: Implement per-connection rate limiting
6. **VULN-008**: Strengthen path traversal protection

### Medium-Term (2-4 weeks)
7. **VULN-005**: Reduce unframer buffer max and add shrinking
8. **VULN-009**: Add authentication timeout
9. **VULN-010**: Review and tune WebTransport flow control
10. **VULN-011**: Add file size limits

### Low Priority
11. **VULN-007**: Monitor chunk data sizes
12. **VULN-012**: Add UUID collision check

---

## Methodology

This audit was conducted through static analysis of the source code in the following directories:
- `protocol/` - Packet schema definitions and core packet handling
- `server/src/networking/` - Server-side connection management, WebSocket/WebTransport handling
- `client/src/network/` - Client-side network manager and asset loading
- `protocol/schemas/` - AJV validation schemas for all packet types

The focus was on:
- Input validation completeness
- Denial-of-service resistance
- Memory safety
- Authentication and authorization
- Transport security
- Path handling security

---

*This report is provided as a community contribution to help improve the security posture of the HYTOPIA game engine. The findings should be validated by the HYTOPIA development team before implementing fixes.*
