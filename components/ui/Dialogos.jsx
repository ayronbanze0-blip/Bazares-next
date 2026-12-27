'use client';
import { useEffect, useId, useRef, useState } from 'react';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';
import { registarAnfitriao } from '@/lib/camadas';

// Anfitrião de confirmar() / pedir() (lib/camadas.js). Um por app, no layout. Empilha: abrir um diálogo por cima de uma folha
// não a substitui, e fechar o diálogo devolve exactamente o que lá estava (era o defeito que o vanilla corrigiu com Bazares.Modal).
export default function Dialogos() {
  const [lista, setLista] = useState([]);
  const ref = useRef(lista); ref.current = lista;
  useEffect(() => {
    const largar = registarAnfitriao(); let n = 0;
    const ouvir = (e) => { const d = e.detail; if (d?.resolver) setLista((l) => [...l, { ...d, id: ++n }]); };
    addEventListener('sokofy:dialogo', ouvir);
    return () => { removeEventListener('sokofy:dialogo', ouvir); largar(); };
  }, []);
  const fim = (id, valor) => { const d = ref.current.find((x) => x.id === id); if (!d) return; d.resolver(valor); setLista((l) => l.filter((x) => x.id !== id)); }; // resolve fora do updater (o StrictMode chama-o duas vezes)
  return lista.map((d) => (d.tipo === 'confirmar' ? <Confirmar key={d.id} d={d} fim={fim} /> : <Pedir key={d.id} d={d} fim={fim} />));
}

function Confirmar({ d, fim }) {
  const { opts, mensagem, id } = d, perigo = !!opts.perigo, uid = useId(), tid = `dlg-t${uid}`, mid = `dlg-m${uid}`;
  const sair = () => fim(id, false);
  return (
    <Camada variante="alert" fechar={sair} rotulo={opts.titulo || 'Confirmar ação'}>
      <div className={`dlg-ico${perigo ? ' dlg-ico--danger' : ''}`}><Icone n={perigo ? 'alertTriangle' : 'helpCircle'} s={26} w={2} /></div>
      <h3 className="dlg-title" id={tid}>{opts.titulo || 'Confirmar ação'}</h3>
      <p className="dlg-msg" id={mid} style={{ whiteSpace: 'pre-line' }}>{mensagem}</p>
      <div className="dlg-actions">
        <button type="button" className="btn btn-ghost" onClick={sair}>{opts.cancelar || 'Cancelar'}</button>
        <button type="button" className={`btn ${perigo ? 'btn-danger' : 'btn-primary'}`} onClick={() => fim(id, true)}>{opts.confirmar || 'Confirmar'}</button>
      </div>
    </Camada>
  );
}

function Pedir({ d, fim }) {
  const { opts, mensagem, id } = d, uid = useId(), tid = `dlg-t${uid}`, iid = `dlg-i${uid}`;
  const [v, setV] = useState(String(opts.valorInicial ?? '')), [erro, setErro] = useState(false), campo = useRef(null);
  useEffect(() => { const t = setTimeout(() => { campo.current?.focus(); campo.current?.select(); }, 0); return () => clearTimeout(t); }, []);
  const enviar = () => { if (opts.obrigatorio && !v.trim()) { setErro(true); campo.current?.focus(); return; } fim(id, v); };
  return (
    <Camada variante="alert" fechar={() => fim(id, null)} rotulo={opts.titulo || 'Introduzir valor'}>
      <h3 className="dlg-title dlg-title--left" id={tid}>{opts.titulo || 'Introduzir valor'}</h3>
      {mensagem ? <p className="dlg-msg dlg-msg--left">{mensagem}</p> : null}
      <div className="fg dlg-field">
        {opts.rotulo ? <label htmlFor={iid}>{opts.rotulo}</label> : null}
        <input id={iid} ref={campo} type={opts.tipo || 'text'} className={erro ? 'input-err' : undefined} placeholder={opts.placeholder || ''} value={v} autoComplete="off"
          onChange={(e) => { setV(e.target.value); setErro(false); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); enviar(); } }} />
        {erro ? <div className="field-err-msg">Preencha este campo.</div> : null}
      </div>
      <div className="dlg-actions">
        <button type="button" className="btn btn-ghost" onClick={() => fim(id, null)}>{opts.cancelar || 'Cancelar'}</button>
        <button type="button" className="btn btn-primary" onClick={enviar}>{opts.confirmar || 'Confirmar'}</button>
      </div>
    </Camada>
  );
}
