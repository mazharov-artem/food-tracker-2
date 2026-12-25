import { useMemo, useState, type FormEvent } from 'react';
import type { Dish } from '../diary/types';
import './dishes.css';

type DailyEntries = Record<string, Array<{ id: number }>>;
type DishesPageProps = {
  dishes: Dish[];
  dailyEntries: DailyEntries;
  onDishesChange: (dishes: Dish[]) => void;
};

type EditorValues = {
  name: string;
  protein: string;
  fat: string;
  carbs: string;
  portion: string;
  isWhole: boolean;
};

const EMPTY_VALUES: EditorValues = {
  name: '', protein: '', fat: '', carbs: '', portion: '100', isWhole: false,
};

const EMPTY_DISH: Dish = {
  id: 0,
  name: '',
  calories: 0,
  portion: '100 г',
  protein: '0 г',
  fat: '0 г',
  carbs: '0 г',
};

function numberFromText(value: string): number | null {
  const normalized = value.trim().replace(',', '.');
  if (!normalized) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function numberFromMacro(value: string): number {
  return Number.parseFloat(value.replace(',', '.')) || 0;
}

function formatNumber(value: number): string {
  return value.toLocaleString('ru-RU', { maximumFractionDigits: 1 });
}

function formatInputNumber(value: number): string {
  return String(Number(value.toFixed(1)));
}

function getPortionGrams(dish: Dish): number {
  if (dish.defaultPortionG && dish.defaultPortionG > 0) return dish.defaultPortionG;
  const parsed = Number.parseFloat(dish.portion.replace(',', '.'));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 100;
}

function valuesFromDish(dish: Dish): EditorValues {
  const isWhole = dish.isWhole ?? /шт/i.test(dish.portion);
  const portion = getPortionGrams(dish);
  const factor = isWhole ? 1 : portion / 100;
  return {
    name: dish.name,
    protein: formatInputNumber(dish.proteinPer100g ?? numberFromMacro(dish.protein) / factor),
    fat: formatInputNumber(dish.fatPer100g ?? numberFromMacro(dish.fat) / factor),
    carbs: formatInputNumber(dish.carbsPer100g ?? numberFromMacro(dish.carbs) / factor),
    portion: isWhole ? '100' : String(portion),
    isWhole,
  };
}

function buildDish(values: EditorValues, id: number): Dish | null {
  const name = values.name.trim();
  const proteinInput = numberFromText(values.protein);
  const fatInput = numberFromText(values.fat);
  const carbsInput = numberFromText(values.carbs);
  const portionInput = values.isWhole ? 100 : numberFromText(values.portion);
  if (!name || proteinInput === null || fatInput === null || carbsInput === null || portionInput === null || (!values.isWhole && portionInput <= 0)) return null;

  const factor = values.isWhole ? 1 : portionInput / 100;
  const protein = proteinInput * factor;
  const fat = fatInput * factor;
  const carbs = carbsInput * factor;
  const calories = Math.round(protein * 4 + fat * 9 + carbs * 4);

  return {
    id,
    name,
    calories,
    portion: values.isWhole ? '1 шт' : `${formatNumber(portionInput)} г`,
    protein: `${formatNumber(protein)} г`,
    fat: `${formatNumber(fat)} г`,
    carbs: `${formatNumber(carbs)} г`,
    proteinPer100g: proteinInput,
    fatPer100g: fatInput,
    carbsPer100g: carbsInput,
    defaultPortionG: portionInput,
    isWhole: values.isWhole,
    isActive: true,
  };
}

function editorValuesFromLine(line: string): EditorValues | null {
  const separator = line.includes('\t') ? '\t' : ';';
  const parts = line.split(separator).map((part) => part.trim());
  if (parts.length === 4) parts.push('100');
  if (parts.length !== 5 || !parts[0]) return null;
  const isWhole = ['шт', 'штука', '1шт', 'piece'].includes(parts[4].toLowerCase().replace(/\s/g, ''));
  const portion = isWhole ? '100' : parts[4].replace(',', '.');
  if (numberFromText(parts[1]) === null || numberFromText(parts[2]) === null || numberFromText(parts[3]) === null || numberFromText(portion) === null) return null;
  return {
    name: parts[0],
    protein: parts[1].replace(',', '.'),
    fat: parts[2].replace(',', '.'),
    carbs: parts[3].replace(',', '.'),
    portion,
    isWhole,
  };
}

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  const copied = document.execCommand('copy');
  area.remove();
  if (!copied) throw new Error('Clipboard unavailable');
}

