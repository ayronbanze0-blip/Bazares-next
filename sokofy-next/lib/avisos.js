// Avisos curtos ("toast") — porta de toast() e Bazares.ProgressToast (app.js / core.js do vanilla).
// Qualquer módulo (mesmo fora do React) chama avisar(); <Avisos /> no layout mostra-os com o visual original (.toast, #toast-root).
// Comportamento do vanilla: máx. 3 visíveis; mensagem repetida NÃO empilha (ganha ×2 e recomeça o tempo); duração por tipo e
// comprimento; pausa ao tocar/pairar; botão de acção opcional; erros e avisos anunciam-se como alerta.
// Diferença: a mensagem é sempre texto (o vanilla deixava <b>, <i>, <br>); nada aqui injecta HTML.
const MAX = 3;
let lista = [], n = 0;
const subs = new Set();
const emitir = () => { lista = lista.slice(); subs.forEach((f) => f()); };
export const subscrever = (f) => { subs.add(f); return () => subs.delete(f); };
export const instantaneo = () => lista;
const VAZIO = [];
export const instantaneoServidor = () => VAZIO;

const TIPOS = { success: 'ok', error: 'err', warning: 'warn' };
const BASE = { ok: 3200, info: 3600, warn: 4800, err: 5600 };

// avisar(texto, tipo = 'info', ms, { acao: { rotulo, aoClicar } })   tipo: ok | err | warn | info (success/error/warning também servem)
// Devolve { dismiss() }. `ms` omitido (ou 3500, o antigo valor por omissão) = duração automática pelo tipo e comprimento.
export function avisar(texto, tipo = 'info', ms = null, opts = {}) {
  if (typeof window === 'undefined') return { dismiss() {} };
  if (texto && typeof texto === 'object') texto = texto.message || '';
  texto = String(texto ?? '').replace(/\s+/g, ' ').trim();
  if (!texto) return { dismiss() {} };
  tipo = TIPOS[tipo] || tipo; if (!BASE[tipo]) tipo = 'info';
  let dur = ms == null || ms === 3500 || ms === 3800 ? Math.min(9000, BASE[tipo] + Math.max(0, texto.length - 40) * 35) : ms;
  if (opts.acao) dur = Math.max(dur, 6000);
  const chave = `${tipo}|${texto}`, rep = lista.find((t) => t.chave === chave && !t.saida && !t.progresso);
  if (rep) { rep.conta++; rep.reinicio++; rep.dur = dur; rep.pulso++; emitir(); return { dismiss: () => dispensar(rep.id) }; }
  const vivos = lista.filter((t) => !t.saida);
  while (vivos.length >= MAX) dispensar(vivos.shift().id);
  const t = { id: ++n, chave, texto, tipo, dur, conta: 1, reinicio: 0, pulso: 0, acao: opts.acao || null, saida: null };
  lista = [...lista, t]; emitir();
  return { dismiss: () => dispensar(t.id) };
}

// saida: null (visível) | 0 (a sair com .leaving) | número (a sair deslizando, sinal = lado)
export function dispensar(id, deslize = 0) {
  const t = lista.find((x) => x.id === id); if (!t || t.saida != null) return;
  t.saida = deslize || 0; t.deslize = !!deslize; emitir();
  setTimeout(() => { lista = lista.filter((x) => x.id !== id); emitir(); }, 450); // movimento reduzido / sem animação: sai na mesma
}

// Barra de progresso num aviso (envios longos). const p = avisarProgresso('A enviar…'); p.set(40); p.done('Enviado'); p.error('Falhou')
export function avisarProgresso(rotulo = '') {
  if (typeof window === 'undefined') return { set() {}, done() {}, error() {}, dismiss() {} };
  const t = { id: ++n, chave: `p${n}`, texto: rotulo, tipo: 'info', dur: 0, conta: 1, reinicio: 0, pulso: 0, acao: null, saida: null, progresso: 2 };
  lista = [...lista, t]; emitir();
  const fechar = (ms) => { setTimeout(() => dispensar(t.id), ms); };
  return {
    set(pct, texto) { t.progresso = Math.max(2, Math.min(100, pct)); if (texto != null) t.texto = texto; emitir(); },
    done(texto) { t.progresso = 100; t.tipo = 'ok'; if (texto) t.texto = texto; emitir(); fechar(2000); },
    error(texto) { t.tipo = 'err'; if (texto) t.texto = texto; emitir(); fechar(4000); },
    dismiss: () => dispensar(t.id),
  };
}
