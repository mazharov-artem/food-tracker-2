import DatePicker from '../../../components/DatePicker';
import { ChevronIcon } from '../../../components/Icons';
import { formatDateLong, todayKey } from '../../../lib/format';

type DiaryToolbarProps = {
  selectedDate: string;
  onDateChange: (date: string) => void;
  onDateStep: (direction: number) => void;
};

export default function DiaryToolbar({ selectedDate, onDateChange, onDateStep }: DiaryToolbarProps) {
  const today = todayKey();

  return (
    <div className="diary-toolbar">
      <h1>Дневник питания</h1>

      <div className="date-controls" aria-label="Выбор даты">
        <button type="button" className="icon-button" aria-label="Предыдущий день" onClick={() => onDateStep(-1)}>
          <ChevronIcon direction="left" />
        </button>

        <div className="date-controls-picker">
          <DatePicker value={selectedDate} onChange={onDateChange} />
        </div>

        <button type="button" className="icon-button" aria-label="Следующий день" onClick={() => onDateStep(1)}>
          <ChevronIcon direction="right" />
        </button>
        <button
          type="button"
          className="btn btn-secondary today-button"
          onClick={() => onDateChange(today)}
          disabled={selectedDate === today}
        >
          Сегодня
        </button>
      </div>

      <span className="visually-hidden">{formatDateLong(selectedDate)}</span>
    </div>
  );
}
