import { request } from './api';
// Foto de um utilizador pelo id (GET /users/:id/view), com cache por sessão; falha → ''. Porta de bzOwnerPhotoById.
const cache = new Map();
export const fotoDoUtilizador = (id) => {
  if (!id) return Promise.resolve('');
  if (!cache.has(id)) cache.set(id, request('GET', `/users/${encodeURIComponent(id)}/view`).then((r) => { const d = r?.data || {}, u = d.user || d; return u.avatarUrl || u.avatar_url || u.photoUrl || u.profilePhoto || u.avatar || ''; }).catch(() => { cache.delete(id); return ''; }));
  return cache.get(id);
};
