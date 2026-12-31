'use client';
import { Entrada } from '@/components/descoberta/Cadeia';
import Link from 'next/link';
import { useSession } from '@/lib/session';
import { useFeatures, rotaVisivel } from '@/lib/app-config';

export default function MenuView() {
  const { pronto, logado, user, sair } = useSession();
  const feat = useFeatures();
  const vend = user?.role === 'SELLER' || user?.role === 'ADMIN';
  const G = (t, l) => ({ t, l: l.filter(([h]) => rotaVisivel(feat, h)) });
  const grupos = [
    G('Explorar', [['/produtos', 'Produtos'], ['/categorias', 'Categorias'], ['/lojas', 'Lojas'], ['/ranking', 'Ranking de lojas'], ['/explorar', 'Explorar'], ['/feed', 'Feed'], ['/reels', 'Reels'], ['/comunidades', 'Grupos']]),
    G('Ecossistema Sokofy', [['/ecossistema', 'Ver tudo'], ['/servicos', 'Sokofy Services'], ['/vagas', 'Sokofy Jobs'], ['/eventos', 'Sokofy Events'], ['/empresas', 'Empresas']]),
    ...(logado ? [G('A minha conta', [['/perfil', 'O meu perfil'], ['/encomendas', 'Encomendas'], ['/favoritos', 'Favoritos'], ['/carteira', 'Carteira'], ['/amigos', 'Amigos'], ['/lista', 'Lista de compras'], ['/premium', 'Premium'], ['/pro', 'Sokofy Pro'], ['/vagas', 'Sokofy Jobs'], ['/eventos', 'Sokofy Events'], ['/aprender', 'Soko Learn'], ['/ads', 'Sokofy Ads'], ['/verificacao', 'Verificação'], ['/financas', 'Finanças'], ['/meu-feed', 'O meu feed'], ['/convites', 'Referidos'], ['/mais', 'Mais funções'], ['/definicoes', 'Definições']])] : []),
    ...(vend ? [G('Vender', [['/dashboard', 'Painel'], ['/meu-bazar', 'O meu Bazar'], ['/regras-vendedor', 'Regras do vendedor'], ['/historias/nova', 'Nova história'], ['/rascunhos', 'Rascunhos'], ['/kit-vendedor', 'Kit do vendedor'], ['/meus-produtos', 'Meus produtos'], ['/novo-produto', 'Novo produto'], ['/anuncios', 'Anúncios']])] : []),
    ...(user?.role === 'ADMIN' ? [G('Administração', [['/admin', 'Painel de administração']])] : []),
    G('Ajuda', [['/suporte', 'Suporte'], ['/reembolsos', 'Reembolsos'], ['/termos', 'Termos'], ['/privacidade', 'Privacidade']]),
  ];
  return (
    <>
      {logado ? <Entrada rotulo="As minhas compras" inicio={{ t: 'compras', id: '', nome: 'Compras' }} /> : null}
      {grupos.map((g) => (
        <section key={g.t}>
          <h2 className="nx-sec">{g.t}</h2>
          <div style={{ display: 'grid', gap: 6 }}>{g.l.map(([h, l]) => h.endsWith('.html') ? <a key={h} href={h} className="nx-loja">{l}</a> : <Link key={h} href={h} className="nx-loja">{l}</Link>)}</div>
        </section>
      ))}
      {pronto && (logado ? <p style={{ marginTop: 20 }}><button className="btn btn-outline" onClick={sair}>Sair</button></p> : <p style={{ marginTop: 20 }}><Link className="btn btn-primary" href="/entrar">Entrar</Link></p>)}
    </>
  );
}
