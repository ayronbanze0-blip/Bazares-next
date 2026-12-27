'use client';
import { useEffect, useRef, useState } from 'react';
import { comprimir } from '@/lib/imagem';
import { avisar } from '@/lib/avisos';
import EditorVideo from '@/components/criacao/EditorVideo';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { perguntar } from '@/lib/camadas';
import { origemPublica } from '@/lib/partilhar';
import { useMeuBazar } from '@/lib/meu-bazar';
import Icone from '@/components/Icone';
import { CartaoAnuncio } from '@/components/AnuncioPatrocinado';
import { Pagina, Abas, Estado, Vazio, Campo, Etiqueta, Mensagem, useDados, useAccao, usePagamento } from '@/components/servicos/Base';

const DIAS = [1, 3, 7, 15, 30];
const VAZIO = { title: '', text: '', link: '', zone: '' };
const CIDADES = ['Maputo', 'Matola', 'Xai-Xai', 'Inhambane', 'Beira', 'Chimoio', 'Tete', 'Quelimane', 'Nampula', 'Pemba', 'Lichinga'];
const FOTOS = ['image/jpeg', 'image/png', 'image/webp'], VIDEOS = ['video/mp4', 'video/webm', 'video/quicktime'];
const estado = (c) => (c.status === 'PENDENTE' ? ['Em análise', 'aviso'] : c.status === 'REJEITADA' ? ['Rejeitado · reembolsado', 'mau'] : new Date(c.endsAt) < new Date() ? ['Terminado', 'neutro'] : ['No ar', 'bom']);

