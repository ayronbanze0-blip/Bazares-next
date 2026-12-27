'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { caminhoSeguro, useSession } from '@/lib/session';
import { avisar } from '@/lib/avisos';
import { emailValido } from '@/lib/validar';

// Registo = register.html do www (ronda 208c): mesmo DOM e classes (auth-*, af-*, pw-*), CSS em app/registar/registar.css (escopo .pg-reg).
// Como no original, não há login social aqui. Validação por campo ao sair dele; indicador de força da senha; conta única (SELLER).
const OLHO = <><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" /><circle cx="12" cy="12" r="2.5" /></>;
const OLHO_OFF = <><path d="M17.4 17.4A10.6 10.6 0 0 1 12 19c-7 0-11-7-11-7a19.4 19.4 0 0 1 4.6-5.4M9.9 4.2A10 10 0 0 1 12 4c7 0 11 7 11 7a19.2 19.2 0 0 1-2 2.9M14.1 14.1a3 3 0 1 1-4.2-4.2" /><line x1="2" y1="2" x2="22" y2="22" /></>;
const ico = (children, w = 2) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">{children}</svg>;
const CADEADO = <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>;

function forca(v) {
  if (!v) return null;
  let s = 0;
  if (v.length >= 8) s++; if (v.length >= 12) s++;
  if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++;
  if (/[0-9]/.test(v)) s++; if (/[^A-Za-z0-9]/.test(v)) s++;
  return s <= 2 ? { n: 1, t: 'Fraca' } : s <= 3 ? { n: 2, t: 'Média' } : { n: 3, t: 'Forte' };
}
const REGRAS = {
  name: [(v) => v.trim().length >= 2 && v.trim().length <= 100, 'Escreva o seu nome completo (2 a 100 caracteres).'],
  email: [(v) => emailValido(v), 'Insira um email válido.'],
  pw: [(v) => v.length >= 8, 'Mín. 8 caracteres.'],
};

