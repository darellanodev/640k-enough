## Context

Achievement unlock toasts are created by `UI.showAchievement()` and appended to `#toast-container`. The container is currently a fixed, bottom-center viewport element (`src/style.css`), while toasts are centered text blocks. The game layout already defines a stable play area (`.screen` containing the canvas and hint) positioned by the main grid; this is the natural anchor for in-game notifications.

The change is visual-only: it must preserve the existing achievement unlock pipeline (`Game -> main -> UI/Sound`), queueing (`maxToasts: 3`, `toastMs: 4200`), and dark-mode visual language from `DESIGN.md`.

## Goals / Non-Goals

**Goals:**
- Place achievement toasts in the top-right corner inside `.screen`, below the HUD and left of the Shop sidebar, with a 12-16 px inner margin.
- Keep toasts readable and non-overlapping when several unlocks happen in sequence.
- Use a smooth right-side entrance and matching exit while preserving existing dark-mode styling and VT323 typography.
- Ensure toasts do not cover the canvas frame or the bottom hint text.

**Non-Goals:**
- No change to achievement conditions, rewards, counters, persistence, or unlock timing.
- No new toast interactions (dismiss button, click actions, sound changes).
- No new dependencies or canvas/UI framework changes.

## Decisions

### 1. Anchor the toast container to `.screen`
- **Decision:** Move `#toast-container` into `.screen` (or otherwise render it within that container) and make `.screen` the positioned ancestor (`position: relative` if needed). Style the container as `position: absolute; top: 12px; right: 12px;` with a compact max width and vertical stack (`flex-direction: column; gap`).
- **Rationale:** The toast is game feedback and should align with the play area, not the viewport. Absolute anchoring guarantees it stays below the HUD and left of the sidebar because `.screen` already occupies that grid area.
- **Alternatives considered:** Keep `position: fixed` and compute offsets from viewport: fragile across responsive layout changes. Attach to HUD: wrong semantic location and risks overlap with HUD controls.

### 2. Keep existing queue logic; use CSS for motion
- **Decision:** Preserve `UI.showAchievement()` queue/max/dismiss logic and timing (`ACHIEVEMENT_SETTINGS`). Implement right-side slide/fade via CSS initial/visible/leaving states (for example translateX from 8-12 px to 0 on enter, reverse on leave) with existing opacity transition.
- **Rationale:** Current JS already prevents overlap and handles sequential unlocks; animation can be expressed declaratively without new timers or state.
- **Alternatives considered:** JS-driven animation library or manual layout measurements: unnecessary complexity and violates dependency constraint.

### 3. Compact left-aligned toast card
- **Decision:** Change toast text alignment to left, keep compact padding/width, and retain existing panel/background/border/shadow/accent colors and VT323 font.
- **Rationale:** Top-right notifications read better left-aligned and occupy less visual space near the canvas edge.
- **Alternatives considered:** Keep centered text: looks detached in a corner-anchored stack.

## Risks / Trade-offs

- [Risk] Toasts overlap important canvas content near top-right -> Mitigation: keep margin 12-16 px, compact width, pointer-events none, and limit to 3 visible.
- [Risk] Container inside `.screen` affects layout flow -> Mitigation: absolute positioning removes it from flow; do not alter canvas/hint sizing.
- [Risk] Enter animation not visible if class/state is applied incorrectly -> Mitigation: use a clear initial state and rely on existing transition/transitionend dismissal pattern; verify with multiple unlocks.
- [Risk] Small screens crowd the play area -> Mitigation: keep top-right within `.screen`, preserve compact width and stacking; verify at <=700 px layout.
