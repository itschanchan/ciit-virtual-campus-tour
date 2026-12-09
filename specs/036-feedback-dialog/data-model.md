# Data Model: Feedback Dialog with Embedded Survey

**Feature**: 036-feedback-dialog  
**Date**: 2026-12-09

---

## Overview

This feature is a frontend-only UI enhancement. It introduces no new database collections, fields, indexes, or migrations. No backend changes are required. The feature adds a new React component and modifies an existing one.

---

## Component: FeedbackDialog

**File**: `apps/frontend/src/components/FeedbackDialog.jsx`

**Purpose**: Modal dialog that embeds an Airtable survey form in an iframe.

### Props Interface

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `open` | boolean | Yes | Controls dialog visibility. When true, dialog is open and interactive. |
| `onClose` | function | Yes | Callback fired when dialog should close (close button, backdrop click, Escape key). |
| `returnFocusRef` | React.RefObject<HTMLElement> | Yes | Ref to the element that should receive focus when the dialog closes (typically the Feedback button in FloatingMenu). |

### Internal State

| State | Type | Description |
|-------|------|-------------|
| `isMounted` | boolean | Tracks if component has mounted (for animation). Not strictly needed as dialog is always mounted like other dialogs. |

### Rendered Elements

#### Dialog Overlay (Backdrop)
- **Role**: Clicking closes dialog
- **Classes**: `fixed inset-0 bg-black/40 backdrop-blur-sm z-60`
- **Animation**: Fade in/out with `transition-opacity duration-300`
- **Reduced motion**: Respects `prefers-reduced-motion: reduce`

#### Dialog Container
- **Role**: `dialog`
- **ARIA**: `aria-modal="true"`, `aria-labelledby="feedback-dialog-title"`, `aria-describedby="feedback-dialog-description"`
- **Classes**: `fixed inset-0 z-60 flex items-center justify-center p-4`
- **Focus trap**: Implemented via useEffect managing tabIndex

#### Dialog Content (Card)
- **Mobile (<768px)**: `w-full max-w-full max-h-[90vh]`
- **Tablet (768px-1023px)**: `w-full max-w-[90vw] max-h-[80vh]`
- **Desktop (≥1024px)**: `max-w-[600px] max-h-[85vh]`
- **Classes**: `bg-surface rounded-xl shadow-xl flex flex-col overflow-hidden`
- **Animation**: Scale + fade with `transition-all duration-300 ease-out`
- **Reduced motion**: Respects `prefers-reduced-motion: reduce`

#### Header
- **Structure**: Flex row with title and close button
- **Title**: `<h2 id="feedback-dialog-title" class="text-lg font-semibold">Feedback</h2>`
- **Close Button**: Icon button with `FeedbackIcon` or `CloseIcon`, `aria-label="Close feedback dialog"`
- **Classes**: `px-4 py-3 border-b border-border flex items-center justify-between`

#### Iframe Container
- **Structure**: Flex-1 overflow-hidden for iframe scrolling
- **Classes**: `flex-1 overflow-hidden relative`
- **Iframe**: 
  - `src="https://airtable.com/embed/apptyVZjNWANdzvVv/pag9yWSBUnylIbOoh/form"`
  - `className="airtable-embed"`
  - `frameBorder="0"`
  - `onMouseWheel={() => {}}` (preserved from embed code)
  - `width="100%"`
  - `height="100%"`
  - `style={{ background: 'transparent', border: '1px solid #ccc' }}`
  - `title="Feedback survey form"`
  - `allow="clipboard-write"` (for form interactions)

#### Mobile Sidebar Coverage
- **Prop**: `hidePanel` (boolean, passed from FloatingMenu)
- **Behavior**: When `hidePanel` is true, dialog content gets `aria-hidden="true"` and `inert` attribute
- **Implementation**: Applied to dialog content wrapper div

---

## Component: FloatingMenu (Modified)

**File**: `apps/frontend/src/components/FloatingMenu.jsx`

### New State

| State | Type | Description |
|-------|------|-------------|
| `feedbackOpen` | boolean | Controls FeedbackDialog visibility. Initialized to `false`. |

### New Ref

