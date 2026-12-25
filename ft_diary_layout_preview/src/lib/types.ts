export type Dish = {
  id: number;
  name: string;
  calories: number;
  portion: string;
  protein: string;
  fat: string;
  carbs: string;
  proteinPer100g?: number;
  fatPer100g?: number;
  carbsPer100g?: number;
  defaultPortionG?: number;
  isWhole?: boolean;
  isActive?: boolean;
};

export type EatenDish = Dish & {
  quantity: number;
};

export type DailyEntries = Record<string, EatenDish[]>;

export type NavTarget = 'diary' | 'dishes' | 'stats';

export type InteractionPoint = {
  x: number;
  y: number;
};

export type AddFeedback = {
  id: number;
  kind: 'add' | 'remove';
  calories: number;
  point?: InteractionPoint;
};

export type PersistedState = {
  dishes: Dish[];
  dailyEntries: DailyEntries;
  selectedDate: string;
  deletedDishIds: number[];
};
