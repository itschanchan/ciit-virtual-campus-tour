# Quickstart: Feedback Dialog with Embedded Survey

**Feature**: 036-feedback-dialog  
**Date**: 2026-12-09

---

## Prerequisites

- Node.js 24.x (minimum 22.12) and npm
- Repository cloned and dependencies installed
- No new dependencies required
- No backend or database changes needed
- No environment variables required

---

## Local Setup

From the repository root:

```powershell
npm install
npm run setup
```

Start both applications:

```powershell
npm run dev
```

Open the frontend URL printed by Vite (typically `http://localhost:5173`).

---

## Local Validation

### Automated Checks

| Command | Expected Result |
|---------|-----------------|
| `npm run lint` | No ESLint errors |
| `npm run verify:content` | Catalog and assets remain valid |
| `npm run verify:ignore` | Ignore policy verified |

### Manual Checks

1. **Feedback button visibility**:
   - Open the virtual tour
   - Verify the "Feedback" button appears on the right side of the floating menu
   - Verify button background color is #ece83a (yellow)
   - Verify button shows Feedback icon and "Feedback" text (text hidden on mobile)

2. **Dialog opening**:
   - Click the "Feedback" button
   - Verify dialog opens with animation (fade + scale)
   - Verify Airtable form loads inside iframe
   - Verify dialog has header with "Feedback" title and close button

3. **Dialog closing methods**:
   - Click close button → dialog closes, focus returns to Feedback button
   - Click backdrop/overlay → dialog closes, focus returns to Feedback button
   - Press Escape key → dialog closes, focus returns to Feedback button

4. **Responsive behavior** (test in browser dev tools device toolbar):
   - **Mobile (375px)**: Dialog nearly full screen, iframe scrollable, button shows icon only
   - **Tablet (768px)**: Dialog 90vw width, 80vh height, button shows icon + text
   - **Desktop (1024px+)**: Dialog 600px max width, 85vh height, button shows icon + text

5. **Accessibility**:
   - Tab through floating menu → Feedback button receives focus with visible ring
   - Press Enter/Space on Feedback button → dialog opens
   - Screen reader announces "Feedback, button" and "Open feedback dialog"
   - In dialog: Tab cycles within dialog (focus trap), Escape closes
   - Iframe has title "Feedback survey form"

6. **Mobile sidebar interaction**:
   - Open sidebar on mobile (hamburger menu)
   - Verify Feedback dialog is not interactive (aria-hidden, inert)
   - Close sidebar → dialog becomes interactive again

7. **Existing functionality regression**:
   - Narration play/pause/mute still works
   - Transcript open/close still works
   - Map button opens FloorDirectoryDialog
   - Gallery button opens GalleryDialog
   - All buttons have proper focus states

---

## Validation Scenarios

### Scenario 1: Visitor submits feedback on desktop (SC-001, SC-002, SC-003)

**Steps**:
1. Open tour on desktop viewport (≥1024px)
2. Click "Feedback" button in floating menu
3. Verify dialog opens centered with max-width 600px
4. Interact with Airtable form (fill fields, scroll if needed)
5. Submit form (if test submission enabled)
6. Close dialog via close button

**Expected**:
- Dialog opens within 300ms with smooth animation
- Airtable form fully visible without horizontal scroll
- Form fields accessible and usable
- Dialog closes, focus returns to Feedback button
- No console errors

### Scenario 2: Visitor submits feedback on tablet (SC-003)

**Steps**:
1. Open tour on tablet viewport (768px-1023px) or use device toolbar
2. Click "Feedback" button
3. Verify dialog uses 90vw width, 80vh height
4. Interact with form
5. Close dialog via backdrop click

**Expected**:
- Dialog appropriately sized for tablet
- Form usable without horizontal overflow
- Backdrop click closes dialog
- Focus returns to Feedback button

### Scenario 3: Visitor submits feedback on mobile (SC-003, SC-004)

**Steps**:
1. Open tour on mobile viewport (<768px) or use device toolbar
2. Click "Feedback" button (shows icon only)
3. Verify dialog uses nearly full viewport (90vh height)
4. Scroll within iframe to access all form fields
5. Close dialog via Escape key

