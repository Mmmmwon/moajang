# 모아장

실제 결제가 없는 개인용 가상 중고 쇼핑 게임입니다. 메루카리(Mercari)와 관계없는 비공식 프로젝트이며, 샘플 상품의 캐릭터·작품·판매자는 모두 지어낸 것입니다.

## GitHub Pages에 올리기

1. GitHub에서 새 저장소를 만듭니다. 무료 계정은 Public이어야 Pages를 쓸 수 있습니다.
2. **Add file > Upload files**에 이 폴더 **안의** 파일과 폴더를 모두 끌어다 놓고 커밋합니다. `index.html`이 저장소 맨 위에 있어야 합니다.
3. **Settings > Pages**에서 Source를 `Deploy from a branch`, Branch를 `main`과 `/ (root)`로 고르고 저장합니다.
4. 잠시 뒤 `https://mmmmwon.github.io/저장소이름/`에서 열립니다.

빌드 과정은 없습니다. 사이트 이름과 하루 입고 수는 `js/config.js`에서 바꿉니다.

## 실제 상품을 보는 방법

| 방법 | 준비 | 범위 |
|---|---|---|
| 실시간 중고 상품 | 아래 백엔드 | 라쿠텐 이치바의 중고 상품(공식 API). 한국어로 검색하면 번역된 결과가 바로 나옵니다 |
| 담아온 메루카리 상품 | 없음 | 내가 고른 메루카리 상품. 상품 페이지의 주소와 글을 복사해 사이트 아무 화면에나 붙여넣습니다 |

메루카리 전체 상품을 실시간으로 받는 API는 메루카리와 제휴한 구매대행 업체에만 제공됩니다. 제휴를 맺어 API를 받게 되면 `worker/worker.js`의 `search` 함수만 바꾸면 됩니다. 이 함수가 돌려주는 형식(`items`의 `id, title, desc, price, img, url, inStock, seller, ship`)을 지키면 사이트는 고칠 필요가 없습니다.

## 실시간 중고 상품 연결하기

라쿠텐 계정과 Cloudflare 계정이 필요합니다. 터미널 없이 할 수 있습니다.

1. https://webservice.rakuten.co.jp/ 에서 앱을 등록하고 Application ID와 Access Key를 받습니다. 허용 웹사이트에는 내 Pages 주소의 도메인을 넣습니다. 이용 약관과 크레딧 표시 규칙도 확인하세요. 표시는 사이트 맨 아래에 들어 있습니다.
2. Cloudflare 대시보드의 **Workers & Pages**에서 새 Worker를 만들고, 코드 편집 화면의 내용을 모두 지운 뒤 `worker/worker.js` 내용을 붙여넣어 배포합니다.
3. 그 Worker의 **Settings > Variables and Secrets**에 아래 값을 넣습니다.
   - `ALLOW_ORIGIN` (Text): `https://mmmmwon.github.io` 처럼 경로 없이
   - `RAKUTEN_APPID` (Secret): 1번에서 받은 Application ID
   - `RAKUTEN_KEY` (Secret): 1번에서 받은 Access Key
   - `DEEPL_KEY` (Secret, 선택): DeepL API 키. 휴대폰에서도 번역 품질이 좋아집니다
4. `https://….workers.dev` 주소를 사이트의 **내 진열장 > 설정**에 넣습니다. 모든 기기에서 쓰려면 `js/config.js`의 `apiBase`에 적습니다.

앱 ID와 DeepL 키는 GitHub에 올리지 마세요. 터미널이 익숙하면 `worker` 폴더에서 `npx wrangler deploy`를 써도 됩니다.

## 가격 표시

원화는 Frankfurter 환율로 하루에 한 번 계산하고, 받지 못하면 `js/config.js`의 `krwPerYen`을 씁니다. 배송비, 수수료, 관세는 들어 있지 않습니다.

## 번역 순서

1. 저장된 번역
2. 중고거래 상용구 사전 (`js/data.js`의 `GLOSS`에 추가할 수 있습니다)
3. PC 크롬·엣지 내장 번역기 (설정에서 한 번 준비)
4. 백엔드의 DeepL (키를 넣은 경우)
5. MyMemory 온라인 번역 (설정에서 끌 수 있으며, 번역할 문장이 외부로 전송됩니다)

## 기록 저장

구매 내역, 찜, 장바구니, 담아온 상품은 브라우저의 LocalStorage에만 저장됩니다. 다른 기기로 옮길 때는 설정의 **기록 파일 저장 / 불러오기**를 쓰세요. 담아온 상품 사진은 이 기록 파일에도 들어가므로 저장소에 올리지 마세요.

## 파일 구조

- `js/config.js` 설정, `js/data.js` 샘플 상품과 상용구, `js/art.js` 상품 그림, `js/translate.js` 번역, `js/app.js` 화면과 게임 기능
- `css/style.css` 디자인
- `worker/` 선택 백엔드
