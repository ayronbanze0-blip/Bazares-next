'use client';
import { useState } from 'react';
import Camada from '@/components/ui/Camada';
import { request } from '@/lib/api';
import { avisar } from '@/lib/avisos';

// Folhas "Denunciar" e "Bloquear" partilhadas (openQuickReportModal / confirmBlockUser do vanilla).
export function FolhaDenuncia({ tipo, id, fechar }) {
  const [motivo, setMotivo] = useState('Comportamento inadequado'), [texto, setTexto] = useState(''), [ocupado, setOcupado] = useState(false);
  async function enviar() {
    if (!texto.trim()) return avisar('Descreva o problema.', 'warn');
    setOcupado(true);
    try { await request('POST', '/reports', { body: { type: tipo, targetId: id, reason: motivo, description: texto.trim() } }); avisar('Denúncia enviada.', 'ok'); fechar(); }
    catch (e) { avisar(e?.message || 'Não foi possível enviar.', 'err'); setOcupado(false); }
  }
  return (
    <Camada titulo="Denunciar" fechar={fechar}>
      <div className="md-motivos" role="group" aria-label="Motivo">
        {['Comportamento inadequado', 'Fraude', 'Spam', 'Conta falsa', 'Outro'].map((m) => <button key={m} type="button" aria-pressed={motivo === m} onClick={() => setMotivo(m)}>{m}</button>)}
      </div>
      <div className="fg"><label htmlFor="md-texto">O que aconteceu?</label><textarea id="md-texto" rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Descreva o problema" /></div>
      <div className="md-accoes"><button type="button" className="btn btn-danger" disabled={ocupado || !texto.trim()} onClick={enviar}>{ocupado ? 'A enviar…' : 'Enviar denúncia'}</button><button type="button" className="btn btn-ghost" onClick={fechar}>Cancelar</button></div>
    </Camada>
  );
}

export function FolhaBloquear({ userId, fechar, feito }) {
  const [ocupado, setOcupado] = useState(false);
  async function bloquear() {
    setOcupado(true);
    try { await request('POST', `/users/${encodeURIComponent(userId)}/block`, { body: {} }); avisar('Utilizador bloqueado.', 'ok'); fechar(); feito?.(); }
    catch (e) { avisar(e?.message || 'Não foi possível bloquear.', 'err'); setOcupado(false); }
  }
  return (
    <Camada titulo="Bloquear" fechar={fechar}>
      <p style={{ fontSize: 14, color: 'var(--t2)', margin: '0 0 14px' }}>Depois de bloquear, deixam de ver as publicações um do outro e não vos podem enviar mensagens. Pode desbloquear mais tarde em Definições.</p>
      <div className="md-accoes"><button type="button" className="btn btn-danger" disabled={ocupado} onClick={bloquear}>{ocupado ? 'A bloquear…' : 'Bloquear'}</button><button type="button" className="btn btn-ghost" onClick={fechar}>Cancelar</button></div>
    </Camada>
  );
}

// Lista de acções em folha (.sheet-list/.sheet-item), separada em grupos.
export function FolhaItens({ titulo, grupos, fechar, Icone }) {
  const validos = grupos.map((g) => g.filter(Boolean)).filter((g) => g.length);
  return (
    <Camada titulo={titulo} rotulo={titulo || 'Opções'} fechar={fechar}>
      <div className="sheet-list">
        {validos.map((g, k) => (
          <div key={k} style={{ display: 'contents' }}>
            {k > 0 && <div className="sheet-divider" />}
            {g.map((it) => <button key={it.label} type="button" className={`sheet-item${it.danger ? ' sheet-item--danger' : ''}`} onClick={() => { fechar(); setTimeout(() => it.run(), 60); }}><Icone n={it.ico} s={19} w={1.8} /> {it.label}</button>)}
          </div>
        ))}
      </div>
    </Camada>
  );
}
