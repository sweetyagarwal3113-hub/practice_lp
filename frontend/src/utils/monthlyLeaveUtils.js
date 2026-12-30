// Mirrors the backend rules in practice_lp_backend/utils/monthlyLeaveRules.ts.
// Monthly leave starts once probation ends: 6 months after probation_date,
// or after date_of_joining when there is no probation date.

export const PROBATION_MONTHS = 6;

/** Date from which an employee can use monthly leave, or null if the profile has no joining date. */
export const monthlyEligibleFrom = (profile) => {
  const probation = profile?.probation_date ? new Date(profile.probation_date) : null;
  const joined = profile?.date_of_joining
    ? new Date(profile.date_of_joining)
    : profile?.created_at ? new Date(profile.created_at) : null;
  const start = probation ?? joined;
  if (!start || Number.isNaN(start.getTime())) return null;
  const eligibleFrom = new Date(start);
  eligibleFrom.setMonth(eligibleFrom.getMonth() + PROBATION_MONTHS);
  return eligibleFrom;
};

/** Whether the employee is eligible for monthly leave on the given date (defaults to today). */
export const isMonthlyEligible = (profile, now = new Date()) => {
  const eligibleFrom = monthlyEligibleFrom(profile);
  return eligibleFrom !== null && now.getTime() >= eligibleFrom.getTime();
};
