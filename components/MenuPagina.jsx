'use client';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from '@/lib/session';
import { ofertaDe } from '@/lib/estilos';
import { useMeuBazar } from '@/lib/meu-bazar';
import { accoesDaPagina, EVENTO_MENU } from '@/lib/menu-pagina';
import { copiarLigacao, origemPublica, partilharLigacao } from '@/lib/partilhar';
import { limparRecentes } from '@/lib/pesquisas-recentes';
import { avisar } from '@/lib/avisos';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';

// Porta de BZ_PM_PAGES / bzPageMenuItems (js/app.js): acções da página, atalhos por página e acções comuns.
const A = (ico, label, ir) => ({ ico, label, ir });
const LEGAL = [A('support', 'Ajuda e suporte', '/suporte'), A('clipboard', 'Termos de utilização', '/termos'), A('lock', 'Privacidade', '/privacidade'), A('rotateLeft', 'Política de reembolsos', '/reembolsos')];
const legalSem = (p) => () => LEGAL.filter((i) => i.ir !== p);
const lojaCliente = (loja, rotulo) => loja && A('store', rotulo, `/loja/${loja.slug || loja.id}`);
const servico = (loja) => ofertaDe(loja) === 'servicos' && A('tools', 'Publicar serviço', '/servicos/novo');
const vender = ({ loja }) => [servico(loja), A('box', 'Publicar produto', '/novo-produto'), A('folder', 'Os meus rascunhos', '/rascunhos'), lojaCliente(loja, 'Ver a minha loja') || A('store', 'Criar o meu Bazar', '/meu-bazar')];
const inicio = () => [A('plus', 'Criar publicação', '/anuncios/novo'), A('camera', 'Criar história', '/historias/nova'), A('video', 'Criar reel', '/reels/novo'), A('box', 'Publicar produto', '/novo-produto'), A('bookmark', 'Guardados', '/favoritos'), A('users', 'Amigos', '/amigos'), A('store', 'Descobrir lojas', '/lojas'), A('compass', 'Explorar', '/explorar')];

