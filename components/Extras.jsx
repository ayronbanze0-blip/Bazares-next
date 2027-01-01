'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Grupo, Item } from '@/components/business/Folhas';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';

// Tempo de resposta e vendas concluídas, só com o que o servidor calcula; sem dados não mostra nada.
export function Reputacao({ id }) {
  const [r, setR] = useState(null);
  useEffect(() => { request('GET', `/extras/reputacao/${encodeURIComponent(id)}`).then((x) => setR(x?.data || null)).catch(() => {}); }, [id]);
  const t = r?.minutos, quando = !t ? '' : t < 60 ? `${t} min` : t < 1440 ? `${Math.round(t / 60)} h` : `${Math.round(t / 1440)} dias`;
  const partes = [quando && `Costuma responder em ${quando}`, r?.vendasConcluidas > 0 && `${r.vendasConcluidas} ${r.vendasConcluidas === 1 ? 'venda concluída' : 'vendas concluídas'}`].filter(Boolean);
  return partes.length ? <div className="ps-sub">{partes.join(' · ')}</div> : null;
}

export function AlertaPreco({ id }) {
  const { user } = useSession();
  const [activo, setActivo] = useState(false), [aviso, setAviso] = useState('');
  useEffect(() => { if (user) request('GET', '/extras/alertas').then((r) => setActivo(!!r?.data?.alertas?.some((a) => a.tipo === 'PRECO' && a.chave === id))).catch(() => {}); }, [id, user?.id]);
  if (!user) return null;
  const alternar = async () => {
    try {
      if (activo) await request('DELETE', '/extras/alertas', { params: { tipo: 'PRECO', chave: id } });
      else await request('POST', '/extras/alertas', { body: { tipo: 'PRECO', productId: id } });
      setActivo(!activo); setAviso('');
    } catch (e) { setAviso(e?.message || 'Não foi possível. Tente outra vez.'); }
  };
  return <Grupo><Item ico="bell" t={activo ? 'Parar de avisar sobre o preço' : 'Avisar-me se o preço descer'} d={aviso || undefined} onClick={alternar} /></Grupo>;
}
