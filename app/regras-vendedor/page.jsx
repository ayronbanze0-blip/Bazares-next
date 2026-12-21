import Link from 'next/link';
import { CATS } from '@/lib/categorias';
export const metadata = { title: 'Regras e Boas Práticas do Bazar', description: 'O que pode e não pode fazer ao vender na Sokofy.', alternates: { canonical: '/regras-vendedor' } };

const Sec = ({ n, t, children }) => <section className="nx-loja" style={{ display: 'block', marginBottom: 10 }}><h2 style={{ fontSize: 17, margin: '0 0 6px', fontFamily: 'var(--f-display)' }}>{n}. {t}</h2>{children}</section>;
const FACA = ['Fotos reais e nítidas do produto', 'Preços e stock sempre actualizados', 'Responder ao chat em tempo razoável', 'Descrever fielmente estado e condição', 'Cumprir prazos de entrega combinados'];
const NAO = ['Usar fotos de outros vendedores/sites', 'Vender produtos falsificados ou roubados', 'Comprar as suas próprias avaliações', 'Pedir pagamento fora da plataforma para contornar taxas', 'Criar múltiplos bazares para o mesmo negócio'];
const PROIBIDOS = ['Armas, munições e explosivos', 'Drogas, substâncias controladas ou medicamentos sem receita', 'Animais vivos protegidos ou produtos de espécies em risco', 'Produtos falsificados ou que violem marcas registadas', 'Documentos oficiais, dados pessoais ou contas de terceiros', 'Conteúdo para adultos ou material sexualmente explícito'];

export default function Regras() {
  return (
    <div className="nx-wrap" style={{ maxWidth: 680 }}>
      <h1 className="nx-h">Regras e Boas Práticas do Bazar</h1>
      <p className="nx-sub">O que pode e não pode fazer ao vender na Sokofy — para manter a plataforma justa e de confiança para todos. Última actualização: 1 de Agosto de 2026.</p>
      <Sec n={1} t="Antes de abrir o seu Bazar"><p>Qualquer conta pode abrir a sua loja a partir do Painel, criando um Bazar com nome, categoria principal, localização e logótipo. Um Bazar bem preenchido — com foto, descrição clara e produtos organizados — gera mais confiança e mais vendas.</p></Sec>
      <Sec n={2} t="O que pode vender"><p>A Sokofy aceita produtos nas seguintes categorias:</p><div className="nx-chips" style={{ flexWrap: 'wrap', overflow: 'visible' }}>{CATS.map((c) => <span key={c.l} style={{ flex: 'none', padding: '6px 12px', borderRadius: 999, border: '1px solid var(--brd)', fontSize: 13 }}>{c.l}</span>)}</div></Sec>
      <Sec n={3} t="Práticas recomendadas vs. proibidas"><h3 style={{ fontSize: 14 }}>Faça</h3><ul>{FACA.map((x) => <li key={x}>{x}</li>)}</ul><h3 style={{ fontSize: 14 }}>Não faça</h3><ul>{NAO.map((x) => <li key={x}>{x}</li>)}</ul></Sec>
      <Sec n={4} t="Produtos e categorias proibidas"><ul>{PROIBIDOS.map((x) => <li key={x}>{x}</li>)}</ul></Sec>
      <Sec n={5} t="Contribuição de plataforma"><p>A Sokofy não cobra contribuição de plataforma sobre as suas vendas. Qualquer pessoa pode vender sem limites de anúncios.</p></Sec>
      <Sec n={6} t="Reputação e classificação"><p>A sua classificação (estrelas, recomendações) é calculada a partir de avaliações reais de Compradores após entregas concluídas. Vendedores verificados e com boa reputação ganham maior destaque no Explorar e nos resultados de pesquisa.</p></Sec>
      <Sec n={7} t="Consequências de violações"><p>Violações a estas regras podem resultar em remoção de produtos, aviso, suspensão temporária ou encerramento definitivo do Bazar, consoante a gravidade. Denúncias de outros utilizadores são sempre revistas pela equipa Sokofy antes de qualquer acção.</p></Sec>
      <Sec n={8} t="Precisa de ajuda?"><p>Consulte também os <Link href="/termos">Termos de Uso</Link> e a <Link href="/reembolsos">Política de Devoluções</Link>, ou fale connosco pela página de <Link href="/suporte">Suporte</Link>.</p></Sec>
      <p style={{ textAlign: 'center', marginTop: 16 }}><Link className="btn btn-primary" href="/meu-bazar">Ir para o Meu Bazar</Link></p>
    </div>
  );
}
