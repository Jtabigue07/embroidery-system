import { isAxiosError } from 'axios';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { getAllDesigns, type Design } from '../services/designService';
import { getUsers, type ManagedUser } from '../services/userService';

type DashboardData = {
  totalDesigns: number;
  totalUsers: number;
  designs: Design[];
  users: ManagedUser[];
  recentDesigns: Design[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

const getDashboardErrorMessage = (error: unknown) => {
  if (isAxiosError<{ message?: string }>(error)) {
    if (error.response?.status === 401) {
      return 'Your session has expired. Please sign in again.';
    }
    if (error.response?.status === 403) {
      return 'You do not have permission to view dashboard data.';
    }
    return (
      error.response?.data?.message ||
      'Unable to load dashboard data. Please try again.'
    );
  }

  return 'Unable to load dashboard data. Please try again.';
};

export function useDashboardData(): DashboardData {
  const [totalDesigns, setTotalDesigns] = useState(0);
  const [totalUsers, setTotalUsers] = useState(0);
  const [designs, setDesigns] = useState<Design[]>([]);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [recentDesigns, setRecentDesigns] = useState<Design[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const loadDashboardData = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError(null);

    try {
      const [designs, users, sortedDesigns] = await Promise.all([
        getAllDesigns(),
        getUsers(),
        getAllDesigns({ sort: 'desc' }),
      ]);

      if (requestId.current !== currentRequestId) return;

      setTotalDesigns(designs.length);
      setTotalUsers(users.length);
      setDesigns(designs);
      setUsers(users);
      setRecentDesigns(sortedDesigns.slice(0, 3));
    } catch (requestError) {
      if (requestId.current === currentRequestId) {
        setError(getDashboardErrorMessage(requestError));
      }
    } finally {
      if (requestId.current === currentRequestId) {
        setLoading(false);
      }
    }
  }, []);

  const refetch = useCallback(async () => {
    await loadDashboardData();
  }, [loadDashboardData]);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      void Promise.resolve().then(() => {
        if (isActive) {
          void loadDashboardData();
        }
      });

      return () => {
        isActive = false;
        requestId.current += 1;
      };
    }, [loadDashboardData])
  );

  return {
    totalDesigns,
    totalUsers,
    designs,
    users,
    recentDesigns,
    loading,
    error,
    refetch,
  };
}
