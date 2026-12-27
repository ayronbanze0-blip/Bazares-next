'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { avisar } from '@/lib/avisos';
import { tocar } from '@/lib/sfx';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';
import { ChatAvatar, outroDe } from './chat-ui';

// "Enviar a" / "Encaminhar para" (bzSendToChats): escolher várias conversas, mensagem opcional.
const novoId = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export default function FolhaEnviar({ titulo = '', url = '', texto = '', encaminhar = false, excluir, fechar }) {
  const { user } = useSession();
  const [chats, setChats] = useState(null), [sel, setSel] = useState(() => new Set());
  const [q, setQ] = useState(''), [nota, setNota] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => {
    request('GET', '/chat').then((r) => setChats(r?.data?.chats || [])).catch(() => setChats([]));
  }, []);
  const pessoas = (chats || []).filter((c) => c.id !== excluir).map((c) => ({ c, o: outroDe(c, user?.id) || {} })).filter(({ o }) => !o.isBazarBot);
  const vistas = pessoas.filter(({ c, o }) => (o.name || c.title || '').toLowerCase().includes(q.trim().toLowerCase()));
  const alternar = (cid) => setSel((s) => { const n = new Set(s); n.has(cid) ? n.delete(cid) : n.add(cid); return n; });

  async function enviar() {
    const core = encaminhar ? texto : [titulo, url].filter(Boolean).join('\n');
    const text = [nota.trim(), core].filter(Boolean).join('\n');
    if (!text || !sel.size || busy) return;
    setBusy(true);
    const ids = [...sel];
    const res = await Promise.allSettled(ids.map((cid) => request('POST', `/chat/${encodeURIComponent(cid)}/messages`, { body: { text, clientMessageId: novoId() } })));
    const ok = res.filter((r) => r.status === 'fulfilled').length;
    if (ok) tocar('send');
    fechar();
    if (ok === ids.length) avisar(ok === 1 ? 'Enviado.' : `Enviado a ${ok} conversas.`, 'ok');
    else if (ok) avisar(`Enviado a ${ok} de ${ids.length} conversas.`, 'err');
    else avisar('Não foi possível enviar. Tente novamente.', 'err');
  }

  return (
    <Camada rotulo={encaminhar ? 'Encaminhar para' : 'Enviar a'} fechar={fechar}>
      <div className="bzsc">
        <div className="bzsc-hd"><b>{encaminhar ? 'Encaminhar para' : 'Enviar a'}</b></div>
        <input className="bzsc-q" type="search" placeholder="Procurar conversa" aria-label="Procurar conversa" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="bzsc-list">
          {chats === null ? <div className="bzsc-empty"><span className="spinner spinner-dark" /></div>
            : vistas.length ? vistas.map(({ c, o }) => (
              <button key={c.id} type="button" className={`bzsc-row${sel.has(c.id) ? ' on' : ''}`} aria-pressed={sel.has(c.id)} onClick={() => alternar(c.id)}>
                <span className="bzsc-av"><ChatAvatar nome={o.name || c.title} size={40} foto={o.avatarUrl} /></span>
                <span className="bzsc-nm">{o.name || c.title || 'Conversa'}</span>
                <span className="bzsc-ck">{sel.has(c.id) && <Icone n="check" s={13} w={3} />}</span>
              </button>
            )) : <div className="bzsc-empty">{pessoas.length ? 'Sem resultados.' : 'Ainda não tem conversas.'}</div>}
        </div>
        <div className="bzsc-ft">
          <input className="bzsc-msg" maxLength={500} placeholder="Escrever uma mensagem (opcional)" aria-label="Mensagem opcional" value={nota} onChange={(e) => setNota(e.target.value)} />
          <button type="button" className="btn btn-primary" disabled={!sel.size || busy} onClick={enviar}>Enviar{sel.size ? ` (${sel.size})` : ''}</button>
        </div>
      </div>
    </Camada>
  );
}
