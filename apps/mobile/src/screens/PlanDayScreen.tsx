// M10 Plan my day (Figma 21.2 · See why a task comes first, frames "Plan my day" and "Plan
// adopted"). Asks the planning service for a suggested order for one day, shows each task's time
// and reason, what didn't fit and why, then "Use this plan" saves the planned times.
// Glossary: "Plan my day", "Use this plan", "Effort", "Busy-ness" (never "Optimize my plan").
// "Planning settings" (energy budget, peak hours) are not in the MVP: the API's defaults are used.
import React, {
  useEffect, useRef, useState,
} from 'react';
import {
  ActivityIndicator, ScrollView, Text, View,
} from 'react-native';
import { ApiRequestError } from '../apiErrors';
import { changeErrorMessage } from '../changeErrors';
import { BackButton } from '../components/FormFields';
import { TaskCard } from '../components/TaskCard';
import {
  InfoBanner, InlineError, PrimaryButton,
} from '../components/UI';
import { dayLabel } from '../dates';
import { useServices } from '../services/ServiceContext';
import { C, S } from '../theme';
import type { Plan } from '../types';

/** Props of PlanDayScreen. */
export interface PlanDayScreenProps {
  /** The day to plan (YYYY-MM-DD). */
  date: string;
  /** Today's date, for 'Today' / 'Tomorrow'. */
  today: string;
  /** Back / Return to Today. */
  onBack: () => void;
  /** Track F: opens the focus timer on the saved plan's rounds. Given only when focusEnabled is on. */
  onFocus?: (plan: Plan) => void;
}

/** What the screen is doing. */
type Stage =
  | { name: 'loading' }
  | { name: 'error'; message: string }
  | { name: 'review'; plan: Plan; saving: boolean; error: string | null; stale: boolean }
  | { name: 'saved'; plan: Plan };

/**
 * Plain words for a plan that couldn't be made.
 * @param error - What generate() rejected with.
 * @returns The sentence.
 */
function planErrorMessage(error: unknown): string {
  const base = 'Couldn’t make a plan.';
  return error instanceof ApiRequestError ? `${base} ${error.message}` : `${base} Please try again.`;
}

/**
 * The Plan my day screen.
 * @param props - See PlanDayScreenProps.
 * @returns The screen.
 */
