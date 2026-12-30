import { useState } from 'react';
import { CalendarCheck, Loader2 } from 'lucide-react';
import { useOptionalHolidays, useSaveOptionalSelection } from '../hooks/useOptionalHolidays';
import OptionalHolidayCalendar from '../components/optional-holidays/OptionalHolidayCalendar';
import { useToast } from '../context/ToastContext';
import { toggleSelection, canSaveSelection } from '../utils/optionalHolidayUtils';

// From November the next year's pool is the one people are choosing for.
const defaultYearFor = (now = new Date()) => (now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear());

export default function OptionalHolidays() {
  const toast = useToast();
  const [year, setYear] = useState(defaultYearFor);
  // null means "no local edits yet": the server's selection is shown.
  const [draft, setDraft] = useState(null);
  const { data, isLoading, error } = useOptionalHolidays(year);
  const save = useSaveOptionalSelection(year);

  const quota = data?.quota ?? 8;
  const serverPicks = data?.selected_pool_ids ?? [];
  const picks = draft ?? serverPicks;
  const canSave = canSaveSelection(picks, serverPicks, quota) && !save.isPending;

  const handleYearChange = (value) => {
    setYear(Number(value));
    setDraft(null);
  };

  const handleToggle = (poolId) => setDraft(toggleSelection(picks, poolId, quota));

  const handleSave = () => {
    save.mutate(picks, {
      onSuccess: () => {
        toast.success('Your optional holidays are saved.');
        setDraft(null);
      },
      onError: (err) => toast.error(err.message)
    });
  };

  return (
    <div className="max-w-5xl mx-auto w-full flex flex-col space-y-6 font-sans pb-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Optional Holidays</h1>
          <p className="text-sm text-gray-500 mt-1">
            Pick up to {quota} weekday holidays from the calendar, now or over several visits.
            Past dates can't be picked. They count as paid days and do not reduce your leave balance.
          </p>
        </div>
        <select
          value={year}
          onChange={(e) => handleYearChange(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-[#7e57c2] outline-none"
          aria-label="Year"
        >
          <option value={year - 1}>{year - 1}</option>
          <option value={year}>{year}</option>
          <option value={year + 1}>{year + 1}</option>
        </select>
      </div>

      {isLoading && (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>
      )}

      {error && (
        <div className="p-4 rounded-lg bg-red-50 text-red-800 border border-red-200 text-sm">{error.message}</div>
      )}

      {data && !data.pool_ready && (
        <div className="p-6 rounded-xl border border-gray-200 bg-white text-center text-gray-500">
          No optional holidays have been published for {year} yet.
        </div>
      )}

      {data && data.pool_ready && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-gray-200 bg-white">
            <div className="flex items-center gap-3">
              <CalendarCheck className="w-5 h-5 text-[#7e57c2]" />
              <p className="font-medium text-gray-900">
                Picked {picks.length} of {quota}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={!canSave}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#7e57c2] text-white text-sm font-medium shadow-sm transition-colors hover:bg-[#6b4aae] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {save.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Save selection
            </button>
          </div>

          <div className="p-4 rounded-xl border border-gray-200 bg-white">
            <OptionalHolidayCalendar
              year={year}
              pool={data.pool}
              picks={picks}
              quota={quota}
              onToggle={handleToggle}
            />
          </div>
        </>
      )}
    </div>
  );
}
