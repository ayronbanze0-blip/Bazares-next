// Banca de mercado: ilustração do Sokofy para banners e estados vazios. Usa as cores do tema.
export default function Banca({ w = 120 }) {
  return (
    <svg viewBox="0 0 120 92" width={w} aria-hidden="true" focusable="false">
      <ellipse cx="60" cy="85" rx="52" ry="5" fill="var(--b-600)" opacity=".1" />
      <path d="M24 34v49M96 34v49" stroke="var(--b-600)" strokeWidth="4" strokeLinecap="round" />
      <path d="M20 10h80l10 22H10z" fill="var(--b-500)" />
      <path d="M36 10h16l-4 22H30zM68 10h16l6 22H72z" fill="#fff" opacity=".85" />
      <path d="M10 32h100c0 12-20 12-20 0 0 12-20 12-20 0 0 12-20 12-20 0 0 12-20 12-20 0 0 12-20 12-20 0z" fill="var(--b-600)" />
      <rect x="18" y="62" width="84" height="21" rx="4" fill="var(--surf2)" stroke="var(--b-600)" strokeWidth="2" />
      <circle cx="42" cy="55" r="7" fill="#f5a524" /><circle cx="55" cy="57" r="5" fill="#e5484d" />
      <rect x="66" y="47" width="17" height="15" rx="2" fill="var(--b-500)" opacity=".5" />
    </svg>
  );
}
