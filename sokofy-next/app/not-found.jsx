import Link from 'next/link';
export const metadata = { title: 'Página não encontrada' };
export default function NotFound() {
  return <div className="nx-wrap" style={{ textAlign: 'center', paddingTop: 80 }}><h1>Página não encontrada</h1><p>O anúncio pode ter sido removido ou a ligação está errada.</p><Link className="btn btn-primary" href="/">Voltar ao início</Link></div>;
}
