# UI Wireframes

**Project:** Orovi  
**Version:** 1.0.0  
**Date:** 2026-07-26

All wireframes use ASCII layout notation. Final UI will follow platform design guidelines (Material 3 for Flutter, Apple HIG for iOS).

---

## 1. Design System

### 1.1 Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `--primary` | `#2563EB` | Actions, active states |
| `--primary-dark` | `#1D4ED8` | Pressed states |
| `--success` | `#16A34A` | Completed tasks, streaks |
| `--warning` | `#F59E0B` | Deadlines approaching |
| `--danger` | `#DC2626` | Overdue, distractions |
| `--focus` | `#7C3AED` | Focus mode active |
| `--surface` | `#F8FAFC` | Background (light) |
| `--surface-dark` | `#0F172A` | Background (dark) |
| `--text-primary` | `#1E293B` | Body text |
| `--text-secondary` | `#64748B` | Labels, captions |

### 1.2 Typography

| Role | Tablet | iPhone | Web |
|------|--------|--------|-----|
| Display | 32sp | 28pt | 2rem |
| Headline | 24sp | 22pt | 1.5rem |
| Title | 20sp | 17pt | 1.25rem |
| Body | 16sp | 15pt | 1rem |
| Caption | 13sp | 12pt | 0.875rem |

### 1.3 Spacing

Base unit: 8px. Common values: 8, 16, 24, 32, 48.

---

## 2. Flutter Tablet Dashboard

Target: Lenovo TB-8505F (1280×800 landscape primary).

