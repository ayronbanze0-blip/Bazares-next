'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { caminhoSeguro, useSession } from '@/lib/session';
import { avisar } from '@/lib/avisos';
import { emailValido } from '@/lib/validar';

// Login = login.html do www (ronda 208c): mesmo DOM e classes (auth-*, af-*), estilos em app/entrar/entrar.css.
// Lógica: validação inline por campo, bz_last_email, alerta de sucesso/erro, Google (botão do SDK escondido, clicado pelo nosso),
// Facebook (SDK) e esqueleto "A entrar com …" enquanto o login social corre.
const GOOGLE_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const FB_ID = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID;
const GOOGLE_SVG = <svg viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>;
const FB_SVG = <svg viewBox="0 0 24 24" fill="#1877F2"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>;
const ALERTA_ERR = <svg className="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>;
const OLHO_ON = <><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" /><circle cx="12" cy="12" r="2.5" /></>;
const OLHO_OFF = <><path d="M17.4 17.4A10.6 10.6 0 0 1 12 19c-7 0-11-7-11-7a19.4 19.4 0 0 1 4.6-5.4M9.9 4.2A10 10 0 0 1 12 4c7 0 11 7 11 7a19.2 19.2 0 0 1-2 2.9M14.1 14.1a3 3 0 1 1-4.2-4.2" /><line x1="2" y1="2" x2="22" y2="22" /></>;

function carregarFB() {
  return new Promise((ok, falha) => {
    if (window.FB) return ok(window.FB);
    window.fbAsyncInit = () => { window.FB.init({ appId: FB_ID, cookie: false, xfbml: false, version: 'v20.0' }); ok(window.FB); };
    const s = document.createElement('script'); s.src = 'https://connect.facebook.net/pt_PT/sdk.js'; s.async = true; s.onerror = () => falha(new Error('Não foi possível abrir o Facebook.')); document.head.appendChild(s);
  });
}

function EsqueletoSocial({ prov, sub }) {
  if (!prov) return null;
  return (
    <div className="soc-skel" role="status" aria-live="polite" aria-busy="true">
      <div className="soc-skel-top"><span className="soc-skel-prov">{prov === 'google' ? GOOGLE_SVG : FB_SVG}</span><div className="soc-skel-txt"><b>A entrar com {prov === 'google' ? 'Google' : 'Facebook'}</b><small>{sub || 'A abrir…'}</small></div><span className="soc-skel-spin" /></div>
      <div className="soc-skel-card"><div className="soc-skel-row"><div className="skel skel-avatar" style={{ width: 42, height: 42 }} /><div style={{ flex: 1 }}><div className="skel skel-text" style={{ width: '55%' }} /><div className="skel skel-text" style={{ width: '35%', margin: 0 }} /></div></div><div className="skel" style={{ height: 54, borderRadius: 14 }} /></div>
      <div className="soc-skel-stories">{[0, 1, 2, 3, 4, 5].map((i) => <div className="skel" key={i} />)}</div>
      <div className="soc-skel-card"><div className="soc-skel-row"><div className="skel skel-avatar" style={{ width: 36, height: 36 }} /><div style={{ flex: 1 }}><div className="skel skel-text" style={{ width: '45%', margin: 0 }} /></div></div><div className="skel skel-img" /><div className="skel skel-text" style={{ width: '80%' }} /><div className="skel skel-text" style={{ width: '60%', margin: 0 }} /></div>
    </div>
  );
}

