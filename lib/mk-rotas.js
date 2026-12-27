// Rotas com o desenho do mockup: cabeçalho próprio (Topbar) e barra inferior de 4 itens (BottomNav).
export const MK_ROTAS = [
  [/^\/ecossistema\/painel$/, 'Painel do Criador'],
  [/^\/ads$/, 'Sokofy'],
  [/^\/promote$/, 'Sokofy'],
  [/^\/aprender$/, 'Sokofy'],
  [/^\/eventos$/, 'Sokofy'],
  [/^\/vagas$/, 'Sokofy'],
  [/^\/servicos$/, 'Sokofy'],
  [/^\/soko-verification$/, 'Sokofy'],
  [/^\/definicoes$/, 'Configurações'],
];
export const rotaMk = (c) => MK_ROTAS.find(([r]) => r.test(c));
// Como no mockup: Promote, Eventos e Configurações não têm barra inferior.
export const semBarraMk = (c) => /^\/(promote|eventos|definicoes)$/.test(c);
