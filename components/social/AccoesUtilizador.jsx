'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { log } from '@/lib/log';
import Camada from '@/components/ui/Camada';
import SelectFolha from '@/components/ui/SelectFolha';
import Icone from '@/components/Icone';

const MOTIVOS = ['Comportamento inadequado', 'Fraude', 'Spam', 'Conta falsa', 'Outro'];

// Bloquear / desbloquear e denunciar um utilizador. Bloquear: POST|DELETE /users/:id/block (o backend esconde conteúdo e impede mensagens).
// Denunciar: POST /reports { type, targetId, reason, description } — o vanilla usa type PRODUCT e BAZAR; 'USER' é suposição: confirma no backend.
export default function AccoesUtilizador({ userId, aoBloquear, bloqueado: inicial = false, variante }) {
  const { logado, user } = useSession();
  const [aberto, setAberto] = useState('');
  const [bloq, setBloq] = useState(inicial);
  const [motivo, setMotivo] = useState(MOTIVOS[0]);
  const [desc, setDesc] = useState('');
  const [msg, setMsg] = useState({ t: '', ok: false });
  const [busy, setBusy] = useState(false);
  // Estado inicial real: lista de bloqueados (formato tolerante: users|blocked|array, com id ou blockedId).
  useEffect(() => {
    if (!logado || !userId) return;
    let vivo = true;
    request('GET', '/users/blocked', { ttl: 30000 }).then((r) => { const d = r?.data; const l = d?.users || d?.blocked || d?.blocks || (Array.isArray(d) ? d : []); vivo && setBloq(l.some((x) => [x.id, x.blockedId, x.userId, x.blocked?.id, x.user?.id].includes(userId))); }).catch(() => {});
    return () => { vivo = false; };
  }, [logado, userId]);
  if (!logado || !userId || user?.id === userId) return null;

  async function bloquear() {
    if (busy) return; setBusy(true);
    try { await request(bloq ? 'DELETE' : 'POST', `/users/${encodeURIComponent(userId)}/block`, bloq ? {} : { body: {} }); setBloq(!bloq); setAberto(''); setMsg({ t: bloq ? 'Utilizador desbloqueado.' : 'Utilizador bloqueado.', ok: true }); !bloq && aoBloquear?.(); }
    catch (e) { setMsg({ t: e?.message || 'Não foi possível concluir.', ok: false }); }
    setBusy(false);
  }
  async function denunciar(e) {
    e.preventDefault();
    if (busy) return;
    if (!desc.trim()) return setMsg({ t: 'Descreva o problema.', ok: false });
    setBusy(true);
    try { await request('POST', '/reports', { body: { type: 'USER', targetId: userId, reason: motivo, description: desc.trim() } }); setAberto(''); setDesc(''); setMsg({ t: 'Denúncia enviada. Obrigado.', ok: true }); log.info('denuncia.enviada', { alvo: 'USER' }); }
    catch (er) { setMsg({ t: er?.message || 'Não foi possível enviar.', ok: false }); }
    setBusy(false);
  }
  return (
    <>
      {variante === 'bzm' ? (
        <>
          <button type="button" className="bzm-act-more" onClick={() => setAberto('denunciar')}><Icone n="flag" s={14} w={1.8} /><span>Denunciar</span></button>
          <button type="button" className={bloq ? '' : 'bzm-act-more'} onClick={bloq ? bloquear : () => setAberto('bloquear')} disabled={busy}><Icone n="slash" s={14} w={1.8} /><span>{bloq ? 'Desbloquear' : 'Bloquear'}</span></button>
        </>
      ) : (
      <span style={{ display: 'inline-flex', gap: 8 }}>
        <button type="button" className="btn btn-outline" onClick={bloq ? bloquear : () => setAberto('bloquear')} disabled={busy}>{bloq ? 'Desbloquear' : 'Bloquear'}</button>
        <button type="button" className="btn btn-outline" onClick={() => setAberto('denunciar')}>Denunciar</button>
      </span>
      )}
      {msg.t && <p className={`alert ${msg.ok ? 'a-ok' : 'a-err'}`} role={msg.ok ? 'status' : 'alert'}>{msg.t}</p>}
      {aberto === 'bloquear' && (
        <Camada variante="sheet" titulo="Bloquear este utilizador?" fechar={() => setAberto('')}>
          <p className="u-caption">Deixam de ver as publicações um do outro e não se podem enviar mensagens. Pode desbloquear aqui mais tarde.</p>
          <div style={{ display: 'flex', gap: 8 }}><button type="button" className="btn btn-primary" onClick={bloquear} disabled={busy}>Bloquear</button><button type="button" className="btn btn-outline" onClick={() => setAberto('')}>Cancelar</button></div>
        </Camada>
      )}
      {aberto === 'denunciar' && (
        <Camada variante="sheet" titulo="Denunciar" fechar={() => setAberto('')}>
        <form onSubmit={denunciar}>
          <div className="fg"><label htmlFor="den-m">Motivo</label><SelectFolha titulo="Motivo" id="den-m" value={motivo} onChange={(e) => setMotivo(e.target.value)}>{MOTIVOS.map((m) => <option key={m}>{m}</option>)}</SelectFolha></div>
          <div className="fg"><label htmlFor="den-d">Descrição</label><textarea id="den-d" rows={3} maxLength={1000} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Descreva o problema…" /></div>
          <div style={{ display: 'flex', gap: 8 }}><button type="submit" className="btn btn-primary" disabled={busy}>Enviar</button><button type="button" className="btn btn-outline" onClick={() => setAberto('')}>Cancelar</button></div>
        </form>
        </Camada>
      )}
    </>
  );
}
