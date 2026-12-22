/* 모아장 백엔드 (Cloudflare Workers)
   GET /health, GET /search?q=&page=&sort=&min=&max=, POST /translate {text,from,to}
   비밀값: RAKUTEN_APPID, RAKUTEN_KEY (필수), DEEPL_KEY (선택)  변수: ALLOW_ORIGIN */
const SIZE = 30;
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '', allow = (env.ALLOW_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
    const cors = { 'Access-Control-Allow-Origin': allow.includes(origin) ? origin : allow[0] || 'null', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', Vary: 'Origin' };
    const send = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!allow.includes(origin)) return send({ error: 'origin' }, 403);
    try {
      if (url.pathname === '/health') return send({ ok: !!(env.RAKUTEN_APPID && env.RAKUTEN_KEY) });
      if (url.pathname === '/search') return send(await search(url.searchParams, env, ctx));
      if (url.pathname === '/translate' && req.method === 'POST') return send(await translate(await req.json(), env));
      return send({ error: 'not found' }, 404);
    } catch (e) { return send({ error: String(e.message).slice(0, 40) }, 502); }
  }
};
export async function search(q, env, ctx) {
  const word = (q.get('q') || '').trim().slice(0, 60), page = Math.min(100, Math.max(1, parseInt(q.get('page')) || 1)); if (!word || !env.RAKUTEN_APPID || !env.RAKUTEN_KEY) return { items: [], more: false };
  // 라쿠텐 API에는 중고 조건이 없어서 검색어에 中古를 붙입니다
  const p = new URLSearchParams({ format: 'json', formatVersion: '2', keyword: /中古/.test(word) ? word : word + ' 中古', hits: SIZE, page, imageFlag: 1, sort: { low: '+itemPrice', high: '-itemPrice' }[q.get('sort')] || 'standard' });
  const num = k => /^\d{1,8}$/.test(q.get(k) || '') ? Math.max(1, +q.get(k)) : 0, min = num('min'), max = num('max');
  if (min) p.set('minPrice', min); if (max > min) p.set('maxPrice', max);
  // 같은 검색은 10분 동안 다시 부르지 않아 호출 제한을 아낍니다
  const cache = globalThis.caches?.default, key = new Request('https://cache.moajang.invalid/search?' + p);
  const hit = cache && await cache.match(key); if (hit) return hit.json();
  p.set('applicationId', env.RAKUTEN_APPID);
  const site = env.ALLOW_ORIGIN.split(',')[0].trim();
  const r = await fetch('https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20260701?' + p, { headers: { accessKey: env.RAKUTEN_KEY, Referer: site + '/', Origin: site } }); if (!r.ok) throw new Error('rakuten ' + r.status);
  const j = await r.json(), list = (j.items || j.Items || []).map(x => x.Item || x), out = {
    items: list.map(h => { const im = (h.mediumImageUrls || [])[0]; return { id: h.itemCode, title: h.itemName, desc: String(h.itemCaption || '').replace(/<[^>]*>/g, '').slice(0, 2000), price: h.itemPrice, img: String((im && im.imageUrl) || im || '').replace(/^http:/, 'https:').replace(/\?_ex=\d+x\d+$/, '?_ex=400x400'), url: h.itemUrl, inStock: +h.availability !== 0, seller: h.shopName, ship: +h.postageFlag === 0 ? '送料無料' : '送料別' }; }),
    more: page < Math.min(j.pageCount || 0, 100)
  };
  if (cache) ctx.waitUntil(cache.put(key, new Response(JSON.stringify(out), { headers: { 'Cache-Control': 'max-age=600' } })));
  return out;
}
async function translate(b, env) {
  const ok = { ja: 'JA', ko: 'KO' }; if (!env.DEEPL_KEY || typeof b.text !== 'string' || b.text.length > 1500 || !ok[b.from] || !ok[b.to]) return { text: '' };
  const r = await fetch(`https://${env.DEEPL_KEY.endsWith(':fx') ? 'api-free' : 'api'}.deepl.com/v2/translate`, { method: 'POST', headers: { Authorization: 'DeepL-Auth-Key ' + env.DEEPL_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ text: [b.text], source_lang: ok[b.from], target_lang: ok[b.to] }) });
  if (!r.ok) throw new Error(r.status); return { text: (await r.json()).translations[0].text };
}