export default function LoginForm({ next, email: inicial = '' }) {
  const { entrar, entrarGoogle, entrarSocial } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState(inicial), [pw, setPw] = useState(''), [ver, setVer] = useState(false);
  const [eErr, setEErr] = useState(false), [pErr, setPErr] = useState(false);
  const [alerta, setAlerta] = useState(null), [ocupado, setOcupado] = useState(false), [ok, setOk] = useState(false);
  const [soc, setSoc] = useState({ prov: '', sub: '' });
  const falhas = useRef({ n: 0, ate: 0 }), refE = useRef(null), refP = useRef(null), gOculto = useRef(null);

  // Preenche o último email usado (bz_last_email) e põe o foco na senha, como no vanilla.
  useEffect(() => {
    if (inicial) return;
    try { const le = localStorage.getItem('bz_last_email'); if (le) { setEmail(le); setTimeout(() => refP.current?.focus(), 0); } } catch {}
  }, [inicial]);

  const destino = () => caminhoSeguro(next);
  const falhaSocial = (m) => { setSoc({ prov: '', sub: '' }); setAlerta({ t: 'err', m }); };

  // Google: o SDK só aceita cliques no botão que ele próprio desenha; fica escondido e o nosso botão clica-lhe.
  useEffect(() => {
    if (!GOOGLE_ID || !gOculto.current) return undefined;
    const iniciar = () => {
      window.google?.accounts.id.initialize({
        client_id: GOOGLE_ID,
        callback: async (r) => {
          setSoc({ prov: 'google', sub: 'A validar a conta…' });
          try { await entrarGoogle(r.credential); setSoc({ prov: 'google', sub: 'A abrir a Home…' }); router.replace(destino()); }
          catch (e) { falhaSocial(e?.message || 'Não foi possível entrar com o Google.'); }
        },
      });
      window.google?.accounts.id.renderButton(gOculto.current, { theme: 'outline', size: 'large', text: 'continue_with', width: 280 });
    };
    if (window.google?.accounts?.id) { iniciar(); return undefined; }
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = iniciar; document.head.appendChild(s);
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entrarGoogle]);

  function google() {
    if (!GOOGLE_ID) return avisar('O início de sessão com Google não está disponível neste momento.', 'info');
    const b = gOculto.current?.querySelector('div[role=button]') || gOculto.current?.querySelector('[role=button]');
    if (b) { setSoc({ prov: 'google', sub: 'A abrir…' }); b.click(); setTimeout(() => setSoc((s) => (s.prov === 'google' && s.sub === 'A abrir…' ? { prov: '', sub: '' } : s)), 4000); }
    else avisar('O Google ainda está a carregar. Tente de novo.', 'info');
  }
  async function facebook() {
    if (!FB_ID) return avisar('O início de sessão com Facebook não está disponível neste momento.', 'info');
    if (soc.prov) return;
    setSoc({ prov: 'facebook', sub: 'A abrir…' });
    try {
      const FB = await carregarFB();
      const resp = await new Promise((r) => FB.login(r, { scope: 'public_profile,email' }));
      if (!resp?.authResponse?.accessToken) throw new Error('Início de sessão cancelado.');
      setSoc({ prov: 'facebook', sub: 'A validar a conta…' });
      await entrarSocial('facebook', { accessToken: resp.authResponse.accessToken });
      setSoc({ prov: 'facebook', sub: 'A abrir a Home…' });
      router.replace(destino());
    } catch (e) { falhaSocial(e?.message || 'Não foi possível entrar com o Facebook.'); }
  }
  const apple = () => avisar('O início de sessão com Apple ainda não está disponível. Use o email ou o Google.', 'info');

  async function enviar() {
    if (ocupado) return; // Enter repetido não dispara vários pedidos
    setAlerta(null);
    const espera = Math.ceil((falhas.current.ate - Date.now()) / 1000);
    if (espera > 0) return setAlerta({ t: 'err', m: `Muitas tentativas. Aguarde ${espera} s e tente de novo.` });
    const e1 = !emailValido(email), p1 = !pw.length;
    setEErr(e1); setPErr(p1);
    if (e1 || p1) return (e1 ? refE : refP).current?.focus();
    setOcupado(true);
    try {
      await entrar(email.trim(), pw);
      try { localStorage.setItem('bz_last_email', email.trim()); } catch {}
      setOk(true); setAlerta({ t: 'ok', m: 'Bem-vindo de volta! A redirecionar…' });
      setTimeout(() => router.replace(destino()), 700);
    } catch (err) {
      const c = err?.data?.code || err?.code;
      setAlerta({ t: 'err', m: c === 'EMAIL_NOT_VERIFIED' ? 'Credenciais inválidas ou conta não activa.' : err?.message || 'Não foi possível entrar.' });
      const f = falhas.current; f.n = err?.networkError ? f.n : f.n + 1; if (f.n >= 5) { f.ate = Date.now() + 30000; f.n = 0; }
      setOcupado(false); refE.current?.focus();
    }
  }
  const tecla = (e) => { if (e.key === 'Enter') { e.preventDefault(); enviar(); } };

  return (
    <div className="auth-page">
      <div className="auth-texture" />
      <div className="auth-topbar">
        <Link href="/" className="auth-back">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
          Voltar ao início
        </Link>
        <button type="button" className="auth-lang" id="lang-btn" aria-expanded="false" onClick={() => avisar('Por agora só está disponível em Português.', 'info')}>
          Português
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
        </button>
      </div>

      <div className="auth-main">
        <div className="auth-card-v3">
          <div className="auth-logo">
            <div className="auth-logo-mark">
              <svg width="40" height="40" viewBox="9 9 58 58" aria-hidden="true"><path d="M12 30 15 18Q15.8 14.5 19.5 14.5H56.5Q60.2 14.5 61 18L64 30Z" fill="#fff" /><path d="M19 17h7.6l-1.6 13h-9.5z" fill="#F59E0B" /><path d="M34.2 17h7.6l1.5 13h-9z" fill="#00922F" /><path d="M49.4 17H57l3.5 13h-9z" fill="#F59E0B" /><path d="M12 30h52v3.4a2.6 2.6 0 0 1-2.6 2.6H14.6A2.6 2.6 0 0 1 12 33.4z" fill="#fff" /><path d="M19 36v20a3 3 0 0 0 3 3h32a3 3 0 0 0 3-3V36M32 59V47a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v12" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
            <div className="auth-logo-name"><span className="bz-wm bz-wm--auth"><img className="bz-wm-d" src="/icons/brand/sokofy-wordmark-dark.png" alt="Sokofy" width="132" height="53" decoding="async" /><img className="bz-wm-l" src="/icons/brand/sokofy-wordmark.png" alt="" aria-hidden="true" width="132" height="53" decoding="async" /></span></div>
            <div className="auth-logo-tag">Marketplace moçambicano</div>
          </div>

          <div className="auth-welcome">
            <h1>Bem-vindo de volta! <svg className="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 11V6a2 2 0 0 0-4 0v5" /><path d="M14 10V4a2 2 0 0 0-4 0v6" /><path d="M10 10.5V6a2 2 0 0 0-4 0v8" /><path d="M6 13.5V11a2 2 0 0 0-4 0c0 4 2 9 8 9h1c4.5 0 7-2.5 7-7v-3" /></svg></h1>
            <p>Faça login para continuar a sua jornada</p>
          </div>

          <div id="login-alert">
            {alerta?.t === 'ok' && <div className="af-alert af-alert-ok"><svg className="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg> {alerta.m}</div>}
            {alerta?.t === 'err' && <div className="af-alert af-alert-err" role="alert">{ALERTA_ERR} {alerta.m}</div>}
          </div>

          <div className={`af-field${eErr ? ' af-field--err' : ''}`} id="lem-grp">
            <div className="af-inp">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg>
              <input type="email" id="lem" ref={refE} placeholder="Email" autoComplete="username" required autoCapitalize="none" autoCorrect="off" spellCheck="false" enterKeyHint="next" value={email} onChange={(e) => { setEmail(e.target.value); if (eErr) setEErr(false); }} onKeyDown={tecla} />
            </div>
            <div className="field-err-msg" id="lem-err">Insira um email válido.</div>
          </div>

          <div className={`af-field${pErr ? ' af-field--err' : ''}`} id="lpw-grp">
            <div className="af-inp">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
              <input type={ver ? 'text' : 'password'} id="lpw" ref={refP} placeholder="Senha" autoComplete="current-password" required enterKeyHint="go" value={pw} onChange={(e) => { setPw(e.target.value); if (pErr) setPErr(false); }} onKeyDown={tecla} />
              <button type="button" className="af-pw-toggle" id="toggle-pw" aria-label={ver ? 'Esconder senha' : 'Mostrar senha'} onClick={() => setVer((v) => !v)}>
                <svg id="eye-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">{ver ? OLHO_OFF : OLHO_ON}</svg>
              </button>
            </div>
            <div className="field-err-msg" id="lpw-err">Escreva a sua senha.</div>
          </div>

          <div className="af-row"><Link href="/recuperar" className="af-forgot">Esqueceu a senha?</Link></div>

          <button className="af-submit" id="login-btn" type="button" disabled={ocupado} onClick={enviar}>{ok ? 'Sessão iniciada!' : ocupado ? <span className="spinner" /> : 'Entrar'}</button>

          <div className="af-divider">ou continue com</div>

          <div className="af-social">
            <button type="button" id="btn-google" disabled={!!soc.prov} onClick={google}>
              <svg width="15" height="15" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
              Google
            </button>
            <button type="button" id="btn-facebook" disabled={!!soc.prov} onClick={facebook}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="#1877F2"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
              Facebook
            </button>
            <button type="button" id="btn-apple" disabled={!!soc.prov} onClick={apple}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm0 2c1.89 0 3.627.63 5.03 1.68L4.68 17.03A7.965 7.965 0 0 1 4 12c0-4.418 3.582-8 8-8zm0 16c-1.89 0-3.627-.63-5.03-1.68l12.35-12.35A7.965 7.965 0 0 1 20 12c0 4.418-3.582 8-8 8z" /></svg>
              Apple
            </button>
          </div>

          <div id="g_id_hidden_btn" ref={gOculto} style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', top: -9999 }} />

          <p className="af-foot">Ainda não tem uma conta? <Link href={next ? `/registar?next=${encodeURIComponent(next)}` : '/registar'}>Criar conta</Link></p>
        </div>
      </div>
      <EsqueletoSocial prov={soc.prov} sub={soc.sub} />
    </div>
  );
}
