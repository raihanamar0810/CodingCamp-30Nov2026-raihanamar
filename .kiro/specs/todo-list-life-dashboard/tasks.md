# Implementation Plan: Todo List Life Dashboard

## Overview

Build a purely client-side productivity dashboard delivered as three files (`index.html`, `css/style.css`, `js/app.js`). The implementation proceeds in dependency order: scaffold → StorageManager → each widget → CSS layout → property-based tests. Every mutation to tasks or links is mirrored to `localStorage` through `StorageManager`. No build tools, no frameworks, no external dependencies except fast-check loaded from CDN in a separate test HTML file.

## Tasks

- [x] 1. Scaffold project files and HTML structure
  - Create `index.html` at the project root with the full page skeleton: `<head>` (charset, viewport meta, title, link to `css/style.css`), `<body>` containing a `<div class="dashboard-grid">` with four widget `<section>` elements (greeting, timer, todo, quick-links), and a `<script src="js/app.js">` tag at the bottom of `<body>`.
  - Create an empty `css/style.css` at `css/style.css`.
  - Create an empty `js/app.js` at `js/app.js`.
  - Each widget section must include the DOM elements referenced later by JavaScript: time/date/greeting spans, timer display and three buttons (Start, Stop, Reset), todo input + Add button + `<ul>`, quick-links label/URL inputs + Add button + links container.
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 2. Implement StorageManager
  - [x] 2.1 Write the `StorageManager` object in `js/app.js`
    - Define `StorageManager` as a plain object with `KEYS` (`KEYS.TASKS = "tld_tasks"`, `KEYS.LINKS = "tld_links"`), `get(key)`, and `set(key, value)`.
    - `get`: wraps `localStorage.getItem` + `JSON.parse` in a try/catch; returns `null` on any failure.
    - `set`: wraps `JSON.stringify` + `localStorage.setItem` in a try/catch; swallows exceptions silently.
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [x] 2.2 Write property test for Task serialisation round-trip (Property 1)
    - **Property 1: Task serialisation round-trip**
    - **Validates: Requirements 5.5**
    - Use fast-check in `tests/property-tests.html`; generate random arrays of `{id, text, completed}` objects; assert `JSON.parse(JSON.stringify(arr))` equals the original in length and every field.

  - [x] 2.3 Write property test for Link serialisation round-trip (Property 2)
    - **Property 2: Link serialisation round-trip**
    - **Validates: Requirements 5.6**
    - Generate random arrays of `{id, label, url}` objects; assert round-trip structural equality.

- [x] 3. Implement GreetingWidget
  - [x] 3.1 Write the `GreetingWidget` object in `js/app.js`
    - Implement `_getGreeting(hour)`: returns "Good Morning" for 5–11, "Good Afternoon" for 12–17, "Good Evening" for 18–20, "Good Night" for 21–4.
    - Implement `_render()`: reads `new Date()`, formats HH:MM for the time display, formats the date as a human-readable string (e.g., "Wednesday, 3 December 2026"), selects greeting via `_getGreeting`, and writes all three values to their DOM elements.
    - Implement `init()`: calls `_render()` immediately, then sets a `setInterval` for `_render` every 60 000 ms.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_

  - [ ]* 3.2 Write property test for greeting coverage (Property 3)
    - **Property 3: Greeting covers all hours**
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.6**
    - Generate integers 0–23 with fast-check; assert `GreetingWidget._getGreeting(hour)` returns one of the four defined strings and is never empty or undefined.

- [x] 4. Implement TimerWidget
  - [x] 4.1 Write the `TimerWidget` object in `js/app.js`
    - Module-level variables: `remaining = 1500`, `intervalId = null`.
    - Implement `_format(seconds)`: zero-pads both MM and SS components to produce a `MM:SS` string.
    - Implement `_render()`: writes `_format(remaining)` to the timer display element.
    - Implement `_tick()`: decrements `remaining`; calls `_render()`; if `remaining <= 0` calls `_stop()`.
    - Implement `_start()`: guard — if `intervalId !== null` return early; set `intervalId = setInterval(_tick, 1000)`; disable Start button, enable Stop button.
    - Implement `_stop()`: clear interval; set `intervalId = null`; enable Start button, disable Stop button.
    - Implement `_reset()`: call `_stop()`; set `remaining = 1500`; call `_render()`.
    - Implement `init()`: bind click handlers on Start, Stop, Reset buttons; call `_render()`.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9_

  - [ ]* 4.2 Write property test for timer format (Property 4)
    - **Property 4: Timer format is always MM:SS**
    - **Validates: Requirements 2.1, 2.3, 2.7**
    - Generate integers 0–1500 with fast-check; assert `TimerWidget._format(n)` matches `/^\d{2}:\d{2}$/`.

