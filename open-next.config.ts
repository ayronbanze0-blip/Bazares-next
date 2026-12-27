import { defineCloudflareConfig } from '@opennextjs/cloudflare';

// Sem cache incremental externa: as páginas com `revalidate` são geradas a cada pedido no Worker (funciona; só não guarda em cache).
// Para guardar em cache, liga um R2/KV: https://opennext.js.org/cloudflare/caching
export default defineCloudflareConfig({});
