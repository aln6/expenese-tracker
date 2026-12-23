import React, { Suspense, useEffect, useRef, useState } from 'react';
import BottomNav from '@/components/layout/BottomNav';
import Toast from '@/components/ui/Toast';
import { useBudgetStore } from '@/features/budget/hooks/useBudgetStore';
import BudgetHome from '@/features/dashboard/BudgetHome';
import MascotStage from '@/features/mascot/MascotStage';
import { useSarcasmMode } from '@/features/mascot/useSarcasmMode';
import SplashScreen from '@/features/splash/components/SplashScreen';
import { shouldPlaySplash } from '@/features/splash/utils/splashFrequency';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';

const AnalyticsView = React.lazy(() => import('@/features/analytics/AnalyticsView'));
const HistoryView = React.lazy(() => import('@/features/history/HistoryView'));
const BudgetSetup = React.lazy(() => import('@/features/settings/BudgetSetup'));
const ExpenseSheet = React.lazy(() => import('@/features/expenses/ExpenseSheet'));
const QuickEditModal = React.lazy(() => import('@/features/budget/QuickEditModal'));

export default function App() {
  const {
    settings,
    categories,
    expenses,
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
  } = useBudgetStore();

  const { isDark, toggleTheme } = useTheme();
  const { toastMessage, showToast } = useToast();
  const { sarcasmEnabled } = useSarcasmMode();

  const [activeTab, setActiveTab] = useState('home');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [quickEditField, setQuickEditField] = useState(null);
  const [mascotEvent, setMascotEvent] = useState(null);
  const [splashActive, setSplashActive] = useState(() => shouldPlaySplash());
  const mascotAnchorRef = useRef(null);

  // Preload ExpenseSheet during idle after dashboard mounts so + Add stays instant
  useEffect(() => {
    let idleId;
    let timer;
    const warm = () => {
      import('@/features/expenses/ExpenseSheet').catch(() => {});
    };
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(warm);
    } else {
      timer = setTimeout(warm, 800);
    }
    return () => {
      if (idleId && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (timer) clearTimeout(timer);
    };
  }, []);

  const emitMascotEvent = (type, expense = null) => {
    setMascotEvent((prev) => ({
      type,
      expense,
      seq: (prev?.seq || 0) + 1,
    }));
  };

  const handleOpenAdd = () => {
    setEditingExpense(null);
    setSheetOpen(true);
  };

  const handleOpenEdit = (expense) => {
    setEditingExpense(expense);
    setSheetOpen(true);
  };

  const handleSaveExpense = (payload) => {
    const isEdit = Boolean(payload.id && expenses.some((e) => e.id === payload.id));
    saveExpense(payload);
    setSheetOpen(false);
    setEditingExpense(null);
    emitMascotEvent(isEdit ? 'expense_edited' : 'expense_added', payload);
    showToast('Expense saved');
  };

  const handleDeleteExpense = (id) => {
    const deleted = expenses.find((e) => e.id === id) || null;
    deleteExpense(id);
    setSheetOpen(false);
    setEditingExpense(null);
    emitMascotEvent('expense_deleted', deleted);
    showToast('Expense deleted');
  };

  const handleQuickEditSave = (field, numericValue) => {
    updateSettings({ [field]: numericValue });
    setQuickEditField(null);
    emitMascotEvent(field === 'salary' ? 'salary_updated' : 'savings_updated');
    showToast(field === 'salary' ? 'Salary updated' : 'Savings target updated');
  };

  const handleResetCurrentMonth = () => {
    resetCurrentMonth();
    emitMascotEvent('month_reset');
    showToast('Month expenses cleared');
  };

  const handleSelectMonth = (mk) => {
    setSelectedMonthKey(mk);
    emitMascotEvent('month_changed');
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-white dark:bg-[#0D0F14] relative flex flex-col pb-28 transition-colors duration-200">
      {splashActive && (
        <SplashScreen onComplete={() => setSplashActive(false)} />
      )}
      <Toast message={toastMessage} />

      {activeTab === 'home' && (
        <BudgetHome
          selectedMonthKey={selectedMonthKey}
          settings={settings}
          metrics={metrics}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onSelectMonth={handleSelectMonth}
          onOpenSetup={() => setActiveTab('setup')}
          onQuickEditSalary={() => setQuickEditField('salary')}
          onQuickEditSavings={() => setQuickEditField('savingsTarget')}
          onAddExpense={handleOpenAdd}
          onSeeAllHistory={() => setActiveTab('history')}
          onEditExpense={handleOpenEdit}
        />
      )}

      {activeTab === 'analytics' && (
        <Suspense fallback={null}>
          <AnalyticsView
            selectedMonthKey={selectedMonthKey}
            metrics={metrics}
            isDark={isDark}
            onToggleTheme={toggleTheme}
            onSelectMonth={setSelectedMonthKey}
            onOpenSetup={() => setActiveTab('setup')}
            onSeeAllHistory={() => setActiveTab('history')}
          />
        </Suspense>
      )}

      {activeTab === 'history' && (
        <Suspense fallback={null}>
          <HistoryView
            selectedMonthKey={selectedMonthKey}
            metrics={metrics}
            isDark={isDark}
            onToggleTheme={toggleTheme}
            onSelectMonth={setSelectedMonthKey}
            onOpenSetup={() => setActiveTab('setup')}
            onEditExpense={handleOpenEdit}
          />
        </Suspense>
      )}

      {activeTab === 'setup' && (
        <Suspense fallback={null}>
          <BudgetSetup
            settings={settings}
            categories={categories}
            expenses={expenses}
            selectedMonthKey={selectedMonthKey}
            savedMonthKeys={savedMonthKeys}
            onBack={() => setActiveTab('home')}
            onUpdateSettings={updateSettings}
            onAddCategory={addCategory}
            onRemoveCategory={removeCategory}
            onSelectMonthAndGoHome={(mk) => {
              handleSelectMonth(mk);
              setActiveTab('home');
            }}
            onResetCurrentMonth={handleResetCurrentMonth}
          />
        </Suspense>
      )}

      {activeTab !== 'setup' && (
        <BottomNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onAddClick={handleOpenAdd}
          mascotSlot={
            activeTab === 'home' ? (
              <MascotStage
                settings={settings}
                budgetMetrics={metrics}
                selectedMonthKey={selectedMonthKey}
                sarcasmEnabled={sarcasmEnabled}
                mascotEvent={mascotEvent}
                isSuppressed={sheetOpen || quickEditField !== null}
                splashActive={splashActive}
                mascotAnchorRef={mascotAnchorRef}
              />
            ) : null
          }
        />
      )}

      {sheetOpen && (
        <Suspense fallback={null}>
          <ExpenseSheet
            isOpen={sheetOpen}
            expenseToEdit={editingExpense}
            categories={categories}
            expenses={expenses}
            settings={settings}
            sarcasmEnabled={sarcasmEnabled}
            selectedMonthKey={selectedMonthKey}
            onClose={() => {
              setSheetOpen(false);
              setEditingExpense(null);
            }}
            onSave={handleSaveExpense}
            onDelete={handleDeleteExpense}
            onAddCategory={addCategory}
          />
        </Suspense>
      )}

      {quickEditField !== null && (
        <Suspense fallback={null}>
          <QuickEditModal
            field={quickEditField}
            value={quickEditField ? settings[quickEditField] : 0}
            onClose={() => setQuickEditField(null)}
            onSave={handleQuickEditSave}
          />
        </Suspense>
      )}
    </div>
  );
}
