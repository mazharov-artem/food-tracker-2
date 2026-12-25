import { useEffect, useRef, useState } from 'react';
import type { Dish, InteractionPoint } from '../../../lib/types';
import DishCard from './DishCard';

type DishesPanelProps = {
  dishes: Dish[];
  onAddDish: (dish: Dish, point?: InteractionPoint) => void;
};

export default function DishesPanel({ dishes, onAddDish }: DishesPanelProps) {
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === 'Escape') {
        setQuery('');
        searchRef.current?.blur();
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const normalizedQuery = query.trim().toLocaleLowerCase('ru-RU');
  const filteredDishes = dishes.filter((dish) => dish.name.toLocaleLowerCase('ru-RU').includes(normalizedQuery));

  return (
    <section className="panel dishes-panel" id="dishes" aria-labelledby="dishes-title">
      <div className="panel-heading dishes-heading">
        <h2 id="dishes-title">Мои блюда</h2>
        <label className="search-control">
          <span className="search-symbol" aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.2 4.2" />
            </svg>
          </span>
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Найти блюдо..."
            aria-label="Поиск блюда"
          />
        </label>
      </div>

      <div className="panel-scroll dishes-scroll">
        {filteredDishes.length > 0 ? (
          <div className="dish-grid">
            {filteredDishes.map((dish) => (
              <DishCard key={dish.id} dish={dish} onAdd={(point) => onAddDish(dish, point)} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <strong>Ничего не найдено</strong>
            <span>Попробуй изменить запрос или добавь новое блюдо на вкладке «Мои блюда».</span>
            {query && (
              <button type="button" className="text-action-button" onClick={() => setQuery('')}>
                Очистить поиск
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
