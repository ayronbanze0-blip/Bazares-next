'use client';
import { usePathname } from 'next/navigation';
import { confirmar } from '@/lib/camadas';
// Centro de ferramentas: cada uma é uma folha e sugere a seguinte, para o fluxo não parar.
import { useEffect, useState } from 'react';
import { useCadeia, Grupo, Item } from '@/components/business/Folhas';
import { useSession } from '@/lib/session';
import { CALC, MENSAGENS, GUIAS, REGISTOS } from '@/lib/ferramentas';

const TIPOS = [['Calculadoras', 'calc', CALC, 'tag'], ['Mensagens prontas', 'msg', MENSAGENS, 'chat'], ['Guias passo a passo', 'guia', GUIAS, 'book'], ['Os meus registos', 'reg', REGISTOS, 'clipboard']];
const num = (v) => Number(String(v).replace(/\s/g, '').replace(',', '.')) || 0;
const fmt = (v, u) => (Number.isFinite(v) ? `${v.toLocaleString('pt-MZ', { maximumFractionDigits: 2 })} ${u}` : '—');
const whats = (t) => window.open(`https://wa.me/?text=${encodeURIComponent(t)}`, '_blank', 'noopener');

function Seguinte({ tipo, id, abrir }) {
  const [, , lista, ico] = TIPOS.find((t) => t[1] === tipo), i = lista.findIndex((x) => x[0] === id);
  return <div style={{ marginTop: 18 }}><Grupo t="A seguir">{[1, 2, 3].map((n) => lista[(i + n) % lista.length]).map((x) => <Item key={x[0]} ico={ico} t={x[1]} onClick={() => abrir(tipo, { id: x[0] })} />)}</Grupo></div>;
}

function Centro({ abrir }) {
  const [q, setQ] = useState('');
  const limpo = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return (<>
    <input className="input" style={{ width: '100%', marginBottom: 14 }} type="search" placeholder="Procurar uma ferramenta" aria-label="Procurar uma ferramenta" value={q} onChange={(e) => setQ(e.target.value)} />
    {TIPOS.map(([nome, tipo, lista, ico]) => {
      const l = lista.filter((x) => limpo(x[1]).includes(limpo(q)));
      return l.length ? <Grupo key={tipo} t={nome}>{l.map((x) => <Item key={x[0]} ico={ico} t={x[1]} onClick={() => abrir(tipo, { id: x[0] })} />)}</Grupo> : null;
    })}
  </>);
}

function Calc({ p, abrir }) {
  const [, , campos, calc] = CALC.find((x) => x[0] === p.id);
  const [v, setV] = useState(campos.map(() => ''));
  const res = v.every((x) => x !== '') ? calc(v.map(num)) : null;
  return (<>
    {campos.map((c, i) => <label key={c} data-sem-aviso="" style={{ display: 'block', marginBottom: 10 }}>{c}<input className="input" style={{ width: '100%' }} inputMode="decimal" value={v[i]} onChange={(e) => setV(v.map((x, j) => (j === i ? e.target.value : x)))} /></label>)}
    {res && <><Grupo t="Resultado">{res.map(([r, n, u]) => <Item key={r} ico="wallet" t={r} v={fmt(n, u)} />)}</Grupo>
      <button type="button" className="btn btn-outline btn-block" onClick={() => whats(res.map(([r, n, u]) => `${r}: ${fmt(n, u)}`).join('\n'))}>Enviar pelo WhatsApp</button></>}
    <Seguinte tipo="calc" id={p.id} abrir={abrir} />
  </>);
}

function Msg({ p, abrir }) {
  const [t, setT] = useState(MENSAGENS.find((x) => x[0] === p.id)[2]), [aviso, setAviso] = useState('');
  const copiar = async () => { try { await navigator.clipboard.writeText(t); setAviso('Copiado'); } catch { setAviso('Não foi possível copiar.'); } };
  return (<>
    <p className="u-caption">Troque o que está entre [ ] antes de enviar.</p>
    <textarea className="input" style={{ width: '100%', minHeight: 130 }} aria-label="Mensagem" value={t} onChange={(e) => setT(e.target.value)} />
    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}><button type="button" className="btn btn-primary" onClick={copiar}>Copiar</button><button type="button" className="btn btn-outline" onClick={() => whats(t)}>Enviar pelo WhatsApp</button></div>
    <p className="u-caption" role="status">{aviso}</p>
    <Seguinte tipo="msg" id={p.id} abrir={abrir} />
  </>);
}

