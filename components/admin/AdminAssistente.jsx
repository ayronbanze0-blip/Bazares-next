'use client';
import { useState } from 'react';
import { request } from '@/lib/api';

const ATALHOS = ['Erros do app', 'Onde está o código do feed?', 'Resumo de hoje', 'O que está pendente?', 'Saúde do servidor', 'Que rotas não são chamadas?', 'Que erros houve?', 'Que rotas estão lentas?', 'Teste de carga 50 em /products'];

export default function AdminAssistente() {
  const [msgs, setMsgs] = useState([]), [texto, setTexto] = useState(''), [ocupado, setOcupado] = useState(false);
  const enviar = async (p) => {
    if (!p.trim() || ocupado) return;
    setOcupado(true); setTexto(''); setMsgs((m) => [...m, { meu: true, t: p }]);
    let t;
    try { t = (await request('POST', '/admin-bot', { body: { pergunta: p }, timeout: 120000, tries: 1 }))?.data?.resposta; }
    catch (e) { t = e?.message || 'Não foi possível responder.'; }
    setMsgs((m) => [...m, { t }]); setOcupado(false);
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{ATALHOS.map((a) => <button key={a} type="button" className="btn btn-ghost btn-sm" disabled={ocupado} onClick={() => enviar(a)}>{a}</button>)}</div>
      {msgs.map((m, i) => <div key={i} className="card" style={{ padding: 12, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', marginLeft: m.meu ? 40 : 0 }}>{m.t}</div>)}
      {ocupado && <p role="status">A verificar…</p>}
      <form onSubmit={(e) => { e.preventDefault(); enviar(texto); }} style={{ display: 'flex', gap: 8 }}>
        <input className="input" style={{ flex: 1 }} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Pergunte sobre o app" aria-label="Pergunta" />
        <button className="btn btn-primary" disabled={ocupado}>Enviar</button>
      </form>
    </div>
  );
}
