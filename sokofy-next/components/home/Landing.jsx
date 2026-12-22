import '@/app/hero-landing.css';
import Link from 'next/link';
import Icone from '@/components/Icone';
import ProductCard from '@/components/ProductCard';
import { CATS, slugCat } from '@/lib/categorias';

// Landing do vanilla (index.html) como componente de servidor: HTML completo para o Google, ligações reais, ícones SVG.
const BANDEIRA = (
  <svg className="hx-flag" width="18" height="12" aria-hidden="true" viewBox="0 0 30 20">
    <rect y="0" width="30" height="6.66" fill="#00A651" /><rect y="6.66" width="30" height="6.66" fill="#000" /><rect y="13.33" width="30" height="6.67" fill="#FCD116" />
    <polygon points="0,0 16,10 0,20" fill="#D21034" /><circle cx="6" cy="10" r="3.2" fill="#FCD116" /><circle cx="6" cy="10" r="2.6" fill="#D21034" />
  </svg>
);
const EXEMPLOS = [['s-beleza', 'Kit de beleza', 'Maputo · há 2 min', '850 MT'], ['s-tech', 'Auriculares sem fios', 'Matola · há 8 min', '1 250 MT']];
const SOCIAL = [
  ['clock', 'Histórias de 24 horas', 'Mostre os bastidores da loja e veja quem acompanha.'],
  ['play', 'Reels', 'Vídeos curtos que vendem: o produto em acção.'],
  ['users', 'Comunidades', 'Grupos por interesse ou cidade para trocar dicas e negociar.'],
  ['chat', 'Chat e amigos', 'Siga lojas, converse em directo e partilhe publicações.'],
];
const VANTAGENS = [
  ['store', 'Vender em minutos', 'Crie o seu Bazar, publique produtos e comece a receber encomendas — sem burocracia.'],
  ['chat', 'Chat em tempo real', 'Comunique directamente com vendedores e compradores dentro da plataforma.'],
  ['shield', 'Plataforma segura', 'Verificação de email, reputação e histórico transparente de transacções.'],
  ['star', 'Avaliações reais', 'Classificações verificadas de compradores reais em cada transacção.'],
  ['box', 'Gestão de encomendas', 'Do pedido à entrega — acompanhe tudo com notificações em tempo real.'],
  ['wallet', 'Finanças e referidos', 'Controle receitas e ganhe comissões ao referir outros utilizadores.'],
];

function Titulo({ ico, rotulo, titulo, href, ligacao, social }) {
  return (
    <>
      <div className={`section-pill${social ? ' social' : ''}`}><Icone n={ico} s={14} w={2} /> {rotulo}</div>
      <div className="sh-row u-mb-22">
        <h2 className="u-m0">{titulo}</h2>
        {href && <Link href={href}>{ligacao} <Icone n="arrowRight" s={14} w={2.4} /></Link>}
      </div>
    </>
  );
}