### 2.1 Main Dashboard

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  OROVI          Sunday, Jul 26          Focus: 78    🔵 Live    ⚙  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─ TODAY'S SCHEDULE ──────────────────┐  ┌─ CURRENT TASK ────────────────┐ │
│  │  9:00  ■ Math Homework      45m  ✓  │  │                               │ │
│  │  9:45  □ Break               15m    │  │  Math Homework — Ch. 7        │ │
│  │ 10:00  ■ Reading             30m    │  │  ████████░░░░  67%            │ │
│  │ 10:30  ■ Focus Session       45m ◀  │  │                               │ │
│  │ 11:15  □ Free time           30m    │  │  Due: Today 11:59 PM          │ │
│  │  ...                                │  │  Est: 15 min remaining        │ │
│  │                                     │  │                               │ │
│  │  [View Full Schedule →]             │  │  [Complete]  [Need Help AI]   │ │
│  └─────────────────────────────────────┘  └───────────────────────────────┘ │
│                                                                             │
│  ┌─ FOCUS TIMER ───────┐  ┌─ READING ─────────────┐  ┌─ STATS ──────────┐ │
│  │      ╭───────╮      │  │  Atomic Habits         │  │  Today            │ │
│  │      │ 32:15 │      │  │  Page 87 / 320         │  │  Focus: 3h 42m   │ │
│  │      ╰───────╯      │  │  ██████░░░░░  27%      │  │  Tasks: 4/7      │ │
│  │  Focus: Math HW     │  │  Today: 12 pages       │  │  Score: 78       │ │
│  │  [Pause] [End]      │  │  Streak: 🔥 5 days     │  │  ▲ +5 vs yesterday│ │
│  └─────────────────────┘  │  Est. done: Aug 15     │  └──────────────────┘ │
│                           └────────────────────────┘                        │
│  ┌─ AI SUGGESTIONS ──────────────────────────────────────────────────────┐  │
│  │  💡 You have 45 min before soccer. Finish math homework first.        │  │
│  │  💡 Reading streak at 5 days — 15 pages keeps momentum.              │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│  🏠 Dashboard   📅 Calendar   📖 Reading   💬 AI Chat   📊 Stats   🔔 (3) │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Schedule View

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  ← Dashboard          Today's Schedule                    [Regenerate AI] │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  6 AM ─────────────────────────────────────────────────────────────────     │
│  7 AM ─────────────────────────────────────────────────────────────────     │
│  8 AM ─────────────────────────────────────────────────────────────────     │
│  9 AM ─┌──────────────────────────────────────┐                               │
│        │ Math Homework                   45m  │                               │
│ 10 AM ─┤                                      ├────┐                          │
│        │ Break                           15m  │    │                          │
│ 10:30 ─┤                                      │    │ Focus                   │
│        │ Reading — Atomic Habits         30m  │    │ Session                 │
│ 11 AM ─┤                                      │    │ 45m                     │
│        │ Focus Session                     45m│    │                         │
│ 12 PM ─┴──────────────────────────────────────┴────┘                          │
│  1 PM ─┌──────────────┐                                                     │
│        │ Lunch / Free  │                                                     │
│  2 PM ─┤              │                                                     │
│        └──────────────┘                                                     │
│  3 PM ─ ...                                                                 │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.3 AI Chat

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  ← Dashboard                    AI Assistant                                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │ 🤖 Good morning! You have 3 homework tasks due today and soccer    │    │
│  │    at 4 PM. I've scheduled math first since it's highest priority.  │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │ Can I move reading to after soccer?                                 │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │ 🤖 Done — reading moved to 5:30 PM. You'll still hit your 15-page  │    │
│  │    target. Your streak stays safe.                                  │    │
│  │    [Schedule Updated ✓]                                             │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│  [ Type a message...                                    ] [Send]            │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.4 Statistics View

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  ← Dashboard              Statistics              [Daily|Weekly|Monthly]    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  Focus Score                         Weekly Trend                           │
│  ┌─────────────────┐                 ┌─────────────────────────────────┐    │
│  │      78.5       │                 │    📈                           │    │
│  │   ▲ +5.2       │                 │  80 ┤      ╭─╮                   │    │
│  └─────────────────┘                 │  60 ┤  ╭─╯ ╰─╮                 │    │
│                                      │  40 ┤╭─╯     ╰──              │    │
│  Time Breakdown                      │     M  T  W  T  F  S  S        │    │
│  ┌───────────────────────────────┐   └─────────────────────────────────┘    │
│  │ Coding     ████████  2h 00m  │                                          │
│  │ Study      █████     1h 25m  │   Productivity Reports                   │
│  │ Reading    ███       0h 40m  │   [Download Weekly PDF]                  │
│  │ Other      ██        0h 30m  │                                          │
│  └───────────────────────────────┘                                          │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. SwiftUI iPhone App

Target: iPhone (390×844 portrait primary).

### 3.1 Home / Today

```
┌─────────────────────────────┐
│  Orovi        🔔 3   ⚙  │
│  Sunday, July 26            │
├─────────────────────────────┤
│                             │
│  ┌─ FOCUS ────────────────┐ │
│  │  ● ACTIVE   32:15      │ │
│  │  Math Homework         │ │
│  └────────────────────────┘ │
│                             │
│  ┌─ UP NEXT ──────────────┐ │
│  │  10:30  Reading  30m   │ │
│  │  11:15  Break    15m   │ │
│  │  11:30  Free     30m   │ │
│  └────────────────────────┘ │
│                             │
│  ┌─ READING ──────────────┐ │
│  │  Atomic Habits          │ │
│  │  87/320  🔥 5 days     │ │
│  │  ██████░░░░░  27%      │ │
│  └────────────────────────┘ │
│                             │
│  ┌─ PRODUCTIVITY ─────────┐ │
│  │  Score: 78  ▲ +5       │ │
│  │  Tasks: 4/7 done       │ │
│  └────────────────────────┘ │
│                             │
├─────────────────────────────┤
│  🏠    📅    ✓    💬    ⏱  │
│  Home  Cal  Tasks Chat Focus│
└─────────────────────────────┘
```

### 3.2 Screen Time Dashboard

