type CardTitleProps = {
  text: string;
  className?: string;
};

export default function CardTitle({ text, className = '' }: CardTitleProps) {
  return (
    <h3 className={`card-title ${className}`.trim()} title={text}>
      <span className="card-title-text">{text}</span>
    </h3>
  );
}
