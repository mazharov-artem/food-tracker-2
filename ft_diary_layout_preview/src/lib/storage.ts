import { createDemoEntries, demoDishes } from './demoData';
import { todayKey } from './format';
import type { PersistedState } from './types';

// Ключ и структура хранилища не меняются: старые сохранения читаются как есть.
const STORAGE_KEY = 'food-tracker-diary-preview-v1';

export function createDefaultState(): PersistedState {
  const demoDate = todayKey();
  return {
    dishes: demoDishes,
    dailyEntries: createDemoEntries(demoDate),
    selectedDate: demoDate,
    deletedDishIds: [],
  };
}

export function loadState(): PersistedState {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return createDefaultState();
    const parsed = JSON.parse(stored) as Partial<PersistedState>;
    if (!Array.isArray(parsed.dishes) || !parsed.dailyEntries || typeof parsed.selectedDate !== 'string') {
      return createDefaultState();
    }
    const savedDishIds = new Set(parsed.dishes.map((dish) => dish.id));
    const deletedDishIds = Array.isArray(parsed.deletedDishIds)
      ? parsed.deletedDishIds.filter((id): id is number => Number.isInteger(id))
      : [];
    const deletedIds = new Set(deletedDishIds);
    const dishesWithNewDemoItems = [
      ...parsed.dishes,
      ...demoDishes.filter((dish) => !savedDishIds.has(dish.id) && !deletedIds.has(dish.id)),
    ];
    return {
      dishes: dishesWithNewDemoItems,
      dailyEntries: parsed.dailyEntries,
      selectedDate: parsed.selectedDate,
      deletedDishIds,
    };
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: PersistedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Приложение остаётся работоспособным без сохранения.
  }
}
