# Research: Feedback Dialog with Embedded Survey

**Feature**: 036-feedback-dialog  
**Date**: 2026-12-09

---

## Research Tasks

### 1. Icon selection for Feedback button

**Question**: Which MUI icon should be used for the Feedback button to match the existing pattern?

**Findings**:
- Existing buttons in FloatingMenu use MUI icons: `PlayArrowIcon`, `PauseIcon`, `VolumeUpIcon`, `VolumeOffIcon`, `MapIcon`, `DescriptionIcon`, `PhotoCameraIcon`
- All buttons are icon-only (no text labels visible)
- The spec clarification indicates using an icon alongside text "Feedback" for consistency

**Decision**: Use `FeedbackIcon` from `@mui/icons-material` as it semantically represents feedback/surveys. If not available, use `ChatIcon` or `MessageIcon` as alternatives. The button will include both the icon and the text "Feedback" for clarity.

**Rationale**:
- `FeedbackIcon` directly represents the action
- Consistent with existing MUI icon usage in the component
- Text label improves accessibility and discoverability

**Alternatives considered**:
- `ChatIcon`: Represents messaging, less specific to feedback
- `RateReviewIcon`: Represents ratings, not quite right for a survey
- Text-only button: Breaks the icon-only pattern of other buttons

---

### 2. Dialog component pattern and structure

**Question**: How should the FeedbackDialog component be structured to match existing dialogs?

**Findings**:
- `FloorDirectoryDialog` and `GalleryDialog` are the reference patterns
- Both are always mounted, controlled via `open` prop
- Both use `returnFocusRef` for focus management on close
- Both have proper ARIA attributes: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`
- Both use z-60 for layering above sidebar (z-30/z-50) and floating menu (z-25)
- Both have header with title and close button
- Both handle mobile sidebar coverage via `hidePanel` prop
- Animations use Tailwind transitions with `prefers-reduced-motion` support

**Decision**: Follow `FloorDirectoryDialog` pattern exactly:
- Component signature: `FeedbackDialog({ open, onClose, returnFocusRef })`
- Header with "Feedback" title and close button
- Iframe container with responsive sizing
- Focus trap while open
- Escape key handling
- Backdrop click to close
- Return focus to `returnFocusRef` on close
- z-60 for proper layering

**Rationale**:
- Consistency with existing codebase
- Proven accessibility and focus management
- Handles mobile sidebar coverage correctly
- Reusable animation and styling patterns

**Alternatives considered**:
- Create a generic Dialog wrapper: Over-engineering for single use case
- Use a portal: Adds complexity, existing pattern works without it
- Headless UI or Radix UI: New dependency not allowed

---

### 3. Responsive iframe sizing

**Question**: How should the Airtable iframe be sized responsively across viewports?

**Findings**:
- Airtable embed code specifies: `width="100%" height="533" style="background: transparent; border: 1px solid #ccc;"`
- The form height is fixed at 533px in the embed code
- Mobile viewport height can be less than 533px (e.g., 375px height on iPhone SE)
- Desktop has more vertical space
- The iframe content should be scrollable internally if it exceeds the container

**Decision**: 
- Mobile (<768px): Dialog takes nearly full viewport (max-h-[90vh]), iframe height 100% with internal scrolling
- Tablet (768px-1023px): Dialog max-h-[80vh], iframe height 100% with internal scrolling
- Desktop (≥1024px): Dialog max-h-[85vh] with max-w-[600px], iframe height 100% with internal scrolling
- Iframe always width: 100%, height: 100% to fill dialog content area
- Dialog content area uses flex column with header fixed, iframe flexible

**Rationale**:
- Airtable form has fixed height requirement (533px)
- Mobile viewports need dialog to fit within screen with scrolling
- Desktop/tablet can show more of the form at once
- Internal iframe scrolling preserves Airtable's layout

**Alternatives considered**:
- Fixed height dialog: Doesn't work on mobile
- Scale iframe with transform: Breaks form interaction
- Remove iframe height constraint: Airtable embed may not render correctly

---

### 4. Mobile sidebar coverage behavior

**Question**: How should the dialog behave when the mobile sidebar is open?

**Findings**:
- In `FloatingMenu.jsx`, `sidebarCoversOverlays = sidebarOpen && isNarrowViewport()`
- `GalleryDialog` is conditionally rendered: `{!hidePanel && <GalleryDialog ... />}`
- `FloorDirectoryDialog` is always mounted but `mapModalOpen` derives `directoryOpen && !open && !sidebarCoversOverlays`
- When sidebar covers overlays, dialogs should not be interactive

**Decision**: Follow `GalleryDialog` pattern:
- FeedbackDialog always mounted (for focus management)
- FloatingMenu passes `hidePanel` prop (derived from `sidebarCoversOverlays`)
- FeedbackDialog uses `hidePanel` to set `aria-hidden` and `inert` on content
- Dialog only interactive when `!hidePanel`

**Rationale**:
- Consistent with existing dialog behavior
- Prevents focus trap conflicts with sidebar
- Maintains accessibility when sidebar is closed

**Alternatives considered**:
- Unmount dialog when sidebar open: Loses focus return reference
- Separate state for dialog visibility: Duplicates existing logic

---

### 5. Airtable iframe attributes

**Question**: Should all Airtable embed attributes be preserved exactly?

**Findings**:
- Provided iframe: `<iframe class="airtable-embed" src="https://airtable.com/embed/apptyVZjNWANdzvVv/pag9yWSBUnylIbOoh/form" frameborder="0" onmousewheel="" width="100%" height="533" style="background: transparent; border: 1px solid #ccc;"></iframe>`
- `class="airtable-embed"`: May be used by Airtable for styling
- `frameborder="0"`: Legacy attribute, but harmless
- `onmousewheel=""`: Non-standard, empty handler - likely prevents scroll capture
- `width="100%" height="533"`: Overridden by CSS in our responsive design
- `style="background: transparent; border: 1px solid #ccc;"`: Preserved for Airtable styling

**Decision**: Preserve all attributes exactly as provided. Override width/height via CSS (100%/100%). Add `title` attribute for accessibility: `title="Feedback survey form"`.

**Rationale**:
- Airtable embed may depend on specific attributes
- Non-standard attributes are harmless
- CSS overrides handle responsive sizing
- Accessibility requires iframe title

**Alternatives considered**:
- Strip non-standard attributes: Risk breaking Airtable embed
- Use sandbox attribute: May break form submission

---

### 6. Focus management and accessibility

**Question**: What accessibility features must the dialog implement?

**Findings**:
- Existing dialogs implement: focus trap, escape key, backdrop click, return focus, ARIA attributes
- `FloorDirectoryDialog` uses `FocusTrap` pattern with `useEffect` for focus management
- Screen readers need: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`
- Iframe needs `title` attribute
- Close button needs `aria-label="Close feedback dialog"`

