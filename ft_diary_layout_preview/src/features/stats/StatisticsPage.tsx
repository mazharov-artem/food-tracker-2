import { useEffect, useMemo, useRef, useState } from 'react';
import type { EatenDish } from '../diary/types';
import './stats.css';

type DailyEntries = Record<string, EatenDish[]>;
type StatisticsPageProps = { dailyEntries: DailyEntries };
type DayTotals = { calories: number; protein: number; fat: number; carbs: number; entries: EatenDish[] };

const MONTHS_RU = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const WEEKDAYS_RU = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

// Временные данные только для визуальной проверки таблицы декабря 2026.
// Реальные записи всегда имеют приоритет; значения не сохраняются в localStorage.
const STATS_TEST_MONTH = '2026-12';
const STATS_TEST_DAYS: Record<number, Omit<DayTotals, 'entries'>> = {
  1: { calories: 1850, protein: 112.5, fat: 62.3, carbs: 190.8 },
  2: { calories: 2375, protein: 145.2, fat: 78.4, carbs: 256.1 },
  3: { calories: 1980, protein: 98.6, fat: 71.2, carbs: 218.4 },
  5: { calories: 3200, protein: 184.7, fat: 108.5, carbs: 342.9 },
  6: { calories: 1460, protein: 86.3, fat: 49.8, carbs: 151.6 },
  7: { calories: 2745, protein: 163.1, fat: 92.7, carbs: 287.5 },
  8: { calories: 2150, protein: 121.8, fat: 74.6, carbs: 231.2 },
  10: { calories: 999, protein: 54.2, fat: 31.7, carbs: 128.9 },
  11: { calories: 4100, protein: 220.4, fat: 142.8, carbs: 468.6 },
  12: { calories: 1875, protein: 105.7, fat: 65.1, carbs: 201.3 },
  13: { calories: 2560, protein: 151.6, fat: 88.2, carbs: 274.7 },
  15: { calories: 2300, protein: 132.4, fat: 79.9, carbs: 245.6 },
  16: { calories: 1725, protein: 94.8, fat: 58.6, carbs: 189.2 },
  17: { calories: 2890, protein: 176.3, fat: 96.4, carbs: 298.1 },
  18: { calories: 3450, protein: 201.8, fat: 119.7, carbs: 367.4 },
  20: { calories: 2050, protein: 118.2, fat: 69.5, carbs: 219.8 },
  21: { calories: 2250, protein: 137.9, fat: 76.3, carbs: 232.5 },
  22: { calories: 1530, protein: 91.4, fat: 51.2, carbs: 163.7 },
  23: { calories: 3015, protein: 190.6, fat: 104.3, carbs: 309.8 },
  25: { calories: 2480, protein: 148.7, fat: 83.6, carbs: 267.2 },
  26: { calories: 1910, protein: 109.5, fat: 66.8, carbs: 204.1 },
  27: { calories: 2780, protein: 168.2, fat: 94.7, carbs: 291.6 },
  28: { calories: 1640, protein: 93.6, fat: 55.4, carbs: 178.3 },
  30: { calories: 2325, protein: 139.8, fat: 81.2, carbs: 239.5 },
  31: { calories: 3575, protein: 214.6, fat: 126.9, carbs: 382.7 },
};

