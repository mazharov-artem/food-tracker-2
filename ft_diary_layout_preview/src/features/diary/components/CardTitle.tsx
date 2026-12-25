import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

type CardTitleProps = {
  text: string;
  className?: string;
};

const MARQUEE_GAP = 28;
const MARQUEE_SPEED = 100;
const MIN_DURATION = 2;

export default function CardTitle({ text, className = '' }: CardTitleProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [duration, setDuration] = useState(MIN_DURATION);

  useLayoutEffect(() => {
    const heading = headingRef.current;
    const content = textRef.current;

    if (!heading || !content) return;

    const measure = () => {
      const textWidth = content.getBoundingClientRect().width;
      const availableWidth = heading.clientWidth;
      const overflowing = textWidth > availableWidth + 1;

      setIsOverflowing((current) => current === overflowing ? current : overflowing);
      if (overflowing) {
        setDuration(Math.max(MIN_DURATION, (textWidth + MARQUEE_GAP) / MARQUEE_SPEED));
      }
    };

    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(heading);
      observer.observe(content);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [text]);

  const titleStyle = isOverflowing
    ? ({ '--marquee-duration': `${duration}s` } as CSSProperties)
    : undefined;

  return (
    <h3
      ref={headingRef}
      className={`card-title${isOverflowing ? ' is-overflowing' : ''} ${className}`.trim()}
      title={text}
      style={titleStyle}
    >
      <span className="card-title-track">
        <span ref={textRef} className="card-title-copy">{text}</span>
        {isOverflowing && (
          <span className="card-title-copy" aria-hidden="true">{text}</span>
        )}
      </span>
    </h3>
  );
}
