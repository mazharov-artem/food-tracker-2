import { useEffect, useMemo, useRef, useState } from 'react';
import AppHeader from './components/AppHeader';
import DailySummaryPanel from './components/DailySummaryPanel';
import DiaryToolbar from './components/DiaryToolbar';
import DishesPanel from './components/DishesPanel';
import DishesPage from '../dishes/DishesPage';
import StatisticsPage from '../stats/StatisticsPage';
import { availableDishes, eatenDishes } from './data';
import type { AddFeedback, Dish, EatenDish, InteractionPoint } from './types';
import './diary.css';

type MobileTab = 'dishes' | 'summary';
type NavTarget = 'diary' | 'dishes' | 'stats';
type DailyEntries = Record<string, EatenDish[]>;

type PersistedPreview = {
  dishes: Dish[];
  dailyEntries: DailyEntries;
  selectedDate: string;
  deletedDishIds: number[];
};

const STORAGE_KEY = 'food-tracker-diary-preview-v1';
const DEFAULT_DATE = '2026-12-22';
const DEFAULT_STATE: PersistedPreview = {
  dishes: availableDishes,
  dailyEntries: { [DEFAULT_DATE]: eatenDishes },
  selectedDate: DEFAULT_DATE,
  deletedDishIds: [],
};

function loadPreviewState(): PersistedPreview {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return DEFAULT_STATE;
    const parsed = JSON.parse(stored) as Partial<PersistedPreview>;
    if (!Array.isArray(parsed.dishes) || !parsed.dailyEntries || typeof parsed.selectedDate !== 'string') {
      return DEFAULT_STATE;
    }
    const savedDishIds = new Set(parsed.dishes.map((dish) => dish.id));
    const deletedDishIds = Array.isArray(parsed.deletedDishIds)
      ? parsed.deletedDishIds.filter((id): id is number => Number.isInteger(id))
      : [];
    const deletedIds = new Set(deletedDishIds);
    const dishesWithNewDemoItems = [
      ...parsed.dishes,
      ...availableDishes.filter((dish) => !savedDishIds.has(dish.id) && !deletedIds.has(dish.id)),
    ];
    return {
      dishes: dishesWithNewDemoItems,
      dailyEntries: parsed.dailyEntries,
      selectedDate: parsed.selectedDate,
      deletedDishIds,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseMacro(value: string): number {
  const parsed = Number.parseFloat(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatMacro(value: number): string {
  return `${value.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} г`;
}

function createEatenDish(dish: Dish): EatenDish {
  return { ...dish, quantity: 1 };
}

export default function DiaryPage() {
  const [mobileTab, setMobileTab] = useState<MobileTab>('dishes');
  const [previewState, setPreviewState] = useState<PersistedPreview>(loadPreviewState);
  const [activeNav, setActiveNav] = useState<NavTarget>('diary');
  const [notice, setNotice] = useState('');
  const [feedbackEvents, setFeedbackEvents] = useState<AddFeedback[]>([]);
  const feedbackSequence = useRef(0);

  const { dishes, dailyEntries, selectedDate } = previewState;
  const currentEntries = dailyEntries[selectedDate] ?? [];

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(previewState));
    } catch {
      // The preview remains usable when browser storage is unavailable.
    }
  }, [previewState]);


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
    setPreviewState((previous) => {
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

  function triggerNutritionFeedback(kind: 'add' | 'remove', calories: number, point?: InteractionPoint) {
    feedbackSequence.current += 1;
    const safePoint = point
      ? {
          x: Math.max(38, Math.min(point.x, window.innerWidth - 38)),
          y: Math.max(44, point.y - 8),
        }
      : undefined;
    const event: AddFeedback = { id: feedbackSequence.current, kind, calories: Math.max(0, Math.round(calories)), point: safePoint };
    setFeedbackEvents((previous) => [...previous, event]);
    window.setTimeout(() => {
      setFeedbackEvents((previous) => previous.filter((item) => item.id !== event.id));
    }, 1120);
  }

  function addDishToDiary(dish: Dish, point?: InteractionPoint) {
    updateCurrentEntries((entries) => {
      const existing = entries.find((entry) => entry.id === dish.id);
      if (existing) {
        return entries.map((entry) => entry.id === dish.id
          ? { ...entry, quantity: entry.quantity + 1 }
          : entry);
      }
      return [...entries, createEatenDish(dish)];
    });
    triggerNutritionFeedback('add', dish.calories, point);
  }

  function addManualEntry(dishData: Omit<Dish, 'id'>, point?: InteractionPoint) {
    const id = -Date.now();
    updateCurrentEntries((entries) => [...entries, createEatenDish({ ...dishData, id })]);
    triggerNutritionFeedback('add', dishData.calories, point);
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
    triggerNutritionFeedback(actualDelta > 0 ? 'add' : 'remove', entry.calories * Math.abs(actualDelta), point);
  }

  function removeEntry(id: number, point?: InteractionPoint) {
    const entry = currentEntries.find((item) => item.id === id);
    if (!entry) return;

    updateCurrentEntries((entries) => entries.filter((item) => item.id !== id));
    triggerNutritionFeedback('remove', entry.calories * entry.quantity, point);
  }

  function changeDate(nextDate: string) {
    if (nextDate) setPreviewState((previous) => ({ ...previous, selectedDate: nextDate }));
  }

  function stepDate(direction: number) {
    const date = new Date(`${selectedDate}T12:00:00`);
    date.setDate(date.getDate() + direction);
    changeDate(dateKey(date));
  }

  function resetPreview() {
    setPreviewState({
      dishes: availableDishes,
      dailyEntries: { [DEFAULT_DATE]: eatenDishes },
      selectedDate: DEFAULT_DATE,
      deletedDishIds: [],
    });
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
    setPreviewState((previous) => {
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
    <div className="diary-page" id="diary">
      <AppHeader activeNav={activeNav} onNavigate={navigate} onResetDemo={resetPreview} />
      {activeNav === 'diary' ? (
      <main className="diary-main">
        <DiaryToolbar selectedDate={selectedDate} onDateChange={changeDate} onDateStep={stepDate} onToday={() => changeDate(dateKey(new Date()))} />

        <div className="mobile-tabs" role="tablist" aria-label="Разделы дневника">
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'dishes'}
            className={mobileTab === 'dishes' ? 'mobile-tab is-active' : 'mobile-tab'}
            onClick={() => setMobileTab('dishes')}
          >
            Мои блюда
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'summary'}
            className={mobileTab === 'summary' ? 'mobile-tab is-active' : 'mobile-tab'}
            onClick={() => setMobileTab('summary')}
          >
            Итоги дня
          </button>
        </div>

        <div className={`diary-columns mobile-show-${mobileTab}`}>
          <DishesPanel dishes={dishes.filter((dish) => dish.isActive !== false)} onAddDish={addDishToDiary} />
          <DailySummaryPanel
            dishes={currentEntries}
            totals={{ ...totals, protein: formatMacro(totals.protein), fat: formatMacro(totals.fat), carbs: formatMacro(totals.carbs) }}
            onChangeQuantity={changeQuantity}
            onRemoveDish={removeEntry}
            onAddManual={addManualEntry}
            feedbackEvents={feedbackEvents}
          />
        </div>
      </main>
      ) : activeNav === 'dishes' ? (
        <DishesPage dishes={dishes} dailyEntries={dailyEntries} onDishesChange={updateDishes} />
      ) : (
        <StatisticsPage dailyEntries={dailyEntries} />
      )}

      {activeNav === 'diary' && <div className="calorie-feedback-layer" aria-hidden="true">
        {feedbackEvents.filter((event) => event.point).map((event) => (
          <span
            key={event.id}
            className={`calorie-addition-mobile ${event.kind === 'remove' ? 'is-remove' : 'is-add'}`}
            style={{ left: `${event.point!.x}px`, top: `${Math.max(12, event.point!.y - 54)}px` }}
          >
            {`${event.kind === 'remove' ? '−' : '+'}${event.calories.toLocaleString('ru-RU')}`}
          </span>
        ))}
      </div>}

      {notice && <div className="interaction-toast" role="status" aria-live="polite">{notice}</div>}
    </div>
  );
}
