import { useLayoutEffect, useRef } from 'react';
import type { AddFeedback } from '../../../lib/types';

type NutritionSummaryProps = {
  calories: number;
  protein: string;
  fat: string;
  carbs: string;
  feedbackEvents: AddFeedback[];
};

function formatWholeMacro(value: string): string {
  const normalized = value
    .replace(/\s*г$/i, '')
    .replace(/[\s\u00a0\u202f]/g, '')
    .replace(',', '.');
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? Math.round(parsed).toLocaleString('ru-RU') : '0';
}

export default function NutritionSummary({ calories, protein, fat, carbs, feedbackEvents }: NutritionSummaryProps) {
  const summaryRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLSpanElement>(null);
  const lastFeedbackId = useRef<number | null>(null);

  const latestFeedback = feedbackEvents[feedbackEvents.length - 1];
  const isRemoval = latestFeedback?.kind === 'remove';

  const nutrients = [
    { label: 'Белки', value: protein },
    { label: 'Жиры', value: fat },
    { label: 'Углеводы', value: carbs },
  ];

  useLayoutEffect(() => {
    if (!latestFeedback || latestFeedback.id === lastFeedbackId.current) return;
    lastFeedbackId.current = latestFeedback.id;

    const summary = summaryRef.current;
    const flash = flashRef.current;
    if (!summary || !flash) return;

    const color = isRemoval ? 'rgba(227, 132, 143, 0.7)' : 'rgba(127, 201, 143, 0.7)';

    const summaryStyle = window.getComputedStyle(summary);
    const currentBorder = summaryStyle.borderColor;
    const currentFlashOpacity = window.getComputedStyle(flash).opacity;

    const animation = summary.animate(
      [
        { borderColor: currentBorder },
        { borderColor: color, offset: 0.2 },
        { borderColor: summaryStyle.borderColor },
      ],
      { duration: 700, easing: 'ease-out' },
    );
    const flashAnimation = flash.animate(
      [
        { opacity: currentFlashOpacity },
        { opacity: 0.7, offset: 0.18 },
        { opacity: 0 },
      ],
      { duration: 700, easing: 'ease-out' },
    );
    flash.style.backgroundColor = color;

    return () => {
      animation.cancel();
      flashAnimation.cancel();
    };
  }, [latestFeedback?.id, isRemoval]);

  return (
    <div className="summary-block">
      <div className="calorie-summary" ref={summaryRef}>
        <span ref={flashRef} className="calorie-summary-flash" aria-hidden="true" />
        <div className="calorie-total">
          <span className="summary-label">Съедено за день</span>
          <div className="calorie-value">
            {calories.toLocaleString('ru-RU')} <small>ккал</small>
          </div>
        </div>

        <div className="macro-grid" aria-label="Итоги по белкам, жирам и углеводам">
          {nutrients.map((item) => (
            <div className="macro-card" key={item.label}>
              <span>{item.label}</span>
              <strong>
                <span className="macro-value-compact">{formatWholeMacro(item.value)}</span>
                <span className="macro-unit"> г</span>
              </strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
