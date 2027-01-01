'use client';
import { useHistorico } from '@/lib/historico';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { avisar } from '@/lib/avisos';
import { perguntar } from '@/lib/camadas';
import { comprimir } from '@/lib/imagem';
import Camada from '@/components/ui/Camada';

export default function EditarComunidade({ g, slug, fechar, aoMudar }) {
  const router = useRouter(), url = `/groups/${encodeURIComponent(slug)}`;
  const [f, setF, barraF, baseF] = useHistorico({ name: g.name || '', description: g.description || '', rules: Array.isArray(g.rules) ? g.rules.join('\n') : g.rules || '', joinApproval: !!g.joinApproval });
  const [capa, setCapa] = useState(null), [busy, setBusy] = useState(false);
  const muda = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  async function guardar(e) {
    e.preventDefault();
    if (!f.name.trim() || busy) return;
    setBusy(true);
    try {
      let body = { ...f, name: f.name.trim(), category: g.category, privacy: g.privacy };
      if (capa) {
        const fd = new FormData();
        Object.entries(body).forEach(([k, v]) => v != null && fd.append(k, String(v)));
        fd.append('cover', await comprimir(capa).catch(() => capa), capa.name);
        body = fd;
      }
      await request('PUT', url, { body }); avisar('Grupo actualizado.', 'ok'); await aoMudar(); fechar();
    } catch (er) { avisar(er?.message || 'Não foi possível guardar.', 'err'); setBusy(false); }
  }
  async function apagar() {
    if (!await perguntar('Apagar este grupo? Não é possível recuperar.')) return;
    try { await request('DELETE', url); avisar('Grupo apagado.', 'ok'); router.push('/comunidades'); }
    catch (er) { avisar(er?.message || 'Não foi possível apagar.', 'err'); }
  }
  return (
    <Camada cheia titulo="Editar grupo" fechar={fechar}>
      <form onSubmit={guardar}>{barraF}
        <div className="fg"><label htmlFor="ce-name">Nome</label><input id="ce-name" className="input" value={f.name} onChange={muda('name')} required /></div>
        <div className="fg"><label htmlFor="ce-desc">Descrição</label><textarea id="ce-desc" className="input" rows={3} value={f.description} onChange={muda('description')} /></div>
        <div className="fg"><label htmlFor="ce-rules">Regras</label><textarea id="ce-rules" className="input" rows={3} value={f.rules} onChange={muda('rules')} /></div>
        <div className="fg"><label htmlFor="ce-cover">Capa</label><input id="ce-cover" type="file" accept="image/*" onChange={(e) => setCapa(e.target.files[0] || null)} /></div>
        <label style={{ display: 'flex', gap: 8, marginBottom: 12 }}><input type="checkbox" checked={f.joinApproval} onChange={muda('joinApproval')} /> Aprovar novos membros</label>
        <button className="btn btn-primary btn-block" type="submit" disabled={busy}>Guardar</button>
        <button className="btn btn-ghost btn-block" type="button" onClick={apagar}>Apagar grupo</button>
      </form>
    </Camada>
  );
}
