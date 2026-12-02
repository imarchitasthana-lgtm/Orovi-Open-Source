# Authentication Flow

**Project:** Orovi  
**Version:** 1.0.0  
**Date:** 2026-07-26

---

## 1. Overview

Orovi uses **Supabase Auth** as the identity provider. All users (student, family) authenticate through Supabase. The Linux hub validates Supabase JWTs for API access. Client devices register with the hub for scoped device tokens.

```mermaid
flowchart TB
    subgraph identity [Identity Provider]
        SupaAuth[Supabase Auth]
    end

    subgraph apps [Applications]
        StudentApps[Tablet / iPhone / Hub]
        ParentApps[Family Mobile / Web]
    end

    subgraph hub [Linux Hub]
        JWTValidator[JWT Validator]
        DeviceRegistry[Device Registry]
    end

    StudentApps --> SupaAuth
    ParentApps --> SupaAuth
    SupaAuth -->|JWT| StudentApps
    SupaAuth -->|JWT| ParentApps
    StudentApps -->|Bearer JWT| JWTValidator
    JWTValidator --> DeviceRegistry
    ParentApps -->|Bearer JWT + RLS| SupaPG[(Supabase PostgreSQL)]
    JWTValidator --> HubAPI[Hub API]
```

---

## 2. User Registration & Onboarding

### 2.1 Initial Household Setup

```mermaid
sequenceDiagram
    participant Student
    participant Supabase
    participant Hub
    participant Parent

    Student->>Supabase: Sign up (email/password)
    Supabase->>Supabase: Create auth.users row
    Supabase->>Supabase: Trigger: create profile (role=student)
    Student->>Hub: First launch setup wizard
    Hub->>Supabase: Create household
    Hub->>Supabase: Link profile to household
    Hub->>Hub: Initialize SQLite from Supabase
    Hub->>Hub: Configure Ollama, AI settings

    Student->>Parent: Share household invite link
    Parent->>Supabase: Sign up via invite
    Supabase->>Supabase: Create profile (role=family)
    Supabase->>Supabase: Add to household_members
    Parent->>Parent: Access family portal
```

### 2.2 Invite Flow

1. Student generates invite link from Settings → Family → Invite Parent
2. Link format: `https://family.orovi.app/join?code={household_invite_token}`
3. Invite token is a signed JWT with `household_id`, expires in 7 days
4. Parent signs up; profile created with `role=family`
5. `household_members` row created linking family to household

---

## 3. Authentication Flows

### 3.1 Student Login (Tablet / iPhone)

```mermaid
sequenceDiagram
    participant App
    participant Supabase
    participant Hub
    participant Keychain

    App->>Supabase: signInWithPassword(email, password)
    Supabase-->>App: Session { access_token, refresh_token }
    App->>Keychain: Store tokens securely
    App->>Hub: POST /auth/device-register
    Note right of App: Authorization: Bearer access_token
    Hub->>Supabase: Verify JWT (JWKS)
    Hub->>Hub: Create device record
    Hub-->>App: { device_id, hub_token }
    App->>Keychain: Store hub_token
    App->>Hub: GET /dashboard
    Hub-->>App: Dashboard data
    App->>Hub: WebSocket connect (token)
```

### 3.2 Family Login (Mobile / Web)

```mermaid
sequenceDiagram
    participant App
    participant Supabase

    App->>Supabase: signInWithPassword(email, password)
    Supabase-->>App: Session { access_token, refresh_token }
    App->>Supabase: SELECT tasks (RLS filters by household)
    Supabase-->>App: Parent-scoped tasks
    App->>Supabase: INSERT task (chore)
    Supabase-->>App: Created task
```

Family apps do **not** authenticate with the hub. All parent operations go through Supabase directly with RLS enforcement.

### 3.3 Hub Service Authentication

The hub uses a **Supabase service role key** for sync operations (server-to-server). This key:

- Is stored in environment variables only
- Never exposed to clients
- Used by sync worker for push/pull
- Bypasses RLS for sync (hub validates data integrity)

---

## 4. Token Management

### 4.1 Token Types

| Token | Issuer | Lifetime | Usage |
|-------|--------|----------|-------|
| Supabase access_token | Supabase Auth | 1 hour (configurable) | API auth, RLS context |
| Supabase refresh_token | Supabase Auth | 7 days | Refresh access token |
| Hub device token | Hub | 30 days | Optional device-scoped access |
| Household invite token | Hub | 7 days | One-time parent onboarding |

### 4.2 Token Refresh

```mermaid
flowchart TD
    Request[API Request] --> Valid{Access token valid?}
    Valid -->|Yes| Process[Process request]
    Valid -->|No| Refresh{Refresh token valid?}
    Refresh -->|Yes| NewToken[Get new access token]
    NewToken --> Process
    Refresh -->|No| Login[Redirect to login]
```

Client implementation:
- Intercept 401 responses
- Call `supabase.auth.refreshSession()`
- Retry original request with new token
- If refresh fails, clear session and show login

### 4.3 Token Storage

| Platform | Storage |
|----------|---------|
| iPhone | Keychain (kSecAttrAccessibleAfterFirstUnlock) |
| Flutter tablet | flutter_secure_storage |
| Flutter parent | flutter_secure_storage / web localStorage (encrypted) |
| Hub | Environment variables (service role only) |

---

## 5. Authorization Model

### 5.1 Role Definitions

| Role | Description |
|------|-------------|
| `student` | Primary user; full system access |
| `parent` | Family scheduler; restricted access |
| `admin` | System operator (future) |

### 5.2 Permission Matrix

