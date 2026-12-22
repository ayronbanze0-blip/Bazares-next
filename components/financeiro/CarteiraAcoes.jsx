'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Folha from './Folha';
import ErrorBoundary from '@/components/ErrorBoundary';
import { FluxoPin, FluxoDeposito, FluxoLevantamento, FluxoEnviar, FluxoPedir, ListaPedidos, ListaOperacoes, Recibo } from './fluxos';

const TITULOS = { pin: 'PIN da carteira', deposito: 'Carregar carteira', levantamento: 'Levantar dinheiro', enviar: 'Enviar dinheiro', pedir: 'Pedir dinheiro', pedidos: 'Pedidos de dinheiro', depositos: 'Os meus depósitos', levantamentos: 'Os meus levantamentos', recibo: 'Recibo' };

// Botões da carteira + a janela do fluxo aberto. `aoMudar` recarrega saldo e movimentos depois de cada operação.
export default function CarteiraAcoes({ aoMudar, soRecibo }) {
  const [v, setV] = useState(null); // { k, id? }
  const abrir = (k, id) => setV({ k, id });
  const fechar = () => setV(null);
  // Vindo de "Enviar dinheiro" numa Pessoa/Amigos: /carteira?enviar=<id>&nome=…&u=… abre o envio com o destinatário já escolhido.
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search), id = q.get('enviar');
      if (id) { setV({ k: 'enviar', inicial: { id, name: q.get('nome') || 'Destinatário', username: q.get('u') || '' } }); window.history.replaceState(null, '', '/carteira'); }
    } catch {}
  }, []);
  useEffect(() => { const f = (e) => e.detail && setV({ k: 'recibo', id: e.detail }); window.addEventListener('sokofy:recibo', f); return () => window.removeEventListener('sokofy:recibo', f); }, []);
  // Botões do ecrã da Carteira (DOM do vanilla) pedem o fluxo por evento.
  useEffect(() => { const f = (e) => e.detail?.k && setV(e.detail); window.addEventListener('sokofy:carteira', f); return () => window.removeEventListener('sokofy:carteira', f); }, []);
  const B = ({ k, children, p }) => <button type="button" className={`btn ${p ? 'btn-primary' : 'btn-outline'}`} onClick={() => abrir(k)}>{children}</button>;
  return (
    <>
      {!soRecibo && <><div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '0 0 14px' }}>
        <B k="deposito" p>Carregar</B><B k="levantamento">Levantar</B><B k="enviar">Enviar</B><B k="pedir">Pedir</B><B k="pedidos">Pedidos</B>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '0 0 14px', fontSize: 13 }}>
        <a href="#" onClick={(e) => { e.preventDefault(); abrir('depositos'); }}>Depósitos</a><a href="#" onClick={(e) => { e.preventDefault(); abrir('levantamentos'); }}>Levantamentos</a><a href="#" onClick={(e) => { e.preventDefault(); abrir('pin'); }}>PIN</a><Link href="/carteira/historico">Todos os movimentos</Link>
      </div></>}
      {v && (
        <Folha titulo={TITULOS[v.k]} fechar={fechar}>
          <ErrorBoundary nome="financeiro" compacto>
            {v.k === 'pin' && <FluxoPin fechar={fechar} aoMudar={aoMudar} />}
            {v.k === 'deposito' && <FluxoDeposito fechar={fechar} aoMudar={aoMudar} />}
            {v.k === 'levantamento' && <FluxoLevantamento fechar={fechar} aoMudar={aoMudar} abrirPin={() => abrir('pin')} />}
            {v.k === 'enviar' && <FluxoEnviar fechar={fechar} aoMudar={aoMudar} abrirPin={() => abrir('pin')} inicial={v.inicial || null} />}
            {v.k === 'pedir' && <FluxoPedir fechar={fechar} aoMudar={aoMudar} />}
            {v.k === 'pedidos' && <ListaPedidos fechar={fechar} aoMudar={aoMudar} abrirPin />}
            {v.k === 'depositos' && <ListaOperacoes tipo="deposits" aoMudar={aoMudar} />}
            {v.k === 'levantamentos' && <ListaOperacoes tipo="withdrawals" aoMudar={aoMudar} />}
            {v.k === 'recibo' && <Recibo id={v.id} aoMudar={aoMudar} />}
          </ErrorBoundary>
        </Folha>
      )}
    </>
  );
}
