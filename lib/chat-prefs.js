// Preferências do chat guardadas só neste telemóvel (porta da Ronda 183 do vanilla; mesmas chaves, por utilizador):
// fixar (até 3), silenciar, arquivar, marcar como não lida, e mensagens "apagadas só para mim".
const CP = 'bz_chat_prefs_v1', HID = 'bz_chat_hidden_v1';
const chave = (k, uid) => `${k}:${uid || 'x'}`;
const ler = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch { return {}; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
export const lerPrefs = (uid) => ler(chave(CP, uid));
export function definirPref(uid, id, patch) {
  const all = lerPrefs(uid), p = { ...(all[id] || {}), ...patch };
  Object.keys(p).forEach((k) => { if (!p[k]) delete p[k]; });
  if (Object.keys(p).length) all[id] = p; else delete all[id];
  gravar(chave(CP, uid), all); return all;
}
export const MAX_FIXADAS = 3;
export const lerOcultas = (uid, chatId) => new Set(ler(chave(HID, uid))[chatId] || []);
export function ocultarMensagem(uid, chatId, msgId) {
  const all = ler(chave(HID, uid)), arr = (all[chatId] = all[chatId] || []);
  arr.push(msgId); if (arr.length > 500) all[chatId] = arr.slice(-500);
  gravar(chave(HID, uid), all);
}
// Resposta com citação: o texto começa por "↪ <citação>\n" (formato do vanilla, compatível com mensagens antigas).
export const citar = (t) => { t = String(t || '').replace(/^↪ [^\n]*\n?/, '').trim(); return t.length > 80 ? t.slice(0, 80).trimEnd() + '…' : t; };
export const separarCitacao = (texto) => { const m = /^↪ ([^\n]*)\n?([\s\S]*)$/.exec(String(texto || '')); return m ? { citacao: m[1], corpo: m[2] } : { citacao: '', corpo: String(texto || '') }; };
export const prever = (t) => { const s = String(t || '').replace(/^↪ [^\n]*\n?/, ''); return s || '↪ Resposta'; };
