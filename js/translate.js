/* 일본어 → 한국어. 순서: 저장된 번역 → 상용구 사전 → 크롬 내장 번역기 → 내 백엔드 → MyMemory */
(function () {
  const KEY = 'moajang.tr'; let cache = {}; try { cache = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const norm = s => s.normalize('NFKC').replace(/[。.!!\s]+$/g, '').trim();
  const gloss = new Map(DATA.GLOSS.map(g => [norm(g[0]), g[1]]));
  const save = () => { const k = Object.keys(cache); if (k.length > 3000) k.slice(0, 800).forEach(x => delete cache[x]); try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) {} };
  const hasJp = s => /[\u3040-\u30ff\u3400-\u9fff]/.test(s);
  const made = {}; let opts = () => ({});
  const usable = () => 'Translator' in self;
  let dead = false;
  const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  async function builtin(text, from, to) {
    if (!usable()) return null; const o = { sourceLanguage: from, targetLanguage: to }, k = from + to;
    try {
      // 모델이 이미 받아져 있을 때만 자동으로 씁니다. 받기는 설정 화면의 버튼으로 합니다.
      if (!made[k]) { if (dead) return null; const a = await limit(Translator.availability(o), 2000); if (a !== 'available') return null; made[k] = await limit(Translator.create(o), 6000); }
      return await limit(made[k].translate(text), 12000);
    } catch (e) { if (!made[k]) dead = true; return null; }
  }
  const timed = (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(9000) });
  async function backend(text, from, to) {
    const b = opts().api; if (!b) return null;
    try { const r = await timed(b + '/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, from, to }) }); return r.ok ? (await r.json()).text || null : null; } catch (e) { return null; }
  }
  async function mymemory(text, from, to) {
    if (!opts().online || new TextEncoder().encode(text).length > 480) return null;
    try { const r = await timed(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${from}|${to}`); const j = await r.json(); return j.responseStatus == 200 ? j.responseData.translatedText : null; } catch (e) { return null; }
  }
  async function line(t, from, to) {
    if (from === 'ja') { if (!hasJp(t)) return t; const g = gloss.get(norm(t)); if (g) return g; }
    const k = from + ':' + t; if (cache[k]) return cache[k];
    const v = await builtin(t, from, to) || await backend(t, from, to) || await mymemory(t, from, to);
    if (v) { cache[k] = v; save(); } return v;
  }
  /* 전부 번역되면 문자열, 못한 줄이 있으면 null */
  async function ko(text) { const out = []; for (const l of String(text || '').split('\n')) { if (!l.trim()) { out.push(''); continue; } const v = await line(l.trim(), 'ja', 'ko'); if (!v) return null; out.push(v); } return out.join('\n'); }
  /* 검색어: 한국어 → 일본어 */
  async function ja(q) {
    if (!/[가-힣]/.test(q)) return q;
    const dict = []; Object.values(DATA.TYPES).forEach(t => dict.push([t[2], t[1].split(' ')[0]])); dict.push(['인형', 'ぬいぐるみ'], ['키링', 'キーホルダー'], ['굿즈', 'グッズ'], ['애니', 'アニメ'], ['가방', 'バッグ'], ['카메라', 'カメラ'], ['게임', 'ゲーム'], ['고양이', '猫'], ['시계', '時計'], ['램프', 'ランプ'], ['컵', 'カップ']);
    let s = q; dict.sort((a, b) => b[0].length - a[0].length).forEach(d => { s = s.split(d[0]).join(d[1]); });
    return /[가-힣]/.test(s) ? (await line(q, 'ko', 'ja')) || q : s;
  }
  async function prepare() { if (!usable()) return 'none'; const o = { sourceLanguage: 'ja', targetLanguage: 'ko' }; try { if (await limit(Translator.availability(o), 4000) === 'unavailable') return 'none'; made.jako = await limit(Translator.create(o), 180000); dead = false; return 'ok'; } catch (e) { return 'none'; } }
  window.TR = { ko, ja, prepare, usable, init: f => opts = f, count: () => Object.keys(cache).length, clear: () => { cache = {}; save(); } };
})();
