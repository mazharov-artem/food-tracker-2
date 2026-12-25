import { useLayoutEffect, useRef } from 'react';
import type { AddFeedback } from '../types';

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
  const contentRef = useRef<HTMLDivElement>(null);
  const textAnimationRef = useRef<Animation | null>(null);
  const summaryAnimationRef = useRef<Animation | null>(null);
  const flashAnimationRef = useRef<Animation | null>(null);

  const nutrients = [
    { label: 'Белки', value: protein, tone: 'protein' },
    { label: 'Жиры', value: fat, tone: 'fat' },
    { label: 'Углеводы', value: carbs, tone: 'carbs' },
  ];

  const latestFeedback = feedbackEvents[feedbackEvents.length - 1];
  const isRemoval = latestFeedback?.kind === 'remove';
  const lastAnimatedFeedbackId = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (!latestFeedback || latestFeedback.id === lastAnimatedFeedbackId.current) return;
    lastAnimatedFeedbackId.current = latestFeedback.id;

    const summary = summaryRef.current;
    const flash = flashRef.current;
    const content = contentRef.current;
    if (!summary || !flash || !content) return;

    const color = isRemoval ? 'rgba(255, 91, 119, 0.78)' : 'rgba(174, 245, 105, 0.78)';
    const borderPeak = isRemoval ? 'rgba(255, 102, 126, 1)' : 'rgba(190, 255, 125, 1)';
    const shadowPeak = isRemoval
      ? '0 0 0 2px rgba(255, 75, 104, 0.48), 0 0 24px rgba(255, 64, 96, 0.42)'
      : '0 0 0 2px rgba(190, 255, 125, 0.58), 0 0 26px rgba(169, 245, 94, 0.48)';

    // Считываем текущий кадр до отмены предыдущей анимации: новый импульс
    // продолжится с видимого состояния, а не будет мигать из начального кадра.
    const flashStyle = window.getComputedStyle(flash);
    const currentFlashOpacity = Number.parseFloat(flashStyle.opacity) || 0;
    const currentFlashColor = flashStyle.backgroundColor;
    const summaryStyle = window.getComputedStyle(summary);
    const currentBorder = summaryStyle.borderColor;
    const currentShadow = summaryStyle.boxShadow;
    const currentTextFilter = window.getComputedStyle(content).filter;

    flashAnimationRef.current?.cancel();
    summaryAnimationRef.current?.cancel();
    textAnimationRef.current?.cancel();

    const baseSummaryStyle = window.getComputedStyle(summary);
    const baseBorder = baseSummaryStyle.borderColor;
    const baseShadow = baseSummaryStyle.boxShadow;

    flashAnimationRef.current = flash.animate([
      { opacity: currentFlashOpacity, backgroundColor: currentFlashColor },
      { opacity: 0.82, backgroundColor: color, offset: 0.16 },
      { opacity: 0, backgroundColor: color },
    ], {
      duration: 820,
      easing: 'cubic-bezier(0.18, 0.72, 0.28, 1)',
      fill: 'none',
    });

    summaryAnimationRef.current = summary.animate([
      { borderColor: currentBorder, boxShadow: currentShadow },
      { borderColor: borderPeak, boxShadow: shadowPeak, offset: 0.18 },
      { borderColor: baseBorder, boxShadow: baseShadow },
    ], {
      duration: 820,
      easing: 'cubic-bezier(0.18, 0.72, 0.28, 1)',
      fill: 'none',
    });

    textAnimationRef.current = content.animate([
      { filter: currentTextFilter },
      { filter: `brightness(1.62) drop-shadow(0 0 8px ${color})`, offset: 0.18 },
      { filter: 'none' },
    ], {
      duration: 820,
      easing: 'cubic-bezier(0.18, 0.72, 0.28, 1)',
      fill: 'none',
    });
  }, [latestFeedback?.id, latestFeedback?.kind]);

  return (
    <div className="summary-block">
      <div className="calorie-summary" ref={summaryRef}>
        <span ref={flashRef} className="calorie-summary-flash" aria-hidden="true" />
        <div className="nutrition-summary-content" ref={contentRef}>
          <div className="calorie-total">
            <span className="summary-label">Съедено за день</span>
            <div className="calorie-value-row">
              <div className="calorie-value-cluster">
                <div className="calorie-value">{calories.toLocaleString('ru-RU')} <small>ккал</small></div>
                <div className="calorie-additions-desktop" aria-hidden="true">
                  {feedbackEvents.map((event) => (
                    <span
                      key={event.id}
                      className={`calorie-addition-desktop ${event.kind === 'remove' ? 'is-remove' : 'is-add'}`}
                      style={{ left: `${((event.id - 1) % 4) * 26}px` }}
                    >
                      {`${event.kind === 'remove' ? '−' : '+'}${event.calories.toLocaleString('ru-RU')}`}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="macro-grid" aria-label="Итоги по белкам, жирам и углеводам">
            {nutrients.map((item) => (
              <div className={`macro-card ${item.tone}`} key={item.label}>
                <span>{item.label}</span>
                <strong>
                  <span className="macro-value-desktop">{item.value.replace(/\s*г$/, '')}</span>
                  <span className="macro-value-compact">{formatWholeMacro(item.value)}</span>
                  <span className="macro-unit"> г</span>
                </strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