- [x] 5. Implement TodoWidget
  - [x] 5.1 Write the `TodoWidget` object in `js/app.js`
    - Module-level variable: `tasks = []`.
    - Implement `_persist()`: calls `StorageManager.set(StorageManager.KEYS.TASKS, tasks)`.
    - Implement `_addTask(text)`: guard — trim text; if empty, return without mutation; otherwise push `{id: crypto.randomUUID?.() ?? (Date.now().toString() + Math.random()), text: trimmed, completed: false}` onto `tasks`; call `_persist()` and `_render()`.
    - Implement `_deleteTask(id)`: filter `tasks` by id; call `_persist()` and `_render()`.
    - Implement `_toggleTask(id)`: find task by id; flip `completed`; call `_persist()` and `_render()`.
    - Implement `_startEdit(id)`: replace the task's `<li>` read-only view with an `<input>` pre-filled with current text and a Confirm button.
    - Implement `_confirmEdit(id, newText)`: trim newText; if empty, restore original text without mutation; otherwise update `tasks` entry; call `_persist()` and `_render()`.
    - Implement `_renderTask(task)`: returns an `<li>` element with toggle checkbox/button, text span, Edit button, and Delete button; applies `completed` class when `task.completed` is true.
    - Implement `_render()`: clears the `<ul>` and re-appends `_renderTask(t)` for each task in `tasks`.
    - Implement `init()`: load from `StorageManager.get(KEYS.TASKS)`; fall back to `[]` if null; call `_render()`; bind submit/keydown on the add form.
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10_

  - [ ]* 5.2 Write property test for task addition (Property 5)
    - **Property 5: Adding a task grows the list by one**
    - **Validates: Requirements 3.2**
    - Generate a task array and a non-empty string; call `_addTask`; assert the array is one longer and the new element has the correct text and `completed: false`.

  - [ ]* 5.3 Write property test for whitespace rejection (Property 6)
    - **Property 6: Empty and whitespace-only task text is rejected**
    - **Validates: Requirements 3.3**
    - Generate strings matching `/^\s*$/`; assert `tasks` array length is unchanged after `_addTask`.

  - [ ]* 5.4 Write property test for toggle involution (Property 7)
    - **Property 7: Task completion toggle is an involution**
    - **Validates: Requirements 3.4**
    - Generate a task array with at least one task; toggle the same task id twice; assert `completed` equals its original value.

  - [ ]* 5.5 Write property test for edit rejection (Property 8)
    - **Property 8: Edit with empty text is rejected**
    - **Validates: Requirements 3.7**
    - Generate a task array and a whitespace-only string; call `_confirmEdit`; assert the task's `text` field is unchanged.

- [x] 6. Implement QuickLinksWidget
  - [x] 6.1 Write the `QuickLinksWidget` object in `js/app.js`
    - Module-level variable: `links = []`.
    - Implement `_persist()`: calls `StorageManager.set(StorageManager.KEYS.LINKS, links)`.
    - Implement `_addLink(label, url)`: trim both; if either is empty, return without mutation; push `{id, label, url}`; call `_persist()` and `_render()`.
    - Implement `_deleteLink(id)`: filter `links` by id; call `_persist()` and `_render()`.
    - Implement `_renderLink(link)`: returns a container element with an `<a target="_blank">` button for the label and a Delete button.
    - Implement `_render()`: clears the links container and re-appends `_renderLink(l)` for each link.
    - Implement `init()`: load from `StorageManager.get(KEYS.LINKS)`; fall back to `[]`; call `_render()`; bind submit on the add-link form; reject submission if either field is empty and retain entered values.
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [ ]* 6.2 Write property test for quick-link addition guard (Property 9)
    - **Property 9: Quick-link addition requires both fields**
    - **Validates: Requirements 4.3**
    - Generate link arrays and pairs where at least one of label/url is empty or whitespace; call `_addLink`; assert the links array is unchanged.

