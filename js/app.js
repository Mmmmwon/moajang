(function () {
  const $ = (s, r = document) => r.querySelector(s), KEY = 'moajang.v1';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const krw = () => S.set.cur !== 'jpy', rate = () => +S.set.rate || CONFIG.krwPerYen;
  const jpy = n => Number(n || 0).toLocaleString('ko-KR') + '엔', conv = n => krw() ? Math.round(n * rate()) : n;
  const yen = n => krw() ? conv(+n || 0).toLocaleString('ko-KR') + '원' : jpy(n);
  const toJpy = (v, cu) => v === '' || v == null ? '' : cu === 'jpy' ? +v : +v / rate();
  const safeUrl = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch (e) { return ''; } };
  const CATN = Object.fromEntries(DATA.CATS); CATN.etc = '기타';

  /* 저장소 */
  const fresh = () => ({ likes: {}, cart: {}, buys: [], custom: [], set: { online: true, api: '', jp: false, cur: 'krw', rate: 0, rateAt: 0 } });
  function shape(d) {
    const f = fresh(); if (!d || typeof d !== 'object') return f;
    const it = x => x && typeof x.id === 'string' && /^[\w:.\-]+$/.test(x.id) && Number.isFinite(+x.price) ? { ...x, price: +x.price, cond: Number.isFinite(+x.cond) ? +x.cond : -1 } : null;
    for (const k of ['likes', 'cart']) Object.values(d[k] || {}).forEach(x => { if (x = it(x)) f[k][x.id] = x; });
    f.buys = (Array.isArray(d.buys) ? d.buys : []).filter(b => b && it(b.item)).map(b => ({ item: it(b.item), at: +b.at || Date.now() }));
    f.custom = (Array.isArray(d.custom) ? d.custom : []).map(it).filter(Boolean);
    Object.assign(f.set, d.set || {}); return f;
  }
  let S; try { S = shape(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = fresh(); }
  let memoryOnly = false;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); memoryOnly = false; return true; } catch (e) { memoryOnly = true; toast('저장 공간이 부족하거나 막혀 있어요. 새로고침하면 방금 바꾼 내용이 사라질 수 있습니다.'); return false; } }
  const apiBase = () => safeUrl(CONFIG.apiBase || S.set.api).replace(/\/$/, '');
  TR.init(() => ({ api: apiBase(), online: S.set.online }));

  /* 상품 */
  const remote = {}; let samples = DATA.list();
  const all = () => [...S.custom, ...samples];
  const buyOf = id => S.buys.find(b => b.item.id === id);
  const find = id => S.custom.find(x => x.id === id) || remote[id] || DATA.byId(id) || buyOf(id)?.item || S.likes[id] || S.cart[id];
  const title = x => S.set.jp ? x.titleJp : x.titleKo || x.titleJp;
  const cond = x => DATA.COND[x.cond] ? DATA.COND[x.cond][S.set.jp ? 0 : 1] : x.src === 'rakuten' ? '중고' : '정보 없음';
  const phrase = jp => (DATA.GLOSS.find(g => g[0] === jp) || [jp, jp])[S.set.jp ? 0 : 1];
  const ago = t => { const m = (Date.now() - t) / 6e4; return m < 1 ? '방금' : m < 60 ? `${m | 0}분 전` : m < 1440 ? `${m / 60 | 0}시간 전` : `${m / 1440 | 0}일 전`; };
  const pic = (x, v = 0) => x.art ? ART.svg(x.art, v) : safeImg(x.img) ? `<img src="${esc(x.img)}" alt="${esc(title(x))}" loading="lazy" referrerpolicy="no-referrer">` : `<svg viewBox="0 0 200 200" role="img" aria-label="사진 없음"><rect width="200" height="200" fill="#eceafb"/><path d="M52 88h96v66H52zM52 88l14-28h68l14 28z" fill="none" stroke="#9c95dd" stroke-width="7" stroke-linejoin="round"/></svg>`;
  const safeImg = u => /^data:image\/(jpeg|png|webp);base64,/.test(u || '') || !!safeUrl(u);
  const jpSearch = (q, o = {}) => { const p = new URLSearchParams({ keyword: q }); if (o.min) p.set('price_min', Math.round(toJpy(o.min, o.cu))); if (o.max) p.set('price_max', Math.round(toJpy(o.max, o.cu))); if (o.sale) p.set('status', 'on_sale'); return 'https://jp.mercari.com/search?' + p; };
  const CATJP = { figure: 'フィギュア', plush: 'ぬいぐるみ', goods: 'アニメ グッズ', fashion: 'Tシャツ', bag: 'バッグ', toy: 'おもちゃ', media: 'レコード', stationery: '文房具', home: 'インテリア 雑貨', device: 'フィルムカメラ' };
  const TYPEW = Object.entries(DATA.TYPES).map(([k, t]) => [t[1].split(' ')[0].replace(/^(木製|レトロ|箱付き)/, ''), k]).sort((a, b) => b[0].length - a[0].length);
  const typeOf = t => (TYPEW.find(w => String(t).includes(w[0])) || [])[1] || '';
  const source = q => q.get('src') || (apiBase() ? 'live' : 'sample');

  const I = {
    find: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>', heart: '<path d="M12 20C3 14 3 5 8.500 5c2 0 3 1.300 3.500 2.500C12.500 6.300 13.500 5 15.500 5 21 5 21 14 12 20z"/>', cart: '<path d="M4 9h16l-2 11H6zM8 9l3-6m5 6l-3-6"/>',
    me: '<path d="M4 20V5h16v15M4 12h16M8 12V8m4 4V9m4 11v-4m-7 4v-4"/>', add: '<path d="M12 5v14M5 12h14"/>', home: '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>'
  };
  const ic = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;

  /* 주소 */
  const route = () => { const [p, q] = location.hash.replace(/^#/, '').split('?'); return { path: p || '/', q: new URLSearchParams(q || '') }; };
  const link = o => '#/search?' + new URLSearchParams(Object.entries(o).filter(e => e[1]));

  /* 조각 */
  let hitId = '';
  const stamp = id => `<span class="stamp${hitId === id ? ' hit' : ''}">SOLD OUT</span>`;
  const likeBtn = x => `<button class="like" data-act="like" data-id="${esc(x.id)}" aria-pressed="${!!S.likes[x.id]}" aria-label="찜하기: ${esc(title(x))}">${ic('heart')}</button>`;
  function card(x) {
    const b = buyOf(x.id);
    return `<li class="card${b ? ' bought' : ''}"><a href="#/item/${encodeURIComponent(x.id)}"><div class="pic">${pic(x)}<span class="price">${yen(x.price)}</span>${b ? stamp(x.id) : x.market === 'sold' ? '<span class="gone">원본 판매완료</span>' : x.src === 'sample' && Date.now() - x.at < 108e5 ? '<span class="new">새 상품</span>' : ''}</div><h3 data-t="${esc(x.id)}">${esc(title(x))}</h3><p class="sub">${esc(cond(x))}</p></a>${likeBtn(x)}</li>`;
  }
  const grid = a => `<ul class="grid">${a.map(card).join('')}</ul>`;
  const none = (t, href, b) => `<div class="none"><p>${t}</p>${href ? `<a class="btn main" href="${href}">${b}</a>` : ''}</div>`;
  const total = a => a.reduce((s, x) => s + x.price, 0);

  function chrome() {
    const { path, q } = route(), c = Object.keys(S.cart).length, cat = q.get('cat') || '', cur = on => on ? ' aria-current="page"' : '';
    const typing = document.activeElement?.id === 'q';
    if (!typing || !$('#top').innerHTML) $('#top').innerHTML = `<div class="bar"><a class="logo" href="#/" aria-label="${esc(CONFIG.siteName)} 홈"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 12h26v16H3z" fill="#ffe14a"/><path d="M3 12l4-8h18l4 8z" fill="#3528b8"/><path d="M12 12h8v7l-4-3-4 3z" fill="#3528b8"/></svg>${esc(CONFIG.siteName)}</a>
      <form class="find" role="search"><input id="q" name="q" type="search" placeholder="한국어로 상품 검색" aria-label="상품 검색" value="${esc(q.get('q') || '')}"><button aria-label="검색">${ic('find')}</button></form>
      <button class="cur" data-act="cur" aria-label="가격 표시 통화 바꾸기, 지금은 ${krw() ? '원' : '엔'}">${krw() ? '원화' : '엔화'}</button><div class="quick"><a href="#/add"${cur(path === '/add')}>${ic('add')}상품 담아오기</a><a href="#/my/likes"${cur(path === '/my/likes')}>${ic('heart')}찜</a><a href="#/cart"${cur(path === '/cart')}>${ic('cart')}장바구니${c ? `<span class="n">${c}</span>` : ''}</a><a href="#/my"${cur(path.startsWith('/my') && path !== '/my/likes')}>${ic('me')}내 진열장</a></div></div>`;
    else document.querySelectorAll('.quick .n').forEach(n => n.textContent = c);
    const list = all(), count = {}; list.forEach(x => count[x.cat] = (count[x.cat] || 0) + 1);
    $('#side').innerHTML = `<ul><li><a href="#/search"${cur(path === '/search' && !cat)}>전체 상품 <small>${list.length}</small></a></li>${DATA.CATS.map(k => `<li><a href="${link({ cat: k[0] })}"${cur(cat === k[0])}>${k[1]} <small>${count[k[0]] || 0}</small></a></li>`).join('')}</ul>`;
    $('#side').hidden = path === '/search' || path !== '/' && innerWidth < 861; document.body.classList.toggle('wide', path === '/search');
    $('#dock').innerHTML = [['#/', 'home', '홈', path === '/'], ['#/search', 'find', '찾기', path === '/search'], ['#/add', 'add', '담아오기', path === '/add'], ['#/cart', 'cart', '장바구니', path === '/cart'], ['#/my', 'me', '진열장', path.startsWith('/my')]].map(d => `<a href="${d[0]}"${cur(d[3])}>${ic(d[1])}${d[2]}${d[1] === 'cart' && c ? `<span class="n">${c}</span>` : ''}</a>`).join('');
    $('#foot').innerHTML = `<p>${esc(CONFIG.siteName)}은 개인용 가상 쇼핑 게임이며 메루카리(Mercari)와 제휴하거나 승인받지 않았습니다.</p><p>샘플 상품의 캐릭터, 작품, 판매자는 모두 지어낸 것입니다.${apiBase() ? ' <a href="https://webservice.rakuten.co.jp/" target="_blank" rel="noopener">Supported by Rakuten Developers</a>' : ''}</p>`;
  }

  /* 화면 */
  const V = {};
  const HOT = ['피규어', '인형', '아크릴 스탠드', '필름 카메라', '레코드', '게임기', '티셔츠', '토트백'];
  function liveHome() {
    if (!apiBase()) return `<div class="tip"><p><b>지금은 샘플 상품이 진열되어 있습니다.</b> 백엔드를 연결하면 일본 중고 상품이 실시간으로 채워집니다.</p><a class="btn sm" href="#/my/settings">연결하기</a></div>`;
    const word = HOT[new Date().getDate() % HOT.length], key = word + '||||0'; if (rs.key !== key) { rs = { key, items: [], state: 'load', page: 1, end: false, jp: '' }; live(word, {}); }
    return `<div class="head"><h2>실시간 중고 상품</h2><a href="${link({ q: word, src: 'live' })}">${word} 더 보기</a></div><div class="chips">${HOT.map(h => `<a class="chip" href="${link({ q: h, src: 'live' })}">${h}</a>`).join('')}</div>${rs.items.length ? grid(rs.items.slice(0, 12)) : `<p class="none">${rs.state === 'load' ? '상품을 불러오는 중입니다.' : '상품을 불러오지 못했습니다. 설정의 백엔드 주소를 확인해 주세요.'}</p>`}`;
  }
  V.home = () => {
    const got = S.buys.slice(0, 8), t0 = new Date().setHours(0, 0, 0, 0), today = samples.filter(x => x.at >= t0), left = Math.max(0, CONFIG.samplePerDay - today.length);
    const like = Object.values(S.likes).slice(-6).reverse(), rest = samples.filter(x => x.at < t0);
    return `<section class="shelf"><header><h1>${got.length ? '내 진열장' : '진열장이 비어 있어요'}</h1><p>${got.length ? `소장품 ${S.buys.length}개, 가상 지출 ${yen(total(S.buys.map(b => b.item)))} <a class="link" href="#/my/collection">도감 보기</a>` : '마음에 드는 상품을 사면 여기에 놓입니다. 돈은 들지 않아요.'}</p></header>
      <ul>${Array.from({ length: 8 }, (_, i) => got[i] ? `<li><a href="#/item/${encodeURIComponent(got[i].item.id)}" title="${esc(title(got[i].item))}">${pic(got[i].item, 'bare')}</a></li>` : '<li class="empty"></li>').join('')}</ul></section>
      ${liveHome()}
      ${S.custom.length ? `<div class="head"><h2>담아온 실제 상품</h2><a href="${link({ src: 'mine' })}">모두 보기</a></div>${grid(S.custom.slice(0, 6))}` : ''}
      <div class="head"><h2>오늘 들어온 상품</h2><span class="sub">${left ? `오늘 ${left}개 더 들어옵니다` : '오늘 상품이 모두 들어왔습니다'}</span></div>${today.length ? grid(today.slice().reverse().slice(0, 12)) : none('자정이 막 지났어요. 곧 첫 상품이 들어옵니다.')}
      ${like.length ? `<div class="head"><h2>찜해 둔 상품</h2><a href="#/my/likes">모두 보기</a></div>${grid(like)}` : ''}
      <div class="head"><h2>천천히 둘러보기</h2><a href="#/search">전체 상품 보기</a></div>${grid(rest.slice(0, 24))}`;
  };

  let shown = 48, rs = { key: '', items: [], state: '', page: 1, end: false };
  const SORT = { new: '최신순', low: '가격 낮은순', high: '가격 높은순' };
  const low = t => t.toLowerCase().normalize('NFKC'), split = t => low(t || '').split(/\s+/).filter(Boolean);
  const freeShip = x => /送料込|送料無料/.test(x.ship || '');
  function query(q) {
    const g = k => q.get(k) || '', words = split(g('q')), no = split(g('no')), cu = g('cu'), mn = toJpy(g('min'), cu), mx = toJpy(g('max'), cu), cs = g('cond') ? g('cond').split(',') : [];
    const a = (source(q) === 'mine' ? S.custom : all()).filter(x => { const hay = low(`${x.titleKo} ${x.titleJp} ${CATN[x.cat]} ${x.descKo || ''} ${x.descJp || ''}`);
      return (!g('cat') || x.cat === g('cat')) && (!g('ser') || x.series === g('ser')) && (!cs.length || cs.includes(String(x.cond))) && (mn === '' || x.price >= mn - .5) && (mx === '' || x.price <= mx + .5) && (!g('sale') || !buyOf(x.id) && x.market !== 'sold') && (!g('free') || freeShip(x)) && words.every(w => hay.includes(w)) && !no.some(w => hay.includes(w)); });
    const s = g('sort') || 'new'; return a.sort((x, y) => s === 'low' ? x.price - y.price : s === 'high' ? y.price - x.price : y.at - x.at);
  }
  const opened = new Set(['cat', 'price', 'cond']); let filOpen = false, keepNext = false;
  function filters(q, src) {
    const g = k => q.get(k) || '', show = v => v === '' ? '' : (g('cu') || 'krw') === (krw() ? 'krw' : 'jpy') ? v : conv(toJpy(v, g('cu')) | 0), u = krw() ? '원' : '엔', cs = g('cond').split(',');
    const sec = (k, t, body) => `<details data-sec="${k}"${opened.has(k) ? ' open' : ''}><summary>${t}</summary><div>${body}</div></details>`;
    const radio = (n, v, t) => `<label class="check"><input type="radio" name="${n}" value="${v}"${g(n) === v ? ' checked' : ''}>${t}</label>`, box = (n, t, on, v = 1) => `<label class="check"><input type="checkbox" name="${n}" value="${v}"${on ? ' checked' : ''}>${t}</label>`;
    return `<form class="fil${filOpen ? ' open' : ''}" data-f aria-label="검색 조건"><div class="row-h"><h2>상세 조건</h2><button type="button" class="link" data-act="clear">모두 지우기</button></div>
      ${sec('cat', '카테고리', radio('cat', '', '전체') + DATA.CATS.map(c => radio('cat', c[0], c[1])).join(''))}
      ${sec('price', '가격', `<div class="range"><input type="number" name="min" min="0" placeholder="최저 ${u}" aria-label="최저 가격(${u})" value="${esc(show(g('min')))}"><input type="number" name="max" min="0" placeholder="최고 ${u}" aria-label="최고 가격(${u})" value="${esc(show(g('max')))}"></div><button class="btn sm">가격 적용</button>`)}
      ${src === 'live' ? '' : sec('cond', '상품 상태', DATA.COND.map((c, i) => box('cond', c[1], cs.includes(String(i)), i)).join(''))}
      ${sec('sale', '판매 상태', box('sale', 'SOLD OUT 숨기기', g('sale')))}
      ${sec('free', '배송비', box('free', '배송비 포함만', g('free')))}
      ${src === 'sample' ? sec('ser', '작품', radio('ser', '', '전체') + Object.entries(DATA.SERIES).map(e => radio('ser', e[0], e[1][1])).join('')) : ''}
      ${sec('no', '제외할 단어', `<input name="no" placeholder="예: 케이스" aria-label="제외할 단어" value="${esc(g('no'))}"><button class="btn sm">단어 제외</button>`)}</form>`;
  }
  V.search = ({ q }) => {
    const g = k => q.get(k) || '', src = source(q), word = g('q'), o = Object.fromEntries(q), cu = krw() ? 'krw' : 'jpy';
    const tab = (v, t) => `<a href="${link({ ...o, src: v })}"${src === v ? ' aria-current="page"' : ''}>${t}</a>`, less = (k, v = '') => link({ ...o, [k]: v });
    const money = v => Number(v).toLocaleString('ko-KR') + (g('cu') === 'jpy' ? '엔' : '원'), on = [];
    if (g('cat')) on.push([CATN[g('cat')] || g('cat'), less('cat')]); if (g('min')) on.push([money(g('min')) + ' 이상', less('min')]); if (g('max')) on.push([money(g('max')) + ' 이하', less('max')]);
    if (src !== 'live' && g('cond')) g('cond').split(',').forEach((c, i, a) => DATA.COND[c] && on.push([DATA.COND[c][1], less('cond', a.filter(d => d !== c).join(','))])); if (src === 'sample' && DATA.SERIES[g('ser')]) on.push([DATA.SERIES[g('ser')][1], less('ser')]);
    if (g('sale')) on.push(['SOLD OUT 숨김', less('sale')]); if (g('free')) on.push(['배송비 포함', less('free')]); if (g('no')) on.push([`'${g('no')}' 제외`, less('no')]);
    const add = [[g('max'), krw() ? '3만 원 이하' : '3,000엔 이하', { max: krw() ? 30000 : 3000, cu }], [g('sale'), '구매 가능한 상품만', { sale: 1 }], [g('free'), '배송비 포함만', { free: 1 }], [src === 'live' || g('cond'), '새 상품만', { cond: '0' }]].filter(a => !a[0]);
    const sorts = src === 'live' ? { '': '추천순', low: SORT.low, high: SORT.high } : { '': '최신순', low: SORT.low, high: SORT.high };
    let body, count = '';
    if (src === 'live') {
      if (!apiBase()) body = none('실시간 상품을 보려면 백엔드를 한 번 연결해야 합니다. 연결하면 한국어로 검색해도 일본 상품이 번역되어 나옵니다.', '#/my/settings', '연결하기');
      else {
        const term = word || CATJP[g('cat')] || 'フィギュア', key = [term, g('sort'), g('min'), g('max'), g('cu') + (krw() ? rate() : ''), 0].join('|'); if (rs.key !== key) { rs = { key, items: [], state: 'load', page: 1, end: false, jp: '' }; live(term, o); }
        const no = split(g('no')), a = rs.items.filter(x => (!g('sale') || !buyOf(x.id) && x.market !== 'sold') && (!g('free') || freeShip(x)) && (!g('cat') || !word || x.cat === g('cat')) && !no.some(w => low(x.titleKo + ' ' + x.titleJp).includes(w)));
        if (rs.jp && rs.jp !== word) count = `일본어 '${esc(rs.jp)}'로 찾은 결과`;
        body = (a.length ? grid(a) : '') + (rs.state === 'load' ? '<p class="none" style="margin-top:20px">상품을 불러오고 번역하는 중입니다.</p>' : rs.state === 'err' ? none('상품을 불러오지 못했습니다. 잠시 뒤 다시 검색하거나 백엔드 주소를 확인해 주세요.', '#/my/settings', '설정 열기') : (a.length ? '' : none('조건에 맞는 상품이 없습니다. 조건을 줄이거나 다른 말로 검색해 보세요.')) + (rs.end ? '' : '<button class="btn more" data-act="livemore">상품 더 보기</button>'));
      }
    } else {
      const a = query(q); count = `${a.length.toLocaleString()}개`;
      body = a.length ? grid(a.slice(0, shown)) + (a.length > shown ? '<button class="btn more" data-act="more">상품 더 보기</button>' : '') : src === 'mine' && !S.custom.length ? none('메루카리에서 본 상품을 담아오면 여기에 모입니다.', '#/add', '상품 담아오기') : none('조건에 맞는 상품이 없습니다. 검색어를 줄이거나 조건을 지워 보세요.', link({ src: g('src') }), '조건 없이 보기');
    }
    return `<div class="sr">${filters(q, src)}<div class="res"><h1>${word ? `'${esc(word)}' 검색 결과` : g('cat') ? esc(CATN[g('cat')] || '상품') : '전체 상품'}</h1>
      <div class="tabs">${tab('live', '실시간 중고 상품')}${tab('mine', `담아온 메루카리 상품 ${S.custom.length}`)}${tab('sample', '샘플 상품')}</div>
      <div class="tools"><button class="btn sm filbtn" data-act="fil" aria-expanded="${filOpen}">상세 조건${on.length ? ' ' + on.length : ''}</button><p class="sub">${count}</p><select data-sort aria-label="정렬">${Object.entries(sorts).map(e => `<option value="${e[0]}"${g('sort') === e[0] ? ' selected' : ''}>${e[1]}</option>`).join('')}</select></div>
      <div class="chips">${on.map(c => `<a class="chip on" href="${c[1]}" aria-label="${esc(c[0])} 조건 지우기">${esc(c[0])}<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></a>`).join('')}${add.map(c => `<a class="chip" href="${link({ ...o, ...c[2] })}">${c[1]}</a>`).join('')}</div>
      ${word ? `<div class="tip"><p>같은 조건을 일본어로 바꿔 메루카리 검색 화면을 엽니다. 마음에 드는 상품은 복사해서 이 화면에 붙여넣으면 담깁니다.</p><button class="btn sm" data-act="out" data-q="${esc(word)}">메루카리에서 보기</button></div>` : ''}${body}</div></div>`;
  };
  async function live(word, o) {
    const mine = rs;
    try {
      const jp = await TR.ja(word); mine.jp = jp; const yv = v => v ? Math.round(toJpy(v, o.cu)) : '', u = new URLSearchParams({ q: jp, page: mine.page, sort: o.sort || '', min: yv(o.min), max: yv(o.max) });
      const r = await fetch(apiBase() + '/search?' + u, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw 0;
      const j = await r.json(), list = (j.items || []).map(x => ({ id: 'r:' + String(x.id).replace(/[^\w.\-]/g, '_'), src: 'rakuten', cat: guess(x.title), type: typeOf(x.title), titleJp: String(x.title || ''), titleKo: '', price: +x.price || 0, cond: -1, descJp: String(x.desc || ''), descKo: '', img: safeUrl(x.img), url: safeUrl(x.url), seller: String(x.seller || ''), ship: String(x.ship || ''), market: x.inStock ? 'on' : 'sold', at: Date.now() }));
      if (mine !== rs) return; list.forEach(x => { remote[x.id] = x; if (!rs.items.some(y => y.id === x.id)) rs.items.push(x); }); rs.state = 'ok'; rs.end = !list.length || !j.more; draw(true);
      for (const x of list) { if (mine !== rs) return; const t = await TR.ko(x.titleJp); if (t) { x.titleKo = t; if (!S.set.jp) document.querySelectorAll('[data-t]').forEach(n => { if (n.dataset.t === x.id) n.textContent = t; }); } }
    } catch (e) { if (mine === rs) { rs.state = 'err'; draw(true); } }
  }
  function guess(t = '') { const m = [['ぬいぐるみ|クッション', 'plush'], ['フィギュア|ねんど', 'figure'], ['缶バッジ|アクリル|グッズ|キーホルダー|ステッカー', 'goods'], ['バッグ|リュック|ポーチ|財布', 'bag'], ['シャツ|パーカー|ジャケット|スカート|パンツ|ワンピース|帽|キャップ|靴', 'fashion'], ['ゲーム|パズル|カード|おもちゃ|プラモ', 'toy'], ['本|漫画|コミック|CD|レコード|DVD|Blu', 'media'], ['ペン|ノート|文具|スタンプ', 'stationery'], ['カメラ|イヤホン|ヘッドホン|スピーカー|ラジオ|レンズ', 'device'], ['カップ|皿|ランプ|時計|家具|食器', 'home']]; for (const [r, c] of m) if (new RegExp(r).test(t)) return c; return 'etc'; }

  let view = 0;
  V.item = ({ path }) => {
    const x = find(decodeURIComponent(path.split('/')[2] || '')); if (!x) return none('이 상품을 찾을 수 없습니다. 목록에서 내려갔거나 주소가 바뀌었습니다.', '#/search', '전체 상품 보기');
    const b = buyOf(x.id), real = x.src !== 'sample', same = all().filter(y => y.id !== x.id && (x.series && y.series === x.series || y.cat === x.cat)).slice(0, 6);
    const buy = b ? `<button class="btn main" data-act="unbuy" data-id="${esc(x.id)}">구매 취소하고 되돌리기</button>` : `<button class="btn main" data-act="buy" data-id="${esc(x.id)}">구매하기 ${yen(x.price)}</button>`;
    const desc = S.set.jp ? x.descJp : x.descKo || x.descJp, need = real && (!x.titleKo || (x.descJp && !x.descKo));
    return `<div class="detail"><div><div class="stage${b ? ' bought' : ''}">${pic(x, x.art ? view : 0)}${b ? stamp(x.id) : ''}</div>${x.art ? `<div class="thumbs">${[0, 1, 2].map(i => `<button data-act="view" data-v="${i}" aria-pressed="${view === i}" aria-label="사진 ${i + 1}">${pic(x, i)}</button>`).join('')}</div>` : ''}</div>
      <div><h1 id="t1">${esc(title(x))}</h1>${!S.set.jp && x.titleKo ? `<p class="jp" lang="ja">${esc(x.titleJp)}</p>` : ''}
      <p class="big">${yen(x.price)}<small>${krw() ? jpy(x.price) + (x.ship ? ', ' : '') : ''}${esc(phrase(x.ship) || '')}</small></p>
      ${b ? `<p style="margin-top:8px;color:var(--brand);font-weight:650">${new Date(b.at).toLocaleDateString('ko-KR')}에 가상으로 구매한 소장품입니다.</p>` : ''}
      ${x.market === 'sold' ? '<p class="sub" style="margin-top:8px">원본은 이미 판매됐지만 가상 구매는 할 수 있습니다.</p>' : ''}
      <div class="acts">${buy}<button class="btn" data-act="cart" data-id="${esc(x.id)}"${b ? ' hidden' : ''}>${S.cart[x.id] ? '장바구니에서 빼기' : '장바구니 담기'}</button><button class="btn" data-act="like" data-id="${esc(x.id)}">${S.likes[x.id] ? '찜 해제' : '찜하기'}</button>
      ${real && safeUrl(x.url) ? `<a class="btn wide" href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener noreferrer">${x.src === 'rakuten' ? '라쿠텐' : '메루카리'} 원본 페이지에서 실제로 구매하기</a>` : `<a class="btn wide" href="${esc(jpSearch(x.search || x.titleJp))}" target="_blank" rel="noopener noreferrer">메루카리에서 비슷한 상품 찾기</a>`}</div>
      <p class="sub">구매하기를 눌러도 결제되지 않습니다.${real ? ' 실제 구매는 원본 페이지에서만 할 수 있습니다.' : ' 이 상품은 지어낸 샘플입니다.'}</p>
      <section class="block"><div class="row-h"><h2>상품 설명</h2><button class="link" data-act="jp">${S.set.jp ? '한국어로 보기' : '일본어 원문 보기'}</button></div>
      <p class="desc"${S.set.jp ? ' lang="ja"' : ''}>${esc(desc || '설명이 없습니다.')}</p>${need && !S.set.jp ? `<p class="sub" style="margin-top:8px"><button class="link" data-act="tr" data-id="${esc(x.id)}">한국어로 번역하기</button></p>` : ''}</section>
      <section class="block"><h2>상품 정보</h2><dl class="facts"><dt>카테고리</dt><dd><a class="link" href="${link({ cat: x.cat })}">${esc(CATN[x.cat] || '기타')}</a></dd><dt>상품 상태</dt><dd>${esc(cond(x))}</dd>${x.ship ? `<dt>배송비</dt><dd>${esc(phrase(x.ship))}</dd>` : ''}${x.send ? `<dt>발송</dt><dd>${esc(phrase(x.send))}</dd>` : ''}<dt>판매자</dt><dd>${esc((S.set.jp ? x.seller : x.sellerKo || x.seller) || '정보 없음')}</dd><dt>원본 상태</dt><dd>${x.src === 'mine' ? `<select data-act="market" data-id="${esc(x.id)}" aria-label="원본 판매 상태"><option value="on"${x.market === 'on' ? ' selected' : ''}>판매 중</option><option value="sold"${x.market === 'sold' ? ' selected' : ''}>판매 완료</option></select>` : x.market === 'sold' ? '판매 완료' : '판매 중'}</dd><dt>등록</dt><dd>${ago(x.at)}</dd></dl>
      ${x.src === 'mine' ? `<p style="margin-top:14px;display:flex;gap:16px"><a class="link" href="#/add?id=${encodeURIComponent(x.id)}">상품 정보 고치기</a><button class="link" data-act="del" data-id="${esc(x.id)}">담아온 상품 지우기</button></p>` : ''}</section></div></div>
      ${same.length ? `<div class="head"><h2>비슷한 상품</h2></div>${grid(same)}` : ''}<div class="buyfix">${buy}</div>`;
  };

  const row = (x, right, b) => `<li class="${b ? 'bought' : ''}"><a class="pic" href="#/item/${encodeURIComponent(x.id)}">${pic(x)}${b ? stamp(x.id) : ''}</a><div><a href="#/item/${encodeURIComponent(x.id)}">${esc(title(x))}</a><p class="sub">${b ? new Date(b.at).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' }) : esc(cond(x))}</p></div><div class="r"><b>${yen(x.price)}</b>${right}</div></li>`;
  V.cart = () => {
    const a = Object.values(S.cart); if (!a.length) return '<h1 style="margin-bottom:16px">장바구니</h1>' + none('장바구니가 비어 있습니다. 고민되는 상품을 담아 두세요.', '#/search', '상품 둘러보기');
    return `<h1>장바구니</h1><div class="sum"><p>${a.length}개 합계<strong>${yen(total(a))}</strong></p><button class="btn main" data-act="buyall">모두 구매하기</button></div><ul class="rows">${a.map(x => row(x, `<span><button class="btn sm main" data-act="buy" data-id="${esc(x.id)}">구매하기</button> <button class="btn sm" data-act="cart" data-id="${esc(x.id)}">빼기</button></span>`)).join('')}</ul>`;
  };

  const TITLES = [['첫 상자', '첫 가상 구매', s => s.n >= 1], ['단골손님', '상품 10개 소장', s => s.n >= 10], ['창고 주인', '상품 50개 소장', s => s.n >= 50], ['큰손', '가상 지출 10만 엔', s => s.sum >= 1e5], ['한 우물 수집가', '한 작품 굿즈 5개', s => s.ser >= 5], ['잡식 수집가', '카테고리 10종 모두 소장', s => s.cats >= 10], ['알뜰 사냥꾼', '500엔 이하 상품 5개', s => s.cheap >= 5], ['현지 탐험가', '실제 상품 3개 소장', s => s.real >= 3], ['도감 완성', `상품 종류 ${Object.keys(DATA.TYPES).length}종 모두 소장`, s => s.types >= Object.keys(DATA.TYPES).length]];
  function stat() { const it = S.buys.map(b => b.item), tally = k => it.reduce((m, x) => (x[k] && (m[x[k]] = (m[x[k]] || 0) + 1), m), {}); return { n: it.length, sum: total(it), ser: Math.max(0, ...Object.values(tally('series'))), cats: DATA.CATS.filter(c => it.some(x => x.cat === c[0])).length, cheap: it.filter(x => x.price <= 500).length, real: it.filter(x => x.src !== 'sample').length, types: Object.keys(tally('type')).length }; }
  const MY = { '': '구매 내역', collection: '도감', stats: '지출 통계', likes: '찜한 상품', settings: '설정' };
  V.my = ({ path }) => {
    const t = path.split('/')[2] || '', it = S.buys.map(b => b.item);
    const h = `<h1>내 진열장</h1><nav class="tabs" aria-label="내 진열장">${Object.entries(MY).map(e => `<a href="#/my${e[0] ? '/' + e[0] : ''}"${e[0] === t ? ' aria-current="page"' : ''}>${e[1]}</a>`).join('')}</nav>`;
    if (t === 'likes') { const a = Object.values(S.likes).reverse(); return h + (a.length ? grid(a) : none('찜한 상품이 없습니다. 상품 사진의 하트를 눌러 보세요.', '#/search', '상품 둘러보기')); }
    if (t === 'collection') {
      const s = stat(), real = S.buys.filter(b => b.item.src !== 'sample'), own = {}; it.forEach(x => { if (x.type) (own[x.type] = own[x.type] || []).push(x); });
      return h + `<div class="sum"><p>찾은 상품 종류<strong>${s.types} / ${Object.keys(DATA.TYPES).length}</strong></p><p class="sub">그림자 상품을 구매하면 도감이 채워집니다.</p></div>
        ${DATA.CATS.map(c => { const ks = Object.keys(DATA.TYPES).filter(k => DATA.TYPES[k][0] === c[0]), n = ks.filter(k => own[k]).length; return `<div class="head"><h2>${c[1]}</h2><span class="sub">${n} / ${ks.length}종</span></div><ul class="dex">${ks.map(k => own[k] ? `<li class="yes"><a href="#/item/${encodeURIComponent(own[k][0].id)}">${pic(own[k][0], 'bare')}${DATA.TYPES[k][2]}<br><b>${own[k].length}개</b></a></li>` : `<li class="no"><a href="${link({ q: DATA.TYPES[k][2], src: apiBase() ? 'live' : 'sample' })}">${ART.svg({ type: k, chara: 'moka', pal: 'sumi', bg: 0 }, 'bare')}${DATA.TYPES[k][2]}</a></li>`).join('')}</ul>`; }).join('')}
        <div class="head"><h2>실제 상품 컬렉션</h2><span class="sub">${real.length}개</span></div>${real.length ? `<ul class="dex">${real.map(b => `<li class="yes"><a href="#/item/${encodeURIComponent(b.item.id)}">${pic(b.item)}${esc(title(b.item))}</a></li>`).join('')}</ul>` : none('담아온 실제 상품을 구매하면 여기에 모입니다.', '#/add', '상품 담아오기')}
        <div class="head"><h2>작품별 수집</h2></div><div class="bars">${Object.entries(DATA.SERIES).map(([k, v]) => { const n = it.filter(x => x.series === k).length, m = Math.max(5, ...Object.keys(DATA.SERIES).map(q => it.filter(x => x.series === q).length)); return `<span>${v[1]}</span><div class="meter"><i style="width:${n / m * 100}%"></i></div><b>${n}개</b>`; }).join('')}</div>
        <div class="head"><h2>칭호</h2><span class="sub">${TITLES.filter(q => q[2](s)).length} / ${TITLES.length}</span></div><ul class="titles">${TITLES.map(q => `<li class="${q[2](s) ? 'yes' : ''}"><b>${q[0]}</b>${q[1]}${q[2](s) ? ' 달성' : ''}</li>`).join('')}</ul>`;
    }
    if (t === 'stats') {
      if (!it.length) return h + none('구매한 상품이 생기면 지출을 정리해 드립니다.', '#/search', '상품 둘러보기');
      const by = [...DATA.CATS, ['etc', '기타']].map(c => [c[1], total(it.filter(x => x.cat === c[0]))]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), d0 = new Date().setHours(0, 0, 0, 0);
      const wk = Array.from({ length: 7 }, (_, i) => { const a = new Date(d0); a.setDate(a.getDate() - 6 + i); const z = new Date(a); z.setDate(z.getDate() + 1); return [i === 6 ? '오늘' : `${a.getMonth() + 1}/${a.getDate()}`, total(S.buys.filter(b => b.at >= +a && b.at < +z).map(b => b.item))]; }), mx = Math.max(1, ...wk.map(w => w[1])), top = it.slice().sort((a, b) => b.price - a.price)[0];
      return h + `<div class="sum"><p>총 가상 지출<strong>${yen(total(it))}</strong></p><p>실제로 쓴 돈<strong>${yen(0)}</strong></p><p>한 개 평균<strong>${yen(Math.round(total(it) / it.length))}</strong></p></div><div class="cols"><section><div class="head"><h2>카테고리별 지출</h2></div><div class="bars">${by.map(c => `<span>${c[0]}</span><div class="meter"><i style="width:${c[1] / by[0][1] * 100}%"></i></div><b>${yen(c[1])}</b>`).join('')}</div></section><section><div class="head"><h2>최근 7일</h2></div><div class="week">${wk.map(w => `<div><small>${w[1] ? conv(w[1]) >= 1e4 ? (conv(w[1]) / 1e4).toFixed(1) + '만' : conv(w[1]).toLocaleString() : ''}</small><span style="height:${w[1] / mx * 100}%"></span><small>${w[0]}</small></div>`).join('')}</div></section></div><div class="head"><h2>가장 비싼 소장품</h2></div><ul class="rows">${row(top, '', buyOf(top.id))}</ul>`;
    }
    if (t === 'settings') return h + `<section class="panel"><h2>번역</h2><p class="sub">자주 쓰는 중고거래 문구는 사이트 안에서 바로 바뀝니다. 나머지 문장은 PC 크롬·엣지의 내장 번역기, 연결한 백엔드, 온라인 번역 순서로 번역하고 결과는 저장해 다시 씁니다.</p>
        <button class="btn" data-act="model">브라우저 번역기 준비하기</button><label class="check"><input type="checkbox" data-set="online"${S.set.online ? ' checked' : ''}>온라인 번역(MyMemory) 사용. 번역할 문장이 외부 서비스로 전송됩니다.</label><label class="check"><input type="checkbox" data-set="jp"${S.set.jp ? ' checked' : ''}>항상 일본어 원문으로 보기</label><p>저장된 번역 ${TR.count()}개 <button class="link" data-act="trclear">번역 비우기</button></p></section>
      <form class="panel" data-api><h2>실시간 중고 상품</h2><p class="sub">worker 폴더의 백엔드를 배포한 뒤 주소를 넣으면 라쿠텐의 중고 상품을 검색할 수 있습니다.</p><div class="field" style="width:100%"><label for="api">백엔드 주소</label><input id="api" name="api" type="url" placeholder="https://moajang-api.내계정.workers.dev" value="${esc(CONFIG.apiBase || S.set.api)}"${CONFIG.apiBase ? ' disabled' : ''}></div><button class="btn main">주소 저장하고 확인하기</button></form>
      <form class="panel" data-rate><h2>가격 표시</h2><p class="sub">1엔을 ${rate().toFixed(2)}원으로 계산합니다. ${S.set.rateAt ? '환율은 하루에 한 번 새로 받습니다.' : '최신 환율을 받지 못해 기본값을 쓰고 있습니다.'} 배송비와 관세는 들어 있지 않습니다.</p><label class="check"><input type="checkbox" data-cur${krw() ? ' checked' : ''}>원화로 보기</label></form>
      <section class="panel"><h2>내 기록 옮기기</h2><p class="sub">기록은 이 브라우저에만 저장됩니다. 다른 기기로 옮기거나 브라우저를 비우기 전에 파일로 저장하세요.</p><p style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" data-act="export">기록 파일 저장</button><label class="btn">기록 파일 불러오기<input type="file" accept="application/json,.json" data-import hidden></label></p></section>
      <section class="panel"><h2>처음부터 다시</h2><p class="sub">구매 내역, 찜, 장바구니, 담아온 상품을 모두 지웁니다. 되돌릴 수 없습니다.</p><button class="btn warn" data-act="reset">기록 모두 지우기</button></section>`;
    return h + (it.length ? `<div class="sum"><p>소장품 ${it.length}개, 총 가상 지출<strong>${yen(total(it))}</strong></p><p>실제로 쓴 돈<strong>${yen(0)}</strong></p></div><ul class="rows">${S.buys.map(b => row(b.item, `<button class="btn sm" data-act="unbuy" data-id="${esc(b.item.id)}">구매 취소</button>`, b)).join('')}</ul>` : none('아직 구매한 상품이 없습니다. 마음껏 사도 결제되지 않아요.', '#/search', '상품 둘러보기'));
  };

  /* 실제 상품 담아오기: 사용자가 직접 복사한 내용만 씁니다 */
  let photo = '';
  V.add = ({ q }) => {
    const x = S.custom.find(y => y.id === q.get('id')); photo = x?.img || '';
    return `<h1>${x ? '상품 정보 고치기' : '메루카리 상품 담아오기'}</h1><p class="sub" style="margin:6px 0 20px;max-width:44em">메루카리 상품 페이지의 주소와 글을 복사해 붙여넣으면 한국어로 번역해서 진열합니다. 사이트가 메루카리에 자동으로 접속하지는 않습니다.</p>
    <form class="add" data-add data-id="${esc(x?.id || '')}">
      <div class="field"><label for="a-url">상품 주소</label><input id="a-url" name="url" type="url" required placeholder="https://jp.mercari.com/item/m…" value="${esc(x?.url)}"></div>
      ${x ? '' : '<div class="field"><label for="a-paste">상품 페이지에서 복사한 글</label><textarea id="a-paste" rows="4" placeholder="상품명, 가격, 설명을 한꺼번에 붙여넣으면 아래 칸이 자동으로 채워집니다"></textarea></div>'}
      <div class="field"><label for="a-title">일본어 상품명</label><input id="a-title" name="titleJp" required maxlength="200" value="${esc(x?.titleJp)}"></div>
      <div class="field"><label for="a-ko">한국어 상품명</label><input id="a-ko" name="titleKo" maxlength="200" placeholder="비워 두면 자동으로 번역합니다" value="${esc(x?.titleKo)}"></div>
      <div class="two"><div class="field"><label for="a-price">가격(엔)</label><input id="a-price" name="price" type="number" min="0" max="99999999" required value="${esc(x?.price)}"></div><div class="field"><label for="a-cond">상품 상태</label><select id="a-cond" name="cond">${DATA.COND.map((c, i) => `<option value="${i}"${(x ? x.cond : 2) === i ? ' selected' : ''}>${c[1]}</option>`).join('')}</select></div>
      <div class="field"><label for="a-cat">카테고리</label><select id="a-cat" name="cat"><option value="">상품명으로 자동 선택</option>${[...DATA.CATS, ['etc', '기타']].map(c => `<option value="${c[0]}"${x?.cat === c[0] ? ' selected' : ''}>${c[1]}</option>`).join('')}</select></div><div class="field"><label for="a-seller">판매자</label><input id="a-seller" name="seller" maxlength="80" value="${esc(x?.seller)}"></div></div>
      <div class="field"><label for="a-desc">일본어 설명</label><textarea id="a-desc" name="descJp" rows="6" maxlength="4000">${esc(x?.descJp)}</textarea></div>
      <div class="field"><span>상품 사진</span><div class="drop" id="drop"></div></div>
      <p class="err" id="adderr" role="alert"></p><button class="btn main">${x ? '고친 내용 저장하기' : '번역해서 진열하기'}</button></form>`;
  };
  const dropDraw = () => { const d = $('#drop'); if (d) d.innerHTML = `${photo ? `<img src="${esc(photo)}" alt="고른 상품 사진">` : '<p>사진을 복사한 뒤 이 화면에서 붙여넣거나 파일을 고르세요. 이 브라우저에만 저장됩니다.</p>'}<label class="btn sm">사진 고르기<input type="file" accept="image/*" data-photo hidden></label>`; };
  async function usePhoto(f) {
    try { const im = await createImageBitmap(f), k = Math.min(1, 560 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, im.width * k); c.height = Math.max(1, im.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); photo = c.toDataURL('image/jpeg', .74); dropDraw(); } catch (e) { toast('이 파일은 사진으로 열 수 없습니다. JPG나 PNG를 골라 주세요.'); }
  }
  function parse(text) {
    const L = text.split('\n').map(s => s.trim()).filter(Boolean), o = {}, set = (id, v) => { if (v !== undefined && v !== '') $(id).value = v; };
    const u = /https:\/\/jp\.mercari\.com\/\S+/.exec(text); if (u) o.url = u[0];
    // "¥"과 숫자가 다른 줄에 나뉘어 복사되는 경우도 처리
    let pi = L.findIndex(s => /^[¥¥]\s*[\d,]+/.test(s)), pv = pi >= 0 ? L[pi] : '';
    if (pi < 0) { pi = L.findIndex((s, i) => /^[¥¥]$/.test(s) && /^[\d,]+$/.test(L[i + 1] || '')); if (pi >= 0) pv = L[pi + 1]; }
    if (pi >= 0) o.price = (/[\d,]+/.exec(pv) || [''])[0].replace(/,/g, '');
    const skip = /^(https?:|¥|¥|いいね|コメント|シェア|ホーム|メルカリ$|[\d,\s]+$)/, before = (pi > 0 ? L.slice(0, pi) : L).filter(s => !skip.test(s) && /[\u3040-\u9fffA-Za-z]/.test(s)); o.title = before[before.length - 1];
    const di = L.findIndex(s => /^商品の説明$/.test(s)); if (di >= 0) { let e = L.findIndex((s, i) => i > di && /^(商品の情報|出品者|コメント)/.test(s)); o.desc = L.slice(di + 1, e < 0 ? undefined : e).filter(s => !/^\d+\s*(秒|分|時間|日|か月|ヶ月|年)以?上?前$/.test(s)).join('\n'); }
    const ci = DATA.COND.findIndex(c => L.some(s => s === c[0] || s === '商品の状態' + c[0])), si = L.findIndex(s => s === '出品者');
    set('#a-url', o.url); set('#a-price', o.price); set('#a-title', o.title); set('#a-desc', o.desc); if (ci >= 0) $('#a-cond').value = ci; if (si >= 0) set('#a-seller', L[si + 1]);
    const got = ['title', 'price', 'desc'].filter(k => o[k]).length; toast(got ? '붙여넣은 글로 칸을 채웠습니다. 맞는지 확인해 주세요.' : '상품명과 가격을 찾지 못했습니다. 아래 칸에 직접 적어 주세요.');
  }
  async function submitAdd(f) {
    const d = Object.fromEntries(new FormData(f)), err = $('#adderr'); err.textContent = ''; let u; try { u = new URL(d.url.trim()); } catch (e) {}
    if (!u || u.protocol !== 'https:' || u.hostname !== 'jp.mercari.com' || !/^\/(?:[a-z]{2}(?:-[A-Z]{2})?\/)?(item\/m\d+|shops\/product\/\w+)\/?$/.test(u.pathname)) { err.textContent = '메루카리 상품 주소를 넣어 주세요. https://jp.mercari.com/item/m으로 시작합니다.'; $('#a-url').focus(); return; }
    const code = /(m\d+|\w+)\/?$/.exec(u.pathname)[1], id = 'm:' + code, old = S.custom.find(y => y.id === (f.dataset.id || id));
    if (!f.dataset.id && old) { err.textContent = '이미 담아온 상품입니다.'; toast('이미 담아온 상품입니다.', ['상품 보기', () => location.hash = '#/item/' + encodeURIComponent(id)]); return; }
    const btn = f.querySelector('button.main'), label = btn.textContent; btn.disabled = true; btn.textContent = '번역하는 중';
    const x = { id: old?.id || id, src: 'mine', url: u.origin + u.pathname, titleJp: d.titleJp.trim(), titleKo: d.titleKo.trim(), price: Math.round(+d.price), cond: +d.cond, cat: d.cat || guess(d.titleJp), type: typeOf(d.titleJp), seller: d.seller.trim(), descJp: d.descJp.trim(), descKo: '', ship: old?.ship || '', img: photo, market: old?.market || 'on', at: old?.at || Date.now() };
    const [t, s] = await Promise.all([x.titleKo || TR.ko(x.titleJp), x.descJp && x.descJp === old?.descJp && old.descKo ? old.descKo : TR.ko(x.descJp)]); x.titleKo = t || ''; x.descKo = s || '';
    btn.disabled = false; btn.textContent = label;
    const backup = JSON.stringify(S); S.custom = [x, ...S.custom.filter(y => y.id !== x.id)]; sync(x);
    if (!save()) { S = shape(JSON.parse(backup)); err.textContent = '저장 공간이 부족합니다. 사진을 빼거나 담아온 상품을 정리한 뒤 다시 시도하세요.'; return; }
    location.hash = '#/item/' + encodeURIComponent(x.id); toast(t ? '상품을 진열했습니다.' : '상품을 진열했습니다. 번역은 상품 화면에서 다시 시도할 수 있습니다.');
  }
  function sync(x) { if (S.likes[x.id]) S.likes[x.id] = x; if (S.cart[x.id]) S.cart[x.id] = x; const b = buyOf(x.id); if (b) b.item = x; }

  /* 동작 */
  let tt; function toast(m, act) { const t = $('#toast'); clearTimeout(tt); t.innerHTML = `<span>${esc(m)}</span>`; if (act) { const b = document.createElement('button'); b.textContent = act[0]; b.onclick = () => { t.classList.remove('on'); act[1](); }; t.append(b); } t.classList.add('on'); tt = setTimeout(() => t.classList.remove('on'), act ? 6000 : 3500); }
  function buy(x) { if (buyOf(x.id)) return false; S.buys.unshift({ item: x, at: Date.now() }); delete S.cart[x.id]; return true; }
  function unbuy(id) { S.buys = S.buys.filter(b => b.item.id !== id); save(); draw(true); }
  const dl = (name, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  const A = {
    buy(e, id) { const x = find(id), was = TITLES.filter(t => t[2](stat())).length; if (!x || !buy(x)) return; hitId = id; const ok = save(), now = TITLES.filter(t => t[2](stat())); draw(true); hitId = ''; if (ok) toast(now.length > was ? `구매했습니다. 새 칭호를 얻었어요: ${now.at(-1)[0]}` : '구매했습니다. 결제된 돈은 없어요.', ['구매 취소', () => unbuy(id)]); },
    unbuy(e, id) { const b = buyOf(id); if (!b) return; unbuy(id); toast('구매를 취소했습니다. 다시 살 수 있어요.', ['되돌리기', () => { if (!buyOf(id)) { S.buys.push(b); S.buys.sort((a, c) => c.at - a.at); save(); draw(true); } }]); },
    buyall() { const a = Object.values(S.cart), before = { ...S.cart }, done = a.filter(buy); const ok = save(); location.hash = '#/my'; if (ok) toast(`${done.length}개를 구매했습니다.`, ['모두 취소', () => { S.buys = S.buys.filter(b => !done.some(x => x.id === b.item.id)); S.cart = before; save(); draw(true); }]); },
    like(e, id) { const x = find(id); if (!x) return; S.likes[id] ? delete S.likes[id] : S.likes[id] = x; save(); draw(true); },
    cart(e, id) { const x = find(id); if (!x) return; const has = S.cart[id]; has ? delete S.cart[id] : S.cart[id] = x; const ok = save(); draw(true); if (ok) toast(has ? '장바구니에서 뺐습니다.' : '장바구니에 담았습니다.', has ? null : ['장바구니 보기', () => location.hash = '#/cart']); },
    view(e) { view = +e.dataset.v; draw(true); }, jp() { S.set.jp = !S.set.jp; save(); draw(true); }, more() { shown += 48; draw(true); },
    livemore() { rs.page++; rs.state = 'load'; const { q } = route(); draw(true); live(q.get('q') || CATJP[q.get('cat')] || 'フィギュア', Object.fromEntries(q)); },
    cur() { S.set.cur = krw() ? 'jpy' : 'krw'; save(); draw(true); }, fil() { filOpen = !filOpen; draw(true); }, clear() { const { q } = route(); go(link({ q: q.get('q'), src: q.get('src'), sort: q.get('sort') })); },
    async out(e) { const w = open('about:blank', '_blank'); if (w) w.opener = null; const u = jpSearch(await TR.ja(e.dataset.q), Object.fromEntries(route().q)); w ? w.location.href = u : location.href = u; },
    async tr(e, id) { const x = find(id); e.textContent = '번역하는 중'; const [t, d] = await Promise.all([x.titleKo || TR.ko(x.titleJp), TR.ko(x.descJp)]); if (t) x.titleKo = t; if (d) x.descKo = d; sync(x); save(); draw(true); if (!t || (x.descJp && !d)) toast('번역하지 못한 문장이 있습니다. 설정에서 번역 방법을 확인해 주세요.'); },
    del(e, id) { const x = S.custom.find(y => y.id === id); S.custom = S.custom.filter(y => y.id !== id); save(); location.hash = '#/'; toast('담아온 상품을 지웠습니다.', ['되돌리기', () => { S.custom.unshift(x); save(); draw(true); }]); },
    async model(e) { e.disabled = true; e.textContent = '준비하는 중'; const r = await TR.prepare(); toast(r === 'ok' ? '브라우저 번역기를 쓸 수 있습니다.' : '이 브라우저에는 내장 번역기가 없습니다. PC 크롬이나 엣지에서 쓸 수 있어요.'); draw(true); },
    trclear() { TR.clear(); draw(true); toast('저장된 번역을 비웠습니다.'); },
    export() { dl(`moajang-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(S)); },
    reset() { if (confirm('구매 내역, 찜, 장바구니, 담아온 상품을 모두 지울까요? 되돌릴 수 없습니다.')) { S = { ...fresh(), set: S.set }; save(); draw(); toast('기록을 모두 지웠습니다.'); } }
  };
  function go(h) { if (h === location.hash) return draw(true); keepNext = true; location.hash = h; }
  function applyF(f) { const d = new FormData(f), o = Object.fromEntries(route().q); ['cat', 'ser', 'min', 'max', 'sale', 'free', 'no'].forEach(k => o[k] = (d.get(k) || '').trim()); if (f.querySelector('[name=cond]')) o.cond = d.getAll('cond').join(','); o.cu = o.min || o.max ? krw() ? 'krw' : 'jpy' : ''; go(link(o)); }
  document.addEventListener('toggle', e => { const k = e.target.dataset?.sec; if (k) e.target.open ? opened.add(k) : opened.delete(k); }, true);
  document.addEventListener('click', e => { const b = e.target.closest('button[data-act]'); if (b && A[b.dataset.act]) { e.preventDefault(); A[b.dataset.act](b, b.dataset.id); } });
  document.addEventListener('submit', async e => {
    const f = e.target; e.preventDefault();
    if (f.matches('[data-f]')) applyF(f);
    else if (f.matches('.find')) { const { path, q } = route(), v = f.q.value.trim(); f.q.blur(); location.hash = link({ q: v, src: path === '/search' ? q.get('src') : '' }); }
    else if (f.matches('[data-add]')) submitAdd(f);
    else if (f.matches('[data-api]')) { const v = f.api.value.trim(); if (v && !safeUrl(v)) return toast('https://로 시작하는 주소를 넣어 주세요.'); S.set.api = v; save(); rs.key = ''; if (!apiBase()) return draw(true), toast('백엔드 연결을 해제했습니다.'); try { const r = await fetch(apiBase() + '/health', { signal: AbortSignal.timeout(8000) }), j = await r.json(); toast(j.ok ? '백엔드에 연결했습니다. 찾기 화면의 실시간 중고 상품에서 검색해 보세요.' : '백엔드에 라쿠텐 앱 ID나 액세스 키가 등록되지 않았습니다.'); } catch (x) { toast('주소를 저장했지만 응답이 없습니다. 배포 상태와 허용 주소를 확인해 주세요.'); } chrome(); }
  });
  document.addEventListener('change', async e => {
    const t = e.target, f = t.closest('[data-f]');
    if (t.matches('[data-sort]')) go(link({ ...Object.fromEntries(route().q), sort: t.value }));
    else if (f) { if (!/^(min|max|no)$/.test(t.name)) applyF(f); }
    else if (t.matches('[data-set]')) { S.set[t.dataset.set] = t.checked; save(); }
    else if (t.matches('[data-cur]')) A.cur();
    else if (t.matches('[data-photo]') && t.files[0]) usePhoto(t.files[0]);
    else if (t.dataset.act === 'market') { const x = find(t.dataset.id); x.market = t.value; sync(x); save(); draw(true); }
    else if (t.matches('[data-import]') && t.files[0]) { try { const j = JSON.parse(await t.files[0].text()); if (!Array.isArray(j.buys)) throw 0; if (!confirm(`소장품 ${j.buys.length}개가 든 기록으로 바꿀까요? 지금 기록은 사라집니다.`)) return; S = shape(j); if (save()) toast('기록을 불러왔습니다.'); draw(); } catch (x) { toast('모아장 기록 파일이 아닙니다. 저장했던 JSON 파일을 골라 주세요.'); } }
  });
  document.addEventListener('paste', e => {
    if (!$('[data-add]')) { const t = e.clipboardData?.getData('text') || ''; if (/https:\/\/jp\.mercari\.com\/\S*(item\/m\d+|shops\/product\/)/.test(t) || (/[¥¥]/.test(t) && /商品の(説明|状態)/.test(t))) { e.preventDefault(); location.hash = '#/add'; setTimeout(() => { const p = $('#a-paste'); if (p) { p.value = t; parse(t); } }, 60); } return; }
    const f = [...(e.clipboardData?.files || [])].find(x => x.type.startsWith('image/'));
    if (f) { e.preventDefault(); usePhoto(f); } else if (e.target.id === 'a-paste') setTimeout(() => parse($('#a-paste').value));
  });

  let last = '';
  function draw(keep) {
    const r = route(), k = r.path.split('/')[1] || 'home', y = scrollY, act = document.activeElement?.dataset || {}, fa = act.act, fid = act.id;
    if (!keep) { view = 0; shown = 48; }
    $('#view').innerHTML = (V[k] || (() => none('없는 화면입니다.', '#/', '홈으로 가기')))(r); chrome(); if (k === 'add') dropDraw();
    document.body.classList.toggle('has-buy', k === 'item');
    document.title = `${$('#view h1')?.textContent || CONFIG.siteName} | ${CONFIG.siteName}`;
    if (keep) { scrollTo(0, y); if (fa) [...document.querySelectorAll('[data-act]')].find(n => n.dataset.act === fa && n.dataset.id === fid)?.focus({ preventScroll: true }); }
    else if (last !== '' && last !== location.hash) { scrollTo(0, pos[location.hash] && back ? pos[location.hash] : 0); if (k !== 'search') $('#view').focus({ preventScroll: true }); }
    last = location.hash; back = false;
  }
  const pos = {}; let back = false; addEventListener('popstate', () => back = true); if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  let st; addEventListener('scroll', () => { clearTimeout(st); const h = location.hash, v = scrollY; st = setTimeout(() => { if (h === location.hash) pos[h] = v; }, 80); }, { passive: true });
  addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) { pos[location.hash] = scrollY; back = false; navClick = true; } }, true); let navClick = false;
  addEventListener('hashchange', () => { if (navClick) { back = false; navClick = false; } const k = keepNext; keepNext = false; if (k) { shown = 48; last = location.hash; } draw(k); });
  addEventListener('storage', e => { if (e.key === KEY && e.newValue) { try { S = shape(JSON.parse(e.newValue)); if (route().path !== '/add') draw(true); } catch (x) {} } });
  setInterval(() => { const n = samples.length; samples = DATA.list(); if (samples.length !== n && route().path === '/') draw(true); }, 6e4);
  draw();
  if (Date.now() - (S.set.rateAt || 0) > 864e5) fetch('https://api.frankfurter.dev/v2/rate/jpy/krw', { signal: AbortSignal.timeout(8000) }).then(r => r.json()).then(j => { const v = +j.rate; if (v > 3 && v < 30) { S.set.rate = v; S.set.rateAt = Date.now(); save(); if (route().path !== '/add') draw(true); } }).catch(() => {});
})();
