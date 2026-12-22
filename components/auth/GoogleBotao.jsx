'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { caminhoSeguro, useSession } from '@/lib/session';

const ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
// Google Identity Services: o botão devolve um idToken que o backend valida em POST /auth/google (como no vanilla).
export default function GoogleBotao({ next }) {
  const { entrarGoogle } = useSession();
  const router = useRouter();
  const ref = useRef(null);
  const [erro, setErro] = useState('');
  useEffect(() => {
    if (!ID || !ref.current) return;
    const iniciar = () => {
      window.google?.accounts.id.initialize({ client_id: ID, callback: async (r) => { try { await entrarGoogle(r.credential); router.replace(caminhoSeguro(next)); } catch (e) { setErro(e?.message || 'Não foi possível entrar com o Google.'); } } });
      window.google?.accounts.id.renderButton(ref.current, { theme: 'outline', size: 'large', text: 'continue_with', width: Math.min(320, ref.current.offsetWidth || 320) });
    };
    if (window.google?.accounts?.id) return iniciar();
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = iniciar; document.head.appendChild(s);
  }, [entrarGoogle, router, next]);
  if (!ID) return null;
  return <div style={{ margin: '16px 0', textAlign: 'center' }}><div className="u-caption" style={{ marginBottom: 8 }}>ou</div><div ref={ref} style={{ display: 'flex', justifyContent: 'center' }} />{erro && <p className="alert a-err" role="alert">{erro}</p>}</div>;
}