function DishEditor({
  initialValues,
  submitLabel,
  isModal = false,
  onSubmit,
  onCancel,
}: {
  initialValues: EditorValues;
  submitLabel: string;
  isModal?: boolean;
  onSubmit: (values: EditorValues) => string | null;
  onCancel?: () => void;
}) {
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState('');

  function update<K extends keyof EditorValues>(key: K, value: EditorValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = onSubmit(values);
    setError(result ?? '');
    if (!result && !isModal) setValues(EMPTY_VALUES);
  }

  return (
    <form className={`catalog-editor${isModal ? ' is-modal-editor' : ''}`} onSubmit={handleSubmit}>
      {isModal && (
        <div className="catalog-modal-heading">
          <h2>Редактирование блюда</h2>
          <button type="button" className="catalog-close-button" onClick={onCancel} aria-label="Закрыть форму">×</button>
        </div>
      )}

      <label className="catalog-field-row">
        <span>Название:</span>
        <input value={values.name} onChange={(event) => update('name', event.target.value)} maxLength={100} placeholder="Например, гречка с курицей" required />
      </label>
      <label className="catalog-field-row">
        <span>Белки {values.isWhole ? 'за 1 шт' : 'на 100 г'}:</span>
        <input type="number" min="0" max="1000" step="0.1" inputMode="decimal" value={values.protein} onChange={(event) => update('protein', event.target.value)} required />
      </label>
      <label className="catalog-field-row">
        <span>Жиры {values.isWhole ? 'за 1 шт' : 'на 100 г'}:</span>
        <input type="number" min="0" max="1000" step="0.1" inputMode="decimal" value={values.fat} onChange={(event) => update('fat', event.target.value)} required />
      </label>
      <label className="catalog-field-row">
        <span>Углеводы {values.isWhole ? 'за 1 шт' : 'на 100 г'}:</span>
        <input type="number" min="0" max="1000" step="0.1" inputMode="decimal" value={values.carbs} onChange={(event) => update('carbs', event.target.value)} required />
      </label>
      <label className="catalog-field-row">
        <span>Порция по умолчанию (г):</span>
        <input type="number" min="1" max="10000" step="1" inputMode="numeric" value={values.portion} onChange={(event) => update('portion', event.target.value)} disabled={values.isWhole} required={!values.isWhole} />
      </label>

      <label className="catalog-whole-row">
        <input type="checkbox" checked={values.isWhole} onChange={(event) => update('isWhole', event.target.checked)} />
        <span>Не учитывать вес (БЖУ указаны за одну штуку)</span>
      </label>
      {error && <p className="catalog-form-error" role="alert">{error}</p>}
      <div className="catalog-editor-actions">
        {isModal && <button type="button" className="catalog-secondary-button" onClick={onCancel}>Отмена</button>}
        <button type="submit" className="catalog-primary-button">{submitLabel}</button>
      </div>
    </form>
  );
}

