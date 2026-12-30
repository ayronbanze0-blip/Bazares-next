'use client';
import { useState } from 'react';
import { request } from '@/lib/api';
import { Erro, Ok } from '@/components/auth/Campo';
import { perguntar } from '@/lib/camadas';
import SelectFolha from '@/components/ui/SelectFolha';
export default function Difusao() {
  const [role, setRole] = useState('all');
  const [tipo, setTipo] = useState('INFO');
  const [msg, setMsg] = useState('');
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  async function enviar(e) {
    e.preventDefault();
    if (busy || msg.trim().length < 3) return;
    if (!await perguntar(`Enviar esta mensagem a ${role === 'all' ? 'todos os utilizadores' : role}? Não pode ser retirada.`)) return;
    setBusy(true); setErro(''); setOk('');
    try { const r = await request('POST', '/admin/broadcast', { body: { role, message: msg.trim(), type: tipo } }); setOk(`Enviada a ${r?.data?.recipientCount ?? '?'} destinatários.`); setMsg(''); }
    catch (er) { setErro(er?.message || 'Não foi possível enviar.'); }
    setBusy(false);
  }
  return (
    <form onSubmit={enviar} noValidate style={{ maxWidth: 480 }}>
      <Erro msg={erro} /><Ok msg={ok} />
      <div className="fg"><label htmlFor="role">Destinatários</label><SelectFolha titulo="Destinatários" id="role" value={role} onChange={(e) => setRole(e.target.value)}><option value="all">Todos</option><option value="SELLER">Contas</option><option value="REVENDEDOR">Revendedores</option></SelectFolha></div>
      <div className="fg"><label htmlFor="tp">Tipo</label><SelectFolha titulo="Tipo" id="tp" value={tipo} onChange={(e) => setTipo(e.target.value)}><option value="INFO">Informação</option><option value="WARNING">Alerta</option><option value="SUCCESS">Boas notícias</option></SelectFolha></div>
      <div className="fg"><label htmlFor="m">Mensagem</label><textarea id="m" className="input" rows={4} maxLength={500} value={msg} onChange={(e) => setMsg(e.target.value)} /></div>
      <button className="btn btn-primary" type="submit" disabled={busy || msg.trim().length < 3} style={{ width: '100%' }}>{busy ? 'A enviar…' : 'Enviar a todos'}</button>
    </form>
  );
}
