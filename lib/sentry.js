// Envio de erros para o Sentry sem dependências (API de envelopes). Só ativa com NEXT_PUBLIC_SENTRY_DSN.
// Limites: no máximo 10 erros por minuto e sem repetir o mesmo erro seguido; nunca lança.
const DSN = process.env.NEXT_PUBLIC_SENTRY_DSN || '';
let url = null, chaveSentry = '';
try { if (DSN) { const u = new URL(DSN); const projeto = u.pathname.replace(/^\//, ''); chaveSentry = u.username; url = `${u.protocol}//${u.host}/api/${projeto}/envelope/?sentry_key=${u.username}&sentry_version=7`; } } catch {}
let janela = [], ultimo = '';
export const sentryAtivo = () => !!url;

export function enviarErro(erro, extra = {}) {
  if (!url || typeof fetch === 'undefined') return;
  try {
    const msg = String(erro?.message || erro || 'erro').slice(0, 300), agora = Date.now();
    janela = janela.filter((t) => agora - t < 60000);
    if (janela.length >= 10 || msg === ultimo) return;
    janela.push(agora); ultimo = msg;
    const id = (crypto?.randomUUID?.() || String(agora)).replace(/-/g, '');
    const evento = { event_id: id, timestamp: agora / 1000, platform: 'javascript', level: 'error', environment: process.env.NODE_ENV, release: process.env.NEXT_PUBLIC_RELEASE || undefined,
      exception: { values: [{ type: erro?.name || 'Error', value: msg, stacktrace: undefined }] }, extra: { pilha: String(erro?.stack || '').slice(0, 1500), ...extra },
      request: typeof location !== 'undefined' ? { url: location.origin + location.pathname } : undefined, tags: { app: 'sokofy-next' } };
    const corpo = `${JSON.stringify({ event_id: id, sent_at: new Date().toISOString(), dsn: DSN })}\n${JSON.stringify({ type: 'event' })}\n${JSON.stringify(evento)}`;
    fetch(url, { method: 'POST', body: corpo, keepalive: true, mode: 'cors' }).catch(() => {});
  } catch {}
}
