# Feature Specification: Feedback Dialog with Embedded Survey

**Feature Branch**: `036-feedback-dialog`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "Create a spec named "embed-survey" then create a button on the right side of the @apps/frontend/src/components/FloatingMenu.jsx entitled "Feedback" with a color of #ece83a. Then when the user clicks the button, a dialog will apppear as "FeedbackDialog.jsx" and then embed this in Airtable form in the dialog: <iframe class="airtable-embed" src="https://airtable.com/embed/apptyVZjNWANdzvVv/pag9yWSBUnylIbOoh/form" frameborder="0" onmousewheel="" width="100%" height="533" style="background: transparent; border: 1px solid #ccc;"></iframe> . Make sure that the dialog is web responsive across desktop, tablet, and phone viewports."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visitor opens feedback dialog from floating menu (Priority: P1)

A visitor using the virtual campus tour clicks the "Feedback" button on the floating menu, and a dialog opens displaying an embedded Airtable survey form. The dialog is responsive and usable on desktop, tablet, and phone viewports.

**Why this priority**: Collecting visitor feedback is essential for improving the virtual tour experience. The feedback button must be accessible from the main navigation (floating menu) and the survey must render properly on all device sizes.

**Independent Test**: On the production site, open the virtual tour on desktop, tablet, and mobile viewports. Click the "Feedback" button in the floating menu and verify the dialog opens with the Airtable form fully visible and interactive. Submit test feedback to confirm the form works end-to-end.

**Acceptance Scenarios**:

1. **Given** the virtual tour is open on any viewport size, **When** the visitor clicks the "Feedback" button on the floating menu, **Then** the feedback dialog opens with the Airtable form embedded and fully visible.
2. **Given** the feedback dialog is open on desktop, **When** the visitor interacts with the form, **Then** the form is usable without horizontal scrolling or clipping.
3. **Given** the feedback dialog is open on tablet, **When** the visitor interacts with the form, **Then** the form scales appropriately and remains fully interactive.
4. **Given** the feedback dialog is open on mobile, **When** the visitor interacts with the form, **Then** the form fits within the viewport, is scrollable if needed, and remains fully interactive.
5. **Given** the visitor submits feedback through the form, **When** the submission completes, **Then** the form shows a confirmation (handled by Airtable) and the dialog can be closed.

---

### User Story 2 - Visitor closes feedback dialog (Priority: P1)

A visitor opens the feedback dialog and can close it using a close button, clicking outside the dialog, or pressing the Escape key.

**Why this priority**: The dialog must not trap the user; they must be able to dismiss it easily and return to the tour.

**Independent Test**: Open the feedback dialog on each viewport size. Close it using the close button, clicking the backdrop, and pressing Escape. Verify the dialog closes and focus returns to the feedback button.

**Acceptance Scenarios**:

1. **Given** the feedback dialog is open, **When** the visitor clicks the close button, **Then** the dialog closes and focus returns to the "Feedback" button.
2. **Given** the feedback dialog is open, **When** the visitor clicks the backdrop/overlay, **Then** the dialog closes and focus returns to the "Feedback" button.
3. **Given** the feedback dialog is open, **When** the visitor presses the Escape key, **Then** the dialog closes and focus returns to the "Feedback" button.

---

### User Story 3 - Feedback button is accessible and visible (Priority: P2)

