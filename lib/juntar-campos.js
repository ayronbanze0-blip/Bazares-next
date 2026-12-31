// Campos extra que o servidor ainda não tem em separado vão no fim da descrição, com rótulo. Vazios não entram.
export function juntarCampos(descricao, campos) {
  const extra = campos.map(([rotulo, v]) => [rotulo, String(v ?? '').trim()]).filter(([, v]) => v).map(([r, v]) => `${r}: ${v}`);
  return [String(descricao ?? '').trim(), extra.join('\n')].filter(Boolean).join('\n\n');
}
