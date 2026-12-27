// Os 361 endpoints do backend, gerados de js/endpoints.js. Uso: E.products.getById(id), E.orders.timeline(id), E.products.list({ limit: 10 }).
import { request } from './api';
import TABLE from './endpoints.json';

export const E = {};
for (const [group, name, method, path] of TABLE) {
  const n = (path.match(/:/g) || []).length;
  (E[group] ||= {})[name] = (...args) => {
    let i = 0;
    const p = path.replace(/:([A-Za-z]+)/g, (_, k) => {
      const v = args[i++];
      if (v == null || v === '') throw { ok: false, status: 400, message: `Falta o parâmetro "${k}" em ${method} ${path}.` };
      return encodeURIComponent(v);
    });
    const d = args[n];
    return request(method, p, method === 'GET' || method === 'DELETE' ? { params: d } : { body: d });
  };
}
