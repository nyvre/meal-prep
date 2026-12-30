import { useEffect, useState } from 'react';
import type { MealPlan, MealSlot } from '../types/mealPlan';
import { DEFAULT_MEAL_SLOTS } from '../types/mealPlan';
import { calculateAvailability } from '../services/shopping';
import { localDateKey, planDateRangeLabel } from '../services/dates';
import { MealCard } from '../components/MealCard';

const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function MealPlanPage({ plan, available, canGoPrevious, canGoNext, onPrevious, onNext }: {
  plan: MealPlan;
  available: Record<string, number>;
  canGoPrevious: boolean;
  canGoNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const days = plan.days.filter((day): day is NonNullable<typeof day> => day !== null);
  const today = localDateKey();
  const [selected, setSelected] = useState(days.some(day => day.date === today) ? today : days[0]?.date ?? '');
  const [manual, setManual] = useState<Record<string, boolean>>({});
  useEffect(() => {
    setSelected(days.some(day => day.date === today) ? today : days[0]?.date ?? '');
    setManual({});
  }, [plan, today]);
  const day = days.find(candidate => candidate.date === selected) ?? days[0];
  const state = calculateAvailability(plan, available, today);

  if (!day) return <main><PlanHeading dateRange={planDateRangeLabel(plan.weekStartsOn)} canGoPrevious={canGoPrevious} canGoNext={canGoNext} onPrevious={onPrevious} onNext={onNext} /><p>No days are available in this plan.</p></main>;

  const slots = Object.keys(day.meals);
  const hour = new Date().getHours();
  const preferredSlots = hour < 12
    ? [DEFAULT_MEAL_SLOTS[0]]
    : hour < 17
      ? [DEFAULT_MEAL_SLOTS[1], 'lunch']
      : [DEFAULT_MEAL_SLOTS[2], DEFAULT_MEAL_SLOTS[1]];
  const current: MealSlot = preferredSlots.find(slot => slots.includes(slot)) ?? slots[0];
  const dayAvailability = day.date < today ? 'past' : state.dayStatus(day.date);
  const statusText = dayAvailability === 'complete'
    ? 'Everything is ready'
    : dayAvailability === 'partial'
      ? 'Some ingredients are ready'
      : 'No ingredients are ready';

  return (
    <main>
      <p className="eyebrow">YOUR WEEK</p>
      <PlanHeading dateRange={planDateRangeLabel(plan.weekStartsOn)} canGoPrevious={canGoPrevious} canGoNext={canGoNext} onPrevious={onPrevious} onNext={onNext} />
      <div className="day-tabs">
        {days.map(dayOption => {
          const date = new Date(`${dayOption.date}T12:00:00`);
          return <button className={selected === dayOption.date ? 'selected day-tab' : 'day-tab'} key={dayOption.date} onClick={() => setSelected(dayOption.date)}>
            <small>{dayNames[date.getDay()]}</small><b>{date.getDate()}</b>
            <i className={`mini-dot ${dayOption.date < today ? 'past' : state.dayStatus(dayOption.date)}`} role="img" aria-label={dayOption.date < today ? 'Day passed' : state.dayStatus(dayOption.date) === 'unplanned' ? 'No meal planned' : `${state.dayStatus(dayOption.date)} ingredients`} />
          </button>;
        })}
      </div>
      <h2>{new Date(`${day.date}T12:00:00`).toLocaleDateString('en-US', { day: 'numeric', month: 'long' })}</h2>
      {dayAvailability !== 'unplanned' && dayAvailability !== 'past' && <p className={dayAvailability === 'complete' ? 'good' : dayAvailability === 'partial' ? 'partial-ready' : 'needs'}>{statusText}</p>}
      {slots.map(slot => {
        const meal = day.meals[slot];
        const key = `${day.date}:${slot}`;
        const defaultOpen = slot === current;
        return <MealCard
          key={key}
          meal={meal}
          slot={slot}
          open={manual[key] ?? defaultOpen}
          onToggle={() => setManual({ ...manual, [key]: !(manual[key] ?? defaultOpen) })}
          status={day.date < today ? 'past' : state.mealStatus(day.date, slot)}
        />;
      })}
    </main>
  );
}

function PlanHeading({ dateRange, canGoPrevious, canGoNext, onPrevious, onNext }: {
  dateRange: string;
  canGoPrevious: boolean;
  canGoNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return <div className="plan-heading">
    <button className="plan-arrow" type="button" aria-label="Previous meal plan" disabled={!canGoPrevious} onClick={onPrevious}>←</button>
    <h1>{dateRange}</h1>
    <button className="plan-arrow" type="button" aria-label="Next meal plan" disabled={!canGoNext} onClick={onNext}>→</button>
  </div>;
}
