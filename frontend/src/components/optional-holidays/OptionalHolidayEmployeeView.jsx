import { useMemo, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { useOptionalHolidaySelections, useAdminSetEmployeeSelections } from '../../hooks/useOptionalHolidays';
import OptionalHolidayCalendar from './OptionalHolidayCalendar';
import { buildSelectionRows, rowsToCsv, formatYmd } from '../../utils/optionalHolidayUtils';

/**
 * Admin/HR: choose an employee from a dropdown to see their full-year calendar of optional holidays.
 * Nothing is selected until the user picks an employee.
 */
export default function OptionalHolidayEmployeeView({ year }) {
  const { data, isLoading, error } = useOptionalHolidaySelections(year);
  const [selectedId, setSelectedId] = useState('');
  const setSelections = useAdminSetEmployeeSelections(year);

  const employees = useMemo(
    () => [...(data?.employees ?? [])].sort((a, b) => a.full_name.localeCompare(b.full_name)),
    [data]
  );
  const pool = useMemo(() => data?.pool ?? [], [data]);
  const quota = data?.quota ?? 8;

  const current = employees.find(e => e.id === Number(selectedId)) ?? null;
  const pickedCount = employees.filter(e => e.selected_count > 0).length;
  const pickedHolidays = current ? pool.filter(p => current.selected_pool_ids.includes(p.id)) : [];

  const handleAssign = (poolId) => {
    const picks = current.selected_pool_ids;
    const next = picks.includes(poolId) ? picks.filter(id => id !== poolId) : [...picks, poolId];
    setSelections.mutate({ employeeId: current.id, poolIds: next });
  };

  const handleExport = () => {
    const csv = rowsToCsv(buildSelectionRows(employees, pool));
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `optional-holidays-${year}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>;
  }
  if (error) {
    return <div className="p-4 rounded-lg bg-red-50 text-red-800 border border-red-200 text-sm">{error.message}</div>;
  }
  if (pool.length === 0) {
    return (
      <p className="p-6 text-center text-sm text-gray-500 bg-white rounded-xl border border-gray-200">
        The pool for {year} is empty. Add optional holidays first.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-gray-600">
          <span className="font-medium text-gray-900">{pickedCount}</span> of {employees.length} employees have picked at least one holiday.
        </p>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 text-sm text-gray-700 hover:bg-gray-50 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      <div className="max-w-xl">
        <label htmlFor="employee-select" className="block text-xs font-medium text-gray-500 mb-1">Select Employee</label>
        <select
          id="employee-select"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-[#7e57c2] outline-none"
        >
          <option value="">-- Choose Employee --</option>
          {employees.map(e => (
            <option key={e.id} value={e.id}>
              {e.full_name}{e.email ? ` (${e.email})` : ''}
            </option>
          ))}
        </select>
      </div>

      {!current && (
        <p className="p-6 text-center text-sm text-gray-500 bg-white rounded-xl border border-gray-200">
          Choose an employee to see their calendar.
        </p>
      )}

      {current && (
        <>
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-semibold text-gray-900">{current.full_name}</h2>
                <p className="text-xs text-gray-500">
                  {[current.email, current.employee_code, current.department, current.designation].filter(Boolean).join(' · ')}
                </p>
              </div>
              <span className="text-sm text-gray-600">Picked <span className="font-medium text-gray-900">{current.selected_count}</span> of {quota}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {pickedHolidays.length === 0 && <span className="text-sm text-gray-500">No holidays picked yet.</span>}
              {pickedHolidays.map(h => (
                <span key={h.id} className="px-2.5 py-1 rounded-full bg-[#7e57c2]/10 text-[#7e57c2] text-xs font-medium">
                  {h.name} · {formatYmd(h.date, { month: 'short', day: 'numeric' })}
                </span>
              ))}
            </div>
          </div>

          <p className="text-xs text-gray-500">Click a holiday to assign or remove it for this employee. Assigned holidays count as paid, and the limit is 8.</p>
          {setSelections.error && <div className="p-3 rounded-lg bg-red-50 text-red-800 border border-red-200 text-sm">{setSelections.error.message}</div>}
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <OptionalHolidayCalendar
              year={year}
              pool={pool}
              picks={current.selected_pool_ids}
              quota={quota}
              onToggle={setSelections.isPending ? undefined : handleAssign}
              allowPast
            />
          </div>
        </>
      )}
    </div>
  );
}
