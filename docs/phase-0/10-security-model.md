# Security Model

**Project:** Orovi  
**Version:** 1.0.0  
**Date:** 2026-07-26

---

## 1. Security Principles

| Principle | Implementation |
|-----------|----------------|
| Defense in depth | JWT + RLS + hub middleware + encryption |
| Least privilege | Role-based access; family members isolated from private data |
| Zero trust | Every request authenticated and authorized |
| Privacy by design | AI conversations never exposed to family members |
| Auditability | Override logs, sync logs, auth events |
| Secure defaults | HTTPS required, secure token storage, env-based secrets |

---

## 2. Threat Model

### 2.1 Assets

| Asset | Classification | Owner |
|-------|---------------|-------|
| AI conversations | Confidential | Student |
| Private notes | Confidential | Student |
| Productivity data | Private | Student |
| Task/schedule data | Family shared | Household |
| Screen time overrides | Sensitive audit | Student |
| Auth credentials | Critical | Individual |
| Supabase service key | Critical | Hub only |
| AI memory | Private | Student |

### 2.2 Threat Actors

| Actor | Capability | Goal |
|-------|-----------|------|
| Family user | Legitimate parent account | Access child's AI chats (blocked) |
| Malicious family member | Compromised parent account | Escalate privileges |
| External attacker | Network access | Steal data, impersonate |
| Student | Local device access | Bypass screen time |
| Insider | Hub filesystem access | Extract secrets |

### 2.3 STRIDE Analysis

| Threat | Category | Mitigation |
|--------|----------|------------|
| Family member reads AI chats | Information Disclosure | RLS deny + no API endpoint |
| Stolen JWT | Spoofing | Short expiry, secure storage, HTTPS |
| Tampered sync data | Tampering | sync_version, upsert by UUID |
| Hub downtime denies service | Denial of Service | Offline mode, local SQLite |
| Family member claims student role | Elevation of Privilege | Role set at signup, admin-only change |
| Override log deletion | Repudiation | Append-only overrides table |
| Service key in git | Information Disclosure | .gitignore, env vars, secret scanning |

---

## 3. Role-Based Access Control (RBAC)

### 3.1 Role Hierarchy

```mermaid
flowchart TB
    Admin[admin] --> Student[student]
    Admin --> Parent[parent]
    Student --> DeviceStudent[device - student scope]
    Parent --> DeviceParent[device - parent scope]
```

Roles are flat (no inheritance at runtime). Each role has an explicit permission set.

### 3.2 Family Isolation Boundary

The family-student privacy boundary is the most critical security requirement.

**Family members CAN:**
- Create tasks (chores, homework) assigned to student
- Create calendar events (appointments, sports, family)
- Set priorities and deadlines on tasks they create
- Add `parent_notes` field on tasks (visible to student)
- View task completion status
- View non-private calendar events

**Family members CANNOT:**
- Read `ai_conversations` or `ai_messages` (no RLS policy)
- Read `book_notes` where `is_private = true`
- Read tasks where `is_private_note = true`
- Access `/api/v1/ai/*` endpoints (403 at middleware)
- Modify `ai_settings` table
- View `productivity_reports` or `activity_snapshots`
- View `emergency_overrides` reasons in detail (summary count only)

**Enforcement:**

```mermaid
flowchart LR
    ParentReq[Family Request] --> Route{Endpoint?}
    Route -->|/ai/*| Block403[403 Forbidden]
    Route -->|Supabase direct| RLS[RLS Policy Check]
    Route -->|Hub API| Middleware[Role Middleware]
    RLS -->|ai_* tables| Deny[No matching policy = Deny]
    RLS -->|tasks, events| Allow[Household scoped]
    Middleware -->|Private resources| Block403
    Middleware -->|Allowed resources| Allow
```

### 3.3 Permission Implementation

**Hub middleware (Python):**

