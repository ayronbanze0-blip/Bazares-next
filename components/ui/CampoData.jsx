'use client';
import { useState } from 'react';
import Camada from './Camada';
import Icone from '@/components/Icone';

// Calendário próprio em vez do <input type=date> do sistema (Bazares.enhanceDate). `value`/`onChange` em AAAA-MM-DD.
const MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const DIAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const pad = (n) => String(n).padStart(2, '0');
const iso = (a, m, d) => `${a}-${pad(m + 1)}-${pad(d)}`;

export default function CampoData({ id, value = '', onChange, min, max, disabled, ...resto }) {
  const [vista, setVista] = useState(null); // { a, m } enquanto a folha está aberta
  const abrir = () => { const b = value ? new Date(`${value}T12:00:00`) : new Date(); setVista({ a: b.getFullYear(), m: b.getMonth() }); };
  const mudarMes = (d) => setVista(({ a, m }) => { const n = new Date(a, m + d, 1); return { a: n.getFullYear(), m: n.getMonth() }; });
  const escolher = (v) => { onChange(v); setVista(null); };
  const t = new Date(), hoje = iso(t.getFullYear(), t.getMonth(), t.getDate());
  const fora = (v) => (min && v < min) || (max && v > max);
  return (
    <>
      <button type="button" id={id} className="date-field" disabled={disabled} onClick={abrir} {...resto}>
        <span className={value ? '' : 'ph'}>{value ? value.split('-').reverse().join('/') : 'Seleccionar data'}</span><Icone n="calendar" s={18} w={2} />
      </button>
      {vista && (
        <Camada titulo="Seleccionar data" fechar={() => setVista(null)}>
          <div className="cal">
            <div className="cal-nav">
              <button type="button" className="modal-x" aria-label="Mês anterior" onClick={() => mudarMes(-1)}><Icone n="chevronLeft" s={18} w={2} /></button>
              <strong>{MES[vista.m]} {vista.a}</strong>
              <button type="button" className="modal-x" aria-label="Mês seguinte" onClick={() => mudarMes(1)}><Icone n="chevronRight" s={18} w={2} /></button>
            </div>
            <div className="cal-grid">
              {DIAS.map((d, i) => <span key={i} className="cal-dow">{d}</span>)}
              {Array.from({ length: new Date(vista.a, vista.m, 1).getDay() }, (_, i) => <span key={`v${i}`} />)}
              {Array.from({ length: new Date(vista.a, vista.m + 1, 0).getDate() }, (_, i) => {
                const v = iso(vista.a, vista.m, i + 1);
                return <button key={v} type="button" className={`cal-day${v === value ? ' on' : ''}${v === hoje ? ' today' : ''}`} disabled={fora(v)} aria-label={v.split('-').reverse().join('/')} onClick={() => escolher(v)}>{i + 1}</button>;
              })}
            </div>
          </div>
          <div className="cal-foot">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => escolher('')}>Limpar</button>
            <button type="button" className="btn btn-primary btn-sm" disabled={fora(hoje)} onClick={() => escolher(hoje)}>Hoje</button>
          </div>
        </Camada>
      )}
    </>
  );
}
