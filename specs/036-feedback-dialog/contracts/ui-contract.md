# UI Contract: Feedback Dialog

**Feature**: 036-feedback-dialog  
**Date**: 2026-12-09

---

## Component Interface: FeedbackDialog

### Props

```typescript
interface FeedbackDialogProps {
  /** Controls dialog visibility */
  open: boolean;
  /** Called when dialog should close */
  onClose: () => void;
  /** Ref to element that receives focus on close */
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
  /** When true, dialog content is hidden (mobile sidebar coverage) */
  hidePanel?: boolean;
}
```

### Behavior Contract

| Event | Trigger | Expected Behavior |
|-------|---------|-------------------|
| Open | `open` changes `false` → `true` | Dialog animates in (fade + scale), focus moves to close button or first focusable element, focus trap activates, body scroll locked |
| Close via button | Close button clicked | `onClose()` called, dialog animates out, focus returns to `returnFocusRef.current` |
| Close via backdrop | Backdrop/overlay clicked | `onClose()` called, dialog animates out, focus returns to `returnFocusRef.current` |
| Close via Escape | Escape key pressed while dialog open | `onClose()` called, dialog animates out, focus returns to `returnFocusRef.current` |
| Mobile sidebar opens | `hidePanel` changes `false` → `true` | Dialog content gets `aria-hidden="true"` and `inert`, focus trap deactivates |
| Mobile sidebar closes | `hidePanel` changes `true` → `false` | Dialog content restored, focus trap reactivates if `open` is true |

### Rendering Contract

| Condition | Rendered Output |
|-----------|-----------------|
| Always | Dialog overlay and container mounted in DOM |
| `open === false` | Dialog hidden via `opacity-0 pointer-events-none` (not unmounted) |
| `open === true` && `hidePanel === false` | Dialog visible, interactive, focus trapped |
| `open === true` && `hidePanel === true` | Dialog container present but content `aria-hidden="true" inert` |

### Accessibility Contract

| Requirement | Implementation |
|-------------|----------------|
| Dialog role | `<div role="dialog" aria-modal="true">` |
| Accessible name | `aria-labelledby="feedback-dialog-title"` |
| Accessible description | `aria-describedby="feedback-dialog-description"` |
| Focus management | Focus trap via `useEffect`, initial focus on close button, Tab cycles within dialog |
| Keyboard close | Escape key handler on dialog container |
| Screen reader | Title and description announced on open |
| Iframe accessibility | `title="Feedback survey form"` on iframe |

---

## Component Interface: FloatingMenu (Feedback Addition)

### New Props (No changes to existing props)

No new props added to FloatingMenu. The feedback feature is self-contained within the component.

### New Internal State

```javascript
const [feedbackOpen, setFeedbackOpen] = useState(false);
const feedbackButtonRef = useRef(null);
```

### New Event Handlers

```javascript
const handleFeedbackOpen = () => setFeedbackOpen(true);
const handleFeedbackClose = () => setFeedbackOpen(false);
```

### New Rendered Element: Feedback Button

**Position**: After Gallery button, before end of button group

**HTML Structure**:
```html
<button
  ref={feedbackButtonRef}
  type="button"
  className="bg-[#ece83a] text-ink hover:bg-[#d4cf35] focus-visible:ring-[#ece83a] compact:min-h-9 compact:gap-[0.35rem] compact:px-3 compact:py-[0.4rem] inline-flex min-h-10 items-center justify-center gap-[0.45rem] rounded-full px-4 py-[0.55rem] font-bold transition-colors focus-visible:ring-2 focus-visible:outline-none"
  onClick={handleFeedbackOpen}
  aria-label="Open feedback dialog"
  aria-expanded={feedbackOpen}
  aria-controls="feedback-dialog"
  aria-haspopup="dialog"
>
  <FeedbackIcon fontSize="small" />
  <span className="compact:hidden">Feedback</span>
</button>
```

**Note**: Text "Feedback" hidden on compact (mobile) view via `compact:hidden` to match icon-only pattern, but accessible via `aria-label`.

### New Rendered Element: FeedbackDialog Integration

```jsx
<FeedbackDialog
  open={feedbackOpen}
  onClose={handleFeedbackClose}
  returnFocusRef={feedbackButtonRef}
  hidePanel={hidePanel}
/>
```

---

## Airtable Iframe Embed Contract

### Iframe Attributes (Preserved from Specification)

| Attribute | Value | Notes |
|-----------|-------|-------|
| `class` | `airtable-embed` | Required by Airtable |
| `src` | `https://airtable.com/embed/apptyVZjNWANdzvVv/pag9yWSBUnylIbOoh/form` | Public embed URL |
| `frameBorder` | `0` | Legacy, preserved |
| `onMouseWheel` | `() => {}` | Non-standard, preserved from embed code |
| `width` | `100%` | Overridden by CSS |
| `height` | `100%` | Overridden by CSS |
| `style` | `{ background: 'transparent', border: '1px solid #ccc' }` | Preserved from embed code |
| `title` | `Feedback survey form` | Added for accessibility |
| `allow` | `clipboard-write` | For form clipboard interactions |

