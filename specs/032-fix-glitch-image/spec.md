# Feature Specification: Fix glitch.png Image 404 on Vercel

**Feature Branch**: `[032-fix-glitch-image]`

**Created**: 2026-11-29

**Status**: Draft

**Input**: User description: "Fix `glitch.png` image 404 on Vercel deployment."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visitor sees the glitch.png image on the campus tour without a broken image (Priority: P1)

A visitor browsing the CIIT virtual campus tour sees the glitch.png branding image where it appears in the tour. The image loads and displays correctly instead of showing a broken-image placeholder or a 404 error.

**Why this priority**: A missing branding image degrades the campus tour's visual identity and looks broken to prospective students and visitors. Restoring it is the core purpose of this fix.

**Independent Test**: Open the deployed campus tour on Vercel at any page that references glitch.png and confirm the image renders (not a broken image icon or 404 error).

**Acceptance Scenarios**:

1. **Given** a visitor is on the deployed campus tour, **When** the page references glitch.png, **Then** the image loads and displays instead of returning a 404.
2. **Given** a visitor refreshes the campus tour page, **When** glitch.png is referenced again, **Then** the image still loads without a 404.

## Edge Cases

- glitch.png is referenced before deployment (local dev) and after deployment (Vercel production); the image must load in both environments.
- The image URL path may differ between local development and the deployed Vercel site.
- A page refresh must not cause the image to 404.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST serve the glitch.png image at a predictable URL path so it loads on the deployed Vercel campus tour.
- **FR-002**: System MUST display glitch.png wherever it is referenced in the campus tour without a 404 or broken-image error.
- **FR-003**: System MUST keep glitch.png available across redeployments so it does not go missing after a new deploy.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of page loads referencing glitch.png display the image successfully (zero 404 or broken-image errors).
- **SC-002**: glitch.png is accessible at its referenced URL path on every deployment to Vercel.
- **SC-003**: Zero broken-image or 404 errors related to glitch.png in the deployed campus tour.

## Assumptions

- glitch.png is referenced at the `/assets/glitch.png` URL path (matching the reported 404 error).
- The campus tour frontend is deployed to Vercel as a static site.
- No backend change is required; this is a frontend static-asset concern.
- Placing glitch.png under `public/` so it is served at a predictable root path is an acceptable default approach.