function useGuardado(nome, inicial) {
  const { user } = useSession(), k = `bz_fer_${user?.id || 'anon'}_${nome}`;
  const [v, setV] = useState(() => { try { return JSON.parse(localStorage.getItem(k)) || inicial; } catch { return inicial; } });
  return [v, (n) => { setV(n); try { localStorage.setItem(k, JSON.stringify(n)); } catch {} }];
}

function Guia({ p, abrir }) {
  const passos = GUIAS.find((x) => x[0] === p.id)[2];
  const [feitos, guardar] = useGuardado(`guia_${p.id}`, []);
  return (<>
    <p className="u-caption" role="status">{feitos.length} de {passos.length} feitos</p>
    {passos.map((t) => <label key={t} style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: 44 }}><input type="checkbox" checked={feitos.includes(t)} onChange={() => guardar(feitos.includes(t) ? feitos.filter((x) => x !== t) : [...feitos, t])} />{t}</label>)}
    <button type="button" className="btn btn-ghost btn-block" onClick={() => guardar([])}>Recomeçar</button>
    <Seguinte tipo="guia" id={p.id} abrir={abrir} />
  </>);
}

function Reg({ p, abrir }) {
  const [l, guardar] = useGuardado(`reg_${p.id}`, []);
  const [t, setT] = useState(''), [valor, setValor] = useState('');
  const juntar = () => { if (!t.trim()) return; guardar([{ id: Date.now(), t: t.trim(), v: num(valor) }, ...l]); setT(''); setValor(''); };
  return (<>
    <input className="input" style={{ width: '100%', marginBottom: 8 }} placeholder="Descrição ou nome" aria-label="Descrição ou nome" value={t} onChange={(e) => setT(e.target.value)} />
    <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}><input className="input" style={{ flex: 1, minWidth: 0 }} inputMode="decimal" placeholder="Valor em MT (opcional)" aria-label="Valor em MT" value={valor} onChange={(e) => setValor(e.target.value)} /><button type="button" className="btn btn-primary" onClick={juntar}>Juntar</button></div>
    {l.length ? <Grupo t={`Total: ${fmt(l.reduce((s, i) => s + i.v, 0), 'MT')}`}>{l.map((i) => <Item key={i.id} ico="grid" t={i.t} d="Toque para remover" v={i.v ? fmt(i.v, 'MT') : ''} onClick={async () => { if (await confirmar(`"${i.t}" sai dos seus registos.`, { titulo: 'Remover registo?', confirmar: 'Remover', perigo: true })) guardar(l.filter((x) => x.id !== i.id)); }} />)}</Grupo> : <p className="u-caption">Ainda não há registos.</p>}
    <Seguinte tipo="reg" id={p.id} abrir={abrir} />
  </>);
}

const titulo = (lista) => (p) => lista.find((x) => x[0] === p.id)[1];
const ECRAS = {
  centro: { titulo: 'Ferramentas', C: Centro },
  calc: { titulo: titulo(CALC), C: Calc },
  msg: { titulo: titulo(MENSAGENS), C: Msg },
  guia: { titulo: titulo(GUIAS), C: Guia },
  reg: { titulo: titulo(REGISTOS), C: Reg },
};
export const abrirFerramentas = () => window.dispatchEvent(new Event('sokofy:ferramentas'));

export default function FolhasFerramentas() {
  const caminho = usePathname();
  const [abrir, folhas] = useCadeia(ECRAS, { chave: `ferramentas:${caminho}` });
  useEffect(() => {
    const f = () => abrir('centro');
    window.addEventListener('sokofy:ferramentas', f);
    return () => window.removeEventListener('sokofy:ferramentas', f);
  });
  return <>{folhas}</>;
}
