'use client';
import ItemFolha from '@/components/ui/ItemFolha';
import { useHistorico } from '@/lib/historico';
import { useState } from 'react';
import { request } from '@/lib/api';
import { avisar } from '@/lib/avisos';
import { partilharLigacao } from '@/lib/partilhar';
import Folha from '@/components/financeiro/Folha';

export function GerirServico({ p, aoMudar }) {
  const [aberta, setAberta] = useState(false), [busy, setBusy] = useState(false);
  async function alternar() {
    setBusy(true);
    try { await request('PATCH', `/services/${p.id}/active`, { body: { active: p.active === false } }); avisar(p.active === false ? 'Serviço publicado de novo.' : 'Serviço retirado.', 'ok'); setAberta(false); await aoMudar(); }
    catch (e) { avisar(e?.message || 'Não foi possível concluir.', 'err'); }
    setBusy(false);
  }
  return (<>
    <button type="button" className="btn btn-primary btn-sm" onClick={() => setAberta(true)}>Gerir</button>
    {aberta && <Folha titulo={p.name} sub={`${Number(p.views || 0)} visualizações`} fechar={() => setAberta(false)}>
      <ItemFolha ico="tools" titulo="Editar serviço" texto="Preço, fotos e descrição" href={`/servicos/${p.id}/editar`} />
      <ItemFolha ico="compass" titulo="Ver como cliente" texto="A página que os outros veem" href={`/servicos/${p.id}`} />
      <ItemFolha ico="plus" titulo="Partilhar" texto="Divulgar o seu serviço" onClick={() => partilharLigacao(p.name, `/servicos/${p.id}`)} />
      <ItemFolha ico={p.active === false ? 'check' : 'close'} perigo={p.active !== false} titulo={p.active === false ? 'Publicar de novo' : 'Retirar do mercado'} texto={p.active === false ? 'Volta a aparecer nas pesquisas' : 'Deixa de aparecer nas pesquisas'} disabled={busy} onClick={alternar} />
    </Folha>}
  </>);
}

export function EditarVaga({ j }) {
  const [aberta, setAberta] = useState(false), [busy, setBusy] = useState(false);
  const [f, setF, barraF, baseF] = useHistorico({ title: j.title || '', description: j.description || '', zone: j.zone || '' });
  async function guardar() {
    setBusy(true);
    try { await request('PUT', `/jobs/${j.id}`, { body: f }); avisar('Vaga actualizada.', 'ok'); window.location.reload(); }
    catch (e) { avisar(e?.message || 'Não foi possível guardar.', 'err'); setBusy(false); }
  }
  const campo = (k, rotulo, T = 'input', max = 100) => <label style={{ display: 'block', marginBottom: 8 }}>{rotulo}<T className="input" rows={T === 'textarea' ? 6 : undefined} maxLength={max} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return (<>
    <button type="button" className="btn btn-ghost btn-block" onClick={() => setAberta(true)}>Editar vaga</button>
    {aberta && <Folha titulo="Editar vaga" fechar={() => setAberta(false)} rodape={<button type="button" className="btn btn-primary" style={{ width: '100%' }} disabled={busy} onClick={guardar}>Guardar alterações</button>}>{barraF}
      {campo('title', 'Título')}{campo('description', 'Descrição', 'textarea', 2000)}{campo('zone', 'Zona')}
    </Folha>}
  </>);
}