The "Feedback" button appears on the right side of the floating menu with the specified yellow color (#ece83a) and is accessible via keyboard navigation and screen readers.

**Why this priority**: The button must be discoverable, accessible, and visually distinct per the design requirement.

**Independent Test**: Navigate to the floating menu using keyboard (Tab key). Verify the "Feedback" button receives focus, has a visible focus indicator, and can be activated with Enter/Space. Verify screen reader announces "Feedback" with appropriate role.

**Acceptance Scenarios**:

1. **Given** the floating menu is visible, **When** the visitor views it on any viewport, **Then** the "Feedback" button appears on the right side with background color #ece83a.
2. **Given** the visitor uses keyboard navigation, **When** they tab to the "Feedback" button, **Then** the button receives focus with a visible focus ring and can be activated with Enter or Space.
3. **Given** a screen reader is active, **When** the visitor navigates to the "Feedback" button, **Then** the button is announced as "Feedback, button".

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The floating menu MUST display a "Feedback" button on the right side of the existing button group.
- **FR-002**: The "Feedback" button MUST have a background color of #ece83a (yellow) with appropriate text/icon contrast.
- **FR-003**: Clicking the "Feedback" button MUST open a modal dialog ("FeedbackDialog") containing an embedded Airtable form.
- **FR-004**: The embedded Airtable form MUST use the provided iframe source: `https://airtable.com/embed/apptyVZjNWANdzvVv/pag9yWSBUnylIbOoh/form`.
- **FR-005**: The feedback dialog MUST be responsive and usable on desktop (>=1024px), tablet (768px-1023px), and mobile (<768px) viewports.
- **FR-006**: On desktop, the dialog SHOULD be centered with a maximum width that prevents the form from being too wide.
- **FR-007**: On tablet, the dialog SHOULD use most of the viewport width with comfortable margins.
- **FR-008**: On mobile, the dialog SHOULD use nearly the full viewport width and height, with the iframe content scrollable if it exceeds the viewport.
- **FR-009**: The dialog MUST be closable via a close button, clicking the backdrop, and pressing the Escape key.
- **FR-010**: When the dialog closes, focus MUST return to the "Feedback" button in the floating menu.
- **FR-011**: The dialog MUST trap focus while open for accessibility.
- **FR-012**: The "Feedback" button MUST be keyboard accessible (Tab to focus, Enter/Space to activate).
- **FR-013**: The "Feedback" button MUST have an accessible label for screen readers.
- **FR-014**: The dialog MUST have appropriate ARIA attributes (role="dialog", aria-modal="true", aria-labelledby/aria-describedby).
- **FR-015**: The iframe MUST have a title attribute describing its content for accessibility.
- **FR-016**: The implementation MUST NOT break existing floating menu functionality (narration controls, map, gallery, transcript).
- **FR-017**: The dialog MUST work correctly when the sidebar is open on mobile (where the sidebar covers overlays).

### Key Entities *(include if feature involves data)*

- **Feedback Dialog**: A modal dialog component that hosts the embedded Airtable survey form.
- **Feedback Button**: A button in the floating menu that triggers the feedback dialog.
- **Airtable Form**: An external survey form embedded via iframe, hosted at the specified Airtable URL.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The "Feedback" button appears on the right side of the floating menu with background color #ece83a on all viewport sizes.
- **SC-002**: Clicking the "Feedback" button opens the dialog with the Airtable form loaded within 3 seconds on a typical broadband connection.
- **SC-003**: The dialog is fully usable (no horizontal overflow, all form fields accessible) on desktop (1920px), tablet (768px), and mobile (375px) viewports.
- **SC-004**: The dialog can be closed via close button, backdrop click, and Escape key on all viewport sizes.
- **SC-005**: Focus returns to the "Feedback" button after closing the dialog.
- **SC-006**: The "Feedback" button is reachable and activatable via keyboard-only navigation.
- **SC-007**: Screen readers announce the "Feedback" button and dialog correctly.
- **SC-008**: Existing floating menu features (narration, map, gallery, transcript) continue to work without regression.

## Assumptions

- The Airtable form URL provided is stable and will not change without notice.
- The Airtable form is already configured to accept submissions and show confirmation messages.
- The existing floating menu component structure (using MUI icons, Tailwind CSS) will be followed for consistency.
- The project uses a mobile-first responsive approach with Tailwind CSS responsive prefixes (sm:, md:, lg:, xl:).
- The dialog implementation will follow the same pattern as existing dialogs (FloorDirectoryDialog, GalleryDialog) for consistency in focus management, animations, and z-index layering.
- No backend changes are required; this is purely a frontend feature.
- The iframe's `onmousewheel=""` attribute is preserved as provided (though it's non-standard, it's part of the Airtable embed code).
- The dialog should have a reasonable maximum height on desktop/tablet to avoid excessive vertical space, with the iframe content scrollable internally if needed.

## Clarifications

### Session 2026-12-09

- Q: Should the Feedback button use an icon (like a message/chat icon) or just text "Feedback"? → A: Use an MUI icon (e.g., `FeedbackIcon` or `ChatIcon`) alongside the text "Feedback" for consistency with other buttons that use icons only.
- Q: Should the dialog have a title/header area above the iframe? → A: Yes, include a header with "Feedback" title and close button for clarity and accessibility.
- Q: What z-index should the dialog use relative to the floating menu (z-25) and sidebar (z-30/z-50)? → A: Use z-60 (same as FloorDirectoryDialog) to overlay the sidebar on tablet/desktop, but respect the mobile sidebar coverage behavior.