# Design Document

## Overview

The Todo List Life Dashboard is a single-page, purely client-side productivity application delivered as a standalone HTML file. It presents four independent widgets — a live greeting, a Pomodoro-style focus timer, a to-do list, and a quick-links launcher — on one page with no server round-trips. All mutable state (tasks and links) is stored in the browser's `localStorage` using two fixed keys. The entire application ships as three files: `index.html`, `css/style.css`, and `js/app.js`.

The design prioritises simplicity: no build pipeline, no module bundler, no framework. `app.js` is organised as a set of IIFE-style module objects (plain object literals with init functions), one per widget, plus a shared `StorageManager` object. All communication between modules goes through direct function calls; there is no event bus.

---

## Architecture

The application follows a **layered, widget-scoped** architecture within a single JavaScript file:

```
index.html
 └── js/app.js
       ├── StorageManager   (read / write localStorage)
       ├── GreetingWidget   (time, date, greeting)
       ├── TimerWidget      (countdown, controls)
       ├── TodoWidget       (tasks CRUD + persistence)
       └── QuickLinksWidget (links CRUD + persistence)
```

Each widget object exposes an `init()` function that is called once at `DOMContentLoaded`. Widgets are entirely self-contained: they own their DOM queries, event listeners, and render functions. `StorageManager` is a pure utility — it performs no DOM work and holds no widget state.

### Startup sequence

```mermaid
sequenceDiagram
    participant B as Browser
    participant H as index.html
    participant J as app.js
    B->>H: Load page
    H->>J: DOMContentLoaded fires
    J->>J: StorageManager.init()
    J->>J: GreetingWidget.init()
    J->>J: TimerWidget.init()
    J->>J: TodoWidget.init()
    J->>J: QuickLinksWidget.init()
```

---

## Components and Interfaces

### StorageManager

Responsible for all `localStorage` reads and writes. All other modules call it; it calls nothing.

```
StorageManager
  .get(key: string) → any          // JSON.parse; returns null on error/missing
  .set(key: string, value: any)    // JSON.stringify; silently swallows exceptions
  .KEYS.TASKS  → "tld_tasks"
  .KEYS.LINKS  → "tld_links"
```

Error handling: `get` wraps `JSON.parse` in a try/catch and returns `null` on any failure. `set` wraps `JSON.stringify` + `localStorage.setItem` in a try/catch and swallows silently (quota exceeded, private-browsing restriction, etc.).

---

### GreetingWidget

Reads the system clock; writes no persistent state.

```
GreetingWidget
  .init()           // attaches interval, renders immediately
  ._render()        // updates DOM: time, date, greeting text
  ._getGreeting(hour: number) → string   // pure function
```

`_getGreeting` maps an integer hour (0–23) to one of four greeting strings. The interval calls `_render()` every 60 000 ms and also fires once immediately on `init`.

---

### TimerWidget

Manages a single `setInterval` reference and remaining-seconds count in module-level variables.

```
TimerWidget
  .init()           // binds Start, Stop, Reset button events; renders 25:00
  ._start()         // creates interval; disables Start, enables Stop
  ._stop()          // clears interval; enables Start, disables Stop
  ._reset()         // calls _stop(); restores remaining to 1500; re-renders
  ._tick()          // decrements remaining; renders; auto-stops at 0
  ._render()        // formats MM:SS and updates display element
  ._format(seconds: number) → string   // pure: pads to MM:SS
```

State:
- `remaining` (integer, 0–1500) — seconds left
- `intervalId` (integer | null) — active interval handle

---

### TodoWidget

Manages an array of task objects in memory, mirroring every mutation to `localStorage`.

```
TodoWidget
  .init()           // loads from storage; renders all tasks; binds add-form event
  ._addTask(text: string)
  ._deleteTask(id: string)
  ._toggleTask(id: string)
  ._startEdit(id: string)
  ._confirmEdit(id: string, newText: string)
  ._persist()       // StorageManager.set(KEYS.TASKS, tasks)
  ._render()        // full re-render of task list
  ._renderTask(task: Task) → HTMLElement
```

---

### QuickLinksWidget

Manages an array of link objects, same pattern as TodoWidget.

```
QuickLinksWidget
  .init()           // loads from storage; renders all links; binds add-form event
  ._addLink(label: string, url: string)
  ._deleteLink(id: string)
  ._persist()       // StorageManager.set(KEYS.LINKS, links)
  ._render()        // full re-render of links area
  ._renderLink(link: Link) → HTMLElement
```

---

### Layout (CSS)

`css/style.css` provides:
- CSS custom properties for colours, spacing, typography.
- A CSS Grid container (`dashboard-grid`) that is 2-column at ≥ 768 px and 1-column below.
- Widget cards with consistent padding and border-radius.
- A `completed` class on task `<li>` elements that applies `text-decoration: strikethrough`.
- Media query at `max-width: 767px` for the single-column breakpoint.

---

## Data Models

### Task

```json
{
  "id": "string (crypto.randomUUID or Date.now().toString())",
  "text": "string (non-empty)",
  "completed": "boolean"
}
```

Stored as a JSON array under key `tld_tasks`.

### Link

```json
{
  "id": "string",
  "label": "string (non-empty)",
  "url": "string (non-empty)"
}
```

Stored as a JSON array under key `tld_links`.

### Storage layout

| Key | Type | Description |
|---|---|---|
| `tld_tasks` | `Task[]` | All task items |
| `tld_links` | `Link[]` | All quick-link items |

Both keys default to `[]` when absent or malformed.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Task serialisation round-trip

