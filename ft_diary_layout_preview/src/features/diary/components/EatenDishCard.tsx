import type { MouseEvent } from 'react';
import type { EatenDish, InteractionPoint } from '../types';
import NutritionRow from './NutritionRow';
import CardTitle from './CardTitle';

type EatenDishCardProps = {
  dish: EatenDish;
  onIncrement: (point?: InteractionPoint) => void;
  onDecrement: (point?: InteractionPoint) => void;
  onRemove: (point?: InteractionPoint) => void;
};

function QuantityIcon({ type }: { type: 'minus' | 'plus' | 'remove' }) {
  if (type === 'minus') {
    return <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" /></svg>;
  }
  if (type === 'plus') {
    return <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>;
  }
  return <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>;
}

function scaleLabel(value: string, quantity: number): string {
  const match = value.match(/^(\s*\d+(?:[,.]\d+)?)(.*)$/);
  if (!match) return value;
  const number = Number(match[1].replace(',', '.')) * quantity;
  return `${number.toLocaleString('ru-RU', { maximumFractionDigits: 1 })}${match[2]}`;
}

export default function EatenDishCard({ dish, onIncrement, onDecrement, onRemove }: EatenDishCardProps) {
  function getInteractionPoint(event: MouseEvent<HTMLButtonElement>): InteractionPoint {
    return { x: event.clientX, y: event.clientY };
  }

  return (
    <article className="eaten-card" aria-label={`${dish.name}, количество ${dish.quantity}`}>
      <div className="eaten-card-top">
        <CardTitle text={dish.name} />
        <div className="quantity-controls" aria-label={`Количество порций: ${dish.quantity}`}>
          <button type="button" className="quantity-button" aria-label={`Уменьшить количество ${dish.name}`} disabled={dish.quantity <= 1} onClick={(event) => onDecrement(getInteractionPoint(event))}>
            <QuantityIcon type="minus" />
          </button>
          <strong aria-live="polite">{dish.quantity}</strong>
          <button type="button" className="quantity-button" aria-label={`Увеличить количество ${dish.name}`} onClick={(event) => onIncrement(getInteractionPoint(event))}>
            <QuantityIcon type="plus" />
          </button>
          <button type="button" className="quantity-button remove-control" aria-label={`Удалить ${dish.name} из дневника`} onClick={(event) => onRemove(getInteractionPoint(event))}>
            <QuantityIcon type="remove" />
          </button>
        </div>
      </div>
      <div className="dish-meta">
        <strong className="dish-calories">{(dish.calories * dish.quantity).toLocaleString('ru-RU')} <small>ккал</small></strong>
        <span className="dish-portion">{scaleLabel(dish.portion, dish.quantity)}</span>
      </div>
      <NutritionRow
        protein={scaleLabel(dish.protein, dish.quantity)}
        fat={scaleLabel(dish.fat, dish.quantity)}
        carbs={scaleLabel(dish.carbs, dish.quantity)}
      />
    </article>
  );
}
