// 8 fundos fixos (gradientes) para posts só de texto. `id` é o que se guarda em `backgroundId` no post:
// NUNCA mudar a ordem nem remover um id já usado, só acrescentar no fim (portado de POST_BACKGROUNDS em js/app.js).
export const POST_FUNDOS = [
  { id: 1, css: 'linear-gradient(135deg,#16A34A,#0D7A38)' },
  { id: 2, css: 'linear-gradient(135deg,#D4A017,#B8860B)' },
  { id: 3, css: 'linear-gradient(135deg,#0B8F6A,#065F46)' },
  { id: 4, css: 'linear-gradient(135deg,#1E3A8A,#1E40AF)' },
  { id: 5, css: 'linear-gradient(135deg,#701A75,#581C87)' },
  { id: 6, css: 'linear-gradient(135deg,#0F766E,#134E4A)' },
  { id: 7, css: 'linear-gradient(135deg,#BE123C,#881337)' },
  { id: 8, css: 'linear-gradient(135deg,#334155,#0F172A)' },
];
export const fundoPorId = (id) => POST_FUNDOS.find((b) => b.id === Number(id)) || POST_FUNDOS[0];
