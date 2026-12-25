import { useRef, useState, type FormEvent } from 'react';
import type { Dish, InteractionPoint } from '../../../lib/types';
import { SparkleIcon } from '../../../components/Icons';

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
    <form className="dish-entry-form" onSubmit={handleSubmit}>
      <div className="dish-form-top-row">
        <label className="field">
          <span className="field-label">Название</span>
          <input
            className="input"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Название блюда"
            maxLength={80}
            required
          />
        </label>
        <label className="field">
          <span className="field-label">Ккал</span>
          <input
            className="input"
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            value={calories}
            onChange={(event) => setCalories(event.target.value)}
            placeholder="0"
          />
        </label>
      </div>

      <div className="dish-form-fields">
        <label className="field">
          <span className="field-label">Порция</span>
          <input
            className="input"
            type="text"
            value={portion}
            onChange={(event) => setPortion(event.target.value)}
            placeholder="200 г"
            maxLength={20}
          />
        </label>
        <label className="field">
          <span className="field-label">Белки, г</span>
          <input
            className="input"
            type="text"
            inputMode="decimal"
            pattern="[0-9]+([,.][0-9]+)?"
            value={protein}
            onChange={(event) => setProtein(event.target.value)}
            placeholder="0"
          />
        </label>
        <label className="field">
          <span className="field-label">Жиры, г</span>
          <input
            className="input"
            type="text"
            inputMode="decimal"
            pattern="[0-9]+([,.][0-9]+)?"
            value={fat}
            onChange={(event) => setFat(event.target.value)}
            placeholder="0"
          />
        </label>
        <label className="field">
          <span className="field-label">Углеводы, г</span>
          <input
            className="input"
            type="text"
            inputMode="decimal"
            pattern="[0-9]+([,.][0-9]+)?"
            value={carbs}
            onChange={(event) => setCarbs(event.target.value)}
            placeholder="0"
          />
        </label>
      </div>

      <div className="dish-form-actions">
        <button
          type="button"
          className="btn btn-ghost ai-estimate-button"
          onClick={() => setAiNotice(name.trim()
            ? 'ИИ-оценка станет доступна после подключения нейросети.'
            : 'Сначала укажи название блюда.')}
        >
          <SparkleIcon className="ai-estimate-icon" />
          Оценить КБЖУ и вес
        </button>
        <div className="dish-form-submit-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>Отмена</button>
          <button
            type="submit"
            className="btn btn-primary"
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
