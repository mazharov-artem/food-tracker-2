import type { Dish, EatenDish } from './types';

export const demoDishes: Dish[] = [
  { id: 1, name: 'Яичница с сосиской', calories: 428, portion: '250 г', protein: '22,4 г', fat: '34,1 г', carbs: '2,8 г' },
  { id: 2, name: 'Овсяная каша на молоке', calories: 286, portion: '300 г', protein: '10,2 г', fat: '9,4 г', carbs: '39,6 г' },
  { id: 3, name: 'Пельмени домашние', calories: 560, portion: '200 г', protein: '18,5 г', fat: '24,0 г', carbs: '62,0 г' },
  { id: 4, name: 'Творог с бананом и мёдом', calories: 342, portion: '220 г', protein: '25,1 г', fat: '8,2 г', carbs: '39,5 г' },
  { id: 5, name: 'Гречка с курицей', calories: 475, portion: '320 г', protein: '31,0 г', fat: '13,5 г', carbs: '54,0 г' },
  { id: 6, name: 'Бутерброды с плавленым сыром', calories: 315, portion: '140 г', protein: '11,2 г', fat: '17,6 г', carbs: '27,4 г' },
  { id: 7, name: 'Рис с курицей и овощами', calories: 390, portion: '280 г', protein: '26,0 г', fat: '9,5 г', carbs: '48,0 г' },
  { id: 8, name: 'Макароны с сыром', calories: 445, portion: '250 г', protein: '16,5 г', fat: '17,0 г', carbs: '56,0 г' },
  { id: 9, name: 'Блины со сметаной', calories: 365, portion: '180 г', protein: '9,8 г', fat: '16,2 г', carbs: '45,0 г' },
  { id: 10, name: 'Куриная грудка с картофелем', calories: 410, portion: '300 г', protein: '34,0 г', fat: '11,0 г', carbs: '39,0 г' },
  { id: 11, name: 'Омлет с помидорами', calories: 275, portion: '200 г', protein: '17,0 г', fat: '20,0 г', carbs: '4,5 г' },
  { id: 12, name: 'Сырники со сметаной', calories: 385, portion: '200 г', protein: '19,0 г', fat: '18,0 г', carbs: '35,0 г' },
  { id: 13, name: 'Салат Цезарь с курицей', calories: 330, portion: '220 г', protein: '23,0 г', fat: '18,0 г', carbs: '17,0 г' },
  { id: 14, name: 'Йогурт с гранолой', calories: 295, portion: '230 г', protein: '12,0 г', fat: '8,0 г', carbs: '42,0 г' },
  { id: 15, name: 'Суп куриный с лапшой', calories: 185, portion: '300 г', protein: '13,0 г', fat: '6,0 г', carbs: '19,0 г' },
  { id: 16, name: 'Рисовая каша на молоке', calories: 310, portion: '300 г', protein: '8,5 г', fat: '8,0 г', carbs: '50,0 г' },
  { id: 17, name: 'Тосты с арахисовой пастой', calories: 420, portion: '120 г', protein: '14,0 г', fat: '22,0 г', carbs: '42,0 г' },
  { id: 18, name: 'Запечённая рыба с рисом', calories: 365, portion: '280 г', protein: '29,0 г', fat: '10,0 г', carbs: '38,0 г' },
  { id: 19, name: 'Запечённая куриная грудка с картофелем и овощами', calories: 465, portion: '340 г', protein: '39,0 г', fat: '12,5 г', carbs: '43,0 г' },
  { id: 20, name: 'Макароны из твёрдых сортов с курицей и сливочным соусом', calories: 520, portion: '320 г', protein: '31,0 г', fat: '18,0 г', carbs: '58,0 г' },
  { id: 21, name: 'Овсяная каша на молоке с бананом, орехами и мёдом', calories: 430, portion: '330 г', protein: '13,5 г', fat: '16,0 г', carbs: '58,0 г' },
  { id: 22, name: 'Домашние сырники из творога со сметаной и ягодным джемом', calories: 445, portion: '240 г', protein: '22,0 г', fat: '19,0 г', carbs: '46,0 г' },
  { id: 23, name: 'Гречка с тушёной говядиной и овощами в томатном соусе', calories: 485, portion: '350 г', protein: '32,0 г', fat: '17,0 г', carbs: '49,0 г' },
  { id: 24, name: 'Большой бутерброд с ветчиной, сыром, яйцом и свежими овощами', calories: 390, portion: '210 г', protein: '21,0 г', fat: '20,0 г', carbs: '31,0 г' },
  { id: 25, name: 'Рисовая запеканка с курицей, брокколи и тёртым сыром', calories: 460, portion: '310 г', protein: '34,0 г', fat: '14,0 г', carbs: '47,0 г' },
  { id: 26, name: 'Творожный десерт с натуральным йогуртом, клубникой и гранолой', calories: 355, portion: '260 г', protein: '20,0 г', fat: '9,0 г', carbs: '46,0 г' },
  { id: 27, name: 'Картофельное пюре с домашними котлетами и грибной подливой', calories: 535, portion: '360 г', protein: '27,0 г', fat: '27,0 г', carbs: '45,0 г' },
  { id: 28, name: 'Салат из свежих овощей с курицей, яйцом и чесночным соусом', calories: 315, portion: '290 г', protein: '28,0 г', fat: '16,0 г', carbs: '15,0 г' },
];

export function createDemoEntries(demoDate: string): Record<string, EatenDish[]> {
  return {
    [demoDate]: [
      { ...demoDishes[0], quantity: 1 },
      { ...demoDishes[1], quantity: 2 },
      { ...demoDishes[5], quantity: 1 },
      { ...demoDishes[3], quantity: 1 },
    ],
  };
}