### Iframe Container Contract

| Viewport | Container Max Height | Container Max Width | Iframe Behavior |
|----------|---------------------|---------------------|-----------------|
| Mobile (<768px) | 90vh | 100% (w-full) | Height 100%, internal scroll |
| Tablet (768-1023px) | 80vh | 90vw | Height 100%, internal scroll |
| Desktop (≥1024px) | 85vh | 600px | Height 100%, internal scroll |

### Iframe Loading Contract

| State | Behavior |
|-------|----------|
| Initial load | Iframe src set on mount, shows Airtable loading state |
| Load complete | Airtable form renders inside iframe |
| Load error | Browser shows iframe error (Airtable responsibility) |
| Form submission | Handled entirely by Airtable within iframe |
| Post-submit | Airtable shows confirmation (no parent communication needed) |

---

## Responsive Design Contract

### Breakpoints (Tailwind CSS)

| Breakpoint | Prefix | Min Width | Usage |
|------------|--------|-----------|-------|
| Mobile | (default) | 0px | Base styles |
| Tablet | `md:` | 768px | Dialog max-width 90vw, max-height 80vh |
| Desktop | `lg:` | 1024px | Dialog max-width 600px, max-height 85vh |

### Dialog Sizing Classes

```css
/* Mobile (default) */
.dialog-content {
  @apply w-full max-w-full max-h-[90vh];
}

/* Tablet */
@media (min-width: 768px) {
  .dialog-content {
    @apply max-w-[90vw] max-h-[80vh];
  }
}

/* Desktop */
@media (min-width: 1024px) {
  .dialog-content {
    @apply max-w-[600px] max-h-[85vh];
  }
}
```

### Feedback Button Responsive Text

```jsx
// Text hidden on compact (mobile) view, visible on wider viewports
<span className="compact:hidden">Feedback</span>
```

---

## Animation Contract

### Dialog Enter Animation

| Property | Value |
|----------|-------|
| Overlay | `opacity-0` → `opacity-100` via `transition-opacity duration-300` |
| Content | `scale-95 opacity-0` → `scale-100 opacity-100` via `transition-all duration-300 ease-out` |
| Reduced motion | `transition-none` (both overlay and content) |

### Dialog Exit Animation

| Property | Value |
|----------|-------|
| Overlay | `opacity-100` → `opacity-0` via `transition-opacity duration-200` |
| Content | `scale-100 opacity-100` → `scale-95 opacity-0` via `transition-all duration-200 ease-in` |
| Reduced motion | `transition-none` (both overlay and content) |

---

## Z-Index Layering Contract

| Layer | Component | Z-Index | Notes |
|-------|-----------|---------|-------|
| Base | Page content | auto | |
| Floating Menu | FloatingMenu.jsx | z-25 | Bottom controls |
| Sidebar Backdrop | Sidebar | z-20 | Mobile only |
| Sidebar | Sidebar | z-30 (mobile), z-50 (desktop) | |
| Dialogs | FeedbackDialog, FloorDirectoryDialog, GalleryDialog | z-60 | Above sidebar on tablet/desktop |
| Toast/Alert | Future | z-70 | Reserved |

---

## Integration Contract: FloatingMenu → FeedbackDialog

| Aspect | Contract |
|--------|----------|
| Import | `import FeedbackDialog from "./FeedbackDialog";` |
| State | `feedbackOpen` managed in FloatingMenu |
| Ref | `feedbackButtonRef` created in FloatingMenu, passed to FeedbackDialog |
| Callbacks | `handleFeedbackOpen`, `handleFeedbackClose` in FloatingMenu |
| Hide Panel | `hidePanel` derived in FloatingMenu, passed to FeedbackDialog |
| Render Position | FeedbackDialog rendered in FloatingMenu's fragment return |

---

## Error Handling Contract

| Scenario | Behavior |
|----------|----------|
| Airtable URL blocked | Iframe shows browser error, dialog remains open |
| Network offline | Iframe shows browser offline page, dialog remains open |
| Iframe load timeout | No timeout handling (browser default), dialog remains open |
| Script error in dialog | React error boundary catches (if configured), dialog unmounts |
| Focus return element gone | `returnFocusRef.current?.focus()` safely no-ops |

---

## Performance Contract

| Metric | Target |
|--------|--------|
| Dialog open animation | <300ms |
| Initial render (closed) | No measurable impact |
| Iframe load start | Immediate on dialog open |
| Memory (closed) | Minimal (component mounted but hidden) |
| Bundle size impact | ~2KB (new component + icon import) |

---

## Browser Support Contract

| Browser | Version | Support |
|---------|---------|---------|
| Chrome | 90+ | Full |
| Firefox | 88+ | Full |
| Safari | 14+ | Full |
| Edge | 90+ | Full |
| Mobile Safari | 14+ | Full |
| Chrome Android | 90+ | Full |

Note: Requires modern ES modules and CSS features (backdrop-filter, CSS Grid). No polyfills needed for target browsers.