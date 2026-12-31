'use client';
// Fluxo de serviço: publicar e depois anunciar. Um serviço não é um produto: tem rotas próprias (/services).
import { useHistorico } from '@/lib/historico';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { comprimir } from '@/lib/imagem';
import { juntarCampos } from '@/lib/juntar-campos';
import { CATEGORIAS_SERVICO } from '@/lib/servico-categorias';
import PublicarComo from '@/components/business/PublicarComo';

export default function ServicoForm({ id: editar }) {
  const [f, setF, barraF, baseF] = useHistorico({ name: '', price: '', description: '', deliveryTime: '', category: '', zone: '' });
  const [fotos, setFotos] = useState([]), [erro, setErro] = useState(''), [busy, setBusy] = useState(false), [feito, setFeito] = useState(null);
  useEffect(() => {
    if (!editar) return;
    request('GET', `/services/${encodeURIComponent(editar)}`).then((r) => { const p = r?.data?.service || {}; baseF({ name: p.name || '', price: String(p.price ?? ''), description: p.description || '', deliveryTime: p.deliveryTime || '', category: p.category || '', zone: p.zone || '' }); }).catch((e) => setErro(e?.message || 'Não foi possível carregar o serviço.'));
  }, [editar]);
  const [extra, setExtra] = useState({});
  const [como, setComo] = useState(editar ? '' : 'pessoa'); // ao editar, vazio = manter o que estava
  const EXTRAS = [['Tipo de preço', ['Fixo', 'Por hora', 'Por dia', 'Por projecto', 'Negociável', 'Sob orçamento']], ['Atendimento', ['Presencial', 'Remoto', 'Presencial e remoto']], ['Área de atendimento'], ['Disponibilidade'], ['Experiência'], ['Condições e garantias']];
  const completa = () => juntarCampos(f.description.trim(), editar ? [] : EXTRAS.map(([t]) => [t, extra[t]]));
  const campo = (k) => ({ id: `sv-${k}`, value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  async function enviar(ev) {
    ev.preventDefault();
    const preco = Number(f.price);
    if (f.name.trim().length < 3) return setErro('Escreva o nome do serviço (mínimo 3 letras).');
    if (!(preco > 0)) return setErro('Indique o preço inicial.');
    if (f.description.trim().length < 10) return setErro('Descreva o serviço (mínimo 10 caracteres).');
    if (completa().length > 3000) return setErro('A descrição passa das 3000 letras. Encurte um pouco.');
    if (!editar && !fotos.length) return setErro('Adicione pelo menos uma foto do seu trabalho.');
    setErro(''); setBusy(true);
    try {
      const fd = new FormData();
      Object.entries({ name: f.name.trim(), description: completa(), price: preco, deliveryTime: f.deliveryTime.trim(), category: f.category, zone: f.zone.trim() }).forEach(([k, v]) => fd.append(k, v));
      if (como) fd.append('publishAs', como);
      for (const x of fotos) fd.append('images', await comprimir(x));
      const p = (await request(editar ? 'PUT' : 'POST', editar ? `/services/${encodeURIComponent(editar)}` : '/services', { body: fd }))?.data?.service;
      setFeito(p || {});
    } catch (e) { setErro(e?.message || 'Não foi possível publicar o serviço.'); }
    setBusy(false);
  }
  if (feito) {
    const id = encodeURIComponent(feito.id || '');
    return (
      <div className="sf">
        <h2>{editar ? 'Serviço actualizado' : 'Serviço publicado'}</h2>
        <p>Anuncie-o no feed.</p>
        <Link className="btn btn-primary btn-block" href={`/anuncios/novo?soko=${encodeURIComponent(`/servicos/${id}`)}`}>Criar publicação</Link>
        <Link className="btn btn-outline btn-block" href={`/servicos/${id}`}>Ver o serviço</Link>
        <Link className="btn btn-ghost btn-block" href="/servicos">Ver serviços</Link>
      </div>
    );
  }
  return (
    <form className="sf" onSubmit={enviar} noValidate>{barraF}
      <label htmlFor="sv-name">Que serviço oferece?</label><input {...campo('name')} maxLength={120} placeholder="Ex.: Reparação de computadores" />
      <label htmlFor="sv-price">A partir de (MT)</label><input {...campo('price')} type="number" inputMode="decimal" min="0" />
      <label htmlFor="sv-description">O que está incluído</label><textarea {...campo('description')} rows={5} maxLength={3000} />
      <label htmlFor="sv-deliveryTime">Prazo ou disponibilidade (opcional)</label><input {...campo('deliveryTime')} maxLength={80} placeholder="Ex.: de segunda a sábado" />
      <label htmlFor="sv-category">Categoria</label><select {...campo('category')}><option value="">Não indicar</option>{CATEGORIAS_SERVICO.map((c) => <option key={c}>{c}</option>)}</select>
      <label htmlFor="sv-zone">Cidade ou zona</label><input {...campo('zone')} maxLength={40} placeholder="Ex.: Maputo" />
      <label htmlFor="sv-fotos">{editar ? 'Juntar fotos (opcional)' : 'Fotos do seu trabalho'}</label><input id="sv-fotos" type="file" accept="image/*" multiple onChange={(e) => setFotos([...e.target.files].slice(0, 8))} />
      <PublicarComo valor={como} mudar={setComo} vazio={editar ? 'Manter como está' : undefined} />
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {!editar && EXTRAS.map(([t, op]) => (
        <label key={t}>{t} (opcional)
          {op ? <select value={extra[t] || ''} onChange={(e) => setExtra({ ...extra, [t]: e.target.value })}><option value="">Não indicar</option>{op.map((o) => <option key={o}>{o}</option>)}</select>
            : <input value={extra[t] || ''} maxLength={150} onChange={(e) => setExtra({ ...extra, [t]: e.target.value })} />}
        </label>
      ))}
      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>{busy ? 'A publicar…' : editar ? 'Guardar serviço' : 'Publicar serviço'}</button>
    </form>
  );
}