```
┌─────────────────────────────┐
│  ← Back        Screen Time  │
├─────────────────────────────┤
│                             │
│  Today's Allowance          │
│                             │
│  Instagram                  │
│  ████████░░░░  40/60 min   │
│  [Earn More Time]           │
│                             │
│  TikTok                     │
│  ██████████  0/30 min  🔒  │
│  Complete homework to       │
│  unlock 15 minutes          │
│                             │
│  ─────────────────────────  │
│                             │
│  Earned Today               │
│  ✓ Math homework    +15 min │
│  ✓ Reading          +10 min │
│                             │
│  ─────────────────────────  │
│                             │
│  [Emergency Override]       │
│                             │
├─────────────────────────────┤
```

### 3.3 Emergency Override Flow

```
Step 1: Warning               Step 2: Reason
┌─────────────────────────┐   ┌─────────────────────────┐
│  ⚠ Emergency Override   │   │  Why do you need access?│
│                         │   │                         │
│  This will be logged    │   │  ┌───────────────────┐  │
│  and reviewed.          │   │  │ Contact coach     │  │
│                         │   │  │ about practice    │  │
│  Override grants 10     │   │  └───────────────────┘  │
│  minutes of access.     │   │                         │
│                         │   │  [Cancel]  [Confirm]  │
│  [Cancel]  [Continue]   │   └─────────────────────────┘
└─────────────────────────┘

Step 3: Confirmation
┌─────────────────────────┐
│  ✓ Override Active      │
│                         │
│  10 minutes granted     │
│  Expires: 1:10 PM       │
│                         │
│  [OK]                   │
└─────────────────────────┘
```

### 3.4 Task List

```
┌─────────────────────────────┐
│  Tasks          [+ Add]     │
│  [All|Homework|Chores|...]  │
├─────────────────────────────┤
│                             │
│  🔴 Math Homework — Ch. 7   │
│     Due today · 67% · 15m   │
│                             │
│  🟡 History Essay           │
│     Due Mon · 0% · 2h       │
│                             │
│  🟢 Take out trash (chore)  │
│     From Mom · Done ✓       │
│                             │
│  🔴 Read Ch. 8 — Science    │
│     Due tomorrow · 0%       │
│                             │
└─────────────────────────────┘
```

---

## 4. Family Portal — Mobile

### 4.1 Home

```
┌─────────────────────────────┐
│  Family Portal       ⚙     │
│  Welcome, Mom               │
├─────────────────────────────┤
│                             │
│  Quick Actions              │
│  ┌────────┐  ┌────────┐    │
│  │ + Chore│  │ + HW   │    │
│  └────────┘  └────────┘    │
│  ┌────────┐  ┌────────┐    │
│  │ + Event│  │ + Sport│    │
│  └────────┘  └────────┘    │
│                             │
│  Alex's Upcoming            │
│  ┌─────────────────────────┐│
│  │ Today: Math HW (high)   ││
│  │ Tue: Soccer 4 PM        ││
│  │ Wed: Dentist 2 PM       ││
│  └─────────────────────────┘│
│                             │
│  Recent                     │
│  ✓ Take out trash — done   │
│  ◻ Clean room — pending    │
│                             │
├─────────────────────────────┤
│  🏠 Home  📋 Tasks  📅  👤 │
└─────────────────────────────┘
```

### 4.2 Add Task Form

```
┌─────────────────────────────┐
│  ← Back       Add Task      │
├─────────────────────────────┤
│                             │
│  Type                       │
│  [Homework ▼]               │
│                             │
│  Title                      │
│  ┌───────────────────────┐  │
│  │ Science lab report    │  │
│  └───────────────────────┘  │
│                             │
│  Assigned to                │
│  [Alex ▼]                   │
│                             │
│  Priority    Deadline       │
│  [High ▼]    [Jul 28 ▼]    │
│                             │
│  Estimated time             │
│  [60 minutes]               │
│                             │
│  Notes for Alex             │
│  ┌───────────────────────┐  │
│  │ Include diagrams      │  │
│  └───────────────────────┘  │
│                             │
│  [Save Task]                │
│                             │
└─────────────────────────────┘
```

