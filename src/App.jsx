import React, { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import BottomNav from '@/components/layout/BottomNav';
import Toast from '@/components/ui/Toast';
import { useBudgetStore } from '@/features/budget/hooks/useBudgetStore';
import BudgetHome from '@/features/dashboard/BudgetHome';
import MascotStage from '@/features/mascot/MascotStage';
import { useSarcasmMode } from '@/features/mascot/useSarcasmMode';
import SplashScreen from '@/features/splash/components/SplashScreen';
import { shouldPlaySplash } from '@/features/splash/utils/splashFrequency';
import { useBackLayer } from '@/hooks/useBackLayer';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import { eraseAllData } from '@/utils/budget';
import { formatMonthLabel, getCurrentMonthKey } from '@/utils/date';

const AnalyticsView = React.lazy(() => import('@/features/analytics/AnalyticsView'));
const HistoryView = React.lazy(() => import('@/features/history/HistoryView'));
const ProfileView = React.lazy(() => import('@/features/settings/ProfileView'));
const OnboardingView = React.lazy(() => import('@/features/onboarding/OnboardingView'));
const ExpenseSheet = React.lazy(() => import('@/features/expenses/ExpenseSheet'));
const QuickEditModal = React.lazy(() => import('@/features/budget/QuickEditModal'));

export default function App() {
  const {
    profileName,
    settings,
    getSettingsForMonth,
    categories,
    expenses,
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
  } = useBudgetStore();

  const { isDark, toggleTheme } = useTheme();
  const { toast, showToast, dismissToast } = useToast();
  const { sarcasmEnabled } = useSarcasmMode();

  const [activeTab, setActiveTab] = useState('home');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [quickEditField, setQuickEditField] = useState(null);
  const [historyCategory, setHistoryCategory] = useState('All');
  const [mascotEvent, setMascotEvent] = useState(null);
  const [splashActive, setSplashActive] = useState(() => shouldPlaySplash());
  const mascotAnchorRef = useRef(null);
  // 'questions' -> 'profile' -> 'done'. Anyone without a saved name starts with the questions
  const [onboarding, setOnboarding] = useState(() => (profileName ? 'done' : 'questions'));

  // Every page opens at its top, not wherever the last one was scrolled to
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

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

  // The phone's back button goes from any page to Home before it leaves the app
  const goHome = () => {
    setOnboarding((prev) => (prev === 'profile' ? 'done' : prev));
    setActiveTab('home');
  };
  useBackLayer(onboarding !== 'questions' && activeTab !== 'home', goHome);

  const openHistory = (category = 'All') => {
    setHistoryCategory(category);
    setActiveTab('history');
  };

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
    if (payload.monthKey !== selectedMonthKey) {
      // Stay on this month, but say where it went
      showToast(`Saved in ${formatMonthLabel(payload.monthKey)}`, {
        label: 'View',
        onClick: () => handleSelectMonth(payload.monthKey),
      });
      return;
    }
    emitMascotEvent(isEdit ? 'expense_edited' : 'expense_added', payload);
    showToast(isEdit ? 'Expense updated' : 'Expense saved');
  };

  const handleDeleteExpense = (id) => {
    const deleted = expenses.find((e) => e.id === id) || null;
    deleteExpense(id);
    setSheetOpen(false);
    setEditingExpense(null);
    emitMascotEvent('expense_deleted', deleted);
    if (deleted) {
      showToast('Expense deleted', { label: 'Undo', onClick: () => restoreExpenses([deleted]) });
    }
  };

  const handleQuickEditSave = (field, value) => {
    setQuickEditField(null);
    if (field === 'name') {
      updateName(value);
      showToast('Name updated');
      return;
    }
    updateSettings({ [field]: value });
    emitMascotEvent(field === 'salary' ? 'salary_updated' : 'savings_updated');
    showToast(field === 'salary' ? 'Salary updated' : 'Savings target updated');
  };

  const handleResetCurrentMonth = () => {
    const removed = metrics.monthExpenses;
    resetCurrentMonth();
    emitMascotEvent('month_reset');
    showToast('Month cleared', { label: 'Undo', onClick: () => restoreExpenses(removed) });
  };

  const handleOnboardingAnswers = (answers) => {
    if (settings.salary > 0 || expenses.length > 0) {
      // They already know the app, so go straight to Home. Changed numbers count from this month on
      updateName(answers.name);
      updateSettings(answers.settings);
      setOnboarding('done');
      return;
    }
    completeOnboarding(answers);
    setOnboarding('profile');
    setActiveTab('setup');
  };

  // The data stays: without a name, the app asks who is using it again
  const handleLogout = () => {
    updateName('');
    setSelectedMonthKey(getCurrentMonthKey());
    setActiveTab('home');
    setOnboarding('questions');
  };

  const handleEraseAll = () => {
    eraseAllData();
    window.location.reload();
  };

  const handleSelectMonth = (mk) => {
    setSelectedMonthKey(mk);
    emitMascotEvent('month_changed');
  };

  if (onboarding === 'questions') {
    return (
      <>
        {splashActive && <SplashScreen onComplete={() => setSplashActive(false)} />}
        <Suspense fallback={<div className="crimson-gradient fixed inset-0" />}>
          <OnboardingView
            savedSettings={settings.salary > 0 || expenses.length > 0 ? settings : null}
            isRevealed={!splashActive}
            onComplete={handleOnboardingAnswers}
          />
        </Suspense>
      </>
    );
  }

  return (
    <div className="max-w-md mx-auto min-h-screen bg-white dark:bg-[#0D0F14] relative flex flex-col pb-28 transition-colors duration-200">
      {splashActive && (
        <SplashScreen onComplete={() => setSplashActive(false)} />
      )}
      <Toast toast={toast} onDismiss={dismissToast} />

      {activeTab === 'home' && (
        <BudgetHome
          selectedMonthKey={selectedMonthKey}
          settings={settings}
          metrics={metrics}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onSelectMonth={handleSelectMonth}
          onOpenSetup={() => setActiveTab('setup')}
          profileName={profileName}
          onQuickEditSalary={() => setQuickEditField('salary')}
          onQuickEditSavings={() => setQuickEditField('savingsTarget')}
          onAddExpense={handleOpenAdd}
          onSeeAllHistory={() => openHistory()}
          onCallMascot={() => emitMascotEvent('called')}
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
            profileName={profileName}
            onSeeAllHistory={() => openHistory()}
            onOpenCategory={openHistory}
          />
        </Suspense>
      )}

      {activeTab === 'history' && (
        <Suspense fallback={null}>
          <HistoryView
            initialCategory={historyCategory}
            selectedMonthKey={selectedMonthKey}
            metrics={metrics}
            isDark={isDark}
            onToggleTheme={toggleTheme}
            onSelectMonth={setSelectedMonthKey}
            onOpenSetup={() => setActiveTab('setup')}
            profileName={profileName}
            onEditExpense={handleOpenEdit}
          />
        </Suspense>
      )}

      {activeTab === 'setup' && (
        <Suspense fallback={null}>
          <ProfileView
            profileName={profileName}
            isWelcome={onboarding === 'profile'}
            onEdit={setQuickEditField}
            settings={settings}
            categories={categories}
            expenses={expenses}
            selectedMonthKey={selectedMonthKey}
            savedMonthKeys={savedMonthKeys}
            onBack={goHome}
            onAddCategory={addCategory}
            onRemoveCategory={removeCategory}
            onSelectMonthAndGoHome={(mk) => {
              handleSelectMonth(mk);
              setOnboarding('done');
              setActiveTab('home');
            }}
            onResetCurrentMonth={handleResetCurrentMonth}
            onLogout={handleLogout}
            onEraseAll={handleEraseAll}
          />
        </Suspense>
      )}

      {activeTab !== 'setup' && (
        <BottomNav
          activeTab={activeTab}
          onSelectTab={(tab) => (tab === 'history' ? openHistory() : setActiveTab(tab))}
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
            getSettingsForMonth={getSettingsForMonth}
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
            settings={settings}
            value={quickEditField === 'name' ? profileName : settings[quickEditField]}
            monthKey={selectedMonthKey}
            onClose={() => setQuickEditField(null)}
            onSave={handleQuickEditSave}
          />
        </Suspense>
      )}
    </div>
  );
}
