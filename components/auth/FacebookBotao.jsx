'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { caminhoSeguro, useSession } from '@/lib/session';

const ID = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID;
const carregar = () => new Promise((ok, falha) => {
  if (window.FB) return ok(window.FB);
  window.fbAsyncInit = () => { window.FB.init({ appId: ID, cookie: false, xfbml: false, version: 'v20.0' }); ok(window.FB); };
  const s = document.createElement('script'); s.src = 'https://connect.facebook.net/pt_PT/sdk.js'; s.async = true; s.onerror = () => falha(new Error('Não foi possível abrir o Facebook.')); document.head.appendChild(s);
});

// Facebook Login: o SDK devolve um accessToken que o backend valida em POST /auth/facebook (como o vanilla).
export default function FacebookBotao({ next }) {
  const { entrarSocial } = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  if (!ID) return null;
  async function entrar() {
    if (busy) return; setBusy(true); setErro('');
    try {
      const FB = await carregar();
      const resp = await new Promise((ok) => FB.login(ok, { scope: 'public_profile,email' }));
      if (!resp?.authResponse?.accessToken) throw new Error('Início de sessão cancelado.');
      await entrarSocial('facebook', { accessToken: resp.authResponse.accessToken });
      router.replace(caminhoSeguro(next));
    } catch (e) { setErro(e?.message || 'Não foi possível entrar com o Facebook.'); setBusy(false); }
  }
  return (
    <div style={{ margin: '8px 0', textAlign: 'center' }}>
      <button type="button" className="btn btn-outline" onClick={entrar} disabled={busy} style={{ width: '100%', maxWidth: 320, gap: 8 }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true"><path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07c0 6.02 4.39 11 10.13 11.93v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.69.24 2.69.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.07 24 18.09 24 12.07z" /></svg>
        {busy ? 'A abrir o Facebook…' : 'Continuar com o Facebook'}
      </button>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
    </div>
  );
}