*For any* valid array of Task objects, serialising the array to JSON and then deserialising it SHALL produce an array that is identical in length and in every field (`id`, `text`, `completed`) to the original.

**Validates: Requirements 5.5**

---

### Property 2: Link serialisation round-trip

*For any* valid array of Link objects, serialising the array to JSON and then deserialising it SHALL produce an array that is identical in length and in every field (`id`, `label`, `url`) to the original.

**Validates: Requirements 5.6**

---

### Property 3: Greeting covers all hours

*For any* integer hour in the range 0–23, `GreetingWidget._getGreeting(hour)` SHALL return exactly one of the four defined greeting strings ("Good Morning", "Good Afternoon", "Good Evening", "Good Night") and SHALL never return an empty string or undefined.

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 4: Timer format is always MM:SS

*For any* integer number of seconds in the range 0–1500 (inclusive), `TimerWidget._format(seconds)` SHALL return a string matching the pattern `MM:SS` where MM and SS are both zero-padded to two digits.

**Validates: Requirements 2.1, 2.3, 2.7**

---

### Property 5: Adding a task grows the list by one

*For any* task list state and any non-empty task text, calling `_addTask(text)` SHALL result in the in-memory task array being exactly one element longer, with the new element carrying the supplied text and `completed: false`.

**Validates: Requirements 3.2**

---

### Property 6: Empty and whitespace-only task text is rejected

*For any* string composed entirely of whitespace characters (including the empty string), calling `_addTask` with that string SHALL leave the task array unchanged.

**Validates: Requirements 3.3**

---

### Property 7: Task completion toggle is an involution

*For any* task list and any task id present in that list, toggling the task's completion state twice SHALL leave `completed` equal to its value before either toggle.

**Validates: Requirements 3.4**

---

### Property 8: Edit with empty text is rejected

*For any* task list and any task id present in that list, calling `_confirmEdit(id, text)` with an empty or whitespace-only text SHALL leave the task's `text` field unchanged.

**Validates: Requirements 3.7**

---

### Property 9: Quick-link addition requires both fields

*For any* combination where either `label` or `url` is empty or whitespace-only, calling `_addLink` SHALL leave the links array unchanged.

**Validates: Requirements 4.3**

---

## Error Handling

| Scenario | Behaviour |
|---|---|
| `localStorage` unavailable (private mode, quota exceeded) | `StorageManager.set` swallows the exception silently; in-memory state is unaffected. |
| `localStorage` returns malformed JSON | `StorageManager.get` returns `null`; calling widget falls back to `[]`. |
| `StorageManager.get` returns `null` | Each widget treats it as an empty array and proceeds normally. |
| Timer `setInterval` called while already running | `TimerWidget._start` checks `intervalId !== null` and returns early to prevent duplicate intervals. |
| Task/link id not found on delete or edit | Operation is a no-op; no error is thrown. |
| `crypto.randomUUID` unavailable (very old browser) | Falls back to `Date.now().toString() + Math.random()` for id generation. |

---

## Testing Strategy

### Unit tests (example-based)

Target pure or near-pure functions using a lightweight test runner (e.g. the browser's DevTools console or a minimal script with `console.assert`):

- `GreetingWidget._getGreeting(hour)` — test each boundary: 4, 5, 11, 12, 17, 18, 20, 21, 0.
- `TimerWidget._format(seconds)` — test 0, 1, 59, 60, 1499, 1500.
- `StorageManager.get` with a deliberately corrupted value in localStorage.
- `StorageManager.get` when the key is absent.
- `TodoWidget._addTask` with a valid string — verify array length and new element fields.
- `TodoWidget._addTask` with `""` and `"   "` — verify array unchanged.
- `QuickLinksWidget._addLink` with one empty field — verify array unchanged.

### Property-based tests

Pick **fast-check** (pure JS, no build step needed — load from CDN in a test HTML file) to run the universally-quantified properties above.

Each property test runs a minimum of **100 iterations**. Tag each test with a comment:

```
// Feature: todo-list-life-dashboard, Property N: <property text>
```

**Property 1 — Task round-trip:**
Generate random arrays of Task objects; call `JSON.stringify` then `JSON.parse`; assert structural equality.

**Property 2 — Link round-trip:**
Same pattern for Link objects.

**Property 3 — Greeting coverage:**
Generate integers 0–23; assert return value is one of the four strings and is non-empty.

**Property 4 — Timer format:**
Generate integers 0–1500; assert result matches `/^\d{2}:\d{2}$/`.

**Property 5 — Task addition:**
Generate a task array and a non-empty string; call `_addTask`; assert length increased by 1 and last element has correct fields.

**Property 6 — Whitespace rejection:**
Generate strings from `/^\s*$/`; assert task array length is unchanged after `_addTask`.

**Property 7 — Toggle involution:**
Generate a task array with at least one task; toggle twice; assert `completed` is unchanged.

**Property 8 — Edit rejection:**
Generate a task array and a whitespace-only string; assert `_confirmEdit` leaves `text` unchanged.

**Property 9 — Link addition guards:**
Generate link arrays and partially-empty label/url pairs; assert links array is unchanged.

### Integration / smoke tests

- Load `index.html` in Chrome, Firefox, and Edge; verify all four widgets render within 2 s.
- Resize viewport to 360 px and 1200 px; verify no horizontal scroll and correct column layout.
- Simulate `localStorage` unavailability (DevTools → Application → Storage → disable); verify graceful fallback.
- Add a task, refresh; verify the task reappears.
- Add a link, refresh; verify the link reappears.
