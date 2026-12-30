import { monthlyEligibleFrom } from './monthlyLeaveUtils';

// Leave statuses that count as taken when deciding whether a month earned monthly leave.
const TAKEN_STATUSES = ['approved', 'pending', 'withdrawal_requested'];
const MONTHS_IN_YEAR = 12;
const MONTHLY_MAX = 1;

const monthIndex = (date) => date.getFullYear() * MONTHS_IN_YEAR + date.getMonth();

const localDay = (value) => {
  const d = new Date(value);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

const isWeekday = (date) => date.getDay() !== 0 && date.getDay() !== 6;

/** Leave days (weekdays, half days as 0.5) in each month, for approved leave only. */
const approvedDaysByMonth = (leaves) => {
  const byMonth = new Map();
  for (const leave of leaves || []) {
    if (leave.status !== 'approved') continue;
    const weight = String(leave.leave_type || '').toLowerCase().includes('half') ? 0.5 : 1;
    const end = localDay(leave.end_date);
    for (let d = localDay(leave.start_date); d <= end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
      if (!isWeekday(d)) continue;
      const idx = monthIndex(d);
      byMonth.set(idx, (byMonth.get(idx) || 0) + weight);
    }
  }
  return byMonth;
};

/** Comp-off days earned (approved, distinct worked dates) in each month. */
const compEarnedByMonth = (compOffs) => {
  const days = new Set();
  for (const compOff of compOffs || []) {
    if (compOff.status !== 'approved' || !compOff.workedDates) continue;
    const worked = typeof compOff.workedDates === 'string' ? JSON.parse(compOff.workedDates) : compOff.workedDates;
    for (const value of worked) days.add(localDay(value).getTime());
  }
  const byMonth = new Map();
  for (const time of days) {
    const idx = monthIndex(new Date(time));
    byMonth.set(idx, (byMonth.get(idx) || 0) + 1);
  }
  return byMonth;
};

/** Whether any taken leave overlaps the given month. */
const tookLeaveIn = (leaves, idx) => {
  const year = Math.floor(idx / MONTHS_IN_YEAR);
  const month = idx % MONTHS_IN_YEAR;
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0, 23, 59, 59, 999);
  return (leaves || []).some(l =>
    TAKEN_STATUSES.includes(l.status) &&
    new Date(l.start_date) <= monthEnd &&
    new Date(l.end_date) >= monthStart
  );
};

/**
 * Paid and unpaid approved leave days for one month.
 * Simulates from the first relevant month: each month adds monthly leave (if the previous month had
 * no leave and the employee was eligible), adds comp-offs earned, then uses monthly first and comp-offs
 * next. Unused monthly (max 1) and comp-off days carry into the following month.
 * @returns {{ paid: number, unpaid: number }} for the requested year and month (0-based).
 */
export const monthlyPaidFor = (profile, leaves, compOffs, year, month) => {
  const target = year * MONTHS_IN_YEAR + month;
  const approved = approvedDaysByMonth(leaves);
  const earned = compEarnedByMonth(compOffs);
  const eligibleFrom = profile ? monthlyEligibleFrom(profile) : null;

  const relevant = [...approved.keys(), ...earned.keys()];
  const start = relevant.length ? Math.min(...relevant, target) : target;

  let monthlyBal = 0;
  let compBal = 0;
  for (let idx = start; idx <= target; idx++) {
    const prevEnd = new Date(Math.floor((idx - 1) / MONTHS_IN_YEAR), (idx - 1) % MONTHS_IN_YEAR + 1, 0, 23, 59, 59, 999);
    const credit = eligibleFrom && eligibleFrom.getTime() <= prevEnd.getTime() && !tookLeaveIn(leaves, idx - 1) ? 1 : 0;
    monthlyBal = Math.min(MONTHLY_MAX, monthlyBal + credit);
    // Unused monthly leave lapses at the end of the year, so the balance is cleared in January.
    if (idx % MONTHS_IN_YEAR === 0) monthlyBal = 0;
    compBal += earned.get(idx) || 0;

    let need = approved.get(idx) || 0;
    const fromMonthly = Math.min(need, monthlyBal);
    monthlyBal -= fromMonthly;
    need -= fromMonthly;
    const fromComp = Math.min(need, compBal);
    compBal -= fromComp;
    need -= fromComp;

    if (idx === target) {
      const total = approved.get(idx) || 0;
      return { paid: total - need, unpaid: need };
    }
  }
  return { paid: 0, unpaid: 0 };
};
