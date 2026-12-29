import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { calculateMonthMetrics } from '@/features/budget/utils/budgetCalculations';
import { settingsForMonth, withMonthSettings } from '@/features/budget/utils/monthlySettings';
import { loadBudgetState, saveBudgetState } from '@/utils/budget';
import { getCurrentMonthKey } from '@/utils/date';

export function useBudgetStore() {
  const initialStateRef = useRef(null);
  const [budgetState, setBudgetState] = useState(() => {
    const loaded = loadBudgetState();
    initialStateRef.current = loaded;
    return loaded;
  });
  const [selectedMonthKey, setSelectedMonthKey] = useState(() => getCurrentMonthKey());

  // Persist only after state diverges from initial load (avoids writing defaults on mount)
  useEffect(() => {
    if (budgetState === initialStateRef.current) return;
    saveBudgetState(budgetState);
  }, [budgetState]);

  const savedMonthKeys = useMemo(() => {
    const set = new Set([getCurrentMonthKey(), selectedMonthKey]);
    for (const exp of budgetState.expenses) {
      if (exp.monthKey) set.add(exp.monthKey);
    }
    return Array.from(set).sort().reverse();
  }, [budgetState.expenses, selectedMonthKey]);

  const settings = settingsForMonth(budgetState, selectedMonthKey);
  const getSettingsForMonth = useCallback(
    (monthKey) => settingsForMonth(budgetState, monthKey),
    [budgetState]
  );

  const metrics = useMemo(
    () => calculateMonthMetrics(budgetState.expenses, settings, selectedMonthKey),
    [budgetState.expenses, settings, selectedMonthKey]
  );

  const saveExpense = (payload) => {
    setBudgetState((prev) => {
      const exists = payload.id && prev.expenses.some((e) => e.id === payload.id);
      const nextExpenses = exists
        ? prev.expenses.map((e) => (e.id === payload.id ? { ...e, ...payload } : e))
        : [
            {
              ...payload,
              id: `exp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            },
            ...prev.expenses,
          ];
      return { ...prev, expenses: nextExpenses };
    });
  };

  const deleteExpense = (id) => {
    setBudgetState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  };

  // Puts deleted expenses back exactly as they were
  const restoreExpenses = (removed) => {
    setBudgetState((prev) => ({ ...prev, expenses: [...removed, ...prev.expenses] }));
  };

  const addCategory = (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setBudgetState((prev) => {
      if (prev.categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
        return prev;
      }
      return { ...prev, categories: [...prev.categories, trimmed] };
    });
  };

  const removeCategory = (name) => {
    setBudgetState((prev) => {
      if (prev.categories.length <= 1) return prev;
      return {
        ...prev,
        categories: prev.categories.filter((c) => c !== name),
      };
    });
  };

  const updateSettings = (partial) => {
    setBudgetState((prev) => withMonthSettings(prev, selectedMonthKey, partial));
  };

  const updateName = (name) => {
    setBudgetState((prev) => ({ ...prev, profile: { ...prev.profile, name } }));
  };

  // A new user's first numbers are the base for every month
  const completeOnboarding = ({ name, settings: firstSettings }) => {
    setBudgetState((prev) => ({
      ...prev,
      profile: { ...prev.profile, name },
      settings: firstSettings,
    }));
  };

  const resetCurrentMonth = () => {
    setBudgetState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.monthKey !== selectedMonthKey),
    }));
  };

  return {
    profileName: budgetState.profile.name,
    settings,
    getSettingsForMonth,
    categories: budgetState.categories,
    expenses: budgetState.expenses,
    selectedMonthKey,
    savedMonthKeys,
    metrics,
    setSelectedMonthKey,
    saveExpense,
    deleteExpense,
    restoreExpenses,
    addCategory,
    removeCategory,
    updateSettings,
    updateName,
    completeOnboarding,
    resetCurrentMonth,
  };
}
