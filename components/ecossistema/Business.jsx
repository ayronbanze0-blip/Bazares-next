'use client';
import Banca from '@/components/ui/Banca';
// Centro do Sokofy Business: cada linha abre uma folha cheia, e as folhas abrem-se em cadeia (components/business).
import { useCadeia, Grupo, Item } from '@/components/business/Folhas';
import { GESTAO } from '@/components/business/gestao';
import { CRESCER } from '@/components/business/crescer';
import { OPORTUNIDADES } from '@/components/business/oportunidades';
import { LOCAIS_ECRAS } from '@/components/business/locais';
import { useSession } from '@/lib/session';
import { useFeatures, rotaVisivel } from '@/lib/app-config';

const ECRAS = { ...GESTAO, ...CRESCER, ...OPORTUNIDADES, ...LOCAIS_ECRAS };
// [ecrã, ícone, nome, descrição, rota do módulo (some se estiver desligado) ou página pública para quem não tem sessão]
const SECCOES = [
  ['Gerir o negócio', [['financas', 'wallet', 'Finanças', 'Vendas, saldo e investimento'], ['encomendas', 'box', 'Encomendas', 'Recebidas, por estado'], ['clientes', 'users', 'Clientes', 'Quem compra e quanto'], ['catalogo', 'grid', 'Catálogo', 'Produtos, stock e visibilidade'], ['loja', 'store', 'A minha loja', 'Perfil, avaliações e divulgação']]],
  ['Ferramentas', [['copia', 'download', 'Cópia de segurança', 'Guardar e repor os seus dados'], ['relatorio', 'bars', 'Relatório do mês', 'Vendas e despesas'], ['preencomendas', 'clipboard', 'Pré-encomendas', 'Reservas e sinais'], ['alugueres', 'calendar', 'Alugueres', 'Datas e cauções'], ['entregadores', 'users', 'Entregadores', 'Contactos e horas livres'], ['recolha', 'pin', 'Pontos de recolha', 'Locais e horários'], ['venda', 'cart', 'Ponto de venda', 'Vendas na loja física'], ['caixa', 'wallet', 'Caixa', 'Entradas e despesas do dia'], ['tarifas', 'pin', 'Tarifas de entrega', 'Preço por zona'], ['atacado', 'box', 'Preços por quantidade', 'Para vender a grosso'], ['pacotes', 'grid', 'Pacotes', 'Vários produtos, um preço'], ['fidelidade', 'trophy', 'Fidelidade', 'Cartão de carimbos'], ['orcamentos', 'clipboard', 'Orçamentos', 'Criar e enviar ao cliente'], ['segmentos', 'users', 'Segmentos', 'Novos, recorrentes e inactivos'], ['fornecedores', 'briefcase', 'Fornecedores', 'Contactos de quem lhe vende'], ['alertas', 'alertTriangle', 'Alertas de stock', 'O que está a acabar'], ['exportar', 'download', 'Exportar', 'Encomendas e produtos em CSV']]],
  ['Crescer', [['ads', 'megaphone', 'Soko Ads', 'Campanhas e resultados', '/ads'], ['promocoes', 'arrowUpRight', 'Sokofy Promote', 'Promoções de produtos', '/promote'], ['pro', 'sparkle', 'Soko Pro', 'Vantagens da subscrição', '/pro'], ['verificacao', 'check', 'Sokofy Verification', 'Selo da conta', '/soko-verification']]],
  ['Oportunidades', [['servicos', 'tools', 'Soko Service', 'Os seus serviços', '/servicos'], ['vagas', 'briefcase', 'Soko Jobs', 'Vagas e candidaturas', '/vagas'], ['eventos', 'calendar', 'Soko Events', 'Eventos e bilhetes', '/eventos'], ['aprender', 'book', 'Soko Learn', 'Cursos e biblioteca', '/aprender']]],
];

export default function Business() {
  const { user } = useSession();
  const feat = useFeatures();
  // Cadeia presa à conta: sem sessão não há memória nem links directos.
  const [abrir, folhas] = useCadeia(ECRAS, {
    chave: user?.id && `business:${user.id}`,
    links: ['hoje', ...SECCOES.flatMap(([, itens]) => itens.filter((m) => !m[4] || rotaVisivel(feat, m[4])).map((m) => m[0]))],
  });
  return (
    <div className="pg-body hm fl-hub">
      <header className="fl-banner">
        <div><h1 className="nx-h tb-dup">Sokofy Business</h1><p>Venda, promova e acompanhe o seu negócio num só lugar.</p></div>
        <Banca w={112} />
      </header>
      <Grupo>
        {user && <Item ico="box" t="Hoje" d="Vendas do dia e encomendas à espera" onClick={() => abrir('hoje')} />}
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
