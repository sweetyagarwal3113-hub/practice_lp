import { describe, it, expect } from 'vitest';
import { toggleSelection, canSaveSelection, buildSelectionRows, rowsToCsv, buildMonthCells, isWeekendYmd } from './optionalHolidayUtils';

describe('toggleSelection', () => {
  it('adds a holiday while under the quota', () => {
    expect(toggleSelection([1, 2], 3, 8)).toEqual([1, 2, 3]);
  });

  it('removes a holiday that is already selected', () => {
    expect(toggleSelection([1, 2, 3], 2, 8)).toEqual([1, 3]);
  });

  it('does not add past the quota', () => {
    const full = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(toggleSelection(full, 9, 8)).toBe(full);
  });
});

describe('canSaveSelection', () => {
  it('allows saving fewer than the quota', () => {
    expect(canSaveSelection([1, 2, 3], [], 8)).toBe(true);
  });

  it('allows saving an empty selection to clear picks', () => {
    expect(canSaveSelection([], [1, 2], 8)).toBe(true);
  });

  it('rejects more than the quota', () => {
    expect(canSaveSelection([1, 2, 3, 4, 5, 6, 7, 8, 9], [], 8)).toBe(false);
  });

  it('is false when nothing changed from the saved selection', () => {
    expect(canSaveSelection([1, 2, 3], [3, 2, 1], 8)).toBe(false);
  });

  it('is true when a pick is swapped', () => {
    expect(canSaveSelection([1, 2, 9], [1, 2, 8], 8)).toBe(true);
  });
});

describe('buildMonthCells', () => {
  it('starts January 2027 on Friday (five leading blanks, Sunday first)', () => {
    const cells = buildMonthCells(2027, 0);
    expect(cells.slice(0, 5)).toEqual([null, null, null, null, null]);
    expect(cells[5]).toEqual({ day: 1, ymd: '2027-01-01' });
    expect(cells.filter(Boolean)).toHaveLength(31);
  });

  it('gives February 2028 (leap year) 29 days', () => {
    expect(buildMonthCells(2028, 1).filter(Boolean)).toHaveLength(29);
  });
});

describe('isWeekendYmd', () => {
  it('detects Saturday and Sunday only', () => {
    expect(isWeekendYmd('2027-01-02')).toBe(true);  // Saturday
    expect(isWeekendYmd('2027-01-03')).toBe(true);  // Sunday
    expect(isWeekendYmd('2027-01-04')).toBe(false); // Monday
  });
});

describe('buildSelectionRows / rowsToCsv', () => {
  it('builds a header and one row per employee', () => {
    const pool = [{ id: 1, date: '2027-01-14', name: 'Pongal' }, { id: 2, date: '2027-03-01', name: 'Holi' }];
    const employees = [{ full_name: 'A, B', employee_code: 'E1', department: null, selected_pool_ids: [2], selected_count: 1 }];
    const rows = buildSelectionRows(employees, pool);
    expect(rows[0]).toEqual(['Employee', 'Employee Code', 'Department', 'Pongal (2027-01-14)', 'Holi (2027-03-01)', 'Selected']);
    expect(rows[1]).toEqual(['A, B', 'E1', '', '', 'Yes', 1]);
    expect(rowsToCsv(rows).split('\n')[1]).toBe('"A, B",E1,,,Yes,1');
  });
});