export default function DishesPage({ dishes, dailyEntries, onDishesChange }: DishesPageProps) {
  const [editor, setEditor] = useState<number | null>(null);
  const [quickText, setQuickText] = useState('');
  const [notice, setNotice] = useState('');
  const [noticeIsError, setNoticeIsError] = useState(false);

  const referencedIds = useMemo(() => {
    const ids = new Set<number>();
    Object.values(dailyEntries).forEach((entries) => entries.forEach((entry) => {
      if (entry.id > 0) ids.add(entry.id);
    }));
    return ids;
  }, [dailyEntries]);

  const sortedDishes = useMemo(
    () => [...dishes].sort((a, b) => a.name.localeCompare(b.name, 'ru')),
    [dishes],
  );

  function showNotice(message: string, isError = false) {
    setNotice(message);
    setNoticeIsError(isError);
  }

  function saveDish(values: EditorValues, id?: number): string | null {
    const nextDish = buildDish(values, id ?? Math.max(0, ...dishes.map((dish) => dish.id)) + 1);
    if (!nextDish) return 'Проверь название, БЖУ и размер порции.';
    const duplicate = dishes.some((dish) => dish.id !== id && dish.name.trim().toLocaleLowerCase('ru-RU') === nextDish.name.toLocaleLowerCase('ru-RU'));
    if (duplicate) return 'Блюдо с таким названием уже есть в справочнике.';

    if (id === undefined) {
      onDishesChange([...dishes, nextDish]);
      showNotice('Блюдо добавлено в справочник.');
    } else {
      onDishesChange(dishes.map((dish) => dish.id === id ? { ...nextDish, id, isActive: dish.isActive !== false } : dish));
      setEditor(null);
      showNotice('Изменения сохранены.');
    }
    return null;
  }

  function addQuickList(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const lines = quickText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (!lines.length) {
      showNotice('Добавь хотя бы одну строку со списком блюд.', true);
      return;
    }

    const next = [...dishes];
    const errors: string[] = [];
    let added = 0;
    lines.forEach((line, index) => {
      const values = editorValuesFromLine(line);
      if (!values) {
        errors.push(`строка ${index + 1}: проверь формат и числа`);
        return;
      }
      if (next.some((dish) => dish.name.trim().toLocaleLowerCase('ru-RU') === values.name.toLocaleLowerCase('ru-RU'))) {
        errors.push(`строка ${index + 1}: «${values.name}» уже есть`);
        return;
      }
      const nextId = Math.max(0, ...next.map((dish) => dish.id)) + 1;
      const dish = buildDish(values, nextId);
      if (!dish) {
        errors.push(`строка ${index + 1}: некорректные значения`);
        return;
      }
      next.push(dish);
      added += 1;
    });

    if (added) onDishesChange(next);
    setQuickText('');
    showNotice(
      errors.length
        ? `Добавлено: ${added}. Пропущено: ${errors.length}. ${errors.slice(0, 3).join('; ')}`
        : `Добавлено блюд: ${added}.`,
      errors.length > 0,
    );
  }

  async function exportDishes() {
    const text = sortedDishes.map((dish) => {
      const values = valuesFromDish(dish);
      return `${dish.name}; ${values.protein}; ${values.fat}; ${values.carbs}; ${values.isWhole ? 'шт' : values.portion}`;
    }).join('\n');
    try {
      await copyText(text);
      showNotice('Список блюд скопирован.');
    } catch {
      showNotice('Не удалось скопировать список.', true);
    }
  }

  function toggleDish(dish: Dish) {
    onDishesChange(dishes.map((item) => item.id === dish.id ? { ...item, isActive: item.isActive === false } : item));
    showNotice(dish.isActive === false ? 'Блюдо снова отображается в дневнике.' : 'Блюдо скрыто из дневника.');
  }

  function deleteDish(dish: Dish) {
    if (referencedIds.has(dish.id)) {
      showNotice('Это блюдо уже есть в дневнике. Удали записи из дневника, прежде чем удалять его из справочника. Можно просто скрыть блюдо.', true);
      return;
    }
    if (!window.confirm(`Удалить блюдо «${dish.name}» из справочника?`)) return;
    onDishesChange(dishes.filter((item) => item.id !== dish.id));
    showNotice('Блюдо удалено из справочника.');
  }

  return (
    <main className="section-main catalog-page">
      <h1 className="catalog-page-title">Мои блюда</h1>

      {notice && (
        <div className={`catalog-notice${noticeIsError ? ' is-error' : ''}`} role="status">
          <span>{notice}</span>
          <button type="button" aria-label="Закрыть уведомление" onClick={() => setNotice('')}>×</button>
        </div>
      )}

      <section className="catalog-section">
        <h2>Добавить блюдо</h2>
        <DishEditor
          key="new-dish-form"
          initialValues={EMPTY_VALUES}
          submitLabel="Добавить"
          onSubmit={(values) => saveDish(values)}
        />
      </section>

      <section className="catalog-section">
        <h2>Быстрое добавление списком</h2>
        <form className="catalog-quick-form" onSubmit={addQuickList}>
          <textarea
            value={quickText}
            onChange={(event) => setQuickText(event.target.value)}
            rows={5}
            required
            placeholder={'Гречка отварная; 12,6; 3,3; 62,1; 200\nКефир; 3; 2,5; 4\nЯблоко; 0,4; 0,4; 9,8; 150'}
            aria-label="Список блюд для быстрого добавления"
          />
          <button type="submit" className="catalog-primary-button">Добавить список</button>
          <p className="catalog-quick-hint">
            Формат: название; белки; жиры; углеводы; вес. Вес можно не указывать — будет 100 г. Если вместо веса написать «шт», блюдо считается целиком без учёта веса, БЖУ указываются за штуку. Одно блюдо на строку.
          </p>
        </form>
      </section>

      <section className="catalog-section catalog-list-section">
        <h2>Список блюд</h2>
        <div className="catalog-list-actions">
          <button type="button" className="catalog-secondary-button" onClick={exportDishes}>Скопировать список блюд</button>
        </div>
        {sortedDishes.length ? (
          <div className="catalog-table-wrap">
            <table className="catalog-table">
              <thead>
                <tr>
                  <th>Название</th>
                  <th>Белки (г / 100 г или 1 шт)</th>
                  <th>Жиры (г / 100 г или 1 шт)</th>
                  <th>Углеводы (г / 100 г или 1 шт)</th>
                  <th>Порция (г) / (шт)</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {sortedDishes.map((dish) => {
                  const values = valuesFromDish(dish);
                  return (
                    <tr className={dish.isActive === false ? 'is-hidden' : ''} key={dish.id}>
                      <td className="catalog-table-name">
                        {dish.name}{dish.isActive === false && <span className="catalog-hidden-label">(скрыто)</span>}
                      </td>
                      <td>{formatNumber(Number(values.protein))}</td>
                      <td>{formatNumber(Number(values.fat))}</td>
                      <td>{formatNumber(Number(values.carbs))}</td>
                      <td>{values.isWhole ? '1 шт' : `${values.portion} г`}</td>
                      <td>
                        <div className="catalog-row-actions">
                          <button type="button" onClick={() => setEditor(dish.id)}>Изменить</button>
                          <button type="button" onClick={() => toggleDish(dish)}>{dish.isActive === false ? 'Показать' : 'Скрыть'}</button>
                          <button type="button" className="is-delete" onClick={() => deleteDish(dish)} aria-label={`Удалить ${dish.name}`}>
                            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="catalog-empty">Нет добавленных блюд</p>
        )}
      </section>

      {editor !== null && (
        <div className="catalog-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditor(null); }}>
          <section className="catalog-modal" role="dialog" aria-modal="true" aria-label="Редактирование блюда">
            <DishEditor
              key={editor}
              initialValues={valuesFromDish(dishes.find((dish) => dish.id === editor) ?? EMPTY_DISH)}
              submitLabel="Сохранить"
              isModal
              onSubmit={(values) => saveDish(values, editor)}
              onCancel={() => setEditor(null)}
            />
          </section>
        </div>
      )}
    </main>
  );
}