**Expected**:
- Dialog fits within mobile viewport
- Iframe content scrollable internally
- Escape key closes dialog
- Focus returns to Feedback button
- Button shows icon only (text hidden via `compact:hidden`)

### Scenario 4: Keyboard-only navigation (SC-006, SC-007)

**Steps**:
1. Reload page, do not use mouse
2. Tab to floating menu buttons
3. Tab to Feedback button (should be last in group)
4. Press Enter → dialog opens
5. Tab within dialog (close button, iframe)
6. Press Escape → dialog closes
7. Verify focus on Feedback button

**Expected**:
- Full keyboard operability
- Visible focus indicators throughout
- Focus trap in dialog (Tab doesn't escape)
- Focus restoration on close
- Screen reader announcements correct

### Scenario 5: Mobile sidebar coverage (FR-017)

**Steps**:
1. Open tour on mobile viewport
2. Open sidebar (hamburger menu)
3. Click Feedback button
4. Verify dialog opens but is not interactive
5. Close sidebar
6. Verify dialog becomes interactive

**Expected**:
- Dialog renders but content has `aria-hidden="true"` and `inert`
- No focus trap while sidebar open
- After sidebar closes, dialog fully interactive
- No console errors

### Scenario 6: Reduced motion preference (Accessibility)

**Steps**:
1. Enable "Reduce motion" in OS settings
2. Reload tour
3. Open and close Feedback dialog

**Expected**:
- No animations (fade, scale transitions disabled)
- Instant open/close
- All functionality preserved

### Scenario 7: Airtable form interaction (End-to-end)

**Steps**:
1. Open Feedback dialog
2. Fill out form fields in iframe
3. Submit form
4. Verify Airtable confirmation appears in iframe
5. Close dialog

**Expected**:
- Form loads completely
- All field types work (text, email, select, etc.)
- Submission processed by Airtable
- Confirmation shown within iframe
- Dialog can be closed after submission

---

## Troubleshooting

| Symptom | Likely Cause | Check |
|---------|--------------|-------|
| Feedback button not visible | Import error or render condition | Check console for errors, verify FeedbackIcon import |
| Button wrong color | Tailwind class not applied | Verify `bg-[#ece83a]` class in button |
| Dialog doesn't open | State not updating | Check `feedbackOpen` state, `handleFeedbackOpen` called |
| Dialog opens but empty | Iframe src blocked | Check network tab for iframe load, CSP headers |
| Dialog not responsive | Tailwind classes missing | Verify `md:` and `lg:` prefixes on dialog content |
| Focus not returning | Ref not passed correctly | Verify `feedbackButtonRef` passed to `returnFocusRef` |
| Mobile sidebar breaks dialog | `hidePanel` not passed | Verify `hidePanel={hidePanel}` on FeedbackDialog |
| Escape key doesn't close | Keydown handler missing | Check useEffect for Escape key in FeedbackDialog |
| Screen reader silent | ARIA attributes missing | Verify `role="dialog"`, `aria-labelledby`, `aria-describedby` |
| Iframe no title | Accessibility gap | Verify `title="Feedback survey form"` on iframe |
| Animation janky | Reduced motion not respected | Check `prefers-reduced-motion` media query in CSS |
| Existing buttons broken | Regression in FloatingMenu | Test all: play/pause, mute, transcript, map, gallery |

---

## Key References

- [Specification](./spec.md)
- [Research decisions](./research.md)
- [Data model](./data-model.md)
- [UI contract](./contracts/ui-contract.md)
- [Existing dialog reference: FloorDirectoryDialog](./../apps/frontend/src/components/FloorDirectoryDialog.jsx)
- [Existing dialog reference: GalleryDialog](./../apps/frontend/src/components/GalleryDialog.jsx)
- [FloatingMenu component](./../apps/frontend/src/components/FloatingMenu.jsx)
- [Viewport utility](./../apps/frontend/src/lib/viewport.js)