// Rotas com o desenho do mockup: cabeçalho próprio (Topbar) e barra inferior de 4 itens (BottomNav).
export const MK_ROTAS = [
  [/^\/ecossistema\/painel$/, 'Painel do Criador'],
  [/^\/ads$/, 'Sokofy Ads'],
  [/^\/promote$/, 'Sokofy Promote'],
  [/^\/aprender$/, 'Soko Learn'],
  [/^\/eventos$/, 'Soko Events'],
  [/^\/vagas$/, 'Soko Jobs'],
  [/^\/servicos$/, 'Soko Services'],
  [/^\/soko-verification$/, 'Verification'],
  [/^\/definicoes$/, 'Configurações'],
];
export const rotaMk = (c) => MK_ROTAS.find(([r]) => r.test(c));
// Como no mockup: Promote, Eventos e Configurações não têm barra inferior.
export const semBarraMk = (c) => /^\/(promote|eventos|definicoes)$/.test(c);
