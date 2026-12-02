# Phase 0 — Architecture & Planning

Phase 0 produces the complete design foundation for Project Orovi before any implementation begins.

## Objectives

1. Define all functional and non-functional requirements
2. Design a scalable, offline-first multi-platform architecture
3. Specify database schemas for cloud (Supabase PostgreSQL) and local (SQLite)
4. Document API contracts for REST and WebSocket communication
5. Define folder structure for the monorepo
6. Wireframe all client UIs
7. Design synchronization, authentication, and security models
8. Create a phased implementation roadmap

## Document Index

| # | Document | Status |
|---|----------|--------|
| 01 | [Software Requirements Specification](./01-srs.md) | Complete |
| 02 | [System Architecture](./02-architecture.md) | Complete |
| 03 | [Database Schema](./03-database-schema.md) | Complete |
| 04 | [ER Diagrams](./04-er-diagrams.md) | Complete |
| 05 | [API Specification](./05-api-specification.md) | Complete |
| 06 | [Folder Structure](./06-folder-structure.md) | Complete |
| 07 | [UI Wireframes](./07-ui-wireframes.md) | Complete |
| 08 | [Synchronization Architecture](./08-sync-architecture.md) | Complete |
| 09 | [Authentication Flow](./09-authentication-flow.md) | Complete |
| 10 | [Security Model](./10-security-model.md) | Complete |
| 11 | [Implementation Roadmap](./11-roadmap.md) | Complete |

## Exit Criteria

Phase 0 is complete when:

- [x] All documents above are written and internally consistent
- [x] Schemas reference the same entity names and relationships as ER diagrams
- [x] API endpoints map to database entities and user roles
- [x] Sync architecture covers all write paths and conflict scenarios
- [x] Security model enforces family/student privacy boundaries
- [x] Roadmap breaks work into independently shippable phases

## Next Step

Upon approval of Phase 0, begin **Phase 1 — Foundation & Linux Hub Core** per the [roadmap](./11-roadmap.md).