```python
ROLE_PERMISSIONS = {
    "student": {"*"},  # All endpoints
    "parent": {
        "tasks:read", "tasks:create", "tasks:update",
        "calendar:read", "calendar:create", "calendar:update",
        "profile:read", "profile:update",
        "notifications:read",
    },
    "admin": {"*"},
}

BLOCKED_FOR_FAMILY = {
    "/api/v1/ai",
    "/api/v1/productivity",
    "/api/v1/focus/sessions",
    "/api/v1/planner/regenerate",
}
```

---

## 4. Data Protection

### 4.1 Encryption

| Layer | Method |
|-------|--------|
| In transit | TLS 1.2+ (HTTPS, WSS, Supabase) |
| Supabase at rest | AES-256 (Supabase managed) |
| SQLite at rest | OS filesystem encryption (LUKS on hub) |
| iPhone Keychain | Hardware-backed encryption |
| AI conversations | Application-level AES-256-GCM before SQLite write |
| Backups | Supabase encrypted backups |

### 4.2 AI Conversation Encryption

AI messages are encrypted at the application layer before storage:

1. Derive key from user-specific secret + hub master key (HKDF)
2. Encrypt message content with AES-256-GCM
3. Store ciphertext + nonce in `ai_messages.content`
4. Decrypt on read within hub AI service only
5. Parent role has no decrypt path (no read access)

### 4.3 Secrets Management

| Secret | Storage | Rotation |
|--------|---------|----------|
| `SUPABASE_SERVICE_ROLE_KEY` | Hub env / systemd | Manual, on compromise |
| `SUPABASE_ANON_KEY` | Client apps (public) | Supabase dashboard |
| `HUB_JWT_SECRET` | Hub env | Annual |
| `AI_ENCRYPTION_KEY` | Hub env | On compromise |
| `DATABASE_URL` | Hub env | On compromise |

**Rules:**
- Never commit secrets to git
- `.env` in `.gitignore`; `.env.example` with placeholder values
- CI uses GitHub encrypted secrets
- Pre-commit hook scans for secret patterns

---

## 5. Network Security

### 5.1 Hub Network

```mermaid
flowchart TB
    Internet[Internet] --> Router[Home Router]
    Router --> Hub[Linux Hub :8000/:8001]
    Router --> SupaCloud[Supabase Cloud]

    Tablet[Tablet] -->|LAN| Hub
    iPhone[iPhone] -->|LAN or VPN| Hub
    ParentPhone[Family Phone] --> SupaCloud
    ParentWeb[Family Web] --> SupaCloud
```

| Connection | Protocol | Auth |
|------------|----------|------|
| Client → Hub API | HTTPS | Supabase JWT |
| Client → Hub WS | WSS | Supabase JWT |
| Hub → Supabase | HTTPS | Service role key |
| Parent → Supabase | HTTPS | Supabase JWT + RLS |
| Hub → Ollama | HTTP (localhost only) | None (local) |

### 5.2 Hub Hardening

- Bind API to LAN interface (configurable; not 0.0.0.0 in production without reverse proxy)
- Optional: mTLS for remote iPhone access via VPN
- Firewall: allow 8000/8001 from LAN only
- Ollama bound to 127.0.0.1 only
- Rate limiting on API endpoints

---

## 6. Screen Time Security

### 6.1 iOS Screen Time

- Uses Apple-approved FamilyControls / ManagedSettings APIs only
- Requires user authorization via `AuthorizationCenter.shared.requestAuthorization()`
- App shields managed by system; Orovi cannot be bypassed without jailbreak
- Emergency override logged server-side; cannot be deleted by student

### 6.2 Override Audit Trail

```sql
-- emergency_overrides is append-only
CREATE POLICY overrides_no_delete ON emergency_overrides
    FOR DELETE TO authenticated
    USING (false);

CREATE POLICY overrides_no_update ON emergency_overrides
    FOR UPDATE TO authenticated
    USING (false);
```

Override analytics detect patterns:
- \> 3 overrides per day → flag for review
- Same reason repeated → suggest policy adjustment
- Override during focus session → log with focus_session_id

