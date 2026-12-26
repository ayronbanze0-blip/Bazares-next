// Botão/gesto "voltar" do telemóvel fecha a camada de cima em vez de sair da página.
// Existe no máximo UMA entrada-guarda no histórico, acertada no fim de cada ciclo (trocar uma folha por outra não mexe no histórico).
// Só se chama history.back() quando a pessoa DISPENSOU a camada (X, fundo, Esc, arrastar). Se o código a fechou, pode vir aí uma
// navegação (ex.: item de menu), e um back() a meio anulava-a: a guarda fica e é reaproveitada ou saltada no próximo "voltar".
const pilha = [];
let marcado = false, ignorar = false, ligado = false, dispensada = false, sobra = '';

const naGuarda = () => !!window.history.state?.bzVoltar;
function acertar() {
  marcado = false;
  if (ignorar) return;
  const limpar = dispensada; dispensada = false;
  if (pilha.length) { sobra = ''; if (!naGuarda()) window.history.pushState({ ...window.history.state, bzVoltar: 1 }, ''); }
  else if (naGuarda()) { if (limpar) { sobra = ''; ignorar = true; window.history.back(); } else sobra = window.location.href; }
}
const agendar = () => { if (!marcado) { marcado = true; setTimeout(acertar, 0); } };
function aoVoltar() {
  if (ignorar) { ignorar = false; if (pilha.length) agendar(); return; }
  if (!pilha.length) {
    // guarda que sobrou: este "voltar" não pode ficar sem efeito
    if (naGuarda() || (sobra && sobra === window.location.href)) { sobra = ''; ignorar = true; window.history.back(); }
    return;
  }
  if (!naGuarda()) { dispensada = true; pilha[pilha.length - 1].fechar(); }
  agendar();
}

export function registarVoltar(fechar) {
  if (typeof window === 'undefined') return () => {};
  if (!ligado) { ligado = true; window.addEventListener('popstate', aoVoltar); }
  const item = { fechar }; pilha.push(item); agendar();
  return (dispensou) => { const i = pilha.indexOf(item); if (i >= 0) pilha.splice(i, 1); if (dispensou) dispensada = true; agendar(); };
}
