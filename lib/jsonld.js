// JSON-LD seguro: "<" vira \u003c, para que um texto como "</script><script>…" vindo da API nunca feche a etiqueta (XSS).
export const ldJson = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
