import { useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import {
  useOptionalHolidaySelections,
  useOptionalHolidays,
  useAddOptionalHoliday,
  useDeleteOptionalHoliday
} from '../../hooks/useOptionalHolidays';
import { useToast } from '../../context/ToastContext';
import { formatYmd } from '../../utils/optionalHolidayUtils';
import OptionalHolidayCalendar from './OptionalHolidayCalendar';

const EMPTY_FORM = { date: '', name: '' };
const INPUT_CLASS = 'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#7e57c2] outline-none';

/**
 * Admin/HR: manage the year's pool. Add form on top, full-year calendar below,
 * and a compact list with delete buttons at the bottom.
 */
export default function OptionalHolidayPoolManager({ year }) {
  const toast = useToast();
  const { data } = useOptionalHolidays(year);
  const { data: selectionsData } = useOptionalHolidaySelections(year);
  const addHoliday = useAddOptionalHoliday(year);
  const employees = selectionsData?.employees ?? [];
  const deleteHoliday = useDeleteOptionalHoliday(year);
  const [form, setForm] = useState(EMPTY_FORM);

  const pool = data?.pool ?? [];
  const fullyPicked = pool
    .filter(h => employees.length > 0 && employees.every(e => e.selected_pool_ids.includes(h.id)))
    .map(h => h.id);

  const handleAdd = (e) => {
    e.preventDefault();
    addHoliday.mutate(form, {
      onSuccess: () => {
        toast.success(`Added ${form.name} to the ${year} pool.`);
        setForm(EMPTY_FORM);
      },
      onError: (err) => toast.error(err.message)
    });
  };

  const handleDelete = (holiday) => {
    if (!window.confirm(`Delete "${holiday.name}" from the ${year} pool?`)) return;
    deleteHoliday.mutate(holiday.id, {
      onSuccess: () => toast.success('Optional holiday deleted.'),
      onError: (err) => toast.error(err.message)
    });
  };

  return (
    <div className="space-y-5">
      <section className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-900 mb-3">Add to {year} pool</h2>
        <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
          <input
            type="date"
            required
            min={`${year}-01-01`}
            max={`${year}-12-31`}
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className={`${INPUT_CLASS} md:col-span-4`}
            aria-label="Date"
          />
          <input
            type="text"
            required
            placeholder="Holiday name, e.g. Pongal"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={`${INPUT_CLASS} md:col-span-5`}
            aria-label="Holiday name"
          />
          <button
            type="submit"
            disabled={addHoliday.isPending}
            className="md:col-span-3 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#7e57c2] text-white text-sm font-medium hover:bg-[#6b4aae] disabled:opacity-50"
          >
            {addHoliday.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add holiday
          </button>
        </form>
        <p className="text-xs text-gray-400 mt-2">Weekend holidays can be added, but employees can only pick weekday holidays. Company holidays and past dates are rejected.</p>
      </section>

      <section className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">{year} calendar</h2>
          <span className="text-sm text-gray-500">{pool.length} holiday{pool.length === 1 ? '' : 's'} in pool</span>
        </div>
        {pool.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">No optional holidays in the {year} pool yet. Add one above.</p>
        ) : (
          <>
            <p className="text-xs text-gray-500 mb-3">Purple means every active employee has picked that holiday. It is then added to the company holidays.</p>
            <OptionalHolidayCalendar year={year} pool={pool} picks={fullyPicked} quota={0} />
          </>
        )}
      </section>

      {pool.length > 0 && (
        <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-200">
            <h2 className="font-semibold text-gray-900">Holidays in {year} pool</h2>
          </div>
          <ul className="divide-y divide-gray-100 grid grid-cols-1 md:grid-cols-2">
            {pool.map(holiday => (
              <li key={holiday.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-gray-900 truncate">{holiday.name}</p>
                  <p className="text-sm text-gray-500">{formatYmd(holiday.date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</p>
                  {holiday.description && <p className="text-xs text-gray-400 truncate">{holiday.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(holiday)}
                  disabled={deleteHoliday.isPending}
                  className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-50"
                  title="Delete holiday"
                  aria-label={`Delete ${holiday.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
