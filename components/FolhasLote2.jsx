'use client';
import { useState } from 'react';
import Folha from '@/components/financeiro/Folha';
import ItemFolha from '@/components/ui/ItemFolha';
import { mt } from '@/lib/format';
import { partilharLigacao } from '@/lib/partilhar';

const utc = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');

export function OpcoesEvento({ e }) {
  const [aberta, setAberta] = useState(false);
  const ini = new Date(e.startsAt), valida = !Number.isNaN(ini.getTime());
  const fora = { target: '_blank', rel: 'noopener noreferrer' };
  const agenda = valida ? `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${utc(ini)}/${utc(new Date(ini.getTime() + 2 * 3600e3))}&location=${encodeURIComponent(e.place || '')}` : null;
  return (<>
    <button type="button" className="mk-btn mk-btn--linha" onClick={() => setAberta(true)}>Mais opções do evento</button>
    {aberta && <Folha titulo={e.title} sub={[valida && ini.toLocaleString('pt-MZ', { dateStyle: 'medium', timeStyle: 'short' }), e.place].filter(Boolean).join(', ')} fechar={() => setAberta(false)}>
      {e.description && <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{e.description}</p>}
      {agenda && <ItemFolha ico="clock" titulo="Adicionar à agenda" texto="Google Calendar, com duração de 2 horas" href={agenda} {...fora} />}
      {e.place && <ItemFolha ico="pin" titulo="Ver no mapa" texto={e.place} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.place)}`} {...fora} />}
      <ItemFolha ico="plus" titulo="Partilhar evento" texto="Convidar alguém" onClick={() => partilharLigacao(e.title, `/eventos?abrir=${e.id}`)} />
    </Folha>}
  </>);
}

export function PlanosPromote({ planos, dias, gratis, mudar }) {
  const [aberta, setAberta] = useState(false);
  return (<>
    <button type="button" className="mk-btn mk-btn--linha" onClick={() => setAberta(true)}>Comparar planos</button>
    {aberta && <Folha titulo="Planos de destaque" sub="Escolha a duração" fechar={() => setAberta(false)}>
      {planos.map(([n, preco]) => { const v = n === 1 && gratis > 0 ? 0 : preco; return <ItemFolha key={n} ico={n === dias ? 'check' : 'clock'} titulo={`${n} ${n === 1 ? 'dia' : 'dias'}: ${v ? mt(v) : 'grátis'}`} texto={v ? `${mt(Math.round(v / n))} por dia` : 'Usa um destaque grátis'} aria-pressed={n === dias} onClick={() => { mudar(n); setAberta(false); }} />; })}
    </Folha>}
  </>);
}