| Ref | Type | Description |
|-----|------|-------------|
| `feedbackButtonRef` | React.RefObject<HTMLButtonElement> | Ref to Feedback button for focus return when dialog closes. |

### New Handler Functions

| Function | Description |
|----------|-------------|
| `handleFeedbackOpen()` | Sets `feedbackOpen` to `true` |
| `handleFeedbackClose()` | Sets `feedbackOpen` to `false` |

### New Rendered Element: Feedback Button

**Position**: Right side of the button group (after Gallery button)

**Classes**: 
- Base: `bg-[#ece83a] text-ink hover:bg-[#d4cf35] focus-visible:ring-[#ece83a]`
- Sizing: `compact:min-h-9 compact:gap-[0.35rem] compact:px-3 compact:py-[0.4rem] inline-flex min-h-10 items-center justify-center gap-[0.45rem] rounded-full px-4 py-[0.55rem] font-bold transition-colors focus-visible:ring-2 focus-visible:outline-none`
- Note: Uses the exact color `#ece83a` as specified

**Content**: 
- Icon: `<FeedbackIcon fontSize="small" />` (from `@mui/icons-material/Feedback`)
- Text: "Feedback" (for accessibility and clarity)

**Accessibility**:
- `aria-label="Open feedback dialog"`
- `aria-expanded={feedbackOpen}`
- `aria-controls="feedback-dialog"`
- `aria-haspopup="dialog"`

**Keyboard**: Enter/Space to activate (native button behavior)

### Modified Render: FeedbackDialog Integration

Added to the fragment return (after GalleryDialog):

```jsx
<FeedbackDialog
  open={feedbackOpen}
  onClose={handleFeedbackClose}
  returnFocusRef={feedbackButtonRef}
  hidePanel={hidePanel}
/>
```

---

## Utility: isNarrowViewport (Existing)

**File**: `apps/frontend/src/lib/viewport.js`

**Usage**: Used by FloatingMenu to determine `sidebarCoversOverlays` and `hidePanel`

```javascript
export function isNarrowViewport() {
  return typeof window !== 'undefined' && window.innerWidth < 768;
}
```

No changes needed - existing utility supports the responsive behavior.

---

## Configuration Entity: Airtable Embed URL

**Storage**: Hardcoded in FeedbackDialog component (public embed URL)

| Property | Value |
|----------|-------|
| URL | `https://airtable.com/embed/apptyVZjNWANdzvVv/pag9yWSBUnylIbOoh/form` |
| Source | Provided in feature specification |
| Type | Public Airtable form embed |
| Authentication | None required (public form) |

**Validation Rules**:
- URL is stable and not expected to change
- No environment variable needed
- No secret values involved

---

## Data Impact

- **New collections**: None
- **New fields**: None
- **New indexes**: None
- **Migrations**: None
- **Data seeding**: None
- **Backend changes**: None
- **New dependencies**: None (uses existing `@mui/icons-material/Feedback`)

---

## Accessibility Requirements

| Requirement | Implementation |
|-------------|----------------|
| Dialog role | `role="dialog"` on container |
| Modal state | `aria-modal="true"` |
| Labelled by | `aria-labelledby="feedback-dialog-title"` |
| Described by | `aria-describedby="feedback-dialog-description"` |
| Focus trap | useEffect with tabIndex management |
| Escape key | Keydown handler on dialog |
| Backdrop click | onClick handler on overlay |
| Return focus | `returnFocusRef.current?.focus()` on close |
| Iframe title | `title="Feedback survey form"` |
| Close button label | `aria-label="Close feedback dialog"` |
| Button expanded state | `aria-expanded={feedbackOpen}` |
| Button controls | `aria-controls="feedback-dialog"` |
| Button haspopup | `aria-haspopup="dialog"` |

---

## Responsive Breakpoints (Tailwind)

| Breakpoint | Prefix | Viewport Width | Dialog Max Width | Dialog Max Height |
|------------|--------|----------------|------------------|-------------------|
| Mobile | (default) | <768px | 100% (w-full) | 90vh |
| Tablet | `md:` | 768px-1023px | 90vw | 80vh |
| Desktop | `lg:` | ≥1024px | 600px | 85vh |

Note: Uses `md:` for tablet (768px) and `lg:` for desktop (1024px) following project's Tailwind config.