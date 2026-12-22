// Pilha de camadas flutuantes (folha, gaveta, diálogo) + diálogos por promessa.
// Porta de Bazares.Modal / confirmDialog / promptDialog (app.js): só a camada de cima responde a Esc e prende o Tab,
// e confirmar()/pedir() substituem window.confirm()/window.prompt(), que no telemóvel saem com o visual do sistema.
const pilha = [];
export const empilhar = (id) => { if (!pilha.includes(id)) pilha.push(id); };
export const retirar = (id) => { const i = pilha.indexOf(id); if (i >= 0) pilha.splice(i, 1); };
export const eTopo = (id) => pilha[pilha.length - 1] === id;
export const haCamadas = () => pilha.length > 0;

// ── Diálogos por promessa ──
let anfitriao = 0; // quantos <Dialogos /> estão montados (0 = servidor ou antes de hidratar)
export const registarAnfitriao = () => { anfitriao++; return () => { anfitriao = Math.max(0, anfitriao - 1); }; };

const PERIGO = /\b(apagar|eliminar|remover|revogar|rejeitar|desligar|reembols|anular|cancelar)\w*|não (se )?(pode|pod[ea]) (ser )?(retirad|desfeit|desfaz)|n[ãa]o se desfaz|em PRODU[ÇC][ÃA]O/i;

function pedido(tipo, mensagem, opts, vazio) {
  if (typeof window === 'undefined') return Promise.resolve(vazio);
  if (!anfitriao) { // sem anfitrião montado: volta ao diálogo do sistema em vez de ficar pendurado
    try { return Promise.resolve(tipo === 'confirmar' ? window.confirm(mensagem) : window.prompt(mensagem, opts?.valorInicial ?? '')); } catch { return Promise.resolve(vazio); }
  }
  return new Promise((resolver) => window.dispatchEvent(new CustomEvent('sokofy:dialogo', { detail: { tipo, mensagem: String(mensagem ?? ''), opts: opts || {}, resolver } })));
}

// Promise<boolean>. Resolve em QUALQUER saída (botão, toque fora, Esc): false se não foi "Confirmar".
// opts: { titulo, confirmar, cancelar, perigo }. `perigo` omitido → deduzido da mensagem (apagar, remover, revogar, reembolso…).
export const confirmar = (mensagem, opts = {}) => pedido('confirmar', mensagem, { ...opts, perigo: opts.perigo ?? PERIGO.test(String(mensagem)) }, false);

// Promise<string|null> (null = cancelado). opts: { titulo, rotulo, placeholder, valorInicial, tipo, confirmar, cancelar, obrigatorio }.
export const pedir = (mensagem, opts = {}) => pedido('pedir', mensagem, opts, null);

// Mesmo que confirmar(); existe porque vários ficheiros já têm uma variável local chamada `confirmar`.
export const perguntar = confirmar;
