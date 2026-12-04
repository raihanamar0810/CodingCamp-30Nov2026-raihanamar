# Requirements Document

## Introduction

The Todo List Life Dashboard is a client-side web application that serves as a personal productivity hub in the browser. It combines four widgets on a single page: a live greeting with the current time and date, a 25-minute focus (Pomodoro-style) countdown timer, a persistent to-do list, and a quick-links launcher. All data is stored using the browser's Local Storage API. The application is built with HTML, CSS, and Vanilla JavaScript only — no backend, no frameworks, no build tools — and must run in modern browsers (Chrome, Firefox, Edge) as a standalone web page or browser extension.

## Glossary

- **Dashboard**: The single HTML page that hosts all four widgets.
- **Greeting_Widget**: The section of the Dashboard that displays the current time, date, and a time-of-day greeting.
- **Timer**: The focus countdown timer widget.
- **Todo_List**: The widget that manages the user's task items.
- **Task**: A single entry in the Todo_List, consisting of text and a completion state.
- **Quick_Links**: The widget that displays user-defined shortcut buttons to external URLs.
- **Link**: A single entry in the Quick_Links widget, consisting of a label and a URL.
- **Local_Storage**: The browser's `localStorage` API used as the sole persistence layer.
- **Storage_Manager**: The JavaScript module responsible for all reads and writes to Local_Storage.
- **UI**: The visible interface rendered in the browser.

---

## Requirements

### Requirement 1: Live Greeting Display

**User Story:** As a user, I want to see the current time, date, and a contextual greeting when I open the Dashboard, so that I have immediate situational awareness without checking another app.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current time in HH:MM format, updated every minute.
2. THE Greeting_Widget SHALL display the current date in a human-readable format (e.g., "Wednesday, 3 December 2026").
3. WHEN the local hour is between 05:00 and 11:59, THE Greeting_Widget SHALL display the greeting "Good Morning".
4. WHEN the local hour is between 12:00 and 17:59, THE Greeting_Widget SHALL display the greeting "Good Afternoon".
5. WHEN the local hour is between 18:00 and 20:59, THE Greeting_Widget SHALL display the greeting "Good Evening".
6. WHEN the local hour is between 21:00 and 04:59, THE Greeting_Widget SHALL display the greeting "Good Night".
7. WHEN the Dashboard first loads, THE Greeting_Widget SHALL display the correct greeting, time, and date without requiring any user interaction.

---

### Requirement 2: Focus Timer

**User Story:** As a user, I want a 25-minute countdown timer with Start, Stop, and Reset controls, so that I can time focused work sessions without leaving the Dashboard.

#### Acceptance Criteria

1. THE Timer SHALL initialise at 25 minutes and 00 seconds (25:00) on page load.
2. WHEN the user activates the Start control, THE Timer SHALL count down in one-second intervals.
3. WHILE the Timer is counting down, THE Timer SHALL update the displayed MM:SS value every second.
4. WHEN the user activates the Stop control, THE Timer SHALL pause the countdown and retain the remaining time.
5. WHEN the user activates the Start control after a Stop, THE Timer SHALL resume from the retained remaining time.
6. WHEN the user activates the Reset control, THE Timer SHALL stop any active countdown and restore the display to 25:00.
7. WHEN the countdown reaches 00:00, THE Timer SHALL stop automatically and display 00:00.
8. WHILE the Timer is counting down, THE Timer SHALL disable the Start control to prevent duplicate interval creation.
9. WHILE the Timer is stopped or reset, THE Timer SHALL disable the Stop control.

---

### Requirement 3: To-Do List

**User Story:** As a user, I want to add, edit, complete, and delete tasks in a persistent list, so that I can track my work without losing progress when I close or refresh the browser.

#### Acceptance Criteria

1. THE Todo_List SHALL provide a text input field and an Add button for entering new tasks.
2. WHEN the user submits a non-empty task via the Add button or the Enter key, THE Todo_List SHALL append the new Task to the list and clear the input field.
3. IF the user attempts to submit an empty input, THEN THE Todo_List SHALL reject the submission and keep focus on the input field.
4. WHEN the user activates the complete control on a Task, THE Todo_List SHALL toggle the Task's completion state and apply a visual distinction (e.g., strikethrough) to completed Tasks.
5. WHEN the user activates the edit control on a Task, THE Todo_List SHALL replace the Task text with an editable input pre-filled with the existing text.
6. WHEN the user confirms an edit with a non-empty value, THE Todo_List SHALL save the updated text and restore the read-only Task view.
7. IF the user confirms an edit with an empty value, THEN THE Todo_List SHALL reject the edit and restore the original Task text.
8. WHEN the user activates the delete control on a Task, THE Todo_List SHALL remove the Task from the list immediately.
9. WHEN any Task is added, edited, completed, or deleted, THE Storage_Manager SHALL persist the full Todo_List state to Local_Storage.
10. WHEN the Dashboard loads, THE Storage_Manager SHALL read the Todo_List state from Local_Storage and THE Todo_List SHALL render all previously saved Tasks.