| Resource | student | parent | admin |
|----------|---------|--------|-------|
| Own profile | R/W | R/W | R/W |
| Household tasks | R/W | R/W (create, edit assigned) | R/W |
| Calendar events | R/W | R/W (create, edit) | R/W |
| Daily plans | R/W | R | R/W |
| AI conversations | R/W | — | — |
| AI settings | R/W | — | R/W |
| Private notes | R/W | — | R |
| Book notes (private) | R/W | — | — |
| Screen time policies | R/W | R | R/W |
| Emergency overrides | R/W | R (view only) | R/W |
| Productivity data | R/W | — | R |
| Goals | R/W | R | R/W |
| Notifications | R/W | R (own) | R/W |
| Sync status | R | — | R/W |
| System settings | R/W | — | R/W |

`R` = Read, `W` = Write, `—` = No access

### 5.3 Enforcement Layers

```mermaid
flowchart TB
    Request[Incoming Request] --> JWT[JWT Validation]
    JWT --> Role[Extract role from profile]
    Role --> Middleware[Permission Middleware]
    Middleware --> RLS{Supabase direct?}
    RLS -->|Yes| SupaRLS[PostgreSQL RLS Policies]
    RLS -->|No| HubCheck[Hub Permission Check]
    SupaRLS --> Execute[Execute Operation]
    HubCheck --> Execute
```

1. **JWT validation** — Verify signature via Supabase JWKS endpoint
2. **Role extraction** — Load role from JWT claims or profile lookup
3. **Hub middleware** — Check permission matrix before handler
4. **Supabase RLS** — Database-level enforcement for parent direct access

---

## 6. Supabase RLS Policies

### 6.1 Tasks

```sql
-- Student: full access to household tasks
CREATE POLICY tasks_student ON tasks
    FOR ALL TO authenticated
    USING (
        household_id IN (
            SELECT household_id FROM household_members
            WHERE profile_id = auth.uid()
        )
        AND (SELECT role FROM profiles WHERE id = auth.uid()) = 'student'
    );

-- Parent: create and update, no private notes
CREATE POLICY tasks_parent_select ON tasks
    FOR SELECT TO authenticated
    USING (
        household_id IN (
            SELECT household_id FROM household_members
            WHERE profile_id = auth.uid()
        )
        AND (SELECT role FROM profiles WHERE id = auth.uid()) = 'parent'
    );

CREATE POLICY tasks_parent_insert ON tasks
    FOR INSERT TO authenticated
    WITH CHECK (
        household_id IN (
            SELECT household_id FROM household_members
            WHERE profile_id = auth.uid()
        )
        AND (SELECT role FROM profiles WHERE id = auth.uid()) = 'parent'
        AND created_by_id = auth.uid()
    );

CREATE POLICY tasks_parent_update ON tasks
    FOR UPDATE TO authenticated
    USING (
        created_by_id = auth.uid()
        AND (SELECT role FROM profiles WHERE id = auth.uid()) = 'parent'
    );
```

### 6.2 AI Conversations (Student Only)

```sql
CREATE POLICY ai_conversations_student ON ai_conversations
    FOR ALL TO authenticated
    USING (
        profile_id = auth.uid()
        AND (SELECT role FROM profiles WHERE id = auth.uid()) = 'student'
    );
-- No parent policy = parents cannot access
```

### 6.3 Book Notes (Private)

```sql
CREATE POLICY book_notes_student ON book_notes
    FOR ALL TO authenticated
    USING (
        profile_id = auth.uid()
        AND (SELECT role FROM profiles WHERE id = auth.uid()) = 'student'
    );
```

---

## 7. Device Registration

### 7.1 Flow

```mermaid
sequenceDiagram
    participant Client
    participant Hub
    participant Supabase

    Client->>Hub: POST /auth/device-register
    Note right of Client: Bearer: supabase_jwt
    Hub->>Supabase: Verify JWT signature
    Hub->>Supabase: Load profile + role
    Hub->>Hub: INSERT devices row
    Hub-->>Client: device_id + hub_token
    Client->>Hub: Subsequent requests use supabase_jwt
    Note right of Client: hub_token for WS reconnect
```

### 7.2 Device Limits

- Maximum 10 active devices per profile
- Oldest inactive device auto-deactivated when limit reached
- Hub itself registered as `linux_hub` platform device

---

## 8. Session Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Unauthenticated
    Unauthenticated --> Authenticating: Login
    Authenticating --> Authenticated: Success
    Authenticating --> Unauthenticated: Failure
    Authenticated --> Refreshing: Token expiring
    Refreshing --> Authenticated: Refresh success
    Refreshing --> Unauthenticated: Refresh failed
    Authenticated --> Unauthenticated: Logout
    Authenticated --> Unauthenticated: Session revoked
```

### 8.1 Logout

1. Client calls `supabase.auth.signOut()`
2. Client clears secure storage
3. Client disconnects WebSocket
4. Hub marks device `last_seen_at` (does not delete)

### 8.2 Session Revocation

- Password change revokes all refresh tokens (Supabase default)
- Admin can revoke specific sessions (future)
- Hub can deactivate device tokens

---

## 9. Security Considerations

| Threat | Mitigation |
|--------|------------|
| Token theft | Secure storage, short-lived access tokens, HTTPS only |
| Role escalation | RLS + hub middleware double enforcement |
| Family accessing AI data | No RLS policy for parent on AI tables |
| Replay attacks | JWT expiry, sync_version monotonic increment |
| Brute force login | Supabase rate limiting + optional CAPTCHA |
| Invite token abuse | Single-use, 7-day expiry, household-scoped |

---

## 10. OAuth (Future)

Supabase supports Google/Apple OAuth. Planned for Phase 9:

- Apple Sign In for iPhone app
- Google Sign In for parent web portal
- Same profile/role model after OAuth callback

Current Phase 1–8: email/password only.
