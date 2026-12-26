// Vibração curta: usa o plugin nativo do APK quando existe; senão, a vibração do browser.
export function haptico(tipo = 'Light') {
  try {
    const n = window.BazaresNative, f = n && (n['haptic' + tipo] || n.hapticLight);
    if (f) f.call(n); else navigator.vibrate?.(tipo === 'Medium' ? 15 : 8);
  } catch {}
}
