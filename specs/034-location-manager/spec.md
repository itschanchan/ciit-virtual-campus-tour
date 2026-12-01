# Feature Specification: Location Manager Admin Tool

**Feature Branch**: `034-location-manager`

**Created**: 2026-12-01

**Status**: Draft

**Input**: User description: "Location Manager tool in the admin dashboard for managing tour locations with fixed floors, editable floor details (name, transcript), backend status display, and admin settings for username, email, and password."

## Clarifications

### Session 2026-12-01

- Q: When an admin switches a floor off, what should happen to that floor in the public tour? → A: The floor stays visible in the sidebar but behaves like an off-limits floor: it shows the OFF LIMITS state and a popover, and cannot be opened.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Manage Fixed Tour Locations (Priority: P1)

An admin user accesses the Location Manager in the admin dashboard and sees all 13 fixed floors (Lower ground through Eleventh Floor) listed. These floors are permanent and cannot be added, removed, or reordered. The admin can view and edit each floor's name and transcript.

**Why this priority**: The core feature is managing the fixed set of tour locations with their associated content.

**Independent Test**: Navigate to the Location Manager and verify all 13 floors are displayed in the correct order. Confirm floors cannot be added, deleted, or reordered.

**Acceptance Scenarios**:

1. **Given** the admin opens Location Manager, **When** the page loads, **Then** all 13 fixed floors are displayed: Lower ground, Upper ground, First Floor, Second Floor, Third Floor, Fourth Floor, Fifth Floor, Sixth Floor, Seventh Floor, Eighth Floor, Ninth Floor, Tenth Floor, Eleventh Floor.
2. **Given** the admin views the floor list, **When** they attempt to add, remove, or reorder floors, **Then** the system prevents these actions and floors remain fixed.

---

### User Story 2 - Edit Floor Name and Transcript (Priority: P1)

An admin edits a floor's name and transcript text. Changes are reflected immediately in the UI. Transcript defaults are loaded from the `/public/transcripts/` folder. The admin can reset a floor's transcript to its default value.

**Why this priority**: Admins need to customize floor display names and narration transcripts for the virtual tour.

**Independent Test**: Edit a floor's name and transcript, save, and verify the changes persist and display correctly. Click reset and verify the transcript returns to the default from `/public/transcripts/`.

**Acceptance Scenarios**:

1. **Given** the admin edits a floor's name field, **When** they save, **Then** the new name is displayed and persists.
2. **Given** the admin edits a floor's transcript field, **When** they save, **Then** the new transcript text is displayed and persists.
3. **Given** a floor has a custom transcript, **When** the admin clicks reset, **Then** the transcript reverts to the default from `/public/transcripts/`.
4. **Given** a floor has never been customized, **When** the admin views the transcript, **Then** it shows the default from `/public/transcripts/`.

---

### User Story 3 - View Backend Status (Priority: P2)

An admin views the backend status indicators showing MongoDB connection status, analytics indexes status, and API status.

**Why this priority**: Admins need visibility into backend health without leaving the admin dashboard.

**Independent Test**: Open Location Manager and verify all three status indicators are displayed with their current states.

**Acceptance Scenarios**:

1. **Given** the admin opens Location Manager, **When** the page loads, **Then** three status indicators are shown: MongoDB Connection, Analytics Indexes, and CIIT Campus Tour API.
2. **Given** the backend services are running, **When** the status is displayed, **Then** each indicator shows "established" or "ensured" or "running" as appropriate.
3. **Given** a backend service is unavailable, **When** the status is displayed, **Then** the indicator shows an error or disconnected state.

---

### User Story 4 - Manage Admin Account Settings (Priority: P2)

An admin updates their username, email, and password in the settings section.

**Why this priority**: Admins need to maintain their account credentials securely.

**Independent Test**: Navigate to settings, update each field, save, and verify changes persist and are used for subsequent logins.

**Acceptance Scenarios**:

1. **Given** the admin opens settings, **When** they update their username and save, **Then** the new username is used for display and future logins.
2. **Given** the admin opens settings, **When** they update their email and save, **Then** the new email is used for notifications and future logins.
3. **Given** the admin opens settings, **When** they update their password and save, **Then** the new password is required for future logins.
4. **Given** the admin enters an invalid email format, **When** they attempt to save, **Then** validation prevents saving and shows an error.

---

### User Story 5 - Control Floor Availability (Priority: P2)

An admin turns a floor on or off. A floor turned off stays listed in the public tour sidebar but is shown as OFF LIMITS, displays a popover when selected, and cannot be opened. Turning it back on restores normal navigation.

**Why this priority**: Admins need to temporarily close a floor without deleting it or breaking the tour's fixed floor list.

**Independent Test**: Turn a floor off in the admin Locations panel, open the public tour sidebar, and verify the floor shows OFF LIMITS and cannot be opened. Turn it back on and verify it navigates normally.

**Acceptance Scenarios**:

1. **Given** a floor is on, **When** the admin turns it off, **Then** the floor remains visible in the sidebar as OFF LIMITS and clicking it shows an OFF LIMITS popover without navigating.
2. **Given** a floor is off, **When** the admin turns it on, **Then** the floor navigates normally again.
3. **Given** a floor is off, **When** the page reloads, **Then** the floor is still off.

---

### Edge Cases