---

### Requirement 4: Quick Links

**User Story:** As a user, I want to save and launch favourite website shortcuts from the Dashboard, so that I can reach frequently visited pages in one click without bookmarks.

#### Acceptance Criteria

1. THE Quick_Links widget SHALL provide a form with a label input and a URL input for adding new Links.
2. WHEN the user submits the add-link form with both a non-empty label and a non-empty URL, THE Quick_Links widget SHALL add the new Link as a clickable button in the links area.
3. IF the user submits the add-link form with an empty label or an empty URL, THEN THE Quick_Links widget SHALL reject the submission and retain the entered values in the form fields.
4. WHEN the user activates a Link button, THE Dashboard SHALL open the Link's URL in a new browser tab.
5. WHEN the user activates the delete control on a Link, THE Quick_Links widget SHALL remove that Link from the links area immediately.
6. WHEN any Link is added or deleted, THE Storage_Manager SHALL persist the full Quick_Links state to Local_Storage.
7. WHEN the Dashboard loads, THE Storage_Manager SHALL read the Quick_Links state from Local_Storage and THE Quick_Links widget SHALL render all previously saved Links.

---

### Requirement 5: Data Persistence and Storage

**User Story:** As a user, I want all my tasks and links to survive browser refreshes and tab closures, so that I never lose my data unexpectedly.

#### Acceptance Criteria

1. THE Storage_Manager SHALL store Todo_List data under a single, fixed Local_Storage key (e.g., `tld_tasks`).
2. THE Storage_Manager SHALL store Quick_Links data under a single, fixed Local_Storage key (e.g., `tld_links`).
3. WHEN Local_Storage is unavailable or returns malformed data, THE Storage_Manager SHALL silently fall back to an empty default state and THE Dashboard SHALL remain functional.
4. THE Storage_Manager SHALL serialise data as JSON before writing to Local_Storage and deserialise JSON when reading from Local_Storage.
5. FOR ALL valid Task arrays, serialising then deserialising the array SHALL produce an array equal in length and content to the original (round-trip property).
6. FOR ALL valid Link arrays, serialising then deserialising the array SHALL produce an array equal in length and content to the original (round-trip property).

---

### Requirement 6: Code Structure and File Organisation

**User Story:** As a developer, I want the project to follow a clear, minimal file structure, so that the code is easy to read and maintain.

#### Acceptance Criteria

1. THE Dashboard SHALL be a single `index.html` file at the project root.
2. THE Dashboard SHALL reference exactly one CSS file located at `css/style.css`.
3. THE Dashboard SHALL reference exactly one JavaScript file located at `js/app.js`.
4. THE Dashboard SHALL reference no external JavaScript frameworks or CSS frameworks.
5. THE Dashboard HTML, `css/style.css`, and `js/app.js` SHALL each be a single, self-contained file with no additional imports from other local files of the same type.

---

### Requirement 7: Responsive and Accessible UI

**User Story:** As a user, I want the Dashboard to be visually clear and usable across common screen sizes, so that I can use it on a laptop, desktop, or large tablet without layout issues.

#### Acceptance Criteria

1. THE Dashboard SHALL apply a consistent visual hierarchy with distinct typography for headings, labels, and body text.
2. THE Dashboard SHALL render all four widgets without horizontal scrolling on viewports at least 360 px wide.
3. WHEN the viewport width is 768 px or wider, THE Dashboard SHALL arrange widgets in a multi-column grid layout.
4. WHEN the viewport width is below 768 px, THE Dashboard SHALL stack widgets in a single-column layout.
5. THE Dashboard SHALL provide sufficient colour contrast between text and background colours to meet WCAG 2.1 AA contrast ratio requirements (minimum 4.5:1 for normal text).
6. THE Dashboard SHALL load and render all four widgets within 2 seconds on a standard broadband connection.
