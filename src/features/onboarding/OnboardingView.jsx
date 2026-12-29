import React, { useEffect, useState } from 'react';
import BottomSheet from '@/components/ui/BottomSheet';
import { loadMascot } from '@/features/mascot/loadMascot';
import { SAVINGS_TOO_HIGH } from '@/features/onboarding/amounts';
import ChatStep from '@/features/onboarding/components/ChatStep';
import QuickSetup from '@/features/onboarding/components/QuickSetup';
import SavingsStep from '@/features/onboarding/components/SavingsStep';
import { STEPS } from '@/features/onboarding/onboardingSteps';
import BackupPanel from '@/features/settings/components/BackupPanel';
import { useBackLayer } from '@/hooks/useBackLayer';
import { useVisualViewport } from '@/hooks/useVisualViewport';

const SUGGESTED_SAVINGS = 0.2;

/** `savedSettings` is set for people who used the app before names existed: they get one short page. */
export default function OnboardingView({ savedSettings = null, isRevealed = true, onComplete }) {
  const [index, setIndex] = useState(0);
  const [name, setName] = useState('');
  const [salary, setSalary] = useState('');
  const [savings, setSavings] = useState('');
  const [error, setError] = useState('');
  const [hasArrived, setHasArrived] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const viewport = useVisualViewport();

  useEffect(() => {
    loadMascot().catch(() => {}); // starts behind the splash
  }, []);

  const step = STEPS[index];

  const goTo = (nextIndex) => {
    setError('');
    setIndex(nextIndex);
  };

  const edit = (setter) => (value) => {
    setter(value);
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (step === 'name') {
      if (!name.trim()) setError('Please enter your name.');
      else goTo(index + 1);
    } else if (step === 'salary') {
      if (Number(salary) <= 0) {
        setError('Please enter your monthly salary.');
        return;
      }
      // Start from a suggestion they can see and change, so tapping Next never saves ₹0 by accident
      if (savings === '') setSavings(String(Math.round(Number(salary) * SUGGESTED_SAVINGS)));
      goTo(index + 1);
    } else if (Number(savings) > Number(salary)) {
      setError(SAVINGS_TOO_HIGH);
    } else {
      onComplete({
        name: name.trim(),
        settings: { salary: Number(salary), savingsTarget: Number(savings) },
      });
    }
  };

  const onBack = index > 0 ? () => goTo(index - 1) : null;
  useBackLayer(index > 0, () => goTo(index - 1));

  let page;
  if (savedSettings) {
    page = <QuickSetup settings={savedSettings} isRevealed={isRevealed} onComplete={onComplete} />;
  } else if (step === 'savings') {
    page = (
      <SavingsStep
        index={index}
        salary={Number(salary)}
        savings={savings}
        error={error}
        onChange={edit(setSavings)}
        onBack={onBack}
        onSubmit={handleSubmit}
      />
    );
  } else {
    page = (
      <ChatStep
        step={step}
        index={index}
        name={name}
        salary={salary}
        error={error}
        viewportHeight={viewport.height}
        isRevealed={isRevealed}
        hasArrived={hasArrived}
        onArrived={() => setHasArrived(true)}
        onChangeName={edit(setName)}
        onChangeSalary={edit(setSalary)}
        onBack={onBack}
        onSubmit={handleSubmit}
        onRestore={index === 0 ? () => setRestoreOpen(true) : null}
      />
    );
  }

  return (
    <>
      <div
        className="fixed inset-x-0 z-10 overflow-hidden"
        style={{ top: `${viewport.offsetTop}px`, height: `${viewport.height}px` }}
      >
        {page}
      </div>
      <BottomSheet
        isOpen={restoreOpen}
        onClose={() => setRestoreOpen(false)}
        title="Restore a backup"
        titleId="restore-sheet-title"
        closeLabel="Close restore"
        scrollable
      >
        <BackupPanel hasData={false} />
      </BottomSheet>
    </>
  );
}