export default function Ads() {
  const { d, erro, carregar } = useDados('/ads');
  const { ocupado, msg, correr, limpar } = useAccao(carregar);
  const [pagar, folha] = usePagamento();
  const loja = useMeuBazar();
  const [aba, setAba] = useState('criar');
  const [f, setF] = useState(VAZIO);
  const [days, setDays] = useState(3);
  // media: { foto: File, url } ou { jobId, url }
  const [media, setMedia] = useState(null), [ficheiroVideo, setFicheiroVideo] = useState(null);
  const ficheiro = useRef(null);
  useEffect(() => () => { if (media?.url?.startsWith('blob:')) URL.revokeObjectURL(media.url); }, [media]);
  const escolher = (e) => {
    const x = e.target.files?.[0]; e.target.value = '';
    if (!x) return;
    if (VIDEOS.includes(x.type)) return x.size > 100 * 1024 * 1024 ? avisar('O vídeo tem mais de 100 MB.') : setFicheiroVideo(x);
    if (!FOTOS.includes(x.type)) return avisar('Escolha uma foto (JPG, PNG, WEBP) ou um vídeo (MP4, MOV, WEBM).');
    setMedia({ foto: x, url: URL.createObjectURL(x) });
  };
  // Com media vai sempre em multipart: um servidor por actualizar recusa o pedido em vez de cobrar um anúncio sem a foto ou o vídeo.
  const corpo = async (pedidoId) => {
    const campos = { ...f, days, pedidoId };
    if (!media) return campos;
    const fd = new FormData();
    Object.entries(campos).forEach(([k, v]) => fd.append(k, v));
    if (media.jobId) fd.append('videoJobId', media.jobId);
    else fd.append('image', await comprimir(media.foto).catch(() => media.foto), media.foto.name);
    return fd;
  };
  const muda = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));
  const porDia = d?.pricePerDay || 0, total = days * porDia;
  const linkLoja = loja?.slug ? `${origemPublica()}/loja/${loja.slug}` : '';

  // Vindo do painel («Anunciar»): o formulário chega preenchido e a pessoa confirma antes de pagar.
  useEffect(() => {
    const q = new URLSearchParams(location.search), caminho = q.get('para') || '';
    if (q.get('titulo')) setF((v) => ({ ...v, title: q.get('titulo').slice(0, 60), link: caminho.startsWith('/') ? `${origemPublica()}${caminho}` : v.link }));
  }, []);
  const criar = (e) => {
    e.preventDefault(); limpar();
    pagar({
      titulo: 'Anúncio no feed e Explorar', detalhe: `${days} ${days === 1 ? 'dia' : 'dias'}: ${f.title}`, preco: total,
      nota: 'O anúncio é analisado antes de ir para o ar. Se for rejeitado, o dinheiro volta à carteira.',
      enviar: async (pedidoId) => request('POST', '/ads', { body: await corpo(pedidoId), timeout: 90000, tries: 1 }),
      sucesso: 'Anúncio enviado para análise. Acompanhe em "Os meus".', depois: () => { setF(VAZIO); setMedia(null); setAba('meus'); carregar(); },
    });
  };
  const rever = async (c, approve) => {
    if (await perguntar(approve ? `Aprovar "${c.title}"?` : `Rejeitar "${c.title}" e reembolsar ${mt(c.paid)}?`, { perigo: !approve })) correr(() => request('POST', `/ads/${c.id}/review`, { body: { approve } }), approve ? 'Aprovado.' : 'Rejeitado e reembolsado.');
  };
  const pendentes = d?.pending || [], meus = d?.mine || [];

  const [filtro, setFiltro] = useState('');
  const filtrados = filtro ? meus.filter((c) => estado(c)[0] === filtro) : meus;
  return (
    <Pagina icone="megaphone" titulo="Sokofy Ads" frase="Crie campanhas e alcance mais pessoas." preco={porDia ? `${mt(porDia)} por dia` : null}
      passos={['Escreva o anúncio', 'Escolha os dias e pague', 'Aprovamos e vai para o ar']}>
      <Abas opcoes={[['criar', 'Criar anúncio'], ['meus', 'Os meus'], ...(pendentes.length ? [['rever', `Aprovar (${pendentes.length})`]] : [])]} valor={aba} mudar={(k) => { setAba(k); limpar(); }} />
      <Mensagem m={msg} />
      <Estado d={d} erro={erro} tentar={carregar} />

      {d && aba === 'criar' && (
        <form onSubmit={criar}>
          <div className="sv-card">
            <Campo rotulo="Título" required maxLength={80} value={f.title} onChange={muda('title')} placeholder="Ex.: Sapatos com 20% de desconto" />
            <Campo rotulo="Texto" como="textarea" rows={2} required maxLength={200} value={f.text} onChange={muda('text')} placeholder="Diga em poucas palavras o que oferece." />
            <Campo rotulo="Para onde vai quem tocar" type="url" required pattern="https://.*" value={f.link} onChange={muda('link')} placeholder="https://" />
            {linkLoja.startsWith('https://') && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setF((v) => ({ ...v, link: linkLoja }))}><Icone n="store" s={15} w={2} /> Usar a minha loja</button>}
            <input ref={ficheiro} type="file" accept={[...FOTOS, ...VIDEOS].join(',')} onChange={escolher} hidden />
            <button type="button" className="btn btn-ghost btn-block" onClick={() => ficheiro.current?.click()}><Icone n="image" s={17} w={2} /> {media ? 'Trocar foto ou vídeo' : 'Juntar foto ou vídeo'}</button>
            {media && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMedia(null)}>Retirar {media.jobId ? 'o vídeo' : 'a foto'}</button>}
          </div>
          <div className="sv-card">
          <Campo rotulo="Quem vê o anúncio" como="select" value={f.zone} onChange={muda('zone')}>
            <option value="">Todo o país</option>{CIDADES.map((c) => <option key={c} value={c}>Só {c}</option>)}
          </Campo>
            <h2>Durante quantos dias?</h2>
            <div className="sv-chips">{DIAS.map((n) => <button key={n} type="button" aria-pressed={days === n} onClick={() => setDays(n)}>{n} {n === 1 ? 'dia' : 'dias'}</button>)}</div>
          </div>
          <div className="sv-card">
            <small className="sv-meta">Assim vai aparecer</small>
            <CartaoAnuncio ad={{ title: f.title || 'O seu título', text: f.text || 'O seu texto aparece aqui.', imageUrl: media?.url || '' }} />
          </div>
          <button className="btn btn-primary btn-block">Continuar · {mt(total)}</button>
        </form>
      )}

      {d && aba === 'meus' && meus.length > 0 && <>
        <button type="button" className="btn btn-primary btn-block" onClick={() => { setAba('criar'); limpar(); }}><Icone n="plus" s={17} w={2.4} /> Nova campanha</button>
        <div className="sv-chips sv-chips--linha" role="group" aria-label="Estado da campanha">{['', ...new Set(meus.map((c) => estado(c)[0]))].map((e) => <button key={e} type="button" aria-pressed={filtro === e} onClick={() => setFiltro(e)}>{e || 'Todas'}</button>)}</div>
      </>}

      {d && aba === 'meus' && (meus.length ? filtrados.map((c) => {
        const [t, tom] = estado(c);
        return (
          <article key={c.id} className="sv-card">
            <div className="sv-topo"><div><h2>{c.title}</h2><small>{mt(c.paid)} pagos</small></div><Etiqueta tom={tom}>{t}</Etiqueta></div>
            <div className="sv-tags"><Etiqueta><Icone n="eye" s={12} w={2} /> {c.views} vistas</Etiqueta><Etiqueta>{c.clicks} cliques</Etiqueta><Etiqueta>CTR {c.views ? ((c.clicks / c.views) * 100).toFixed(1) : '0.0'}%</Etiqueta></div>
            {new Date(c.endsAt) > new Date() && c.status !== 'PENDENTE' && c.status !== 'REJEITADA' && <small className="sv-meta">Termina em {Math.ceil((new Date(c.endsAt) - new Date()) / 86400000)} dia(s)</small>}
          </article>
        );
      }) : <Vazio icone="megaphone" titulo="Ainda não tem anúncios"><button type="button" className="btn btn-primary" onClick={() => setAba('criar')}>Criar o primeiro</button></Vazio>)}

      {d && aba === 'rever' && pendentes.map((c) => (
        <article key={c.id} className="sv-card">
          <CartaoAnuncio ad={c} link={c.link} />
          <small className="sv-meta">{c.link}</small>
          <div className="sv-botoes">
            <button type="button" className="btn btn-primary" disabled={ocupado} onClick={() => rever(c, true)}>Aprovar</button>
            <button type="button" className="btn btn-ghost" disabled={ocupado} onClick={() => rever(c, false)}>Rejeitar</button>
          </div>
        </article>
      ))}
      {ficheiroVideo && <EditorVideo file={ficheiroVideo} target="reels" maxSeconds={60} onConcluir={(r) => { setFicheiroVideo(null); setMedia({ jobId: r.jobId, url: r.resultUrl }); }} onCancelar={() => setFicheiroVideo(null)} />}
      {folha}
    </Pagina>
  );
}
