/* 샘플 상품. 캐릭터·작품·판매자는 모두 지어낸 것이며, 날짜마다 같은 규칙으로 새 상품이 들어옵니다. */
(function () {
  const CATS = [
    ['figure', '피규어'], ['plush', '인형'], ['goods', '애니 굿즈'], ['fashion', '의류'], ['bag', '가방·파우치'],
    ['toy', '게임·완구'], ['media', '책·음반'], ['stationery', '문구'], ['home', '홈·인테리어'], ['device', '카메라·오디오']
  ];
  const SERIES = {
    moka:   ['宇宙ねこモカ', '우주고양이 모카'], kinoko: ['きのこ騎士団', '버섯기사단'], obake: ['おばけランドリー', '유령 세탁소'],
    fukuro: ['ふくろう星便局', '부엉이 별편국'], robo: ['ロボ温泉', '로봇 온천'], ryu: ['子竜のパン工房', '아기용 빵공방']
  };
  // 종류: [분류, 일본어, 한국어, 최저가, 최고가, 캐릭터 상품 여부]
  const TYPES = {
    figure: ['figure', 'フィギュア', '피규어', 1800, 9800, 1], capsulefig: ['figure', 'カプセルフィギュア', '캡슐 피규어', 300, 900, 1], boxfig: ['figure', '箱付きフィギュア 限定版', '한정판 박스 피규어', 6800, 32000, 1],
    plush: ['plush', 'ぬいぐるみ', '봉제 인형', 1200, 5400, 1], keyplush: ['plush', 'ぬいぐるみキーホルダー', '인형 키링', 600, 1900, 1], cushion: ['plush', 'クッション', '쿠션', 1500, 3800, 1],
    badge: ['goods', '缶バッジ', '캔배지', 300, 1200, 1], acrylic: ['goods', 'アクリルスタンド', '아크릴 스탠드', 700, 2600, 1], clearfile: ['goods', 'クリアファイル', '클리어 파일', 300, 700, 1], keychain: ['goods', 'アクリルキーホルダー', '아크릴 키링', 400, 1500, 1], stickers: ['goods', 'ステッカーセット', '스티커 세트', 300, 900, 1],
    tshirt: ['fashion', 'Tシャツ', '티셔츠', 900, 3600, 1], hoodie: ['fashion', 'パーカー', '후드티', 2400, 7800, 1], cap: ['fashion', 'キャップ', '모자', 1200, 3900, 1], socks: ['fashion', '靴下 2足セット', '양말 2켤레 세트', 400, 1100, 0],
    tote: ['bag', 'トートバッグ', '토트백', 900, 3200, 1], backpack: ['bag', 'リュック', '백팩', 2800, 8900, 0], pouch: ['bag', 'ポーチ', '파우치', 600, 1900, 1],
    handheld: ['toy', '携帯ゲーム機', '휴대용 게임기', 3800, 14800, 1], puzzle: ['toy', 'ジグソーパズル 300ピース', '직소 퍼즐 300피스', 700, 2100, 1], cards: ['toy', 'トレーディングカード', '트레이딩 카드', 300, 6800, 1], gacha: ['toy', 'ミニカプセルマシン', '미니 캡슐 뽑기 기계', 1800, 4200, 0],
    artbook: ['media', '設定資料集', '설정 자료집', 1500, 6200, 1], cassette: ['media', 'カセットテープ', '카세트테이프', 400, 1600, 0], vinyl: ['media', 'サントラ レコード', '사운드트랙 LP', 1900, 6900, 1],
    notebook: ['stationery', 'リングノート', '스프링 노트', 300, 800, 1], pens: ['stationery', '色鉛筆 4本セット', '색연필 4색 세트', 300, 900, 0], stamp: ['stationery', '木製スタンプ', '나무 스탬프', 400, 1300, 1],
    mug: ['home', 'マグカップ', '머그컵', 600, 2200, 1], lamp: ['home', 'テーブルランプ', '테이블 램프', 1900, 6400, 0], clock: ['home', '目覚まし時計', '알람 시계', 1300, 4300, 1],
    camera: ['device', 'フィルムカメラ', '필름 카메라', 3900, 19800, 0], headphone: ['device', 'ヘッドホン', '헤드폰', 1800, 9900, 0], radio: ['device', 'レトロラジオ', '레트로 라디오', 1500, 7200, 0]
  };
  const COND = [
    ['新品、未使用', '새 상품, 미사용'], ['未使用に近い', '사용감 거의 없음'], ['目立った傷や汚れなし', '눈에 띄는 흠집 없음'],
    ['やや傷や汚れあり', '약간의 흠집·오염 있음'], ['傷や汚れあり', '흠집·오염 있음'], ['全体的に状態が悪い', '전반적으로 상태가 나쁨']
  ];
  /* 중고거래 상용구 사전: 번역 API 없이 바로 바뀝니다 */
  const GLOSS = [
    ['即購入可能', '즉시 구매 가능'], ['即購入OKです', '바로 구매하셔도 됩니다'], ['即購入大歓迎です', '바로 구매 대환영입니다'], ['バラ売り不可', '낱개 판매 불가'], ['送料込み', '배송비 포함'], ['送料込み(出品者負担)', '배송비 포함(판매자 부담)'], ['着払い(購入者負担)', '착불(구매자 부담)'],
    ['匿名配送です', '익명 배송입니다'], ['1〜2日で発送', '1~2일 안에 발송'], ['2〜3日で発送', '2~3일 안에 발송'], ['4〜7日で発送', '4~7일 안에 발송'], ['値下げ不可', '가격 인하 불가'], ['値下げ交渉歓迎です', '가격 제안 환영합니다'],
    ['自宅保管品です', '집에서 보관한 상품입니다'], ['素人保管のため、神経質な方はご遠慮ください', '개인이 보관한 물건이라 예민하신 분은 구매를 삼가 주세요'], ['新品未開封です', '미개봉 새 상품입니다'], ['飾っていただけなので美品です', '장식만 해 두어 상태가 좋습니다'], ['数回使用しました', '몇 번 사용했습니다'],
    ['写真の付属品がすべてです', '사진에 보이는 구성품이 전부입니다'], ['箱に少しへこみがあります', '상자에 살짝 눌린 자국이 있습니다'], ['小さな擦れがあります。写真をご確認ください', '작은 쓸림이 있습니다. 사진을 확인해 주세요'], ['ペットなし、喫煙者なしの家です', '반려동물과 흡연자가 없는 집입니다'],
    ['プチプチで包んで発送します', '뽁뽁이로 싸서 보내 드립니다'], ['断捨離中のため出品しました', '물건을 정리하는 중이라 내놓았습니다'], ['同じものを2つ買ってしまったので出品します', '같은 걸 두 개 사 버려서 내놓습니다'], ['引っ越しのため手放します', '이사하게 되어 떠나보냅니다'], ['大切にしてくださる方にお譲りします', '아껴 주실 분께 양도합니다'], ['まとめ買いも歓迎です', '묶음 구매도 환영합니다'],
    ['動作確認済みです', '작동 확인을 마쳤습니다'], ['送料無料', '배송비 무료'], ['送料別', '배송비 별도'], ['売り切れ', '품절'], ['販売中', '판매 중'], ['美品', '상태 좋음'], ['限定', '한정'], ['未開封', '미개봉'], ['新品', '새 상품'], ['中古', '중고'], ['訳あり', '하자 있음'], ['匿名配送', '익명 배송'], ['お値下げ不可', '가격 인하 불가'], ['専用', '전용 상품']
  ].concat(COND);
  const SELLERS = [['こむぎ商店', '고무기 상점'], ['週末の押し入れ', '주말의 벽장'], ['まるまる堂', '마루마루당'], ['あおい部屋', '파란 방'], ['ねむい雑貨店', '졸린 잡화점'], ['さんかく倉庫', '세모 창고'], ['ゆず箱', '유자 상자'], ['となりの古道具', '옆집 고물상']];
  const LEAD = [['【美品】', ''], ['', ''], ['', ''], ['【未開封】', '[미개봉] '], ['【送料込み】', '[배송비 포함] '], ['', '']];

  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const DAY = 864e5, typeKeys = Object.keys(TYPES), palKeys = Object.keys(ART.PAL), serKeys = Object.keys(SERIES);
  const G = jp => GLOSS.find(g => g[0] === jp);

  function make(dayNo, n) {
    const r = rng(dayNo * 9973 + n * 131 + 7), pick = a => a[Math.floor(r() * a.length)];
    // 종류는 섞은 순서로 돌려서 매일 고르게 나오게 합니다
    const type = typeKeys[((dayNo * CONFIG.samplePerDay + n) * 13) % typeKeys.length], t = TYPES[type];
    const chara = pick(serKeys), pal = pick(palKeys), s = SERIES[chara], c = ART.PAL[pal];
    let cond = pick([0, 0, 1, 1, 2, 2, 2, 3, 3, 4]); const sealed = cond === 0;
    let lead = pick(LEAD); if (lead[0] === '【未開封】' && !sealed) lead = ['', '']; if (lead[0] === '【美品】') lead = cond < 3 ? ['【美品】', '[상태 좋음] '] : ['', ''];
    const jp = `${lead[0]}${t[5] ? s[0] + ' ' : 'レトロ雑貨 '}${t[1]} ${c.jp}`, ko = `${lead[1]}${t[5] ? s[1] + ' ' : '레트로 '}${t[2]} ${c.ko}`;
    const wear = 1 - cond * .13, price = Math.max(300, Math.round((t[3] + (t[4] - t[3]) * Math.pow(r(), 1.7)) * wear / 100) * 100 - (r() < .35 ? 20 : 0));
    const body = [sealed ? '新品未開封です' : cond < 3 ? '飾っていただけなので美品です' : '小さな擦れがあります。写真をご確認ください'];
    if (['camera', 'headphone', 'radio', 'handheld', 'clock', 'lamp'].includes(type) && !sealed) body.push('動作確認済みです');
    if (!sealed && ['fashion', 'bag', 'home'].includes(t[0]) && cond >= 2) body[0] = '数回使用しました';
    body.push(pick(['断捨離中のため出品しました', '同じものを2つ買ってしまったので出品します', '引っ越しのため手放します', '大切にしてくださる方にお譲りします']));
    body.push(pick(['写真の付属品がすべてです', 'ペットなし、喫煙者なしの家です', '自宅保管品です', '箱に少しへこみがあります']));
    body.push('プチプチで包んで発送します', pick(['即購入OKです', '即購入大歓迎です', '値下げ交渉歓迎です', 'まとめ買いも歓迎です']));
    const sel = Math.floor(r() * SELLERS.length), free = r() < .85;
    const at = new Date(dayNo * DAY + new Date().getTimezoneOffset() * 6e4).getTime() + (n * 24 / CONFIG.samplePerDay + r() * .9) * 36e5;
    return {
      id: `s${dayNo}-${n}`, src: 'sample', cat: t[0], type, series: t[5] ? chara : '', art: { type, chara, pal, bg: Math.floor(r() * 6) },
      titleJp: jp, titleKo: ko, price, cond, descJp: `${jp}です。\n${body.join('\n')}`, descKo: `${ko}입니다.\n${body.map(b => G(b)[1]).join('\n')}`,
      seller: SELLERS[sel][0], sellerKo: SELLERS[sel][1], ship: free ? '送料込み(出品者負担)' : '着払い(購入者負担)', send: pick(['1〜2日で発送', '2〜3日で発送', '4〜7日で発送']),
      market: r() < .05 ? 'sold' : 'on', at, search: t[1]
    };
  }
  const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / DAY);
  function list() { const out = [], d = today(); for (let i = 0; i < CONFIG.sampleDays; i++) for (let n = 0; n < CONFIG.samplePerDay; n++) { const x = make(d - i, n); if (x.at <= Date.now()) out.push(x); } return out; }
  function byId(id) { const m = /^s(\d+)-(\d+)$/.exec(id); return m && +m[1] <= today() + 1 && +m[2] < CONFIG.samplePerDay ? make(+m[1], +m[2]) : null; }
  window.DATA = { CATS, SERIES, TYPES, COND, GLOSS, list, byId };
})();