**Decision**: Implement full accessibility suite matching `FloorDirectoryDialog`:
- Focus trap using `useEffect` with `tabIndex` management
- Escape key handler
- Backdrop click handler (on overlay div)
- Return focus to `returnFocusRef.current` on close
- ARIA: `role="dialog"`, `aria-modal="true"`, `aria-labelledby="feedback-dialog-title"`, `aria-describedby="feedback-dialog-description"`
- Iframe: `title="Feedback survey form"`
- Close button: `aria-label="Close feedback dialog"`
- Header: `<h2 id="feedback-dialog-title">Feedback</h2>`
- Description: `<p id="feedback-dialog-description">Share your experience with the virtual campus tour.</p>`

**Rationale**:
- Required for WCAG compliance
- Matches existing dialog accessibility
- Screen reader users can navigate and understand the dialog

**Alternatives considered**:
- Minimal accessibility: Violates project accessibility standards
- Use a library: New dependency not allowed

---

## Consolidation

All unknowns from the Technical Context are resolved. The implementation will:
1. Add `FeedbackIcon` import and button to `FloatingMenu.jsx`
2. Create `FeedbackDialog.jsx` following `FloorDirectoryDialog` pattern
3. Use responsive Tailwind classes for viewport adaptation
4. Preserve all Airtable iframe attributes
5. Implement full accessibility suite
6. Handle mobile sidebar coverage via existing `hidePanel` pattern
7. No new dependencies required