import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../utils/config';

// Hardcoded Leave Types since we removed the table
export const useLeaveTypes = () => {
    console.log("[Frontend Component] Rendering useLeaveTypes in useLeaves.js");
  return useQuery({
    queryKey: ['leave_types'],
    queryFn: async () => {
      return [
        { id: 'Sick Leave', name: 'Sick Leave', color_code: 'red' },
        { id: 'Casual Leave', name: 'Casual Leave', color_code: 'blue' },
        { id: 'Earned Leave', name: 'Earned Leave', color_code: 'green' }
      ];
    }
  });
};

export const useMyBalances = () => {
    console.log("[Frontend Component] Rendering useMyBalances in useLeaves.js");
  const { user } = useAuth();
  return useQuery({
    queryKey: ['leave_balances', user?.id],
    queryFn: async () => {
      if (!user) return { available_leaves: 0, comp_off_leaves: 0, monthly_leave_balance: 0, profile: null };
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to fetch balance");
      const data = await res.json();
      return {
        available_leaves: data.user?.available_leaves || 0,
        comp_off_leaves: data.user?.comp_off_leaves || 0,
        monthly_leave_balance: data.user?.monthly_leave_balance || 0,
        profile: data.user ?? null
      };
    },
    enabled: !!user,
    refetchInterval: 5000,
    refetchOnWindowFocus: true
  });
};

// Hooks for Leave Requests
export const useMyRequests = () => {
    console.log("[Frontend Component] Rendering useMyRequests in useLeaves.js");
  const { user } = useAuth();
  return useQuery({
    queryKey: ['leave_requests', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/leaves/my-leaves`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to fetch leaves");
      const data = await res.json();
      // Map to frontend structure
      return data.map(req => ({
        ...req,
        leave_types: { name: req.leave_type }
      }));
    },
    enabled: !!user,
    refetchInterval: 5000,
    refetchOnWindowFocus: true
  });
};

export const useCreateRequest = () => {
    console.log("[Frontend Component] Rendering useCreateRequest in useLeaves.js");
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (requestData) => {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/leaves/apply`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...requestData,
          employee_id: user.id,
          leave_type: requestData.leave_type_id || 'Casual Leave'
        })
      });
      if (!res.ok) throw new Error("Failed to apply leave");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave_requests', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['admin_all_requests'] });
      queryClient.invalidateQueries({ queryKey: ['leave_balances', user?.id] });
    }
  });
};

export const useWithdrawRequest = () => {
    console.log("[Frontend Component] Rendering useWithdrawRequest in useLeaves.js");
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ requestId, datesToWithdraw }) => {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/leaves/withdraw/${requestId}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ datesToWithdraw })
      });
      if (!res.ok) throw new Error("Failed to withdraw");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leave_requests', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['admin_all_requests'] });
      queryClient.invalidateQueries({ queryKey: ['leave_balances', user?.id] });
    }
  });
};

// ==========================================
// ADMIN HOOKS
// ==========================================

export const useAllRequests = () => {
    console.log("[Frontend Component] Rendering useAllRequests in useLeaves.js");
  const { role } = useAuth();
  return useQuery({
    queryKey: ['admin_all_requests'],
    queryFn: async () => {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/leaves/all`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to fetch all leaves");
      const data = await res.json();
      return data.map(req => ({
        ...req,
        profiles: req.employee || { full_name: 'Unknown', email: 'N/A' },
        leave_types: { name: req.leave_type }
      }));
    },
    enabled: role === 'admin' || role?.toLowerCase() === 'hr',
    refetchInterval: 5000,
    refetchOnWindowFocus: true
  });
};

export const useUpdateRequestStatus = () => {
    console.log("[Frontend Component] Rendering useUpdateRequestStatus in useLeaves.js");
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ requestId, newStatus, adminNote }) => {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/leaves/status/${requestId}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ status: newStatus, adminNote })
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to update status");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_all_requests'] });
      queryClient.invalidateQueries({ queryKey: ['leave_balances'] });
      queryClient.invalidateQueries({ queryKey: ['my_leaves'] });
      queryClient.invalidateQueries({ queryKey: ['leave_requests'] });
    }
  });
};

// Admin Verification
export const usePendingVerifications = () => {
    console.log("[Frontend Component] Rendering usePendingVerifications in useLeaves.js");
  const { role } = useAuth();
  return useQuery({
    queryKey: ['admin_pending_verifications'],
    queryFn: async () => {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/admin/pending`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to fetch pending verifications");
      return res.json();
    },
    enabled: role === 'admin' || role?.toLowerCase() === 'hr'
  });
};

export const useVerifiedEmployees = () => {
    console.log("[Frontend Component] Rendering useVerifiedEmployees in useLeaves.js");
  const { role } = useAuth();
  return useQuery({
    queryKey: ['admin_verified_employees'],
    queryFn: async () => {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/admin/verified`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to fetch verified employees");
      return res.json();
    },
    enabled: role === 'admin' || role?.toLowerCase() === 'hr'
  });
};

export const useManagers = () => {
    console.log("[Frontend Component] Rendering useManagers in useLeaves.js");
  const { role } = useAuth();
  return useQuery({
    queryKey: ['admin_managers'],
    queryFn: async () => {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/admin/managers`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to fetch managers");
      return res.json();
    },
    enabled: role === 'admin' || role?.toLowerCase() === 'hr'
  });
};

export const useUpdateVerification = () => {
    console.log("[Frontend Component] Rendering useUpdateVerification in useLeaves.js");
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, status }) => {
      const token = localStorage.getItem('token');
      const backendStatus = status === 'verified' ? 'approved' : 'rejected';
      const res = await fetch(`${API_BASE_URL}/api/admin/verification/${userId}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ status: backendStatus })
      });
      if (!res.ok) throw new Error("Failed to update verification");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_pending_verifications'] });
      queryClient.invalidateQueries({ queryKey: ['admin_verified_employees'] });
    }
  });
};

export const useAdminCreateRequestOnBehalf = () => {
    console.log("[Frontend Component] Rendering useAdminCreateRequestOnBehalf in useLeaves.js");
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (requestData) => {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/leaves/admin/apply-on-behalf`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ...requestData, leave_type: requestData.leave_type_id || "Casual Leave" })
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to apply leave on behalf");
      }
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries(['admin-leaves']);
      queryClient.invalidateQueries(['employeeDetails', variables.employee_id]);
    }
  });
};

export const useAdjustLeave = () => {
    console.log("[Frontend Component] Rendering useAdjustLeave in useLeaves.js");
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ leaveId }) => {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/leaves/adjust-unpaid`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ leaveId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to adjust leave');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my_leaves'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    }
  });
};