function StatsChevronIcon({ direction }: { direction: 'left' | 'right' }) {
  const path = direction === 'left' ? 'M12.5 4.5 7 10l5.5 5.5' : 'M7.5 4.5 13 10l-5.5 5.5';
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d={path} /></svg>;
}

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function parseMacro(value: string): number {
  const parsed = Number.parseFloat(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatNumber(value: number): string {
  return value.toLocaleString('ru-RU', { maximumFractionDigits: 1 });
}

function summarize(entries: EatenDish[]): DayTotals {
  return entries.reduce((total, entry) => {
    total.calories += entry.calories * entry.quantity;
    total.protein += parseMacro(entry.protein) * entry.quantity;
    total.fat += parseMacro(entry.fat) * entry.quantity;
    total.carbs += parseMacro(entry.carbs) * entry.quantity;
    return total;
  }, { calories: 0, protein: 0, fat: 0, carbs: 0, entries });
}

function displayDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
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

function createExport(entriesByDate: DailyEntries, from?: string, to?: string): string {
  const dates = Object.keys(entriesByDate).filter((date) => entriesByDate[date]?.length)
    .filter((date) => (!from || date >= from) && (!to || date <= to))
    .sort();
  const lines = ['=== ДНЕВНИК ПИТАНИЯ ==='];
  if (dates.length) lines.push(`Период: ${displayDate(dates[0])} — ${displayDate(dates[dates.length - 1])}`);
  lines.push('');

  let caloriesAll = 0;
  for (const date of dates) {
    const entries = entriesByDate[date] ?? [];
    const totals = summarize(entries);
    const calculatedCalories = entries.filter((entry) => entry.id > 0).reduce((sum, entry) => sum + entry.calories * entry.quantity, 0);
    const manualCalories = entries.filter((entry) => entry.id < 0).reduce((sum, entry) => sum + entry.calories * entry.quantity, 0);
    caloriesAll += totals.calories;
    lines.push(`--- ${displayDate(date)} ---`);
    lines.push(`Калории: ${Math.round(totals.calories)} (рассчитано ${Math.round(calculatedCalories)} + вручную ${Math.round(manualCalories)})`);
    lines.push(`Б: ${formatNumber(totals.protein)} г | Ж: ${formatNumber(totals.fat)} г | У: ${formatNumber(totals.carbs)} г`);
    lines.push('Съедено:');
    for (const entry of entries) {
      if (entry.id < 0) {
        lines.push(`  - Вручную: ${entry.name} — ${Math.round(entry.calories * entry.quantity)} ккал`);
      } else {
        const weightPart = /г/i.test(entry.portion) ? `, ${entry.portion}` : '';
        lines.push(`  - ${entry.name} x${entry.quantity}${weightPart} — ${Math.round(entry.calories * entry.quantity)} ккал (Б${formatNumber(parseMacro(entry.protein) * entry.quantity)} Ж${formatNumber(parseMacro(entry.fat) * entry.quantity)} У${formatNumber(parseMacro(entry.carbs) * entry.quantity)})`);
      }
    }
    lines.push('');
  }
  if (dates.length) {
    lines.push('=== ИТОГО ЗА ПЕРИОД ===');
    lines.push(`Дней с записями: ${dates.length}`);
    lines.push(`Всего калорий: ${Math.round(caloriesAll)}`);
    lines.push(`В среднем в день: ${Math.round(caloriesAll / dates.length)}`);
  } else {
    lines.push('За выбранный период записей нет.');
  }
  return lines.join('\n');
}

type StatsDatePickerProps = {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
};

function StatsDatePicker({ label, value, placeholder, onChange }: StatsDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const initial = value ? new Date(`${value}T12:00:00`) : new Date();
    return new Date(initial.getFullYear(), initial.getMonth(), 1);
  });
  const rootRef = useRef<HTMLDivElement>(null);
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  const calendarDays = Array.from({ length: cellCount }, (_, index) => {
    const day = index - firstWeekday + 1;
    return day > 0 && day <= daysInMonth ? new Date(year, month, day, 12) : null;
  });
  const today = dateKey(new Date());

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function toggleCalendar() {
    if (!open) {
      const initial = value ? new Date(`${value}T12:00:00`) : new Date();
      setVisibleMonth(new Date(initial.getFullYear(), initial.getMonth(), 1));
    }
    setOpen((current) => !current);
  }

  return (
    <div className="stats-date-field" ref={rootRef}>
      <span className="stats-date-field-label">{label}</span>
      <button type="button" className={`stats-date-button${open ? ' is-open' : ''}`} onClick={toggleCalendar} aria-haspopup="dialog" aria-expanded={open}>
        <svg className="stats-date-calendar-icon" viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="5" width="14" height="12" rx="2"/><path d="M6.5 3.5v3M13.5 3.5v3M3 8.5h14"/></svg>
        <span>{value ? displayDate(value) : placeholder}</span>
        <svg className="stats-date-caret" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.5 5 5 5-5"/></svg>
      </button>
      {open && (
        <div className="stats-date-popover" role="dialog" aria-label={`Выбор даты: ${label}`}>
          <div className="stats-date-popover-header">
            <div className="stats-date-month-label">
              <strong>{MONTHS_RU[month]}</strong><span>{year}</span>
            </div>
            <div className="stats-date-month-controls">
              <button type="button" aria-label="Предыдущий месяц" onClick={() => setVisibleMonth((previous) => new Date(previous.getFullYear(), previous.getMonth() - 1, 1))}><StatsChevronIcon direction="left" /></button>
              <button type="button" aria-label="Следующий месяц" onClick={() => setVisibleMonth((previous) => new Date(previous.getFullYear(), previous.getMonth() + 1, 1))}><StatsChevronIcon direction="right" /></button>
            </div>
          </div>
          <div className="stats-date-weekdays">{WEEKDAYS_RU.map((weekday) => <span key={weekday}>{weekday}</span>)}</div>
          <div className="stats-date-grid">
            {calendarDays.map((date, index) => {
              if (!date) return <span className="stats-date-empty" key={`empty-${index}`} />;
              const key = dateKey(date);
              const selected = key === value;
              const isToday = key === today;
              return <button type="button" key={key} className={`stats-date-day${selected ? ' is-selected' : ''}${isToday ? ' is-today' : ''}`} aria-pressed={selected} onClick={() => { onChange(key); setOpen(false); }}>{date.getDate()}</button>;
            })}
          </div>
          <div className="stats-date-popover-footer">
            <span>Выберите день</span>
            <button type="button" onClick={() => { onChange(today); setVisibleMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); setOpen(false); }}>Сегодня</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StatisticsPage({ dailyEntries }: StatisticsPageProps) {
  const todayKey = dateKey(new Date());
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [exportNotice, setExportNotice] = useState('');
  const [exportError, setExportError] = useState(false);

  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const currentMonthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days = useMemo(() => Array.from({ length: daysInMonth }, (_, index) => {
    const date = new Date(year, month, index + 1, 12);
    const key = dateKey(date);
    const entries = dailyEntries[key] ?? [];
    const testTotals = currentMonthKey === STATS_TEST_MONTH ? STATS_TEST_DAYS[index + 1] : undefined;
    const totals = entries.length ? summarize(entries) : testTotals ? { ...testTotals, entries: [] } : null;
    return { key, date, dayNumber: index + 1, weekday: WEEKDAYS_RU[(date.getDay() + 6) % 7], isWeekend: date.getDay() === 0 || date.getDay() === 6, isToday: key === todayKey, totals };
  }), [currentMonthKey, dailyEntries, daysInMonth, month, todayKey, year]);

  function shiftMonth(direction: number) {
    setVisibleMonth((previous) => new Date(previous.getFullYear(), previous.getMonth() + direction, 1));
  }

  async function exportToday() {
    await runExport(createExport(dailyEntries, todayKey, todayKey));
  }

  async function exportPeriod() {
    if (!dateFrom || !dateTo) {
      setExportError(true);
      setExportNotice('Укажи обе даты периода.');
      return;
    }
    if (dateFrom > dateTo) {
      setExportError(true);
      setExportNotice('Начальная дата не может быть позже конечной.');
      return;
    }
    await runExport(createExport(dailyEntries, dateFrom, dateTo));
  }

  async function exportAll() {
    await runExport(createExport(dailyEntries));
  }

  async function runExport(text: string) {
    try {
      await copyText(text);
      setExportError(false);
      setExportNotice('Дневник скопирован в буфер обмена.');
    } catch {
      setExportError(true);
      setExportNotice('Не удалось скопировать данные. Проверь разрешение браузера на буфер обмена.');
    }
  }

  const monthLabel = `${MONTHS_RU[month]} ${year}`;

  return (
    <main className="section-main stats-page">
      <div className="stats-page-heading">
        <h1>Статистика</h1>
      </div>

      <section className="stats-export-panel" aria-label="Экспорт дневника">
        <div className="stats-export-actions">
          <button type="button" className="stats-export-button" onClick={exportToday}>Скопировать за сегодня</button>
          <button type="button" className="stats-export-button" onClick={exportAll}>Скопировать за всё время</button>
        </div>
        <div className="stats-export-range">
          <StatsDatePicker label="С" value={dateFrom} placeholder="Начальная дата" onChange={setDateFrom} />
          <StatsDatePicker label="По" value={dateTo} placeholder="Конечная дата" onChange={setDateTo} />
          <button type="button" className="stats-export-button" onClick={exportPeriod}>Скопировать за период</button>
        </div>
        {exportNotice && <p className={`stats-export-notice${exportError ? ' is-error' : ''}`} role="status">{exportNotice}</p>}
      </section>

      <section className="stats-panel stats-month-panel">
        <div className="stats-panel-heading">
          <h2>Питание за месяц</h2>
          <div className="stats-month-nav">
            <button type="button" aria-label="Предыдущий месяц" onClick={() => shiftMonth(-1)}>‹</button>
            <strong>{monthLabel}</strong>
            <button type="button" aria-label="Следующий месяц" onClick={() => shiftMonth(1)}>›</button>
            <button type="button" className="stats-current-month" onClick={() => setVisibleMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))} disabled={currentMonthKey === `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`}>Сегодня</button>
          </div>
        </div>
        <div className="stats-table-wrap">
          <table className="stats-table">
            <thead><tr><th>Дата</th><th>Ккал</th><th>Белки</th><th>Жиры</th><th>Углеводы</th></tr></thead>
            <tbody>
              {days.map((day) => (
                <tr key={day.key} className={`${day.totals ? '' : 'is-empty'}${day.isWeekend ? ' is-weekend' : ''}${day.isToday ? ' is-today' : ''}`}>
                  <td><span className="stats-date-number">{String(day.dayNumber).padStart(2, '0')}.{String(month + 1).padStart(2, '0')}</span><span className="stats-weekday">{day.weekday}</span></td>
                  <td className="stats-calories-cell">{day.totals ? Math.round(day.totals.calories).toLocaleString('ru-RU') : '—'}</td>
                  <td>{day.totals ? formatNumber(day.totals.protein) : '—'}</td>
                  <td>{day.totals ? formatNumber(day.totals.fat) : '—'}</td>
                  <td>{day.totals ? formatNumber(day.totals.carbs) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
