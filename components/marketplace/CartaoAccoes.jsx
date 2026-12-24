'use client';
import { useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { request } from '@/lib/api';
import { enfileirar } from '@/lib/fila-acoes';
import { avisar } from '@/lib/avisos';
import { confirmar } from '@/lib/camadas';
import { useSession } from '@/lib/session';
import { definirOculto, silenciar, desilenciar, usarUtilizador } from '@/lib/ocultar';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';

// Botões ♡ (p-fav) e ⋯ (p-more) do cartão de produto do vanilla (_productCardHtml + toggleFavorite + openProductMoreMenu).
// Só com sessão iniciada (bzCanBuy). Fica dentro de .p-img; o cartão é um <Link>, por isso os cliques não propagam.
const CORACAO = 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z';
const MOTIVOS = ['Conteúdo impróprio', 'Fraude ou burla', 'Produto proibido', 'Spam', 'Outro'];
const parar = (e) => { e.preventDefault(); e.stopPropagation(); };

export default function CartaoAccoes({ p }) {
  const { logado, user } = useSession();
  const router = useRouter(), caminho = usePathname();
  const [fav, setFav] = useState(!!p.isFavorite);
  const [pop, setPop] = useState(0);
  const [aberto, setAberto] = useState('');
  const [motivo, setMotivo] = useState(MOTIVOS[0]);
  const [env, setEnv] = useState(false);
  const raiz = useRef(null);
  if (!logado) return null;
  usarUtilizador(user?.id);
  const cartao = () => raiz.current?.closest('.p-card');
  const bazarId = p.bazar?.id || p.bazarId || '';
  const vendedor = p.sellerId || p.seller?.id || '';
  const ligacao = () => `${window.location.origin}/produto/${p.slug || p.id}`;

  async function favorito(e) {
    parar(e);
    const era = fav; setFav(!era); setPop((n) => n + 1);
    try {
      const r = await request('POST', `/products/${encodeURIComponent(p.id)}/favorite`);
      const agora = r?.data?.isFavorite;
      if (typeof agora === 'boolean' && agora !== !era) setFav(agora);
      avisar(agora ? 'Adicionado aos favoritos.' : 'Removido dos favoritos.', agora ? 'ok' : 'info');
    } catch (err) {
      if (err?.networkError) { enfileirar(`favorite:${p.id}`, 'favorite', { productId: p.id }, 'favorito', { alternancia: true }); avisar('Sem ligação — vai ficar guardado assim que a internet voltar.', 'warn', 4000); return; }
      setFav(era); avisar(err?.message || 'Não foi possível guardar.', 'err');
    }
  }
  const esconder = (v) => { const el = cartao(); if (el) el.style.display = v ? 'none' : ''; };
  function naoInteressa() {
    setAberto(''); definirOculto('PRODUCT', p.id, true); esconder(true);
    avisar('Não voltará a ver este produto nas listas.', 'info', 6000, { acao: { rotulo: 'Anular', aoClicar: () => { definirOculto('PRODUCT', p.id, false); esconder(false); } } });
  }
  function silenciarLoja() {
    setAberto(''); silenciar(bazarId, p.bazar?.name || 'Loja'); esconder(true);
    avisar(`${p.bazar?.name || 'Loja'} silenciada.`, 'info', 6000, { acao: { rotulo: 'Anular', aoClicar: () => { desilenciar(bazarId); esconder(false); } } });
  }
  async function copiar() {
    setAberto('');
    try { await navigator.clipboard.writeText(ligacao()); avisar('Ligação copiada.', 'ok'); } catch { avisar('Não foi possível copiar.', 'err'); }
  }
  async function bloquear() {
    setAberto('');
    if (!(await confirmar('Bloquear este utilizador? Deixa de ver os produtos dele.', { perigo: true }))) return;
    try { await request('POST', `/users/${encodeURIComponent(vendedor)}/block`, { body: {} }); esconder(true); avisar('Utilizador bloqueado.', 'ok'); } catch (err) { avisar(err?.message || 'Não foi possível bloquear.', 'err'); }
  }
  async function denunciar() {
    setEnv(true);
    try { await request('POST', '/reports', { body: { type: 'PRODUCT', targetId: p.id, reason: motivo, description: '' } }); setAberto(''); avisar('Denúncia enviada. Obrigado.', 'ok'); }
    catch (err) { avisar(err?.message || 'Não foi possível enviar.', 'err'); }
    setEnv(false);
  }
  return (
    <span ref={raiz} style={{ display: 'contents' }}>
      <button type="button" className="p-fav" aria-label="Guardar nos favoritos" onClick={favorito}>
        <svg key={pop} className={`ico-inline${pop ? ' icon-pop' : ''}`} viewBox="0 0 24 24" fill={fav ? 'currentColor' : 'none'} stroke={fav ? 'none' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={CORACAO} /></svg>
      </button>
      <button type="button" className="p-more" style={{ top: 48 }} aria-label="Mais opções" onClick={(e) => { parar(e); setAberto('menu'); }}><Icone n="more" s={16} w={2} /></button>
      {aberto === 'menu' && (
        <Camada fechar={() => setAberto('')} titulo="Mais opções">
          <div className="u-flex-col-g9" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="btn btn-ghost btn-block" onClick={naoInteressa}><Icone n="eyeOff" s={17} w={1.8} /> Não tenho interesse</button>
            {bazarId ? <button type="button" className="btn btn-ghost btn-block" onClick={silenciarLoja}><Icone n="bellOff" s={17} w={1.8} /> Silenciar esta loja</button> : null}
            <button type="button" className="btn btn-ghost btn-block" onClick={copiar}><Icone n="link" s={17} w={1.8} /> Copiar ligação</button>
            {vendedor && vendedor !== user?.id ? <button type="button" className="btn btn-ghost btn-block" style={{ color: 'var(--r-600)' }} onClick={bloquear}><Icone n="slash" s={17} w={1.8} /> Bloquear utilizador</button> : null}
            <button type="button" className="btn btn-danger btn-block" onClick={() => setAberto('denuncia')}><Icone n="flag" s={17} w={1.8} /> Denunciar produto</button>
          </div>
        </Camada>
      )}
      {aberto === 'denuncia' && (
        <Camada fechar={() => setAberto('')} titulo="Denunciar produto">
          <div className="u-flex-col-g9" onClick={(e) => e.stopPropagation()}>
            {MOTIVOS.map((m) => <label key={m} className="radio-row" style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 2px' }}><input type="radio" name={`mot-${p.id}`} checked={motivo === m} onChange={() => setMotivo(m)} /> {m}</label>)}
            <button type="button" className="btn btn-danger btn-block" disabled={env} onClick={denunciar}>{env ? 'A enviar…' : 'Enviar denúncia'}</button>
          </div>
        </Camada>
      )}
    </span>
  );
}
