import React, { Suspense, useRef, useState } from 'react';
import BottomNav from '@/components/layout/BottomNav';
import Toast from '@/components/ui/Toast';
import AnalyticsView from '@/features/analytics/AnalyticsView';
import QuickEditModal from '@/features/budget/QuickEditModal';
import { useBudgetStore } from '@/features/budget/hooks/useBudgetStore';
import BudgetHome from '@/features/dashboard/BudgetHome';
import ExpenseSheet from '@/features/expenses/ExpenseSheet';
import HistoryView from '@/features/history/HistoryView';
import MascotStage from '@/features/mascot/MascotStage';
import { useSarcasmMode } from '@/features/mascot/useSarcasmMode';
import BudgetSetup from '@/features/settings/BudgetSetup';
import { shouldPlayDailySplash } from '@/features/splash/utils/splashFrequency';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';

const SplashScreen = React.lazy(() => import('@/features/splash/components/SplashScreen'));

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
  const [splashActive, setSplashActive] = useState(() => shouldPlayDailySplash());
  const mascotAnchorRef = useRef(null);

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
        <Suspense fallback={null}>
          <SplashScreen onComplete={() => setSplashActive(false)} />
        </Suspense>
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
        <AnalyticsView
          selectedMonthKey={selectedMonthKey}
          metrics={metrics}
          isDark={isDark}
          onToggleTheme={toggleTheme}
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
          onToggleTheme={toggleTheme}
          onSelectMonth={setSelectedMonthKey}
          onOpenSetup={() => setActiveTab('setup')}
          onEditExpense={handleOpenEdit}
        />
      )}

      {activeTab === 'setup' && (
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

      <ExpenseSheet
        isOpen={sheetOpen}
        expenseToEdit={editingExpense}
        categories={categories}
        selectedMonthKey={selectedMonthKey}
        onClose={() => {
          setSheetOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
        onDelete={handleDeleteExpense}
        onAddCategory={addCategory}
      />

      <QuickEditModal
        field={quickEditField}
        value={quickEditField ? settings[quickEditField] : 0}
        onClose={() => setQuickEditField(null)}
        onSave={handleQuickEditSave}
      />
    </div>
  );
}
