# Quickstart: Location Manager Admin Tool

**Feature**: 034-location-manager  
**Date**: 2026-12-01  

---

## Prerequisites

- Node.js LTS (via nvm)
- MongoDB running locally or connection string in `.env`
- Existing admin user (from spec 022) or create one:
  ```bash
  cd apps/backend
  npm run seed:admin  # If seed script exists
  # Or manually register via POST /api/auth/register with role: "admin"
  ```

---

## Setup

1. **Install dependencies** (if not already):
   ```bash
   cd F:\web-projects\ciit-virtual-campus-tour
   npm install
   npm run setup
   ```

2. **Configure backend environment**:
   ```bash
   copy apps/backend/.env.example apps/backend/.env
   # Edit apps/backend/.env with:
   # MONGODB_URI=mongodb://localhost:27017/ciit-tour
   # MONGODB_NAME=ciit-tour
   # JWT_SECRET=your-secret-key-min-32-chars
   ```

3. **Start development servers**:
   ```bash
   npm run dev
   # Frontend: http://localhost:5173
   # Backend:  http://localhost:3000
   ```

---

## Validation Scenarios

### Scenario 1: Access Location Manager as Admin

**Steps**:
1. Open http://localhost:5173/admin/login
2. Login with admin credentials
3. Navigate to http://localhost:5173/admin/locations (or use sidebar navigation)

**Expected**:
- Page loads with "Location Manager" heading
- 13 floors listed in correct order (LG → 11F)
- Backend status indicators visible (MongoDB, Analytics, API)
- Settings section accessible

**Verification**:
- ✅ All 13 floors displayed (SC-001)
- ✅ Floor order matches specification
- ✅ No add/remove/reorder controls visible (FR-002)

---

### Scenario 2: Edit Floor Name

**Steps**:
1. On Location Manager page, find "Lower ground" (index 0)
2. Click in the Name field, change to "Main Lobby"
3. Click the **Save** button for that floor
4. Reload the page (F5)

**Expected**:
- Name field shows "Main Lobby" after save
- After reload, "Main Lobby" persists
- No other floors affected

**Verification**:
- ✅ Floor name edit persists (SC-002)
- ✅ Explicit Save required (FR-013) - no auto-save on blur
- ✅ Only edited floor changed

---

### Scenario 3: Edit Floor Transcript

**Steps**:
1. On "Upper ground" floor (index 1), click in Transcript textarea
2. Replace content with "Welcome to the updated upper ground level tour."
3. Click **Save** for that floor
4. Reload page

**Expected**:
- Transcript shows new content after save
- Content persists after reload
- Other floors' transcripts unchanged

**Verification**:
- ✅ Transcript edit persists (SC-003)
- ✅ Explicit Save required (FR-013)

---

### Scenario 4: Reset Transcript to Default

**Steps**:
1. On a floor with default transcript (e.g., "Fourth Floor" - index 5)
2. Edit transcript, click Save
3. Click **Reset** button for that floor
4. Verify transcript reverts to default content

**Expected**:
- Transcript shows original default from `/public/transcripts/CIIT_Glitch_Virtual_Campus_Transcript_4.md`
- Custom transcript cleared from database
- Name field unchanged (reset only affects transcript)

**Verification**:
- ✅ Reset reverts to exact default (SC-004)
- ✅ Name not affected by transcript reset

---

### Scenario 5: Reset Transcript on Floor Without Default

**Steps**:
1. On "First Floor" (index 2 - no default transcript)
2. Add custom transcript, click Save
3. Click **Reset**

**Expected**:
- Transcript becomes empty (cleared)
- No error shown

**Verification**:
- ✅ Reset clears transcript when no default exists (FR-006)

---

### Scenario 6: Backend Status Display

**Steps**:
1. Load Location Manager page
2. Observe status indicators

**Expected**:
- Three indicators: MongoDB, Analytics Indexes, CIIT Campus Tour API
- All show "connected"/"ensured"/"running" (green) when backend healthy
- Status loads within 5 seconds (SC-005)
- Timestamp shows "Last checked: just now"

**Verification**:
- ✅ All three indicators present (FR-007)
- ✅ Load within 5 seconds (SC-005)

---

### Scenario 7: Simulate Backend Issue

**Steps**:
1. Stop MongoDB: `net stop MongoDB` (Windows) or `systemctl stop mongod`
2. Refresh Location Manager page
3. Observe MongoDB status
4. Restart MongoDB, refresh again

**Expected**:
- MongoDB shows "disconnected" or "error" (red)
- Other statuses unaffected
- After restart, shows "connected" (green) on next check

**Verification**:
- ✅ Error states displayed correctly (FR-007 acceptance scenario 3)

---

