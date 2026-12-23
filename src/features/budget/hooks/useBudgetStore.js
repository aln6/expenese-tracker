import { useEffect, useMemo, useRef, useState } from 'react';
import { calculateMonthMetrics } from '@/features/budget/utils/budgetCalculations';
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

  const metrics = useMemo(
    () =>
      calculateMonthMetrics(
        budgetState.expenses,
        budgetState.settings,
        selectedMonthKey
      ),
    [budgetState.expenses, budgetState.settings, selectedMonthKey]
  );

  const saveExpense = (payload) => {
    setBudgetState((prev) => {
      const exists = payload.id && prev.expenses.some((e) => e.id === payload.id);
      const nextExpenses = exists
        ? prev.expenses.map((e) => (e.id === payload.id ? { ...e, ...payload } : e))
        : [
            {
              id: `exp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
              ...payload,
            },
            ...prev.expenses,
          ];
      return { ...prev, expenses: nextExpenses };
    });
    if (payload.monthKey && payload.monthKey !== selectedMonthKey) {
      setSelectedMonthKey(payload.monthKey);
    }
  };

  const deleteExpense = (id) => {
    setBudgetState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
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
    setBudgetState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const resetCurrentMonth = () => {
    setBudgetState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.monthKey !== selectedMonthKey),
    }));
  };

  return {
    settings: budgetState.settings,
    categories: budgetState.categories,
    expenses: budgetState.expenses,
    selectedMonthKey,
    savedMonthKeys,
    metrics,
    setSelectedMonthKey,
    saveExpense,
    deleteExpense,
    addCategory,
    removeCategory,
    updateSettings,
    resetCurrentMonth,
  };
}
