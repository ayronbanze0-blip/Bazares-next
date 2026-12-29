import { request } from '@/lib/api';
export const relatar = (erro, onde) => { request('POST', '/erros-app', { body: { msg: String(erro?.message || erro).slice(0, 300), pilha: String(erro?.stack || '').slice(0, 700), onde, pagina: location.pathname }, tries: 1 }).catch(() => {}); };