### 6.3 Bypass Prevention

| Vector | Mitigation |
|--------|------------|
| Client-side allowance tampering | Server calculates allowance; client applies server value |
| Clock manipulation | Server timestamps authoritative; NTP sync on hub |
| Direct Supabase edit of used_minutes | RLS: student can read but not directly write used_minutes (hub service only) |
| Uninstall app | Screen Time managed by iOS system, persists across reinstall |

---

## 7. Input Validation & Sanitization

| Input | Validation |
|-------|------------|
| Task title | Max 200 chars, no HTML |
| AI chat message | Max 10,000 chars, sanitized |
| Emergency override reason | Max 500 chars, required, no empty |
| File attachments | Max 10MB, allowed MIME types whitelist |
| Recurrence rules | JSON schema validation |
| API pagination | page_size max 100 |

All API inputs validated via Pydantic models with strict typing.

---

## 8. Logging & Auditing

### 8.1 Audit Events

| Event | Logged Fields |
|-------|--------------|
| Login success/failure | user_id, IP, user_agent, timestamp |
| Role change | user_id, old_role, new_role, changed_by |
| Emergency override | user_id, reason, minutes, policy_id |
| AI settings change | user_id, changed_fields |
| Sync conflict | table, record_id, resolution |
| Permission denied | user_id, endpoint, role |

### 8.2 Log Security

- No passwords, tokens, or encryption keys in logs
- AI message content not logged (only metadata: conversation_id, token_count)
- Logs retained 90 days on hub; forwarded to Supabase audit table for critical events
- Structured JSON format with correlation IDs

---

## 9. Dependency Security

| Practice | Implementation |
|----------|----------------|
| Dependency scanning | Dependabot / pip-audit / dart pub audit |
| Pin versions | Lock files for all package managers |
| Minimal dependencies | Evaluate before adding |
| Ollama isolation | Localhost only, no external model pulls in prod without review |
| Supabase | Managed service; security patches automatic |

---

## 10. Incident Response

| Severity | Example | Response |
|----------|---------|----------|
| Critical | Service key leaked | Rotate key, audit access logs, force re-auth |
| High | Parent accesses AI data (bug) | Hotfix RLS, notify student, post-mortem |
| Medium | Brute force login attempts | Enable CAPTCHA, block IP |
| Low | Sync conflict spike | Investigate, tune resolution |

---

## 11. Compliance Considerations

| Area | Approach |
|------|----------|
| COPPA (child data) | Parent consent via household invite; minimal data collection |
| Apple App Store | Screen Time APIs used as documented; privacy nutrition labels |
| Data portability | Export API for tasks, calendar, reading (Phase 10) |
| Right to deletion | Soft delete + hard delete after 30 days (Phase 10) |
| Privacy policy | Required before App Store submission |

---

## 12. Security Testing Plan

| Test | Phase | Method |
|------|-------|--------|
| Parent cannot access AI endpoints | Phase 3 | Integration test with parent JWT |
| RLS policy verification | Phase 1 | Supabase policy tests |
| JWT expiry handling | Phase 1 | Unit test token refresh |
| Override append-only | Phase 6 | Attempt DELETE/UPDATE via API |
| Input validation | Phase 1 | Fuzz testing on API endpoints |
| Secret scanning | Phase 1 | CI pre-commit hook |
| Screen Time bypass | Phase 6 | Manual QA on device |
| Offline tampering | Phase 2 | Modify SQLite; verify sync detects |

---

## 13. Security Checklist (Pre-Release)

- [ ] All secrets in environment variables
- [ ] HTTPS enforced on all external connections
- [ ] RLS enabled on all Supabase tables
- [ ] Family isolation verified by automated tests
- [ ] AI conversations encrypted at rest
- [ ] Emergency overrides append-only
- [ ] Rate limiting configured
- [ ] Dependency audit clean
- [ ] Penetration test on hub API
- [ ] Privacy policy published
- [ ] App Store privacy labels accurate
