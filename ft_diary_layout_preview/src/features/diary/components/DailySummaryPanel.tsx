import { useState } from 'react';
import type { AddFeedback, Dish, EatenDish, InteractionPoint } from '../../../lib/types';
import EatenDishCard from './EatenDishCard';
import NutritionSummary from './NutritionSummary';
import DishEntryForm from './DishEntryForm';

type DailySummaryPanelProps = {
  dishes: EatenDish[];
  totals: { calories: number; protein: string; fat: string; carbs: string };
  onChangeQuantity: (id: number, delta: number, point?: InteractionPoint) => void;
  onRemoveDish: (id: number, point?: InteractionPoint) => void;
  onAddManual: (dish: Omit<Dish, 'id'>, point?: InteractionPoint) => void;
  feedbackEvents: AddFeedback[];
};

export default function DailySummaryPanel({
  dishes,
  totals,
  onChangeQuantity,
  onRemoveDish,
  onAddManual,
  feedbackEvents,
}: DailySummaryPanelProps) {
  const [isManualOpen, setIsManualOpen] = useState(false);

  function submitManualEntry(dish: Omit<Dish, 'id'>, point?: InteractionPoint) {
    onAddManual(dish, point);
    setIsManualOpen(false);
  }

  return (
    <section className="panel summary-panel" aria-labelledby="summary-title">
      <div className="panel-heading summary-heading">
        <h2 id="summary-title">Итоги дня</h2>
        <div className={`manual-entry${isManualOpen ? ' is-open' : ''}`}>
          {isManualOpen && (
            <DishEntryForm
              submitLabel="Добавить в итоги дня"
              onSubmit={submitManualEntry}
              onCancel={() => setIsManualOpen(false)}
            />
          )}
          <button
            type="button"
            className="manual-entry-toggle"
            aria-expanded={isManualOpen}
            onClick={() => setIsManualOpen((open) => !open)}
          >
            <span className="manual-plus" aria-hidden="true">
              <svg viewBox="0 0 16 16" focusable="false">
                {isManualOpen ? <path d="M8 12V4M4.5 7.5 8 4l3.5 3.5" /> : <path d="M8 3v10M3 8h10" />}
              </svg>
            </span>
            <span>{isManualOpen ? 'Свернуть' : 'Добавить вручную'}</span>
          </button>
        </div>
      </div>

      <div className="summary-fixed">
        <NutritionSummary
          calories={totals.calories}
          protein={totals.protein}
          fat={totals.fat}
          carbs={totals.carbs}
          feedbackEvents={feedbackEvents}
        />
      </div>

      <div className="panel-scroll summary-scroll">
        <div className="eaten-section-heading">
          <h3>Съедено</h3>
        </div>
        {dishes.length > 0 ? (
          <div className="eaten-grid">
            {dishes.map((dish) => (
              <EatenDishCard
                key={dish.id}
                dish={dish}
                onIncrement={(point) => onChangeQuantity(dish.id, 1, point)}
                onDecrement={(point) => onChangeQuantity(dish.id, -1, point)}
                onRemove={(point) => onRemoveDish(dish.id, point)}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state summary-empty-state">
            <strong>Пока ничего не съедено</strong>
            <span>Нажми на блюдо слева или добавь запись вручную.</span>
          </div>
        )}
      </div>
    </section>
  );
}