### Scenario 8: Update Username

**Steps**:
1. In Settings section, change Username to "admin_new"
2. Enter current password
3. Click Save
4. Reload page, verify username displayed
5. Logout and login with new username

**Expected**:
- Username updated immediately
- New JWT issued (stored in cookie/localStorage)
- Can login with new username

**Verification**:
- ✅ Username change persists and works for auth (SC-006, FR-009)

---

### Scenario 9: Update Email

**Steps**:
1. In Settings, change Email to "newadmin@ciit.edu"
2. Enter current password
3. Click Save
4. Verify email updated

**Expected**:
- Email updated immediately
- No verification email sent (per clarification)
- New JWT issued

**Verification**:
- ✅ Email change persists (SC-006, FR-010)

---

### Scenario 10: Update Password

**Steps**:
1. In Settings, enter current password
2. Enter new password (min 8 chars)
3. Click Save
4. Logout
5. Login with new password

**Expected**:
- Password changed immediately
- Old password no longer works
- New password works for login

**Verification**:
- ✅ Password change persists and works for auth (SC-006, FR-011)

---

### Scenario 11: Password Required for Email Change

**Steps**:
1. In Settings, change Email only (leave password blank)
2. Don't enter current password
3. Click Save

**Expected**:
- Error: "Current password is required"
- Email not changed

**Verification**:
- ✅ Current password required for any change (FR-010, FR-011)

---

### Scenario 12: Invalid Email Format

**Steps**:
1. In Settings, enter "not-an-email" in Email field
2. Enter current password
3. Click Save

**Expected**:
- Error: "Invalid email format"
- Email not changed

**Verification**:
- ✅ Email validation prevents invalid format (User Story 4, scenario 4)

---

### Scenario 13: Duplicate Username/Email

**Steps**:
1. Create second admin user (via API or seed)
2. Login as first admin
3. Try to change username to second admin's username

**Expected**:
- Error: "Username already exists" (409 Conflict)
- Username not changed

**Verification**:
- ✅ Uniqueness enforced

---

### Scenario 14: Mobile Responsive Layout

**Steps**:
1. Open Location Manager on mobile viewport (Chrome DevTools device toolbar)
2. Test all interactions: edit, save, reset, settings

**Expected**:
- Floor list stacks vertically
- Form fields usable on touch
- Save/Reset buttons accessible
- Status indicators visible
- Settings form usable

**Verification**:
- ✅ Works on mobile (Constitution Principle V)

---

### Scenario 15: Keyboard Navigation

**Steps**:
1. Tab through entire Location Manager page
2. Use Enter/Space on buttons
3. Edit fields with keyboard only

**Expected**:
- All interactive elements reachable
- Focus visible
- Save/Reset work with Enter
- No keyboard traps

**Verification**:
- ✅ Keyboard operable (Constitution Principle V)

---

## Test Commands

### Backend Tests
```bash
cd apps/backend
npm run test
# Should include:
# - adminLocations.test.js (GET/PUT/POST /api/admin/locations)
# - adminSettings.test.js (GET/PUT /api/admin/settings)
# - adminStatus.test.js (GET /api/admin/status)
# - transcriptService.test.js
# - floorService.test.js
```

### Frontend Tests
```bash
cd apps/frontend
npm run test
# Should include:
# - AdminLocations.test.jsx (page rendering, interactions)
# - FloorEditor.test.jsx (edit, save, reset)
# - BackendStatus.test.jsx (status display)
# - AdminSettings.test.jsx (form validation, submission)
```

### Lint
```bash
npm run lint
# Must pass with 0 errors
```

---

## Expected Test Coverage

| Area | Target |
|------|--------|
| Backend API routes | 100% (happy + error paths) |
| Backend services | 90%+ |
| Frontend components | 80%+ (interaction logic) |
| E2E scenarios | Manual verification per quickstart |

---

## Troubleshooting

| Issue | Resolution |
|-------|------------|
| "Cannot GET /api/admin/locations" | Check backend routes registered in index.js |
| "401 Unauthorized" | Verify JWT_SECRET in .env, token not expired |
| "Floor not found" | Verify floorId matches constants exactly (case-sensitive) |
| Transcript not loading | Check `/public/transcripts/` files exist |
| Save not persisting | Check MongoDB connection, FloorCustomization model |
| Status shows error | Verify MongoDB running, analytics collection exists |

---

## Related Specifications

- **spec.md**: Full feature specification
- **data-model.md**: Entity definitions and relationships
- **contracts/admin-locations-api.md**: Floor management endpoints
- **contracts/admin-settings-api.md**: Admin credentials endpoints
- **contracts/admin-status-api.md**: Backend health endpoint
- **plan.md**: Implementation plan and technical context