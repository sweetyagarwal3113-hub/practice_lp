import { useState } from 'react';
import OptionalHolidayPoolManager from '../components/optional-holidays/OptionalHolidayPoolManager';
import OptionalHolidayEmployeeView from '../components/optional-holidays/OptionalHolidayEmployeeView';

const TABS = [
  { id: 'pool', label: 'Pool' },
  { id: 'selections', label: 'Employee selections' }
];

export default function AdminOptionalHolidays() {
  const now = new Date();
  const [year, setYear] = useState(now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear());
  const [tab, setTab] = useState('pool');

  return (
    <div className="max-w-7xl mx-auto w-full flex flex-col space-y-6 font-sans pb-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Optional Holidays</h1>
          <p className="text-sm text-gray-500 mt-1">Manage the pool employees choose from, and see who has picked what.</p>
        </div>
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-[#7e57c2] outline-none"
          aria-label="Year"
        >
          <option value={now.getFullYear()}>{now.getFullYear()}</option>
          <option value={now.getFullYear() + 1}>{now.getFullYear() + 1}</option>
        </select>
      </div>

      <div role="tablist" className="flex gap-1 border-b border-gray-200">
        {TABS.map(t => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-medium -mb-px border-b-2 transition-colors ${
              tab === t.id ? 'border-[#7e57c2] text-[#7e57c2]' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* key={year} resets unsaved form edits when the year changes */}
      {tab === 'pool'
        ? <OptionalHolidayPoolManager key={year} year={year} />
        : <OptionalHolidayEmployeeView key={year} year={year} />}
    </div>
  );
}