export default function RegisterForm({ next }) {
  const { registar } = useSession();
  const router = useRouter();
  const [f, setF] = useState({ name: '', email: '', pw: '', pw2: '' });
  const [err, setErr] = useState({}), [ver, setVer] = useState({ pw: false, pw2: false });
  const [alerta, setAlerta] = useState(''), [ocupado, setOcupado] = useState(false), [ok, setOk] = useState(false);
  const refs = { name: useRef(), email: useRef(), pw: useRef(), pw2: useRef() };

  const valida = (k, valor = f[k], outros = f) => {
    const certo = k === 'pw2' ? valor === outros.pw : REGRAS[k][0](valor);
    setErr((o) => ({ ...o, [k]: !certo })); return certo;
  };
  const muda = (k) => (e) => {
    const v = e.target.value; const novo = { ...f, [k]: v }; setF(novo);
    if (err[k]) valida(k, v, novo);
    if (k === 'pw' && novo.pw2) valida('pw2', novo.pw2, novo);
  };
  const msg = { name: REGRAS.name[1], email: REGRAS.email[1], pw: REGRAS.pw[1], pw2: 'As senhas não coincidem.' };
  const s = forca(f.pw);

  async function enviar(e) {
    e.preventDefault();
    if (ocupado) return;
    setAlerta('');
    const r = ['name', 'email', 'pw', 'pw2'].map((k) => [k, valida(k)]);
    const mau = r.find(([, c]) => !c); if (mau) return refs[mau[0]].current?.focus();
    setOcupado(true);
    try {
      await registar({ name: f.name.trim(), email: f.email.trim(), password: f.pw });
      avisar('Conta criada. Bem-vindo ao Sokofy.'); setOk(true);
      setTimeout(() => router.replace(caminhoSeguro(next)), 700);
    } catch (er) {
      // Conta criada mas o login automático falhou: segue para entrar com o email preenchido.
      if (er?.status && er.status < 400) { avisar('Conta criada. Agora entre com as suas credenciais.', 'info'); setTimeout(() => router.replace('/entrar?email=' + encodeURIComponent(f.email.trim())), 1200); return; }
      setAlerta(er?.message || 'Não foi possível criar a conta.'); setOcupado(false);
    }
  }
  const campo = (k, icone, extra, pw) => (
    <div className={`af-field${err[k] ? ' af-field--err' : ''}`} id={`r${k}-grp`}>
      <div className="af-inp">
        {icone}
        <input ref={refs[k]} id={`r${k}`} value={f[k]} onChange={muda(k)} onBlur={() => f[k] && valida(k)} className={pw ? 'pw-has-eye' : undefined} {...(pw ? { type: ver[k] ? 'text' : 'password' } : {})} {...extra} />
        {pw && <button type="button" className="pw-eye" aria-label="Mostrar senha" onClick={() => setVer((o) => ({ ...o, [k]: !o[k] }))}>{ico(ver[k] ? OLHO_OFF : OLHO, 1.75)}</button>}
      </div>
      {k === 'pw' && s && <div className="pw-strength" id="rpw-strength" style={{ display: 'flex' }}><div className="pw-strength-track"><div className={`pw-strength-bar pw-strength-${s.n}`} id="rpw-strength-bar" /></div><span className={`pw-strength-label pw-strength-label-${s.n}`} id="rpw-strength-label">{s.t}</span></div>}
      <div className="field-err-msg" id={`r${k}-err`}>{msg[k]}</div>
    </div>
  );

  return (
    <div className="pg-reg">
      <div className="auth-page">
        <div className="auth-texture" />
        <div className="auth-topbar">
          <Link href="/" className="auth-back">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
            Voltar ao início
          </Link>
        </div>
        <div className="auth-main">
          <div className="auth-card-v3">
            <div className="auth-logo">
              <div className="auth-logo-mark">
                <svg width="38" height="38" viewBox="9 9 58 58" aria-hidden="true"><path d="M12 30 15 18Q15.8 14.5 19.5 14.5H56.5Q60.2 14.5 61 18L64 30Z" fill="#fff" /><path d="M19 17h7.6l-1.6 13h-9.5z" fill="#F59E0B" /><path d="M34.2 17h7.6l1.5 13h-9z" fill="#00922F" /><path d="M49.4 17H57l3.5 13h-9z" fill="#F59E0B" /><path d="M12 30h52v3.4a2.6 2.6 0 0 1-2.6 2.6H14.6A2.6 2.6 0 0 1 12 33.4z" fill="#fff" /><path d="M19 36v20a3 3 0 0 0 3 3h32a3 3 0 0 0 3-3V36M32 59V47a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v12" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
              <div className="auth-logo-name"><span className="bz-wm bz-wm--auth"><img className="bz-wm-d" src="/icons/brand/sokofy-wordmark-dark.png" alt="Sokofy" width="132" height="53" decoding="async" /><img className="bz-wm-l" src="/icons/brand/sokofy-wordmark.png" alt="" aria-hidden="true" width="132" height="53" decoding="async" /></span></div>
              <div className="auth-logo-tag">Marketplace moçambicano</div>
            </div>
            <div className="auth-welcome"><h1>Crie a sua conta</h1><p>Gratuita, sem cartão — comece a comprar ou vender hoje</p></div>

            <form id="reg-form" onSubmit={enviar} noValidate>
              <div id="reg-alert">{alerta ? <div className="alert a-err" role="alert">{alerta}</div> : null}</div>
              {campo('name', ico(<><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>), { type: 'text', placeholder: 'Nome completo', autoComplete: 'name', maxLength: 100, required: true, autoCapitalize: 'words', enterKeyHint: 'next' })}
              {campo('email', ico(<><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></>), { type: 'email', placeholder: 'nome@email.com', autoComplete: 'email', required: true, autoCapitalize: 'none', autoCorrect: 'off', spellCheck: 'false', enterKeyHint: 'next' })}
              <div className="af-row2">
                {campo('pw', ico(CADEADO), { placeholder: 'Senha (mínimo 8)', autoComplete: 'new-password', required: true, enterKeyHint: 'next' }, true)}
                {campo('pw2', ico(CADEADO), { placeholder: 'Repetir a senha', autoComplete: 'new-password', required: true, enterKeyHint: 'go' }, true)}
              </div>
              <button className="af-submit" type="submit" id="reg-btn" disabled={ocupado}>{ok ? 'Conta criada!' : ocupado ? <span className="spinner" /> : 'Criar conta gratuita'}</button>
              <p className="af-legal">Ao criar conta aceita os <Link href="/termos">Termos de uso</Link> e a <Link href="/privacidade">Política de privacidade</Link>.</p>
            </form>

            <p className="af-foot">Já tem conta? <Link href={next ? `/entrar?next=${encodeURIComponent(next)}` : '/entrar'}>Iniciar sessão <svg className="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg></Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}
