type NutritionRowProps = {
  protein: string;
  fat: string;
  carbs: string;
};

export default function NutritionRow({ protein, fat, carbs }: NutritionRowProps) {
  return (
    <div className="nutrition-row">
      <div><span>Б</span><strong>{protein}</strong></div>
      <div><span>Ж</span><strong>{fat}</strong></div>
      <div><span>У</span><strong>{carbs}</strong></div>
    </div>
  );
}
