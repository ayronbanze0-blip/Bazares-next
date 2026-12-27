'use client';
// Centro do Sokofy Business: cada linha abre uma folha cheia, e as folhas abrem-se em cadeia (components/business).
import { useCadeia, Grupo, Item } from '@/components/business/Folhas';
import { GESTAO } from '@/components/business/gestao';
import { CRESCER } from '@/components/business/crescer';
import { OPORTUNIDADES } from '@/components/business/oportunidades';
import { useSession } from '@/lib/session';
import { useFeatures, rotaVisivel } from '@/lib/app-config';

const ECRAS = { ...GESTAO, ...CRESCER, ...OPORTUNIDADES };
// [ecrã, ícone, nome, descrição, rota do módulo (some se estiver desligado) ou página pública para quem não tem sessão]
const SECCOES = [
  ['Gerir o negócio', [['financas', 'wallet', 'Finanças', 'Vendas, saldo e investimento'], ['encomendas', 'box', 'Encomendas', 'Recebidas, por estado'], ['clientes', 'users', 'Clientes', 'Quem compra e quanto'], ['catalogo', 'grid', 'Catálogo', 'Produtos, stock e visibilidade'], ['loja', 'store', 'A minha loja', 'Perfil, avaliações e divulgação']]],
  ['Crescer', [['ads', 'megaphone', 'Soko Ads', 'Campanhas e resultados', '/ads'], ['promocoes', 'arrowUpRight', 'Sokofy Promote', 'Promoções de produtos', '/promote'], ['pro', 'sparkle', 'Soko Pro', 'Vantagens da subscrição', '/pro'], ['verificacao', 'check', 'Sokofy Verification', 'Selo da conta', '/soko-verification']]],
  ['Oportunidades', [['servicos', 'tools', 'Soko Service', 'Os seus serviços', '/servicos'], ['vagas', 'briefcase', 'Soko Jobs', 'Vagas e candidaturas', '/vagas'], ['eventos', 'calendar', 'Soko Events', 'Eventos e bilhetes', '/eventos'], ['aprender', 'book', 'Soko Learn', 'Cursos e biblioteca', '/aprender']]],
];

export default function Business() {
  const { user } = useSession();
  const feat = useFeatures();
  const [abrir, folhas] = useCadeia(ECRAS);
  return (
    <div className="pg-body hm fl-hub">
      <h1 className="nx-h">Sokofy Business</h1>
      <p className="fl-texto">Todas as ferramentas comerciais do Sokofy num único lugar.</p>
      <Grupo>
        {user && <Item ico="pulse" t="O meu painel" d="Análise de dados e monetização" href="/ecossistema/painel" />}
        <Item ico="wallet" t="Preços" d="Quanto custa cada serviço" href="/ecossistema/precos" />
      </Grupo>
      {SECCOES.map(([t, itens]) => (
        <Grupo key={t} t={t}>
          {itens.filter((m) => !m[4] || rotaVisivel(feat, m[4])).map(([id, ico, nome, d, rota]) => (
            // Sem sessão as folhas não têm dados: leva à página do módulo (ou à entrada).
            <Item key={id} ico={ico} t={nome} d={d} {...(user ? { onClick: () => abrir(id) } : { href: rota || '/entrar' })} />
          ))}
        </Grupo>
      ))}
      {folhas}
    </div>
  );
}
