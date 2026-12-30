import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { API_BASE_URL } from '../utils/config';

const authHeaders = (extra = {}) => ({
  Authorization: `Bearer ${localStorage.getItem('token')}`,
  ...extra
});

/** Reads the JSON body; on a non-2xx response throws the server's error message. */
const parseOrThrow = async (res, fallback) => {
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error || fallback);
  return body;
};

/** Employee view: pool for the year, own selection, window status. */
export const useOptionalHolidays = (year) => {
  return useQuery({
    queryKey: ['optional_holidays', year],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/api/optional-holidays?year=${year}`, {
        headers: authHeaders()
      });
      return parseOrThrow(res, 'Failed to fetch optional holidays');
    },
    enabled: Boolean(year)
  });
};

/** Employee: replace own selection for the year. Body is exactly the quota of pool ids. */
export const useSaveOptionalSelection = (year) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (poolIds) => {
      const res = await fetch(`${API_BASE_URL}/api/optional-holidays/selections`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ year, pool_ids: poolIds })
      });
      return parseOrThrow(res, 'Could not save your selection');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['optional_holidays', year] });
      queryClient.invalidateQueries({ queryKey: ['optional_holiday_selections', year] });
    }
  });
};

/** Admin/HR: pool holidays plus every employee's selection for the year. */
export const useOptionalHolidaySelections = (year) => {
  return useQuery({
    queryKey: ['optional_holiday_selections', year],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/api/optional-holidays/admin/selections?year=${year}`, {
        headers: authHeaders()
      });
      return parseOrThrow(res, 'Failed to fetch selections');
    },
    enabled: Boolean(year)
  });
};

/** Admin/HR: add a holiday to the pool. Body: { date: 'YYYY-MM-DD', name, description }. */
export const useAddOptionalHoliday = (year) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (holiday) => {
      const res = await fetch(`${API_BASE_URL}/api/optional-holidays`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(holiday)
      });
      return parseOrThrow(res, 'Could not add optional holiday');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['optional_holidays', year] });
      queryClient.invalidateQueries({ queryKey: ['optional_holiday_selections', year] });
    }
  });
};

/** Admin/HR: remove a pool holiday. The server refuses if anyone has selected it. */
export const useDeleteOptionalHoliday = (year) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const res = await fetch(`${API_BASE_URL}/api/optional-holidays/${id}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      return parseOrThrow(res, 'Could not delete optional holiday');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['optional_holidays', year] });
      queryClient.invalidateQueries({ queryKey: ['optional_holiday_selections', year] });
    }
  });
};


/** Admin/HR: set an employee's full list of optional holidays for the year (e.g. they forgot to pick). */
export const useAdminSetEmployeeSelections = (year) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ employeeId, poolIds }) => {
      const res = await fetch(`${API_BASE_URL}/api/optional-holidays/admin/selections`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ year, employee_id: employeeId, pool_ids: poolIds })
      });
      return parseOrThrow(res, "Could not update the employee's selection");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['optional_holidays', year] });
      queryClient.invalidateQueries({ queryKey: ['optional_holiday_selections', year] });
    }
  });
};