export default function Landing({ produtos = [] }) {
  return (
    <div className="nx-landing nx-home">
      <section className="hero hero--app hero--light">
        <div className="hero-bg" />
        <div className="hero-content hx-wrap">
          <div className="hv-copy">
            <span className="hx-eyebrow">{BANDEIRA}<b>Hoyo Hoyo!</b></span>
            <h1 className="hx-title">O seu bazar,<br />agora <em>online.</em></h1>
            <p className="hx-pillars"><span><Icone n="store" s={18} />Lojas</span><span><Icone n="play" s={18} />Reels</span><span><Icone n="chat" s={18} />Chat</span></p>
            <div className="hx-cta">
              <Link href="/registar" className="hx-btn hx-btn--main">Criar conta grátis</Link>
              <Link href="/produtos" className="hx-btn hx-btn--ghost">Explorar</Link>
            </div>
          </div>
          <div className="hv-app" aria-hidden="true">
            {EXEMPLOS.map(([f, t, m, p]) => (
              <article className="hv-row" key={f}><img src={`/images/hero/${f}.jpg`} alt="" width="64" height="64" decoding="async" /><span className="hv-info"><b>{t}</b><small>{m}</small><i>{p}</i></span><em>Comprar</em></article>
            ))}
          </div>
        </div>
      </section>

      <div className="capulana-divider" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <span key={i} />)}</div>

      <div className="sx-duo nx-bloco">
        <Link href="/produtos" className="sx-duo-card sx-market"><span className="sx-duo-ico"><Icone n="store" s={22} w={1.8} /></span><span><b>Mercado</b><span className="t">Lojas, produtos, encomendas e pagamentos locais.</span></span><span className="go"><Icone n="arrowRight" s={18} w={2.2} /></span></Link>
        <Link href="/registar" className="sx-duo-card sx-social"><span className="sx-duo-ico"><Icone n="users" s={22} w={1.8} /></span><span><b>Rede social</b><span className="t">Histórias, reels, comunidades e chat com quem segue.</span></span><span className="go"><Icone n="arrowRight" s={18} w={2.2} /></span></Link>
      </div>

      <div className="nx-bloco">
        <Titulo ico="tag" rotulo="Categorias" titulo="O que procura?" href="/categorias" ligacao="Ver todas" />
        <div className="cat-strip">
          {CATS.map((c) => (
            <Link key={c.l} href={`/produtos?categoria=${slugCat(c.l)}`} className="cat-chip" title={c.l}>
              <div className="ci" dangerouslySetInnerHTML={{ __html: c.ico }} /><div className="cl">{c.l}</div>
            </Link>
          ))}
        </div>
      </div>

      <div className="nx-bloco">
        <Titulo ico="users" rotulo="Rede social" social titulo="Mais do que uma loja: uma comunidade" href="/registar" ligacao="Entrar" />
        <div className="sx-grid">
          <div className="sx-phone" aria-hidden="true">
            <div className="sx-stories">{[0, 1, 2, 3, 4].map((i) => <span key={i} className={`sx-ring${i === 0 ? ' you' : ''}`}><i><Icone n={i === 0 ? 'camera' : 'user'} s={16} w={1.8} /></i></span>)}</div>
            <div className="sx-post-h"><span className="sx-av"><Icone n="store" s={14} w={1.8} /></span><span className="sx-l1" /><span className="sx-follow">Seguir</span></div>
            <div className="sx-media"><span className="sx-tag"><Icone n="tag" s={12} w={2} /> Produto na publicação</span></div>
            <div className="sx-acts"><Icone n="heart" s={20} w={1.8} /> <Icone n="chat" s={20} w={1.8} /> <Icone n="share" s={20} w={1.8} /><span className="sx-buy">Comprar</span><Icone n="bookmark" s={20} w={1.8} /></div>
            <div className="sx-l2" /><div className="sx-l3" />
          </div>
          <div className="sx-list">
            {SOCIAL.map(([ic, t, d]) => (
              <Link key={t} href="/registar" className="sx-item"><i><Icone n={ic} s={20} w={1.8} /></i><div><b>{t}</b><span>{d}</span></div></Link>
            ))}
          </div>
        </div>
      </div>

      {produtos.length > 0 && (
        <div className="nx-bloco">
          <Titulo ico="box" rotulo="Produtos" titulo="Produtos recentes" href="/produtos" ligacao="Ver todos" />
          <div className="p-grid">{produtos.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </div>
      )}

      <div className="nx-bloco">
        <Titulo ico="star" rotulo="Vantagens" titulo="Feito para o mercado moçambicano" href="/registar" ligacao="Criar conta" />
        <div className="adv-grid">
          {VANTAGENS.map(([ic, t, d]) => (
            <div className="adv-card" key={t}><div className="adv-top-bar" /><div className="adv-ico"><Icone n={ic} s={22} w={1.9} /></div><h4>{t}</h4><p>{d}</p></div>
          ))}
        </div>
      </div>
    </div>
  );
}
