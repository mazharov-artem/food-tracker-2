import { useRef, useState, type FormEvent } from 'react';
import type { Dish, InteractionPoint } from '../types';

type DishEntryFormProps = {
  submitLabel: string;
  onSubmit: (dish: Omit<Dish, 'id'>, point?: InteractionPoint) => void;
  onCancel: () => void;
};

function formatGrams(value: string): string {
  const normalized = value.trim().replace(',', '.');
  if (!normalized) return '';

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return '';
  return `${parsed.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} г`;
}

export default function DishEntryForm({ submitLabel, onSubmit, onCancel }: DishEntryFormProps) {
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [portion, setPortion] = useState('');
  const [protein, setProtein] = useState('');
  const [fat, setFat] = useState('');
  const [carbs, setCarbs] = useState('');
  const [aiNotice, setAiNotice] = useState('');
  const submitPointRef = useRef<InteractionPoint | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const caloriesValue = calories.trim() ? Number(calories) : 0;
    if (!name.trim() || !Number.isFinite(caloriesValue) || caloriesValue < 0) return;

    onSubmit({
      name: name.trim(),
      calories: Math.round(caloriesValue),
      portion: portion.trim(),
      protein: formatGrams(protein),
      fat: formatGrams(fat),
      carbs: formatGrams(carbs),
    }, submitPointRef.current ?? undefined);
    submitPointRef.current = null;
  }

  return (
    <form id="manual-dish-entry-form" className="dish-entry-form" onSubmit={handleSubmit}>
      <div className="dish-form-top-row">
        <label className="form-field form-name-field">
          <span>Название</span>
          <input type="text" value={name} onChange={(event) => setName(event.target.value)} placeholder="Название блюда" maxLength={80} required />
        </label>
        <label className="form-field form-calories-field">
          <span>Ккал</span>
          <input type="number" min="0" step="1" inputMode="numeric" value={calories} onChange={(event) => setCalories(event.target.value)} placeholder="0" />
        </label>
      </div>

      <div className="dish-form-fields">
        <label className="form-field">
          <span>Порция</span>
          <input type="text" value={portion} onChange={(event) => setPortion(event.target.value)} placeholder="200 г" maxLength={20} />
        </label>
        <label className="form-field">
          <span>Белки, г</span>
          <input type="text" inputMode="decimal" pattern="[0-9]+([,.][0-9]+)?" value={protein} onChange={(event) => setProtein(event.target.value)} placeholder="0" />
        </label>
        <label className="form-field">
          <span>Жиры, г</span>
          <input type="text" inputMode="decimal" pattern="[0-9]+([,.][0-9]+)?" value={fat} onChange={(event) => setFat(event.target.value)} placeholder="0" />
        </label>
        <label className="form-field">
          <span>Углеводы, г</span>
          <input type="text" inputMode="decimal" pattern="[0-9]+([,.][0-9]+)?" value={carbs} onChange={(event) => setCarbs(event.target.value)} placeholder="0" />
        </label>
      </div>

      <div className="dish-form-actions">
        <button
          type="button"
          className="ai-estimate-button"
          onClick={() => setAiNotice(name.trim()
            ? 'ИИ-оценка станет доступна после подключения нейросети.'
            : 'Сначала укажи название блюда.')}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="m10 2 1.7 5.1L17 9l-5.3 1.9L10 16l-1.7-5.1L3 9l5.3-1.9L10 2Z" />
            <path d="m16 13 .8 2.2L19 16l-2.2.8L16 19l-.8-2.2L13 16l2.2-.8L16 13Z" />
          </svg>
          Оценить КБЖУ и вес
        </button>
        <div className="dish-form-submit-actions">
          <button type="button" className="form-secondary-button" onClick={onCancel}>Отмена</button>
          <button
            type="submit"
            className="form-primary-button"
            onPointerDown={(event) => { submitPointRef.current = { x: event.clientX, y: event.clientY }; }}
          >
            {submitLabel}
          </button>
        </div>
      </div>
      {aiNotice && <p className="ai-estimate-notice" role="status">{aiNotice}</p>}
    </form>
  );
}
