'use client';
import { relatar } from '@/lib/relatar-erro';
import { Component } from 'react';
import { usePathname } from 'next/navigation';
import { log } from '@/lib/log';

// Fronteira de erros: um componente que falha não deixa a página inteira em branco.
// Repõe-se sozinha quando a rota muda (resetKey) ou ao tocar em "Tentar de novo".
export class Fronteira extends Component {
  state = { erro: null };
  static getDerivedStateFromError(erro) { return { erro }; }
  componentDidCatch(erro, info) { relatar(erro, this.props.nome || 'raiz'); log.error('react.fronteira', { erro, secao: this.props.nome || 'raiz', pilha: String(info?.componentStack || '').slice(0, 800) }); }
  componentDidUpdate(prev) { if (this.state.erro && prev.resetKey !== this.props.resetKey) this.setState({ erro: null }); }
  render() {
    if (!this.state.erro) return this.props.children;
    if (this.props.compacto) return <p className="alert a-err" role="alert">Não foi possível mostrar esta secção. <button type="button" className="btn btn-outline" onClick={() => this.setState({ erro: null })}>Tentar de novo</button></p>;
    return (
      <div className="pg-body hm" style={{ textAlign: 'center', paddingTop: 48 }} role="alert">
        <h1 className="nx-h">Algo correu mal</h1>
        <p className="nx-sub">Esta parte da página falhou. O resto da aplicação continua a funcionar.</p>
        <p className="u-caption" style={{ overflowWrap: 'anywhere' }}>Detalhe: {String(this.state.erro?.message || this.state.erro).slice(0, 200)}</p>
        <p style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={() => this.setState({ erro: null })}>Tentar de novo</button>
          <a className="btn btn-outline" href="/">Início</a>
        </p>
      </div>
    );
  }
}

// Uso: <ErrorBoundary nome="reels" compacto>…</ErrorBoundary>
export default function ErrorBoundary({ children, ...p }) {
  const rota = usePathname();
  return <Fronteira resetKey={rota} {...p}>{children}</Fronteira>;
}
