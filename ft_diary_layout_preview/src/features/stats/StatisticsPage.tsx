import { useMemo, useState } from 'react';
import DatePicker from '../../components/DatePicker';
import { ChevronIcon } from '../../components/Icons';
import { copyText } from '../../lib/clipboard';
import { dateKey, formatNumber, parseMacro, todayKey } from '../../lib/format';
import type { DailyEntries, EatenDish } from '../../lib/types';
import './stats.css';

type DayTotals = { calories: number; protein: number; fat: number; carbs: number };

const MONTHS_RU = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const WEEKDAYS_RU = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

// Тестовые данные только для визуальной проверки таблицы декабря 2026.
// Реальные записи всегда имеют приоритет; в localStorage и экспорт не попадают.
const STATS_TEST_MONTH = '2026-12';
const STATS_TEST_DAYS: Record<number, DayTotals> = {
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

function summarize(entries: EatenDish[]): DayTotals {
  return entries.reduce((total, entry) => {
    total.calories += entry.calories * entry.quantity;
    total.protein += parseMacro(entry.protein) * entry.quantity;
    total.fat += parseMacro(entry.fat) * entry.quantity;
    total.carbs += parseMacro(entry.carbs) * entry.quantity;
    return total;
  }, { calories: 0, protein: 0, fat: 0, carbs: 0 });
}

function displayDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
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

export default function StatisticsPage({ dailyEntries }: { dailyEntries: DailyEntries }) {
  const todayKey_ = todayKey();
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [notice, setNotice] = useState('');
  const [noticeIsError, setNoticeIsError] = useState(false);

  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const currentMonthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
  const nowMonthKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const days = useMemo(() => Array.from({ length: daysInMonth }, (_, index) => {
    const date = new Date(year, month, index + 1, 12);
    const key = dateKey(date);
    const entries = dailyEntries[key] ?? [];
    const testTotals = currentMonthKey === STATS_TEST_MONTH ? STATS_TEST_DAYS[index + 1] : undefined;
    const totals = entries.length ? summarize(entries) : testTotals;
    return {
      key,
      dayNumber: index + 1,
      weekday: WEEKDAYS_RU[(date.getDay() + 6) % 7],
      isWeekend: date.getDay() === 0 || date.getDay() === 6,
      isToday: key === todayKey_,
      totals,
    };
  }), [currentMonthKey, dailyEntries, daysInMonth, month, todayKey_, year]);

  async function runExport(text: string) {
    try {
      await copyText(text);
      setNoticeIsError(false);
      setNotice('Дневник скопирован в буфер обмена.');
    } catch {
      setNoticeIsError(true);
      setNotice('Не удалось скопировать данные. Проверь разрешение браузера на буфер обмена.');
    }
  }

  async function exportToday() {
    await runExport(createExport(dailyEntries, todayKey_, todayKey_));
  }

  async function exportPeriod() {
    if (!dateFrom || !dateTo) {
      setNoticeIsError(true);
      setNotice('Укажи обе даты периода.');
      return;
    }
    if (dateFrom > dateTo) {
      setNoticeIsError(true);
      setNotice('Начальная дата не может быть позже конечной.');
      return;
    }
    await runExport(createExport(dailyEntries, dateFrom, dateTo));
  }

  async function exportAll() {
    await runExport(createExport(dailyEntries));
  }

  return (
    <main className="section-main stats-page">
      <h1>Статистика</h1>

      <section className="panel-card" aria-label="Экспорт дневника">
        <div className="stats-export-actions">
          <button type="button" className="btn btn-primary" onClick={exportToday}>Скопировать за сегодня</button>
          <button type="button" className="btn btn-secondary" onClick={exportAll}>Скопировать за всё время</button>
        </div>
        <div className="stats-export-range">
          <DatePicker withLabel="С" value={dateFrom} placeholder="Начальная дата" onChange={setDateFrom} />
          <DatePicker withLabel="По" value={dateTo} placeholder="Конечная дата" onChange={setDateTo} />
          <button type="button" className="btn btn-secondary" onClick={exportPeriod}>Скопировать за период</button>
        </div>
        {notice && <p className={`notice${noticeIsError ? ' is-error' : ''}`} role="status">{notice}</p>}
      </section>

      <section className="panel-card" aria-label="Питание за месяц">
        <div className="stats-panel-heading">
          <h2>Питание за месяц</h2>
          <div className="stats-month-nav">
            <button type="button" className="icon-button" aria-label="Предыдущий месяц" onClick={() => setVisibleMonth(new Date(year, month - 1, 1))}>
              <ChevronIcon direction="left" />
            </button>
            <strong>{`${MONTHS_RU[month]} ${year}`}</strong>
            <button type="button" className="icon-button" aria-label="Следующий месяц" onClick={() => setVisibleMonth(new Date(year, month + 1, 1))}>
              <ChevronIcon direction="right" />
            </button>
            <button
              type="button"
              className="btn btn-ghost stats-current-month"
              onClick={() => setVisibleMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}
              disabled={currentMonthKey === nowMonthKey}
            >
              Сегодня
            </button>
          </div>
        </div>
        <div className="stats-table-wrap">
          <table className="stats-table">
            <thead>
              <tr>
                <th>Дата</th>
                <th>Ккал</th>
                <th>Белки</th>
                <th>Жиры</th>
                <th>Углеводы</th>
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr key={day.key} className={`${day.totals ? '' : 'is-empty'}${day.isWeekend ? ' is-weekend' : ''}${day.isToday ? ' is-today' : ''}`}>
                  <td>
                    <span className="stats-date-number">{String(day.dayNumber).padStart(2, '0')}.{String(month + 1).padStart(2, '0')}</span>
                    <span className="stats-weekday">{day.weekday}</span>
                  </td>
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
