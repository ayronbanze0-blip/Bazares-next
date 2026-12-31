// Re-monta em cada navegação (ao contrário do layout): dá a transição suave entre páginas (ver .nx-page em tokens.css).
export default function Template({ children }) { return <div className="nx-page">{children}</div>; }