- [x] 7. Checkpoint — wire all widget inits and verify basic functionality
  - In `js/app.js`, add a `DOMContentLoaded` listener that calls `StorageManager.init()` (if applicable), then `GreetingWidget.init()`, `TimerWidget.init()`, `TodoWidget.init()`, `QuickLinksWidget.init()` in sequence.
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Implement CSS layout and responsive design
  - [x] 8.1 Write CSS custom properties and base styles in `css/style.css`
    - Define custom properties for colour palette, spacing scale, and typography (font-family, font sizes for headings, labels, body text).
    - Apply `box-sizing: border-box` reset; set base font and background on `body`.
    - _Requirements: 7.1, 7.5_

  - [x] 8.2 Implement the dashboard grid and widget card styles
    - Style `.dashboard-grid` as a CSS Grid with two equal columns (`grid-template-columns: repeat(2, 1fr)`) and a gap.
    - Style each widget `<section>` as a card with consistent padding and `border-radius`.
    - Add a media query at `max-width: 767px` switching the grid to a single column.
    - Add the `.completed` class rule with `text-decoration: line-through`.
    - Ensure no horizontal scrolling at 360 px viewport width.
    - _Requirements: 7.2, 7.3, 7.4_

  - [ ]* 8.3 Write unit tests for CSS breakpoints (smoke)
    - Verify at 360 px width the grid collapses to one column (inspect computed styles or use a visual snapshot tool).
    - Verify at 1200 px width the grid shows two columns.
    - _Requirements: 7.3, 7.4_

- [x] 9. Create property-based test harness
  - [x] 9.1 Create `tests/property-tests.html` with fast-check loaded from CDN
    - Set up a minimal HTML test runner that loads fast-check from `https://cdn.jsdelivr.net/npm/fast-check/lib/bundle/fast-check.min.js` and imports `js/app.js`.
    - Add runner scaffolding to output pass/fail results to the page.
    - _Requirements: 5.5, 5.6_

  - [x] 9.2 Implement all nine property-based tests in `tests/property-tests.html`
    - Consolidate the nine property tests defined in tasks 2.2, 2.3, 3.2, 4.2, 5.2, 5.3, 5.4, 5.5, 6.2 into the harness.
    - Each test block MUST include the comment `// Feature: todo-list-life-dashboard, Property N: <property text>`.
    - Each property runs a minimum of 100 iterations using `fc.assert(fc.property(...))`.
    - _Requirements: 5.5, 5.6, 1.3–1.6, 2.1, 2.3, 2.7, 3.2, 3.3, 3.4, 3.7, 4.3_

- [x] 10. Final checkpoint — full integration verification
  - Open `index.html` in Chrome, Firefox, and Edge; verify all four widgets render and respond to interactions.
  - Open `tests/property-tests.html` and confirm all nine property tests pass (100+ iterations each).
  - Resize viewport to 360 px and 1200 px; verify no horizontal scroll and correct column counts.
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP.
- Each task references specific requirements for traceability.
- Checkpoints (tasks 7 and 10) ensure incremental validation.
- Property tests require `tests/property-tests.html` to be served over HTTP (or file:// with CORS disabled) due to ES module constraints; a simple `python -m http.server` in the project root suffices.
- `crypto.randomUUID` is used for ID generation with a fallback to `Date.now().toString() + Math.random()` for older browsers.
- All widget objects are defined before the `DOMContentLoaded` listener so they are accessible to the test harness.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "3.1"] },
    { "id": 3, "tasks": ["3.2", "4.1"] },
    { "id": 4, "tasks": ["4.2", "5.1"] },
    { "id": 5, "tasks": ["5.2", "5.3", "5.4", "5.5", "6.1"] },
    { "id": 6, "tasks": ["6.2", "7"] },
    { "id": 7, "tasks": ["8.1"] },
    { "id": 8, "tasks": ["8.2"] },
    { "id": 9, "tasks": ["8.3", "9.1"] },
    { "id": 10, "tasks": ["9.2"] },
    { "id": 11, "tasks": ["10"] }
  ]
}
```