// [rota, título (o <title> do vanilla), atalhos, partilhável]
const PAGINAS = [
  [/^\/(feed)?$/, 'Home', inicio, true],
  [/^\/explorar/, 'Descobrir', () => [A('video', 'Ver vídeos', '/reels'), A('store', 'Lojas', '/lojas'), A('trophy', 'Ranking de lojas', '/ranking'), A('users', 'Grupos', '/comunidades'), A('sliders', 'Comparar produtos', '/comparar'), A('bookmark', 'Guardados', '/favoritos')], true],
  [/^\/lojas/, 'Bazares', () => [A('trophy', 'Ranking de lojas', '/ranking'), A('box', 'Explorar produtos', '/produtos'), A('plus', 'Criar o meu Bazar', '/meu-bazar')], true],
  [/^\/loja\//, 'Bazar', () => [], true],
  [/^\/ranking/, 'Ranking de Lojas', () => [A('store', 'Todas as lojas', '/lojas'), A('box', 'Explorar produtos', '/produtos')], true],
  [/^\/categorias/, 'Categorias', () => [A('box', 'Todos os produtos', '/produtos'), A('sliders', 'Comparar produtos', '/comparar'), A('heart', 'Os meus favoritos', '/favoritos')], true],
  [/^\/pesquisa/, 'Pesquisar', () => [{ ico: 'clock', label: 'Limpar pesquisas recentes', run: () => { limparRecentes(); avisar('Pesquisas recentes limpas.', 'ok'); } }, A('box', 'Todos os produtos', '/produtos')], true],
  [/^\/hashtag/, 'Hashtag', () => [A('compass', 'Explorar', '/explorar'), A('store', 'Lojas', '/lojas')], true],
  [/^\/favoritos/, 'Favoritos', () => [A('compass', 'Explorar', '/explorar'), A('box', 'Explorar produtos', '/produtos'), A('sliders', 'Comparar produtos', '/comparar'), A('cart', 'Ver o carrinho', '/carrinho')], true],
  [/^\/comparar/, 'Comparar produtos', () => [A('box', 'Explorar produtos', '/produtos'), A('heart', 'Os meus favoritos', '/favoritos')], true],
  [/^\/carrinho/, 'Carrinho', () => [A('box', 'Continuar a comprar', '/produtos'), A('heart', 'Os meus favoritos', '/favoritos'), A('clipboard', 'As minhas encomendas', '/encomendas')]],
  [/^\/checkout/, 'Finalizar encomenda', () => [A('cart', 'Voltar ao carrinho', '/carrinho'), A('support', 'Ajuda e suporte', '/suporte')]],
  [/^\/encomendas\/.+/, 'Detalhe da Encomenda', () => [A('clipboard', 'Todas as encomendas', '/encomendas'), A('support', 'Ajuda e suporte', '/suporte')]],
  [/^\/encomendas/, 'Encomendas', () => [A('box', 'Continuar a comprar', '/produtos'), A('wallet', 'Carteira', '/carteira'), A('support', 'Problema com uma encomenda?', '/suporte')]],
  [/^\/notificacoes/, 'Notificações', () => [A('settings', 'Definições de notificações', '/definicoes')]],
  [/^\/conversas/, 'Mensagens', () => [A('users', 'Amigos e pedidos', '/amigos'), A('settings', 'Definições de mensagens', '/definicoes')]],
  [/^\/amigos/, 'Amigos', () => [A('chat', 'Mensagens', '/conversas'), A('search', 'Procurar pessoas', '/pesquisa')], true],
  [/^\/comunidades\/nova/, 'Criar grupo', () => [A('users', 'Grupos', '/comunidades')], true],
  [/^\/comunidades\/.+/, 'Grupo', () => [A('users', 'Todas os grupos', '/comunidades')], true],
  [/^\/comunidades/, 'Grupos', () => [A('plus', 'Criar grupo', '/comunidades/nova'), A('compass', 'Explorar', '/explorar'), A('store', 'Lojas', '/lojas')], true],
  [/^\/carteira\/historico/, 'Histórico da Carteira', () => [A('wallet', 'Carteira', '/carteira'), A('pulse', 'Finanças', '/financas')]],
  [/^\/carteira/, 'Carteira', () => [A('clock', 'Histórico de movimentos', '/carteira/historico'), A('pulse', 'Finanças', '/financas'), A('star', 'Premium', '/premium')]],
  [/^\/financas/, 'Financeiro', () => [A('wallet', 'Carteira', '/carteira'), A('clock', 'Histórico de movimentos', '/carteira/historico')]],
  [/^\/premium/, 'Premium', () => [A('wallet', 'Carteira', '/carteira'), A('support', 'Ajuda e suporte', '/suporte')]],
  [/^\/convites/, 'Referências', () => [A('wallet', 'Carteira', '/carteira'), A('star', 'Premium', '/premium')]],
  [/^\/meu-bazar/, 'O meu Bazar', ({ loja }) => [servico(loja), A('box', 'Publicar produto', '/novo-produto'), A('folder', 'Os meus produtos', '/meus-produtos'), A('pulse', 'Painel de vendas', '/dashboard'), lojaCliente(loja, 'Ver a loja como cliente')], true],
  [/^\/meus-produtos/, 'Os meus produtos', vender, true],
  [/^\/novo-produto/, 'Novo produto', () => [A('folder', 'Os meus rascunhos', '/rascunhos'), A('box', 'Os meus produtos', '/meus-produtos'), A('clipboard', 'Regras para vendedores', '/regras-vendedor')], true],
  [/^\/anuncios/, 'Os meus posts', vender, true],
  [/^\/reels\/.+/, 'Novo Reel', vender, true],
  [/^\/historias/, 'Nova história', vender, true],
  [/^\/rascunhos/, 'Rascunhos', () => [A('box', 'Publicar produto', '/novo-produto'), A('plus', 'Criar publicação', '/anuncios/novo')]],
  [/^\/meu-feed/, 'Meu Feed', ({ loja }) => [A('plus', 'Criar publicação', '/anuncios/novo'), A('pulse', 'Painel de vendas', '/dashboard'), lojaCliente(loja, 'Ver a loja como cliente')], true],
  [/^\/dashboard/, 'Dashboard', () => [A('box', 'Os meus produtos', '/meus-produtos'), A('plus', 'Publicar produto', '/novo-produto'), A('wallet', 'Carteira', '/carteira')]],
  [/^\/reels/, 'Reels', () => [A('video', 'Criar reel', '/reels/novo'), A('bookmark', 'Guardados', '/favoritos'), A('store', 'Lojas', '/lojas')], true],
  [/^\/definicoes/, 'Definições', ({ sair }) => [A('support', 'Ajuda e suporte', '/suporte'), A('lock', 'Privacidade', '/privacidade'), { ico: 'logout', label: 'Terminar sessão', danger: true, run: sair }]],
  [/^\/menu/, 'Menu', () => [A('support', 'Ajuda e suporte', '/suporte')]],
  [/^\/mais/, 'Mais funções', () => [A('support', 'Ajuda e suporte', '/suporte')]],
  [/^\/suporte/, 'Suporte', legalSem('/suporte'), true],
  [/^\/termos/, 'Termos de Uso', legalSem('/termos'), true],
  [/^\/privacidade/, 'Política de Privacidade', legalSem('/privacidade'), true],
  [/^\/reembolsos/, 'Política de Devoluções', legalSem('/reembolsos'), true],
  [/^\/regras-vendedor/, 'Regras para Vender', () => [A('box', 'Publicar produto', '/novo-produto'), ...LEGAL.slice(0, 2)], true],
  [/^\/admin/, 'Admin', () => []],
  [/^\/produtos/, 'Produtos', () => [], true], [/^\/produto\//, 'Produto', () => [], true], [/^\/pessoa\//, 'Perfil pessoal', () => [], true], [/^\/perfil/, 'Perfil', () => [], true],
];

export default function MenuPagina() {
  const router = useRouter();
  const caminho = usePathname() || '/';
  const { logado, sair } = useSession();
  const loja = useMeuBazar();
  const [grupos, setGrupos] = useState(null);
  const [titulo, setTitulo] = useState('Menu');

  useEffect(() => {
    const abrir = () => {
      const [, nome = 'Sokofy', atalhos = () => [], partilhavel = false] = PAGINAS.find(([r]) => r.test(caminho)) || [];
      const comum = [];
      if (!logado) comum.push(A('user', 'Entrar', '/entrar'), A('userPlus', 'Criar conta', '/registar'));
      else if (caminho !== '/' && caminho !== '/feed') comum.push(A('home', 'Início', '/'));
      if (!/^\/pesquisa/.test(caminho)) comum.push(A('search', 'Pesquisar', '/pesquisa'));
      if (partilhavel) {
        const url = `${origemPublica()}${caminho}${window.location.search}`;
        comum.push({ ico: 'share', label: 'Partilhar esta página', run: () => partilharLigacao(nome, url) }, { ico: 'link', label: 'Copiar ligação', run: () => copiarLigacao(url) });
      }
      const escuro = document.documentElement.getAttribute('data-theme') === 'dark';
      comum.push({ ico: 'refresh', label: 'Atualizar página', run: () => window.location.reload() });
      comum.push({ ico: 'moon', label: escuro ? 'Modo claro' : 'Modo escuro', run: () => { const t = escuro ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', t); try { localStorage.setItem('bz_theme', t); } catch {} } });
      if (logado && !/^\/definicoes/.test(caminho)) comum.push(A('settings', 'Definições', '/definicoes'));
      setTitulo(nome);
      setGrupos([accoesDaPagina(), atalhos({ loja, sair }).filter(Boolean), comum].filter((g) => g.length));
    };
    window.addEventListener(EVENTO_MENU, abrir);
    return () => window.removeEventListener(EVENTO_MENU, abrir);
  }, [caminho, logado, loja, sair]);
  useEffect(() => { setGrupos(null); }, [caminho]);

  if (!grupos) return null;
  const correr = (it) => { setGrupos(null); setTimeout(() => (it.ir ? router.push(it.ir) : it.run?.()), 140); };
  return (
    <Camada titulo={titulo} fechar={() => setGrupos(null)}>
      <div className="sheet-list">
        {grupos.map((g, k) => (
          <div key={k} style={{ display: 'contents' }}>
            {k > 0 && <div className="sheet-divider" />}
            {g.map((it) => <button key={it.label} type="button" className={`sheet-item${it.danger ? ' sheet-item--danger' : ''}`} onClick={() => correr(it)}><Icone n={it.ico || 'chevronRight'} s={19} w={1.8} /> {it.label}</button>)}
          </div>
        ))}
      </div>
    </Camada>
  );
}
