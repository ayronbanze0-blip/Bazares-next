'use client';
import { useState } from 'react';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { avisar } from '@/lib/avisos';
import { copiarLigacao } from '@/lib/partilhar';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';
import FolhaEnviar from './FolhaEnviar';

// Folha de partilha (openShareSheet): enviar a um amigo, repartilhar no feed e destinos externos.
// Sem `tipo`/`id` (menu de um produto numa grelha) não há "Partilhar no feed".
export default function FolhaPartilhar({ url, titulo = 'Sokofy', tipo, id, aoPartilhar, fechar }) {
  const { logado } = useSession();
  const [enviar, setEnviar] = useState(false), [busy, setBusy] = useState(false);
  const texto = `${titulo || 'Sokofy'} — vê no Sokofy!`, e = encodeURIComponent;
  if (enviar) return <FolhaEnviar titulo={titulo} url={url} fechar={fechar} />;

  async function noFeed() {
    if (busy) return; setBusy(true);
    try {
      const d = (await request('POST', `/feed/${tipo}/${encodeURIComponent(id)}/share`, { body: {} }))?.data || {};
      if (d.shareCount != null) aoPartilhar?.(Number(d.shareCount));
      avisar('Partilhado no seu feed.', 'ok'); fechar();
    } catch (err) { avisar(err?.message || 'Não foi possível partilhar.', 'err'); setBusy(false); }
  }
  const destino = (href, cor, ico, nome, novo = true) => (
    <a className="share-ext-btn" href={href} {...(novo ? { target: '_blank', rel: 'noopener' } : {})}>
      <span className="share-ext-ico" style={{ background: cor }}><Icone n={ico} s={20} w={2} /></span><span>{nome}</span>
    </a>
  );
  const botao = { justifyContent: 'flex-start', gap: 10 };
  return (
    <Camada titulo="Partilhar" fechar={fechar}>
      {logado && <button type="button" className="btn btn-soft btn-block" style={{ ...botao, marginBottom: 10 }} onClick={() => setEnviar(true)}><Icone n="send" s={18} w={2} /> Enviar a um amigo no Sokofy</button>}
      {logado && tipo && id && <button type="button" className="btn btn-soft btn-block" style={{ ...botao, marginBottom: 14 }} disabled={busy} onClick={noFeed}><Icone n="share" s={18} w={2} /> Partilhar no feed do Sokofy</button>}
      <div style={{ display: 'flex', gap: 18, overflowX: 'auto', paddingBottom: 4 }}>
        {destino(`https://wa.me/?text=${e(`${texto}\n${url}`)}`, 'var(--ac-37-211-102)', 'chat', 'WhatsApp')}
        <a className="share-ext-btn" href={`fb-messenger://share?link=${e(url)}`}><span className="share-ext-ico" style={{ background: '#0084FF' }}><Icone n="send" s={20} w={2} /></span><span>Messenger</span></a>
        <button type="button" className="share-ext-btn" onClick={async () => { await copiarLigacao(url); fechar(); }}><span className="share-ext-ico" style={{ background: 'var(--t4)' }}><Icone n="link" s={20} w={2} /></span><span>Copiar link</span></button>
        {destino(`https://t.me/share/url?url=${e(url)}&text=${e(texto)}`, 'var(--b-600)', 'send', 'Telegram')}
        {destino(`sms:?&body=${e(`${texto} ${url}`)}`, 'var(--c-500)', 'chat', 'SMS', false)}
        {destino(`mailto:?subject=${e(titulo || 'Sokofy')}&body=${e(`${texto}\n${url}`)}`, 'var(--a-600)', 'envelope', 'E-mail', false)}
      </div>
    </Camada>
  );
}
