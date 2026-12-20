'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { RASCUNHO_TIPOS, todosRascunhos, eliminarRascunho } from '@/lib/rascunhos';
import { perguntar } from '@/lib/camadas';

export default function Rascunhos() {
  const [lista, setLista] = useState(null);
  const [filtro, setFiltro] = useState('all');
  const [aviso, setAviso] = useState('');
  useEffect(() => { setLista(todosRascunhos()); }, []);
  if (!lista) return <div className="nx-empty" aria-busy="true">A carregar…</div>;

  const contar = (k) => (k === 'all' ? lista.length : lista.filter((d) => d._tipo === k).length);
  const linhas = filtro === 'all' ? lista : lista.filter((d) => d._tipo === filtro);
  const eliminar = async (d) => {
    if (!await perguntar('Eliminar este rascunho? Não pode ser recuperado.')) return;
    if (eliminarRascunho(d._tipo, d.id)) { setLista(todosRascunhos()); setAviso('Rascunho eliminado.'); } else setAviso('Não foi possível eliminar o rascunho.');
  };
  const data = (d) => { const t = new Date(d.savedAt); return Number.isNaN(t.getTime()) ? '' : t.toLocaleDateString('pt-PT'); };

  return (
    <div>
      <div className="rc-tabs" role="tablist" aria-label="Tipo de rascunho">
        {[{ key: 'all', label: 'Todos' }, ...RASCUNHO_TIPOS].map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={filtro === t.key} className={'rc-tab' + (filtro === t.key ? ' on' : '')} onClick={() => setFiltro(t.key)}>{t.label} <b>{contar(t.key)}</b></button>
        ))}
      </div>
      {aviso && <p className="nx-sub" role="status">{aviso}</p>}
      {!linhas.length && <div className="nx-empty"><h3>{filtro === 'all' ? 'Ainda não tem rascunhos guardados.' : 'Sem rascunhos deste tipo.'}</h3><p>Comece a publicar um produto, post, história ou reel e use “Guardar rascunho” para continuar mais tarde.</p></div>}
      {linhas.map((d) => {
        const t = RASCUNHO_TIPOS.find((x) => x.key === d._tipo);
        const destino = `${t.pagina}?draft=${encodeURIComponent(d.id)}`;
        const sub = t.sub(d);
        return (
          <div className="rc-card" key={d._tipo + ':' + d.id}>
            <div className="rc-card-body">
              <div className="rc-card-title">{t.titulo(d)}</div>
              <div className="rc-card-meta">{t.label}{sub ? ' · ' + sub : ''}{data(d) ? ' · ' + data(d) : ''}</div>
              <div className="rc-card-actions">
                {t.pagina.endsWith('.html') ? <a className="btn btn-primary btn-sm" href={destino}>Continuar</a> : <Link className="btn btn-primary btn-sm" href={destino}>Continuar</Link>}
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => eliminar(d)} aria-label="Eliminar rascunho">Eliminar</button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
