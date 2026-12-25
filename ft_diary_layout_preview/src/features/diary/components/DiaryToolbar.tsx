import { useEffect, useMemo, useRef, useState } from 'react';

type DiaryToolbarProps = {
  selectedDate: string;
  onDateChange: (date: string) => void;
  onDateStep: (direction: number) => void;
  onToday: () => void;
};

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function parseDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDate(date: string): string {
  return parseDate(date).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <rect x="3" y="4.5" width="14" height="13" rx="2.5" />
      <path d="M6.5 2.8v3.4M13.5 2.8v3.4M3.5 8h13" />
      <path d="M6.5 11h.01M10 11h.01M13.5 11h.01M6.5 14.2h.01M10 14.2h.01" />
    </svg>
  );
}

function ChevronIcon({ direction }: { direction: 'left' | 'right' | 'down' }) {
  const paths = {
    left: 'M12.5 4.5 7 10l5.5 5.5',
    right: 'M7.5 4.5 13 10l-5.5 5.5',
    down: 'm5 7.5 5 5 5-5',
  };
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d={paths[direction]} />
    </svg>
  );
}

export default function DiaryToolbar({ selectedDate, onDateChange, onDateStep, onToday }: DiaryToolbarProps) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(parseDate(selectedDate)));
  const [calendarMobilePosition, setCalendarMobilePosition] = useState<{ top: number; maxHeight: number } | null>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const dateButtonRef = useRef<HTMLButtonElement>(null);
  const today = toDateKey(new Date());
  const selectedDateObject = parseDate(selectedDate);

  const calendarDays = useMemo(() => {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

    return Array.from({ length: cellCount }, (_, index) => {
      const day = index - firstWeekday + 1;
      return day > 0 && day <= daysInMonth ? new Date(year, month, day) : null;
    });
  }, [visibleMonth]);

  useEffect(() => {
    if (!calendarOpen) return;

    function updateMobileCalendarPosition() {
      if (!window.matchMedia('(max-width: 760px)').matches) {
        setCalendarMobilePosition(null);
        return;
      }

      const buttonRect = dateButtonRef.current?.getBoundingClientRect();
      if (!buttonRect) return;

      const top = Math.ceil(buttonRect.bottom + 8);
      const maxHeight = Math.max(0, Math.floor(window.innerHeight - top - 12));
      setCalendarMobilePosition({ top, maxHeight });
    }

    function handlePointerDown(event: PointerEvent) {
      if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
        setCalendarOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setCalendarOpen(false);
    }

    updateMobileCalendarPosition();
    window.addEventListener('resize', updateMobileCalendarPosition);
    window.addEventListener('scroll', updateMobileCalendarPosition, true);
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('resize', updateMobileCalendarPosition);
      window.removeEventListener('scroll', updateMobileCalendarPosition, true);
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [calendarOpen]);

  function openCalendar() {
    if (calendarOpen) {
      setCalendarOpen(false);
      return;
    }

    setVisibleMonth(startOfMonth(selectedDateObject));
    if (window.matchMedia('(max-width: 760px)').matches) {
      const buttonRect = dateButtonRef.current?.getBoundingClientRect();
      if (buttonRect) {
        const top = Math.ceil(buttonRect.bottom + 8);
        const maxHeight = Math.max(0, Math.floor(window.innerHeight - top - 12));
        setCalendarMobilePosition({ top, maxHeight });
      }
    } else {
      setCalendarMobilePosition(null);
    }
    setCalendarOpen(true);
  }

  function stepMonth(direction: number) {
    setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() + direction, 1));
  }

  function selectCalendarDate(date: Date) {
    onDateChange(toDateKey(date));
    setCalendarOpen(false);
  }

  const monthName = visibleMonth.toLocaleDateString('ru-RU', { month: 'long' });
  const year = visibleMonth.getFullYear();

  return (
    <div className="diary-toolbar">
      <div className="page-heading">
        <h1>Дневник питания</h1>
      </div>

      <div className="date-controls" aria-label="Выбор даты">
        <button type="button" className="date-arrow" aria-label="Предыдущий день" onClick={() => onDateStep(-1)}>
          <ChevronIcon direction="left" />
        </button>

        <div className="date-picker-wrap" ref={calendarRef}>
          <button
            ref={dateButtonRef}
            type="button"
            className={`date-button date-picker-button${calendarOpen ? ' is-open' : ''}`}
            aria-haspopup="dialog"
            aria-expanded={calendarOpen}
            onClick={openCalendar}
          >
            <span className="calendar-icon"><CalendarIcon /></span>
            <span className="date-current-label">{formatDate(selectedDate)}</span>
            <span className="date-caret"><ChevronIcon direction="down" /></span>
          </button>

          {calendarOpen && (
            <div
              className="date-popover"
              role="dialog"
              aria-label="Календарь выбора даты"
              style={calendarMobilePosition ? {
                top: `${calendarMobilePosition.top}px`,
                maxHeight: `${calendarMobilePosition.maxHeight}px`,
              } : undefined}
            >
              <div className="date-popover-header">
                <div className="date-month-label">
                  <strong>{monthName}</strong>
                  <span>{year}</span>
                </div>
                <div className="date-month-controls">
                  <button type="button" className="date-month-arrow" aria-label="Предыдущий месяц" onClick={() => stepMonth(-1)}>
                    <ChevronIcon direction="left" />
                  </button>
                  <button type="button" className="date-month-arrow" aria-label="Следующий месяц" onClick={() => stepMonth(1)}>
                    <ChevronIcon direction="right" />
                  </button>
                </div>
              </div>

              <div className="date-weekdays" aria-hidden="true">
                {WEEKDAYS.map((weekday) => <span key={weekday}>{weekday}</span>)}
              </div>

              <div className="date-calendar-grid">
                {calendarDays.map((date, index) => {
                  if (!date) return <span className="date-calendar-empty" key={`empty-${index}`} />;
                  const dateValue = toDateKey(date);
                  const isSelected = dateValue === selectedDate;
                  const isToday = dateValue === today;
                  return (
                    <button
                      type="button"
                      key={dateValue}
                      className={`date-day${isSelected ? ' is-selected' : ''}${isToday ? ' is-today' : ''}`}
                      aria-label={date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}
                      aria-pressed={isSelected}
                      aria-current={isToday ? 'date' : undefined}
                      onClick={() => selectCalendarDate(date)}
                    >
                      {date.getDate()}
                    </button>
                  );
                })}
              </div>

              <div className="date-popover-footer">
                <span>Выберите день</span>
                <button
                  type="button"
                  onClick={() => {
                    onToday();
                    setVisibleMonth(startOfMonth(new Date()));
                    setCalendarOpen(false);
                  }}
                >
                  Перейти к сегодня
                </button>
              </div>
            </div>
          )}
        </div>

        <button type="button" className="date-arrow" aria-label="Следующий день" onClick={() => onDateStep(1)}>
          <ChevronIcon direction="right" />
        </button>
        <button type="button" className={`today-link${selectedDate === today ? ' is-current' : ''}`} onClick={onToday} disabled={selectedDate === today}>
          Сегодня
        </button>
      </div>
    </div>
  );
}
