// Menu ⋮ por página (openPageMenu do vanilla). As páginas registam as suas acções; o botão ⋮ só dispara o evento.
const registos = new Set();
export function registarMenuPagina(fn) { registos.add(fn); return () => registos.delete(fn); }
export function accoesDaPagina() {
  const l = [];
  registos.forEach((f) => { try { l.push(...(f() || [])); } catch { /* o menu nunca parte a página */ } });
  return l.filter(Boolean);
}
export const EVENTO_MENU = 'bz:menu-pagina';
export const abrirMenuPagina = () => window.dispatchEvent(new Event(EVENTO_MENU));
