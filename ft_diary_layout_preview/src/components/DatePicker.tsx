import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarIcon, ChevronIcon } from './Icons';
import { dateKey, displayDate, formatDateLong, parseDateKey, todayKey } from '../lib/format';

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

type DatePickerProps = {
  value: string;
  placeholder?: string;
  withLabel?: string;
  format?: 'long' | 'short';
  onChange: (value: string) => void;
};

function monthOf(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export default function DatePicker({ value, placeholder = 'Выберите дату', withLabel, format = 'short', onChange }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => monthOf(value ? parseDateKey(value) : new Date()));
  const rootRef = useRef<HTMLDivElement>(null);

  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const today = todayKey();

  const calendarDays = useMemo(() => {
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
    return Array.from({ length: cellCount }, (_, index) => {
      const day = index - firstWeekday + 1;
      return day > 0 && day <= daysInMonth ? new Date(year, month, day, 12) : null;
    });
  }, [year, month]);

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
    if (open) {
      setOpen(false);
      return;
    }
    setVisibleMonth(monthOf(value ? parseDateKey(value) : new Date()));
    setOpen(true);
  }

  function selectDay(date: Date) {
    onChange(dateKey(date));
    setOpen(false);
  }

  const shownValue = value ? (format === 'long' ? formatDateLong(value) : displayDate(value)) : placeholder;

  return (
    <div className="date-field" ref={rootRef}>
      {withLabel && <span className="date-field-label">{withLabel}</span>}
      <button
        type="button"
        className={`date-field-button${open ? ' is-open' : ''}`}
        onClick={toggleCalendar}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <CalendarIcon className="date-field-calendar-icon" />
        <span className="date-field-value">{shownValue}</span>
        <ChevronIcon direction="down" />
      </button>

      {open && (
        <div className="date-popover" role="dialog" aria-label="Календарь выбора даты">
          <div className="date-popover-header">
            <div className="date-month-label">
              <strong>{visibleMonth.toLocaleDateString('ru-RU', { month: 'long' })}</strong>
              <span>{year}</span>
            </div>
            <div className="date-month-controls">
              <button type="button" className="icon-button" aria-label="Предыдущий месяц" onClick={() => setVisibleMonth(new Date(year, month - 1, 1))}>
                <ChevronIcon direction="left" />
              </button>
              <button type="button" className="icon-button" aria-label="Следующий месяц" onClick={() => setVisibleMonth(new Date(year, month + 1, 1))}>
                <ChevronIcon direction="right" />
              </button>
            </div>
          </div>

          <div className="date-weekdays" aria-hidden="true">
            {WEEKDAYS.map((weekday) => <span key={weekday}>{weekday}</span>)}
          </div>

          <div className="date-calendar-grid">
            {calendarDays.map((date, index) => {
              if (!date) return <span className="date-day-empty" key={`empty-${index}`} />;
              const key = dateKey(date);
              const isSelected = key === value;
              const isToday = key === today;
              return (
                <button
                  type="button"
                  key={key}
                  className={`date-day${isSelected ? ' is-selected' : ''}${isToday ? ' is-today' : ''}`}
                  aria-label={date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}
                  aria-pressed={isSelected}
                  aria-current={isToday ? 'date' : undefined}
                  onClick={() => selectDay(date)}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>

          <div className="date-popover-footer">
            <span>Выберите день</span>
            <button type="button" onClick={() => { onChange(today); setVisibleMonth(monthOf(new Date())); setOpen(false); }}>
              Перейти к сегодня
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