- Transcript file missing from `/public/transcripts/`: show empty default or placeholder text
- Concurrent edits by multiple admins: last save wins (no merge conflict handling required)
- Invalid transcript content (empty, special characters): accept and save as-is
- Password change requires current password verification
- Email change may require verification (implementation-dependent)
- Turning a floor off while a visitor is viewing it: the sidebar shows OFF LIMITS and blocks further navigation to that floor; the current view is not forcibly closed.
- Turning a floor on restores normal sidebar navigation immediately.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST display exactly 13 fixed tour floors in this order: Lower ground, Upper ground, First Floor, Second Floor, Third Floor, Fourth Floor, Fifth Floor, Sixth Floor, Seventh Floor, Eighth Floor, Ninth Floor, Tenth Floor, Eleventh Floor.
- **FR-002**: The system MUST NOT allow adding, removing, or reordering floors.
- **FR-003**: Each floor MUST have an editable Name field that persists changes when the admin clicks Save for that floor.
- **FR-004**: Each floor MUST have an editable Transcript field that persists changes when the admin clicks Save for that floor.
- **FR-005**: Each floor's Transcript field MUST default to content from `/public/transcripts/` corresponding to that floor, using the existing mapping: LG→Transcript_1.md, UG→Transcript_3.md, 4F→Transcript_4.md, 5F→Transcript_5.md, 5M→Transcript_6.md, 6F→Transcript_7.md, 7F→Transcript_8.md, 8F→Transcript_9.md, 9F→Transcript_10.md. Floors 1F, 2F, 3F, 10F, 11F have no default transcript initially.
- **FR-006**: Each floor MUST have a Reset button that reverts the Transcript to its default from `/public/transcripts/` (for floors with defaults) or clears the transcript (for floors without defaults).
- **FR-007**: The system MUST display backend status for: MongoDB Connection, Analytics Indexes, CIIT Campus Tour API.
- **FR-008**: The system MUST provide a Settings section where admins can update username, email, and password.
- **FR-009**: Username changes MUST take effect immediately for display and future authentication.
- **FR-010**: Email changes MUST require current password verification and take effect immediately for notifications and future authentication.
- **FR-011**: Password changes MUST require current password verification and take effect immediately.
- **FR-012**: All changes (floor name, transcript, settings) MUST persist across page reloads and sessions.
- **FR-013**: Each floor MUST have its own explicit Save button; changes are not auto-saved on blur or change.
- **FR-014**: Each floor MUST have an On/Off control. A floor turned off MUST remain visible in the public tour sidebar, display the OFF LIMITS state, show a popover when selected, and MUST NOT navigate to that floor.
- **FR-015**: Turning a floor on or off MUST persist across page reloads and sessions and MUST reflect in the public tour sidebar.

### Key Entities *(include if feature involves data)*

- **Floor**: A fixed campus level with a display name, narration transcript, and enabled state. Identified by its position in the fixed list (1-13). A floor turned off remains listed but is shown as OFF LIMITS in the tour sidebar.
- **Transcript**: The text narration content for a floor, with a default loaded from `/public/transcripts/` and an optional admin override.
- **Admin Account**: The authenticated admin user's credentials (username, email, password hash).
- **Backend Status**: Real-time health indicators for MongoDB, analytics indexes, and the API service.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the 13 fixed floors are displayed in correct order with no ability to modify the floor list structure.
- **SC-002**: 100% of floor name edits persist and display correctly after save and page reload.
- **SC-003**: 100% of transcript edits persist and display correctly after save and page reload.
- **SC-004**: 100% of transcript resets revert to the exact default content from `/public/transcripts/`.
- **SC-005**: All three backend status indicators display current state within 5 seconds of page load.
- **SC-006**: 100% of username, email, and password changes persist and function correctly for subsequent sessions.
- **SC-007**: 0 data loss when switching between floors in the editor without explicit save (auto-save or explicit save required per implementation).
- **SC-008**: 100% of floors turned off show OFF LIMITS in the tour sidebar, cannot be opened, and remain off after reload; 100% of floors turned back on navigate normally.

## Assumptions

- The `/public/transcripts/` folder contains 10 transcript files following the pattern `CIIT_Glitch_Virtual_Campus_Transcript_{1-10}.md`, mapped to 9 floors via narrationCatalog.json (LG, UG, 4F, 5F, 5M, 6F, 7F, 8F, 9F). Floors 1F, 2F, 3F, 10F, 11F have no default transcripts initially.
- Floor order matches the physical building layout and is non-negotiable.
- Backend status is polled or fetched via existing API endpoints.
- Admin authentication already exists (from spec 022-add-user-auth-routes).
- Transcript content is plain text; no rich text formatting required.
- No multi-language support needed for transcripts in this version.
- Settings changes apply only to the currently logged-in admin account.
- Password requirements follow existing authentication standards.

## Clarifications Resolved

### Transcript File Naming Convention and Mapping
**Resolved**: Custom - Current naming is `CIIT_Glitch_Virtual_Campus_Transcript_{1-10}.md` mapping via narrationCatalog.json floorDefaults (LG→1, UG→3, 4F→4, 5F→5, 5M→6, 6F→7, 7F→8, 8F→9, 9F→10). Floors 1F, 2F, 3F, 10F, 11F currently have no transcripts. The Location Manager should use this existing mapping and allow adding transcripts for the remaining 4 floors.

### Save Behavior for Floor Edits
**Resolved**: B - Explicit Save button per floor (each floor has its own Save button). Changes are not auto-saved; the admin must click Save for each floor to persist changes.

### Email Change Verification
**Resolved**: C - Require current password verification + accept immediately. When changing email, the admin must enter their current password, and the new email takes effect immediately without email verification.