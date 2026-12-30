/**
 * Pure helpers for optional holidays. No React or network code, so they are easy to test.
 * Dates arrive from the API as 'YYYY-MM-DD' strings.
 */

/**
 * Toggles one pool holiday in the employee's selection.
 * Never grows the selection past `quota`: adding is ignored when the quota is already full.
 * @param {number[]} selectedIds - Currently selected pool ids.
 * @param {number} poolId - The pool id that was clicked.
 * @param {number} quota - Maximum (and required) number of selections.
 * @returns {number[]} The new selection array.
 */
export const toggleSelection = (selectedIds, poolId, quota) => {
  if (selectedIds.includes(poolId)) {
    return selectedIds.filter(id => id !== poolId);
  }
  if (selectedIds.length >= quota) {
    return selectedIds;
  }
  return [...selectedIds, poolId];
};

/**
 * Whether the employee can save: at most `quota` picked, and the picks changed.
 * Fewer than `quota` is allowed, so employees can add picks over several visits.
 * @param {number[]} selectedIds - Current picks.
 * @param {number[]} savedIds - What the server already has.
 * @param {number} quota - Maximum number of picks.
 * @returns {boolean}
 */
export const canSaveSelection = (selectedIds, savedIds, quota) => {
  if (selectedIds.length > quota) return false;
  const saved = new Set(savedIds);
  return selectedIds.length !== saved.size || selectedIds.some(id => !saved.has(id));
};

/**
 * Builds a month as a 6-row-safe list of cells for a calendar grid.
 * Leading and trailing entries are null so the first day lands on the right weekday (Sunday first).
 * @param {number} year - Full year, e.g. 2027.
 * @param {number} month - 0-based month index (0 = January).
 * @returns {Array<{ day: number, ymd: string } | null>}
 */
export const buildMonthCells = (year, month) => {
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const mm = `0${month + 1}`.slice(-2);
  const cells = Array.from({ length: firstWeekday }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({ day, ymd: `${year}-${mm}-${`0${day}`.slice(-2)}` });
  }
  return cells;
};

/**
 * Whether a 'YYYY-MM-DD' string falls on Saturday or Sunday.
 * @param {string} ymd - The date string.
 * @returns {boolean}
 */
export const isWeekendYmd = (ymd) => {
  const day = new Date(`${ymd}T00:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
};

/**
 * Formats a 'YYYY-MM-DD' string for display. Parsed as local time so the day never shifts.
 * @param {string} ymd - The date string.
 * @param {Intl.DateTimeFormatOptions} options - Intl options.
 * @returns {string}
 */
export const formatYmd = (ymd, options = { month: 'short', day: 'numeric', year: 'numeric' }) => {
  if (!ymd) return '';
  return new Date(`${ymd}T00:00:00`).toLocaleDateString('en-US', options);
};

/**
 * Builds the rows for the admin CSV export: one row per employee, one column per pool holiday.
 * @param {Array<{full_name: string, employee_code: string|null, department: string|null, selected_pool_ids: number[], selected_count: number}>} employees
 * @param {Array<{id: number, date: string, name: string}>} pool
 * @returns {string[][]} Header row first, then one row per employee.
 */
export const buildSelectionRows = (employees, pool) => {
  const header = ['Employee', 'Employee Code', 'Department', ...pool.map(p => `${p.name} (${p.date})`), 'Selected'];
  const rows = employees.map(e => [
    e.full_name,
    e.employee_code ?? '',
    e.department ?? '',
    ...pool.map(p => (e.selected_pool_ids.includes(p.id) ? 'Yes' : '')),
    e.selected_count
  ]);
  return [header, ...rows];
};

/**
 * Turns rows into a CSV string, quoting cells that contain commas, quotes or newlines.
 * @param {string[][]} rows - Rows of cell values.
 * @returns {string}
 */
export const rowsToCsv = (rows) =>
  rows
    .map(row => row.map(cell => {
      const text = String(cell ?? '');
      return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    }).join(','))
    .join('\n');
