# Security Policy

## Reporting a Vulnerability

The HYTOPIA team takes security seriously. If you discover a security vulnerability in the HYTOPIA game engine, we appreciate your help in disclosing it to us responsibly.

### How to Report

**Please DO NOT file a public GitHub issue for security vulnerabilities.**

Instead, report vulnerabilities via one of these channels:

1. **GitHub Security Advisories**: Use the [private vulnerability reporting](https://github.com/hytopiagg/hytopia-source/security/advisories/new) feature on this repository
2. **Email**: Contact the HYTOPIA team through the [Discord developer channel](https://discord.gg/hytopia-developers) via direct message to a team member
3. **Responsible Disclosure**: If neither channel is responsive within 72 hours, please reach out via the main [HYTOPIA Discord](https://discord.gg/hytopia)

### What to Include

When reporting a vulnerability, please include:

- **Description**: A clear description of the vulnerability
- **Reproduction Steps**: Step-by-step instructions to reproduce the issue
- **Impact Assessment**: What an attacker could achieve by exploiting this vulnerability
- **Affected Components**: Which part of the codebase is affected (client/, server/, protocol/, etc.)
- **Suggested Fix**: If you have ideas on how to fix the issue (optional but appreciated)

### What to Expect

- **Acknowledgment**: We aim to acknowledge receipt of your report within **48 hours**
- **Assessment**: We will assess the severity and impact within **5 business days**
- **Resolution**: Critical vulnerabilities will be prioritized for immediate patching
- **Credit**: We will credit reporters in our changelog (unless you prefer to remain anonymous)

## Scope

The following components are in scope for security reports:

### In Scope
- **Server** (`server/`): Game server logic, physics, networking, authentication
- **Client** (`client/`): Browser client, rendering, input handling, network communication
- **Protocol** (`protocol/`): Packet schemas, serialization, validation
- **Networking**: WebTransport/WebSocket transport security, packet handling
- **Authentication**: Session token handling, PlatformGateway validation
- **Data Storage**: PersistenceManager, player data handling

### Out of Scope
- Third-party services and platforms (Hytopia.com platform infrastructure)
- Social engineering attacks
- Denial of service attacks that require excessive resources
- Issues in dependencies (report these to the upstream maintainer, but let us know)
- Games built using the SDK (report to the game developer)

## Security Architecture

HYTOPIA uses a **server-authoritative architecture** that provides strong security guarantees:

- All game logic executes server-side; clients only send inputs
- Game code is never replicated to clients
- Server validates all player inputs before processing
- Packet schemas are validated using AJV

### Known Security Considerations

1. **Server-Authoritative Model**: The server is the single source of truth. Client-side manipulation cannot affect game state without server validation.

2. **Transport Security**: WebTransport connections use TLS. WebSocket connections should always use WSS in production.

3. **Input Processing**: All client inputs are processed through the server's tick loop at controlled rates.

4. **Session Management**: Sessions are authenticated via PlatformGateway token validation on connection.

## Supported Versions

| Version | Supported |
|---------|-----------|
| Latest main branch | Yes |
| SDK releases (npm) | Yes |
| Older commits | Best effort |

## Security Best Practices for Game Developers

If you're building games with the HYTOPIA SDK:

1. **Never trust client input** - Always validate game-specific logic server-side
2. **Sanitize chat messages** - Use the built-in chat censoring or add your own filters
3. **Rate limit player actions** - Prevent spam and abuse with server-side rate limits
4. **Validate entity interactions** - Check distances, line of sight, and permissions server-side
5. **Protect sensitive data** - Use the PersistenceManager with appropriate access controls
