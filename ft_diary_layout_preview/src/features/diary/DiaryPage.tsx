import { useEffect, useMemo, useRef, useState } from 'react';
import AppHeader from './components/AppHeader';
import DailySummaryPanel from './components/DailySummaryPanel';
import DiaryToolbar from './components/DiaryToolbar';
import DishesPanel from './components/DishesPanel';
import DishesPage from '../dishes/DishesPage';
import StatisticsPage from '../stats/StatisticsPage';
import { loadState, saveState, createDefaultState } from '../../lib/storage';
import { dateKey, formatMacro, parseMacro } from '../../lib/format';
import type { AddFeedback, Dish, EatenDish, InteractionPoint, NavTarget } from '../../lib/types';
import './diary.css';

type MobileTab = 'dishes' | 'summary';

export default function DiaryPage() {
  const [mobileTab, setMobileTab] = useState<MobileTab>('dishes');
  const [state, setState] = useState(loadState);
  const [activeNav, setActiveNav] = useState<NavTarget>('diary');
  const [notice, setNotice] = useState('');
  const [feedbackEvents, setFeedbackEvents] = useState<AddFeedback[]>([]);
  const feedbackSequence = useRef(0);

  const { dishes, dailyEntries, selectedDate } = state;
  const currentEntries = dailyEntries[selectedDate] ?? [];

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(''), 2400);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const totals = useMemo(() => currentEntries.reduce((result, dish) => {
    result.calories += dish.calories * dish.quantity;
    result.protein += parseMacro(dish.protein) * dish.quantity;
    result.fat += parseMacro(dish.fat) * dish.quantity;
    result.carbs += parseMacro(dish.carbs) * dish.quantity;
    result.portions += dish.quantity;
    return result;
  }, { calories: 0, protein: 0, fat: 0, carbs: 0, portions: 0 }), [currentEntries]);

  function updateCurrentEntries(updater: (entries: EatenDish[]) => EatenDish[]) {
    setState((previous) => {
      const entries = previous.dailyEntries[previous.selectedDate] ?? [];
      return {
        ...previous,
        dailyEntries: {
          ...previous.dailyEntries,
          [previous.selectedDate]: updater(entries),
        },
      };
    });
  }

  function triggerFeedback(kind: 'add' | 'remove', calories: number, point?: InteractionPoint) {
    feedbackSequence.current += 1;
    const event: AddFeedback = {
      id: feedbackSequence.current,
      kind,
      calories: Math.max(0, Math.round(calories)),
      point,
    };
    setFeedbackEvents((previous) => [...previous, event]);
    window.setTimeout(() => {
      setFeedbackEvents((previous) => previous.filter((item) => item.id !== event.id));
    }, 1200);
  }

  function addDishToDiary(dish: Dish, point?: InteractionPoint) {
    updateCurrentEntries((entries) => {
      const existing = entries.find((entry) => entry.id === dish.id);
      if (existing) {
        return entries.map((entry) => entry.id === dish.id
          ? { ...entry, quantity: entry.quantity + 1 }
          : entry);
      }
      return [...entries, { ...dish, quantity: 1 }];
    });
    triggerFeedback('add', dish.calories, point);
  }

  function addManualEntry(dishData: Omit<Dish, 'id'>, point?: InteractionPoint) {
    const id = -Date.now();
    updateCurrentEntries((entries) => [...entries, { ...dishData, id, quantity: 1 }]);
    triggerFeedback('add', dishData.calories, point);
    setNotice('Запись добавлена в итоги дня');
  }

  function changeQuantity(id: number, delta: number, point?: InteractionPoint) {
    const entry = currentEntries.find((item) => item.id === id);
    if (!entry) return;

    const nextQuantity = Math.max(1, entry.quantity + delta);
    const actualDelta = nextQuantity - entry.quantity;
    if (actualDelta === 0) return;

    updateCurrentEntries((entries) => entries.map((item) => item.id === id
      ? { ...item, quantity: nextQuantity }
      : item));
    triggerFeedback(actualDelta > 0 ? 'add' : 'remove', entry.calories * Math.abs(actualDelta), point);
  }

  function removeEntry(id: number, point?: InteractionPoint) {
    const entry = currentEntries.find((item) => item.id === id);
    if (!entry) return;

    updateCurrentEntries((entries) => entries.filter((item) => item.id !== id));
    triggerFeedback('remove', entry.calories * entry.quantity, point);
  }

  function changeDate(nextDate: string) {
    if (nextDate) setState((previous) => ({ ...previous, selectedDate: nextDate }));
  }

  function stepDate(direction: number) {
    const date = new Date(`${selectedDate}T12:00:00`);
    date.setDate(date.getDate() + direction);
    changeDate(dateKey(date));
  }

  function resetDemo() {
    setState(createDefaultState());
    setMobileTab('dishes');
    setActiveNav('diary');
    setNotice('Демо-данные восстановлены');
  }

  function navigate(target: NavTarget) {
    setActiveNav(target);
    if (target === 'diary') setMobileTab('dishes');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateDishes(nextDishes: Dish[]) {
    setState((previous) => {
      const nextIds = new Set(nextDishes.map((dish) => dish.id));
      const newlyDeletedIds = previous.dishes.filter((dish) => !nextIds.has(dish.id)).map((dish) => dish.id);
      return {
        ...previous,
        dishes: nextDishes,
        deletedDishIds: [...new Set([...previous.deletedDishIds, ...newlyDeletedIds])],
      };
    });
  }

  return (
    <div className="app-shell">
      <AppHeader activeNav={activeNav} onNavigate={navigate} onResetDemo={resetDemo} />

      {activeNav === 'diary' && (
        <main className="diary-main">
          <DiaryToolbar
            selectedDate={selectedDate}
            onDateChange={changeDate}
            onDateStep={stepDate}
          />

          <div className="mobile-tabs" role="tablist" aria-label="Разделы дневника">
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'dishes'}
              className={`mobile-tab${mobileTab === 'dishes' ? ' is-active' : ''}`}
              onClick={() => setMobileTab('dishes')}
            >
              Мои блюда
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'summary'}
              className={`mobile-tab${mobileTab === 'summary' ? ' is-active' : ''}`}
              onClick={() => setMobileTab('summary')}
            >
              Итоги дня
            </button>
          </div>

          <div className={`diary-columns mobile-show-${mobileTab}`}>
            <DishesPanel dishes={dishes.filter((dish) => dish.isActive !== false)} onAddDish={addDishToDiary} />
            <DailySummaryPanel
              dishes={currentEntries}
              totals={{
                calories: totals.calories,
                protein: formatMacro(totals.protein),
                fat: formatMacro(totals.fat),
                carbs: formatMacro(totals.carbs),
              }}
              onChangeQuantity={changeQuantity}
              onRemoveDish={removeEntry}
              onAddManual={addManualEntry}
              feedbackEvents={feedbackEvents}
            />
          </div>
        </main>
      )}

      {activeNav === 'dishes' && (
        <DishesPage dishes={dishes} dailyEntries={dailyEntries} onDishesChange={updateDishes} />
      )}

      {activeNav === 'stats' && <StatisticsPage dailyEntries={dailyEntries} />}

      <div aria-hidden="true">
        {feedbackEvents.filter((event) => event.point).map((event) => (
          <span
            key={event.id}
            className={`calorie-addition-pop ${event.kind === 'remove' ? 'is-remove' : 'is-add'}`}
            style={{ left: `${Math.min(Math.max(event.point!.x, 40), window.innerWidth - 40)}px`, top: `${Math.max(40, event.point!.y - 54)}px` }}
          >
            {`${event.kind === 'remove' ? '−' : '+'}${event.calories.toLocaleString('ru-RU')}`}
          </span>
        ))}
      </div>

      {notice && <div className="toast" role="status" aria-live="polite">{notice}</div>}
    </div>
  );
}
