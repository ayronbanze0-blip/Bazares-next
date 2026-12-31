'use client';
import { useState } from 'react';
// Campo do vanilla (.fg) com olho para mostrar/esconder a palavra-passe.
export default function Campo({ label, type = 'text', name, value, onChange, ...rest }) {
  const [ver, setVer] = useState(false);
  const pw = type === 'password';
  return (
    <div className="fg">
      <label htmlFor={name}>{label}</label>
      <div style={{ position: 'relative' }}>
        <input id={name} name={name} type={pw && ver ? 'text' : type} value={value} onChange={(e) => onChange(e.target.value)} style={pw ? { paddingRight: 64 } : undefined} {...rest} />
        {pw && <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? 'Esconder a palavra-passe' : 'Mostrar a palavra-passe'} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 0, color: 'var(--b-600)', fontWeight: 600, minHeight: 36, padding: '0 8px' }}>{ver ? 'Esconder' : 'Mostrar'}</button>}
      </div>
    </div>
  );
}
export const Erro = ({ msg }) => (msg ? <div className="alert a-err" role="alert" style={{ marginBottom: 12 }}>{msg}</div> : null);
export const Ok = ({ msg }) => (msg ? <div className="alert a-ok" role="status" style={{ marginBottom: 12 }}>{msg}</div> : null);
export { emailValido } from '@/lib/validar';
