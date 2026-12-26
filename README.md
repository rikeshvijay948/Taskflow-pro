# Taskflow Pro — Advanced Dynamic To-Do List Application

A responsive, feature-rich task and productivity management suite built with pure Vanilla JavaScript (DOM manipulation), modern CSS, and local persistence.

## 🌟 Key Features

- **Multi-View System**:
  - **List View**: Grouped task management (Overdue, Today, Upcoming, Completed) with priority badges, custom tags, and inline checklist counters.
  - **Kanban Board**: Drag-and-drop workflow across *To Do*, *In Progress*, and *Done* columns with explicit status persistence.
  - **Interactive Calendar View**: Month calendar with day chips, overdue alerts, and direct click-to-add scheduling.
  - **Eisenhower Priority Matrix**: 4-quadrant decision matrix (*Urgent & Important*, *Important Not Urgent*, *Urgent Not Important*, *Low Priority*).
  - **Productivity Analytics & Stats**: Completion rate gauge, active workload statistics, daily Pomodoro focus totals, category distribution, and priority breakdowns.

- **Integrated Pomodoro Focus Timer**:
  - Customizable intervals: *Focus (25m)*, *Short Break (5m)*, *Long Break (15m)*.
  - Active task linking to focus sessions.
  - Live progress countdown in UI, header pill, and browser tab title.
  - Harmonic chime notifications and celebration confetti upon completion.
  - Daily session tracker (🍅), per-task focus time badges, and total focus minutes persistence.
  - Global keyboard shortcut: Press <kbd>F</kbd> anytime to open the focus timer.

- **Dynamic DOM Manipulation Engine**:
  - Programmatic DOM lifecycle (`document.createElement`, `DocumentFragment`, dataset bindings).
  - Native HTML5 Drag & Drop reordering and board column moves.
  - Inline instant editing on double-click.
  - Interactive subtasks checklist with dynamic progress calculation and inline quick subtask addition.
  - Toast notifications with progress timers and in-memory Undo stack.
  - Quick per-task Pomodoro launcher and **+1 day** postpone buttons directly on active task cards.
  - Keyboard shortcuts: <kbd>N</kbd> new task, <kbd>/</kbd> search, <kbd>F</kbd> focus timer, <kbd>S</kbd> bulk select, <kbd>?</kbd> shortcuts guide, <kbd>Ctrl+Z</kbd> undo.
  - Canvas confetti particle engine and Web Audio API synthesized sound effects.

- **Smart Organization & Natural Language Parsing**:
  - Smart Quick-Add bar that parses dates (`today`, `tomorrow`, `next week`, weekday names), times (`at 2:30pm`), priorities (`!urgent`, `!p1`), star flags (`!star`, `!important`), categories, tags, and recurrence (e.g. `Team retrospective on Friday at 2:30pm #work !urgent !star every week`).
  - Bulk Multi-Select toolbar (`Select` button) to batch-complete, reprioritize, move categories, or delete multiple tasks with single-step Undo.
  - One-click **Clear Completed** purge action with Undo recovery.
  - Active filter pills bar (`Tag`, `Priority`, `Search`) with individual removal or 1-click **Clear all**.
  - One-click task duplication for cloning recurring checklists and templates.
  - Live daily completion streak counter in the sidebar productivity widget.
  - Dynamic Tags Cloud in sidebar with automatic frequency calculation and 1-click multi-tag filtering.
  - Interactive card tags with 1-click filter toggling and active state styling.
  - Color-coded project categories with real-time counters.
  - Real-time search with keyword highlighting.
  - Multi-criteria sorting (Due Date, Priority, Title, Manual Order).

- **Recurring Tasks & Smart Rescheduling**:
  - **Automation Engine**: Supports *Daily*, *Weekdays*, *Weekly*, and *Monthly* recurring cadences.
  - **Natural Language Parsing**: Detects recurring patterns directly from input (e.g. `Water plants every day`, `Team sync every week`, `Review metrics every weekday`).
  - **Auto Rollover**: Completing a recurring task calculates the next occurrence (skipping weekends for weekday tasks), keeps the task active, and preserves subtask structures.
  - **Overdue Alert Banner**: Smart banner warns of overdue tasks with a 1-click **Reschedule All to Today** action.

- **Data Portability**:
  - Automatic `localStorage` offline sync.
  - One-click JSON backup export & restore.
  - CSV export for spreadsheet analysis.
  - Markdown productivity report export with category checklists and summary statistics.
  - Print / PDF stylesheet.

## 🚀 Getting Started

### Option 1: Direct File
Double-click `index.html` to open directly in any modern browser.

### Option 2: Local Server
```bash
node server.js
```
Then visit [http://localhost:3000](http://localhost:3000).

### Running Automated Tests
```bash
npm test
```

## 🛠️ Tech Stack
- Vanilla JavaScript (ES6+)
- CSS3 Custom Properties & Modern Flexbox/Grid
- HTML5 Semantic Markup
- Node.js (Static Server)
