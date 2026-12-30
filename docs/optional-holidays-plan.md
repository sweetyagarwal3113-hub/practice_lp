# Optional Holidays: Implementation Plan

Written for: the developer implementing this feature in the existing Vite frontend and its backend.

## Goal

- Admin defines a pool of optional holidays for a year. The pool can have **any number** of holidays, not a fixed 20.
- Each employee selects **8** of them.
- Admins can see which employee took which holidays.
- Selected optional holidays are **paid days** but **do not change** `available_leaves` or `comp_off_leaves`.
- Employees cannot select more than 8.

## Current state

- Frontend: `/holidays` page (`frontend/src/pages/Holidays.jsx`) with add/delete, backed by `frontend/src/hooks/useHolidays.js` (`GET/POST/DELETE /api/holidays`).
- Company holidays are treated as **non-working days for everyone** (`frontend/src/utils/dateUtils.js`, `frontend/src/components/leave-form/LeaveDatePicker.jsx`).
- Leave balance comes from `available_leaves` and `comp_off_leaves` (`useMyBalances` in `frontend/src/hooks/useLeaves.js`).
- **The backend is not in this repository.** The frontend calls `http://localhost:5000`. The server code must be located before the server changes below can be made.

## Key design decision

Do **not** reuse the existing `holidays` table with `type = 'optional'`.

Company holidays apply to every employee. Optional holidays are individual choices. Mixing them would make working days look like non-working days for everyone else and would break the leave-day calculation. Use separate tables and endpoints.

## 1. Data model (backend)

**`optional_holiday_pool`**

| Column | Notes |
|---|---|
| `id` | primary key |
| `year` | integer |
| `date` | date |
| `name` | text |
| `created_by` | admin user id |
| `created_at` | timestamp |

Unique on `(year, date)`.

**`employee_optional_holidays`**

| Column | Notes |
|---|---|
| `id` | primary key |
| `employee_id` | FK to employees |
| `pool_id` | FK to `optional_holiday_pool.id` |
| `year` | integer, denormalised for quick checks |
| `selected_at` | timestamp |

Unique on `(employee_id, pool_id)`.

**Settings per year** (table row or constants):
- `quota = 8` (number of holidays each employee selects)
- No pool size limit. The pool must contain at least `quota` holidays before selection opens.
- `selection_deadline` (optional, nullable)

## 2. API (backend)

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/api/optional-holidays?year=` | all authenticated | Pool for the year, with the caller's selection flags |
| POST | `/api/optional-holidays` | admin | Add a pool holiday |
| DELETE | `/api/optional-holidays/:id` | admin | Remove a pool holiday |
| POST | `/api/optional-holidays/selections` | employee | Replace the caller's selection. Body: `{ pool_ids: [] }` |
| GET | `/api/admin/optional-holidays/selections?year=` | admin | Matrix of employees × pool holidays, with counts |

**Server-side rules (required; the frontend check is only for UX):**

- POST pool: reject if the date is a weekend, the date is a company holiday, the date is already in the pool for that year, or the date is in the past. No cap on the number of pool holidays.
- DELETE pool: reject if any employee has selected it (or cascade, if that is the chosen behaviour).
- POST selections:
  - Exactly 8 ids (or at most 8, see open questions).
  - No duplicates.
  - Every id belongs to the requested year's pool.
  - No past dates.
  - Not after `selection_deadline`, if set.
  - Replace the caller's previous selection in one transaction.
  - Enforce the limit with a transaction or a unique constraint so two concurrent requests cannot exceed 8.
- Never write to `leave_requests`, `available_leaves` or `comp_off_leaves`.

## 3. Balance rule

- Selected optional holidays are paid days, tracked in their own quota.
- They are **not** leave requests and do **not** deduct from `available_leaves` or `comp_off_leaves`.
- Leave history and paid-day reports can show them as a separate "Optional holiday" line.
- Conflict check: if an employee already has a pending or approved leave on a selected date, block the selection or show a warning.

## 4. Employee UI (frontend)

- New page `/optional-holidays`:
  - Route in `frontend/src/App.jsx`.
  - Nav link in `frontend/src/components/layout/Layout.jsx`, next to Holidays.
- Show all pool holidays for the year as selectable cards (grid, sorted by date; scrollable or paginated if the list is long).
- Counter: "Selected 5 / 8".
- Disable further selection at 8. Enable save only when the count is exactly 8 (or within the allowed range, per the open questions).
- Show the deadline. Lock the page after it passes.
- New hook `frontend/src/hooks/useOptionalHolidays.js`, following the pattern of `useHolidays.js` (TanStack Query).
- Optional: "Optional holidays used: x / 8" on `DashboardStats` or `WelcomeBanner`.

## 5. Admin UI (frontend)

New page `/admin/optional-holidays`:

- **Tab 1, Pool:** pick a year, add or delete holidays, show the pool count (e.g. "24 holidays in pool").
- **Tab 2, Selections:**
  - Rows are employees, columns are the pool holidays, cells show a check mark. With a large pool, consider a horizontally scrollable table or a per-holiday view instead of one wide matrix.
  - Per-employee count column.
  - "Who picked this holiday" view per holiday.
  - Optional CSV export.
- Reuse the patterns in `frontend/src/components/admin` and `frontend/src/components/employees`.

## 6. Tests

**Backend**
- Exactly-8 and max-8 enforcement.
- Pool with more than 20 holidays is accepted; pool with fewer than 8 blocks selection.
- Duplicate rejection.
- Past-date rejection.
- Deadline lock.
- Concurrent submits cannot exceed the limit.
- Balance fields are unchanged after selection.

**Frontend**
- Count logic and button states (unit test, similar to `frontend/src/utils/leaveUtils.test.js`).
- Admin matrix renders the correct check marks.

## 7. Rollout order

1. Backend migration (new tables only; no changes to existing tables).
2. Admin pool management.
3. Employee selection page.
4. Admin selections matrix.
5. Reports and dashboard additions.

**Git note:** the working tree has many uncommitted changes on the `sweety_fe` branch. Commit or stash them before starting, or branch from a clean state.

## Assumptions

1. Pool holidays are separate from company holidays, and the pool size per year is unlimited (at least 8 needed before selection opens).
2. Employees must pick **exactly** 8 by the deadline. (Change to "up to 8" if partial picks are allowed.)
3. No manager or HR approval; selection is self-service.
4. Employees can change their selection until the deadline.
5. The pool is per calendar year. Today is 30 Dec 2026, so the first pool is likely for 2027.

## Open questions

1. Where is the backend (repository, stack, database)?
2. Must employees pick exactly 8, or up to 8?
3. Is there a selection deadline, and should admins be able to set one?
