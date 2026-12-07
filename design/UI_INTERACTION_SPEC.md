# UI Interaction Specification

See [ui-interactions.md](./ui-interactions.md) for the initial interaction rules. This specification consolidates the Phase 1.1 interaction contracts:

1. **Shell & Responsive Navigation**:
   - `DashboardLayout` provides a collapsible `Sidebar` (`260px` expanded / `76px` collapsed) with `aria-expanded` toggle in `Header`.
   - `KioskLayout` provides a distraction-free full-screen terminal with minimum `56px` touch targets.
2. **Feedback States**:
   - Every async view must handle `LoadingState`, `EmptyState`, `ErrorState` (with retry), and `UnauthorizedPage` (`403`).
   - React `ErrorBoundary` wraps the application root to catch unexpected render errors.
3. **Overlay Controls**:
   - `Modal` and `Drawer` lock `document.body.style.overflow` while open and close on `Escape` or backdrop click.
4. **Data Formatting**:
   - Currency (VND), counts, and percentages use `.tabular-nums`; entity codes use `.mono`.
5. **Unified Authentication Screen (`/login`)**:
   - Single-screen state machine supporting `Login`, `Registration`, `Email verification`, `Forgot password`, `Reset password`, `Complete member profile`, and `Google OAuth and account linking` without splitting into 7 separate Stitch screens.

