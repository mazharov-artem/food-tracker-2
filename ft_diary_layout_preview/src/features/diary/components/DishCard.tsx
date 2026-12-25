import type { KeyboardEvent, MouseEvent } from 'react';
import type { Dish, InteractionPoint } from '../types';
import NutritionRow from './NutritionRow';
import CardTitle from './CardTitle';

type DishCardProps = {
  dish: Dish;
  onAdd: (point?: InteractionPoint) => void;
};

export default function DishCard({ dish, onAdd }: DishCardProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onAdd();
    }
  }

  function handleClick(event: MouseEvent<HTMLElement>) {
    onAdd({ x: event.clientX, y: event.clientY });
  }

  return (
    <article
      className="dish-card dish-card-clickable"
      role="button"
      tabIndex={0}
      aria-label={`Добавить ${dish.name} в дневник`}
      title="Нажмите, чтобы добавить в дневник"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <CardTitle text={dish.name} />
      <div className="dish-meta">
        <strong className="dish-calories">{dish.calories.toLocaleString('ru-RU')} <small>ккал</small></strong>
        <span className="dish-portion">{dish.portion}</span>
      </div>
      <NutritionRow protein={dish.protein} fat={dish.fat} carbs={dish.carbs} />
    </article>
  );
}