export function PlanDayScreen({ date, today, onBack, onFocus }: PlanDayScreenProps): React.JSX.Element {
  const { planning } = useServices();
  const [attempt, setAttempt] = useState(0);
  const [stage, setStage] = useState<Stage>({ name: 'loading' });
  const latest = useRef(0);
  const busy = useRef(false);
  const day = dayLabel(date, today);

  useEffect(() => {
    const mine = attempt;
    latest.current = mine;
    planning.generate({ date }).then(
      (plan) => {
        if (latest.current === mine) setStage({ name: 'review', plan, saving: false, error: null, stale: false });
      },
      (error: unknown) => {
        if (latest.current === mine) setStage({ name: 'error', message: planErrorMessage(error) });
      },
    );
  }, [planning, date, attempt]);

  function makeNewPlan(): void {
    setStage({ name: 'loading' });
    setAttempt((n) => n + 1);
  }

  async function adopt(plan: Plan): Promise<void> {
    if (busy.current) return;
    busy.current = true;
    setStage({ name: 'review', plan, saving: true, error: null, stale: false });
    try {
      const result = await planning.adopt({
        date: plan.date,
        preferences: { energyBudget: plan.energyBudget },
        items: plan.items.map(({ id, start, end }) => ({ id, start, end })),
      });
      if (result.persisted) setStage({ name: 'saved', plan });
      else setStage({ name: 'review', plan, saving: false, error: 'This plan is a preview only and was not saved.', stale: false });
    } catch (error) {
      const stale = error instanceof ApiRequestError && error.kind === 'conflict';
      const message = stale ? `${error.message}` : changeErrorMessage('save this plan', error);
      setStage({ name: 'review', plan, saving: false, error: message, stale });
    } finally {
      busy.current = false;
    }
  }

  if (stage.name === 'saved') {
    return (
      <ScrollView contentContainerStyle={S.scroll}>
        <Text accessibilityRole="header" style={S.h1}>Plan saved</Text>
        <InfoBanner tone="info">{`Your ${day === 'Today' ? 'Today' : day} list now shows the planned times.`}</InfoBanner>
        {stage.plan.items.map((item) => (
          <TaskCard key={item.id} title={`${item.start}  ${item.name}`} detail={`Planned ${item.start} – ${item.end}`} />
        ))}
        <PrimaryButton title="Return to Today" onPress={onBack} />
        {onFocus && stage.plan.rounds.length > 0 && (
          <PrimaryButton title="Start focus rounds" variant="outline" onPress={() => onFocus(stage.plan)} />
        )}
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={S.scroll}>
      <BackButton onPress={onBack} />
      <Text accessibilityRole="header" style={S.h1}>Plan my day</Text>
      <Text style={S.muted}>{`${day} · Suggested order. Nothing is saved until you press Use this plan.`}</Text>

      {stage.name === 'loading' && (
        <View accessible accessibilityLabel="Making your plan" accessibilityState={{ busy: true }} style={{ paddingVertical: 24 }}>
          <ActivityIndicator color={C.primary} size="large" />
        </View>
      )}

      {stage.name === 'error' && (
        <View style={{ gap: 12 }}>
          <InlineError>{stage.message}</InlineError>
          <PrimaryButton title="Try again" variant="outline" onPress={makeNewPlan} />
        </View>
      )}

      {stage.name === 'review' && <PlanReview stage={stage} day={day} onAdopt={adopt} onNewPlan={makeNewPlan} />}
    </ScrollView>
  );
}

/** Props of PlanReview. */
interface PlanReviewProps {
  stage: Extract<Stage, { name: 'review' }>;
  day: string;
  onAdopt: (plan: Plan) => Promise<void>;
  onNewPlan: () => void;
}

/**
 * The suggested plan: Effort, warnings, the order with reasons, what didn't fit, and the buttons.
 * @param props - See PlanReviewProps.
 * @returns The review.
 */
function PlanReview({
  stage: {
    plan, saving, error, stale,
  }, day, onAdopt, onNewPlan,
}: PlanReviewProps): React.JSX.Element {
  if (plan.items.length === 0 && plan.missed.length === 0) {
    return (
      <>
        <Text style={S.body}>{`Nothing to plan for ${day === 'Today' ? 'today' : day.toLowerCase()}. Plan my day fits in activities that can happen any time in a window. Activities with a set time keep their times.`}</Text>
        <PrimaryButton title="Make a new plan" variant="outline" onPress={onNewPlan} />
      </>
    );
  }

  return (
    <>
      <View style={[S.card, { backgroundColor: C.primaryLight }]} accessible>
        <Text style={S.h3}>{`Effort · ${plan.energy} of ${plan.energyBudget}`}</Text>
        {plan.overBudget && <Text style={S.body}>This is above your Effort budget. Think about moving a demanding activity to another day.</Text>}
        {plan.sensoryClose && <Text style={S.body}>Two very busy (Busy-ness 4 or 5) things are less than 30 minutes apart.</Text>}
      </View>

      {plan.items.length > 0 && <Text accessibilityRole="header" style={S.h2}>Suggested order</Text>}
      {plan.items.map((item, index) => (
        <TaskCard key={item.id} title={`${index + 1}.  ${item.start}  ${item.name}`} detail={`${item.start} – ${item.end} · Why: ${item.reason}`} />
      ))}

      {plan.missed.length > 0 && <Text accessibilityRole="header" style={S.h2}>Didn’t fit</Text>}
      {plan.missed.map((item) => (
        <TaskCard key={item.id} title={item.name} detail={item.reason} />
      ))}

      <Text style={S.muted}>Activities with a set time keep their times. Times include short breaks between focus rounds.</Text>

      {error && <InlineError>{error}</InlineError>}
      {stale ? (
        <PrimaryButton title="Make a new plan" onPress={onNewPlan} />
      ) : (
        plan.items.length > 0 && (
          <PrimaryButton title={saving ? 'Saving…' : 'Use this plan'} onPress={() => { void onAdopt(plan); }} disabled={saving} />
        )
      )}
    </>
  );
}
