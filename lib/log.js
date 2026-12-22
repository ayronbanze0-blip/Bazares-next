// Logs estruturados (uma linha JSON por evento). Nível mínimo: NEXT_PUBLIC_LOG_LEVEL (debug|info|warn|error);
// por omissão "debug" em desenvolvimento e "warn" em produção. Os últimos 50 ficam em memória (ultimos()) para anexar a relatórios de erro.
// Erros também vão para o Sentry se estiver carregado (globalThis.Sentry), sem dependência directa.
import { enviarErro } from './sentry';
const NIVEIS = { debug: 10, info: 20, warn: 30, error: 40 };
const MIN = NIVEIS[process.env.NEXT_PUBLIC_LOG_LEVEL] || (process.env.NODE_ENV === 'production' ? NIVEIS.warn : NIVEIS.debug);
const SEGREDO = /pass|senha|token|authorization|pin|secret|cookie|idtoken/i;
const buf = [];

function limpar(v, fundo = 0) {
  if (v instanceof Error) return { nome: v.name, mensagem: v.message, pilha: String(v.stack || '').slice(0, 800) };
  if (v == null || typeof v !== 'object') return typeof v === 'string' ? v.slice(0, 500) : v;
  if (fundo > 2) return '[…]';
  if (Array.isArray(v)) return v.slice(0, 10).map((x) => limpar(x, fundo + 1));
  const o = {};
  for (const [k, x] of Object.entries(v).slice(0, 30)) o[k] = SEGREDO.test(k) ? '[oculto]' : limpar(x, fundo + 1);
  return o;
}

function emitir(nivel, evento, ctx = {}) {
  if (NIVEIS[nivel] < MIN) return;
  const reg = { t: new Date().toISOString(), nivel, evento, ...limpar(ctx) };
  buf.push(reg); if (buf.length > 50) buf.shift();
  try { (console[nivel === 'debug' ? 'log' : nivel] || console.log)(JSON.stringify(reg)); } catch {}
  if (nivel === 'error') { try { const e = ctx.erro instanceof Error ? ctx.erro : new Error(evento); if (globalThis.Sentry?.captureException) globalThis.Sentry.captureException(e, { extra: reg }); else enviarErro(e, reg); } catch {} }
}

export const log = {
  debug: (e, c) => emitir('debug', e, c),
  info: (e, c) => emitir('info', e, c),
  warn: (e, c) => emitir('warn', e, c),
  error: (e, c) => emitir('error', e, c),
};
export const ultimos = () => buf.slice();
