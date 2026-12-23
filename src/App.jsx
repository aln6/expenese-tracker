import React, { useEffect, useMemo, useRef, useState } from 'react';
import AnalyticsView from './components/AnalyticsView';
import BottomNav from './components/BottomNav';
import BudgetHome from './components/BudgetHome';
import BudgetSetup from './components/BudgetSetup';
import ExpenseSheet from './components/ExpenseSheet';
import HistoryView from './components/HistoryView';
import QuickEditModal from './components/QuickEditModal';
import {
  calculateMonthMetrics,
  getCurrentMonthKey,
  loadBudgetState,
  saveBudgetState,
} from './utils/budget';

const THEME_STORAGE_KEY = 'budget_theme_v1';

export default function App() {
  const [budgetState, setBudgetState] = useState(() => loadBudgetState());
  const [selectedMonthKey, setSelectedMonthKey] = useState(() => getCurrentMonthKey());
  const [activeTab, setActiveTab] = useState('home');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [quickEditField, setQuickEditField] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [isDark, setIsDark] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const toastTimerRef = useRef(null);

  useEffect(() => {
    saveBudgetState(budgetState);
  }, [budgetState]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('');
    }, 2200);
  };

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

  const handleOpenAdd = () => {
    setEditingExpense(null);
    setSheetOpen(true);
  };

  const handleOpenEdit = (expense) => {
    setEditingExpense(expense);
    setSheetOpen(true);
  };

  const handleSaveExpense = (payload) => {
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
    setSheetOpen(false);
    setEditingExpense(null);
    showToast('Expense saved');
  };

  const handleDeleteExpense = (id) => {
    setBudgetState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
    setSheetOpen(false);
    setEditingExpense(null);
    showToast('Expense deleted');
  };

  const handleAddCategory = (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setBudgetState((prev) => {
      if (prev.categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
        return prev;
      }
      return { ...prev, categories: [...prev.categories, trimmed] };
    });
  };

  const handleRemoveCategory = (name) => {
    setBudgetState((prev) => {
      if (prev.categories.length <= 1) return prev;
      return {
        ...prev,
        categories: prev.categories.filter((c) => c !== name),
      };
    });
  };

  const handleUpdateSettings = (partial) => {
    setBudgetState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const handleQuickEditSave = (field, numericValue) => {
    handleUpdateSettings({ [field]: numericValue });
    setQuickEditField(null);
    showToast(field === 'salary' ? 'Salary updated' : 'Savings target updated');
  };

  const handleResetCurrentMonth = () => {
    setBudgetState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.monthKey !== selectedMonthKey),
    }));
    showToast('Month expenses cleared');
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-white dark:bg-[#0D0F14] relative flex flex-col pb-28 transition-colors duration-200">
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 rounded-full bg-light-primary dark:bg-white text-light-on-primary dark:text-[#111111] px-gutter-lg py-gutter-sm font-label text-label-lg shadow-[0_10px_24px_-4px_rgba(17,17,17,0.3)] flex items-center gap-gutter-xs whitespace-nowrap sheet-enter"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            check_circle
          </span>
          <span>{toastMessage}</span>
        </div>
      )}

      {activeTab === 'home' && (
        <BudgetHome
          selectedMonthKey={selectedMonthKey}
          settings={budgetState.settings}
          metrics={metrics}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          onSelectMonth={setSelectedMonthKey}
          onOpenSetup={() => setActiveTab('setup')}
          onQuickEditSalary={() => setQuickEditField('salary')}
          onQuickEditSavings={() => setQuickEditField('savingsTarget')}
          onAddExpense={handleOpenAdd}
          onSeeAllSpending={() => setActiveTab('analytics')}
          onSeeAllHistory={() => setActiveTab('history')}
          onEditExpense={handleOpenEdit}
        />
      )}

      {activeTab === 'analytics' && (
        <AnalyticsView
          selectedMonthKey={selectedMonthKey}
          metrics={metrics}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          onSelectMonth={setSelectedMonthKey}
          onOpenSetup={() => setActiveTab('setup')}
          onSeeAllHistory={() => setActiveTab('history')}
        />
      )}

      {activeTab === 'history' && (
        <HistoryView
          selectedMonthKey={selectedMonthKey}
          metrics={metrics}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          onSelectMonth={setSelectedMonthKey}
          onOpenSetup={() => setActiveTab('setup')}
          onEditExpense={handleOpenEdit}
        />
      )}

      {activeTab === 'setup' && (
        <BudgetSetup
          settings={budgetState.settings}
          categories={budgetState.categories}
          expenses={budgetState.expenses}
          selectedMonthKey={selectedMonthKey}
          savedMonthKeys={savedMonthKeys}
          onBack={() => setActiveTab('home')}
          onUpdateSettings={handleUpdateSettings}
          onAddCategory={handleAddCategory}
          onRemoveCategory={handleRemoveCategory}
          onSelectMonthAndGoHome={(mk) => {
            setSelectedMonthKey(mk);
            setActiveTab('home');
          }}
          onResetCurrentMonth={handleResetCurrentMonth}
        />
      )}

      {activeTab !== 'setup' && (
        <BottomNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onAddClick={handleOpenAdd}
        />
      )}

      <ExpenseSheet
        isOpen={sheetOpen}
        expenseToEdit={editingExpense}
        categories={budgetState.categories}
        selectedMonthKey={selectedMonthKey}
        onClose={() => {
          setSheetOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
        onDelete={handleDeleteExpense}
        onAddCategory={handleAddCategory}
      />

      <QuickEditModal
        field={quickEditField}
        value={quickEditField ? budgetState.settings[quickEditField] : 0}
        onClose={() => setQuickEditField(null)}
        onSave={handleQuickEditSave}
      />
    </div>
  );
}
