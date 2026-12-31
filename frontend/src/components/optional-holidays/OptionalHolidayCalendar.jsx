import { buildMonthCells, isWeekendYmd } from '../../utils/optionalHolidayUtils';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const monthKey = (year, month) => `${year}-${`0${month + 1}`.slice(-2)}`;

const todayYmd = () => {
  const now = new Date();
  return `${now.getFullYear()}-${`0${now.getMonth() + 1}`.slice(-2)}-${`0${now.getDate()}`.slice(-2)}`;
};

/**
 * Full-year calendar (12 month grids) with the pool holidays marked.
 * - Pass `onToggle` to make it interactive (employee view). Omit it for a read-only view (admin view).
 * - Picked holidays are filled; pool holidays not picked are outlined.
 * - Interactive mode stops new picks once `quota` is reached, and blocks past dates and weekends.
 */
export default function OptionalHolidayCalendar({ year, pool, picks, quota, onToggle, allowPast = false }) {
  const today = todayYmd();
  const poolByDate = new Map(pool.map(h => [h.date, h]));
  const interactive = typeof onToggle === 'function';
  const full = picks.length >= quota;

  // Weekend holidays are shown (admins add them) but cannot be picked by employees.
  const canToggle = (holiday) => {
    if (!interactive) return false;
    if (isWeekendYmd(holiday.date)) return false;
    if (holiday.date < today && !allowPast) return false;
    return picks.includes(holiday.id) || !full;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 text-xs text-gray-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#7e57c2]" /> Picked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm border border-[#7e57c2]" /> Available in pool
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-gray-100" /> Weekend
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm border border-dashed border-gray-400" /> Weekend holiday (not selectable)
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {MONTH_NAMES.map((name, month) => (
          <section key={name} className="rounded-xl border border-gray-200 bg-white p-3">
            <h3 className="text-sm font-semibold text-gray-900 mb-2">{name} {year}</h3>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-gray-400 mb-1">
              {WEEKDAYS.map(d => <span key={d}>{d}</span>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {buildMonthCells(year, month).map((cell, i) => {
                if (!cell) return <span key={`blank-${i}`} />;
                const holiday = poolByDate.get(cell.ymd);
                const isPicked = holiday ? picks.includes(holiday.id) : false;
                const past = cell.ymd < today;
                const weekend = isWeekendYmd(cell.ymd);
                const clickable = holiday && canToggle(holiday);

                let style = 'text-gray-700';
                if (weekend) style = 'bg-gray-100 text-gray-400';
                if (holiday && isPicked) style = 'bg-[#7e57c2] text-white font-semibold';
                else if (holiday && weekend) style = 'border border-dashed border-gray-400 text-gray-500 bg-gray-50';
                else if (holiday) style = 'border border-[#7e57c2] text-[#7e57c2] font-semibold';
                if (past && !holiday) style += ' opacity-60';

                const base = `h-8 rounded-md text-xs flex items-center justify-center ${style}`;
                if (!holiday) return <div key={cell.ymd} className={base}>{cell.day}</div>;

                return (
                  <button
                    key={cell.ymd}
                    type="button"
                    title={weekend ? `${holiday.name} (weekend, not selectable)` : holiday.name}
                    aria-pressed={isPicked}
                    disabled={!clickable}
                    onClick={() => clickable && onToggle(holiday.id)}
                    className={`${base} ${clickable ? 'cursor-pointer hover:opacity-80' : 'cursor-default'} ${past && !isPicked ? 'opacity-50' : ''}`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>
            <ul className="mt-3 space-y-1">
              {pool.filter(h => h.date.startsWith(monthKey(year, month))).sort((a, b) => a.date.localeCompare(b.date)).map(h => {
                const isPicked = picks.includes(h.id);
                const weekend = isWeekendYmd(h.date);
                const clickable = canToggle(h);
                const dot = isPicked ? "bg-[#7e57c2]" : weekend ? "border border-dashed border-gray-400" : "border border-[#7e57c2]";
                return (
                  <li key={h.id}>
                    <button
                      type="button"
                      aria-pressed={isPicked}
                      disabled={!clickable}
                      onClick={() => clickable && onToggle(h.id)}
                      className={`w-full flex items-start gap-2 rounded-md px-2 py-1 text-left text-xs ${clickable ? "hover:bg-gray-50 cursor-pointer" : "cursor-default"}`}
                    >
                      <span className={`mt-0.5 w-2.5 h-2.5 shrink-0 rounded-sm ${dot}`} />
                      <span className="text-gray-500 shrink-0">{h.date.slice(8, 10)} {MONTH_NAMES[month].slice(0, 3)}</span>
                      <span className={`min-w-0 break-words ${isPicked ? "font-semibold text-[#7e57c2]" : "text-gray-800"}`}>{h.name}{weekend ? " (weekend)" : ""}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