---

## 5. Family Portal — Web (Responsive)

### 5.1 Desktop Layout (≥1024px)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  OROVI Family Portal                              Mom ▼    [Sign Out]    │
├────────────┬─────────────────────────────────────────────────────────────────┤
│            │                                                                 │
│  Dashboard │  Alex's Overview                                                │
│            │  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐           │
│  Tasks     │  │ Pending: 3   │ │ Due Today: 1 │ │ Done: 12     │           │
│            │  └──────────────┘ └──────────────┘ └──────────────┘           │
│  Calendar  │                                                                 │
│            │  ┌─ Task List ──────────────────────────────────────────────┐  │
│  Family    │  │ □ Math Homework     High    Due Today     [Edit] [Del]  │  │
│            │  │ □ Science Report    Medium  Due Jul 28    [Edit] [Del]  │  │
│  Settings  │  │ ✓ Take out trash    Low     Completed     [View]        │  │
│            │  └──────────────────────────────────────────────────────────┘  │
│            │                                                                 │
│            │  ┌─ Calendar ────────────────────────────────────────────────┐  │
│            │  │     July 2026                                           │  │
│            │  │  S  M  T  W  T  F  S                                    │  │
│            │  │        1  2  3  4  5                                    │  │
│            │  │  6  7  8  9 10 11 12                                    │  │
│            │  │  ...                                                    │  │
│            │  └──────────────────────────────────────────────────────────┘  │
│            │                                                                 │
│            │  [+ Add Task]  [+ Add Event]  [+ Add Sport]                    │
│            │                                                                 │
└────────────┴─────────────────────────────────────────────────────────────────┘
```

### 5.2 Mobile Web Layout (<768px)

Collapses sidebar into bottom navigation, stacks cards vertically. Same content as mobile app wireframe with wider form fields.

---

## 6. Navigation Maps

### 6.1 Tablet

```mermaid
flowchart LR
    Dashboard --> Schedule
    Dashboard --> Calendar
    Dashboard --> Reading
    Dashboard --> AIChat
    Dashboard --> Statistics
    Dashboard --> Notifications
    Dashboard --> FocusTimer
    Dashboard --> Settings
    AIChat --> Settings
    Settings --> ModelSelection
```

### 6.2 iPhone

```mermaid
flowchart LR
    Home --> Calendar
    Home --> Tasks
    Home --> AIChat
    Home --> Focus
    Focus --> ScreenTime
    ScreenTime --> UnlockRequest
    ScreenTime --> EmergencyOverride
    Home --> Reading
    Home --> Productivity
    Home --> Settings
```

### 6.3 Family Portal

```mermaid
flowchart LR
    Home --> AddTask
    Home --> AddEvent
    Home --> TaskList
    Home --> Calendar
    TaskList --> EditTask
    Calendar --> AddEvent
    Home --> Settings
```

---

## 7. Interaction Patterns

| Pattern | Behavior |
|---------|----------|
| Pull to refresh | Re-fetch dashboard data |
| Live indicator | Blue dot when WebSocket connected |
| Task completion | Swipe right (iPhone) or tap checkbox (tablet) |
| Schedule drag | Long-press block to reposition (tablet) |
| Focus timer | Tap to pause; swipe down to minimize |
| AI chat | Streaming text appearance for responses |
| Offline banner | Yellow bar: "Offline — changes will sync" |
| Family save | Immediate Supabase write; student sees update within 5s |

---

## 8. Accessibility

- Minimum touch target: 48×48dp (tablet), 44×44pt (iPhone)
- Color contrast ratio ≥ 4.5:1 for body text
- Screen reader labels on all interactive elements
- Focus timer announces remaining time at 5-min and 1-min marks
- Dynamic type support on iPhone
- Keyboard navigation on family web portal
