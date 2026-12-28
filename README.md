# K-Shop Pass — 외국인 한국 쇼핑·면세 계산기

`projects/boss-calc`(한국어 사장님 계산기)와 **완전히 분리된** 정적 사이트입니다. 외국인 관광객이 한국 매장에서 마주치는 세 가지 — 세금 환급, 옷·신발 사이즈, 할인·분담 — 을 한 페이지에서 계산합니다. 영어·일본어·중국어(간체/번체)·베트남어·인도네시아어·태국어 **7개 언어**를 언어 드롭다운으로 즉시 전환합니다.

- 라이브 주소: `https://sgersg-cmd.github.io/k-shop-pass/` (GitHub `sgersg-cmd/k-shop-pass`, 2026-12-21 첫 배포) — canonical, og:url, hreflang, `robots.txt`, `sitemap.xml`이 이 주소 기준입니다. 도메인을 사면 한 번에 바꿔 주세요.
- 빌드 도구 없음. 파일을 열면 그대로 동작합니다(서버 불필요). 언어 파일만 `assets/js/i18n/`에서 필요할 때 불러옵니다.
- 2026-12-28: 하단 자매 서비스 배너를 **LingoQR**(링고QR) 공식 CI로 교체(이동 링크는 라이브 `pickscanqr.com` 유지), 전 페이지 상단 헤더 통일(첫 메뉴 `Tax refund`·언어 드롭다운), 3개 탭 결과는 핵심 숫자만 크게 + 상세는 `<details>` 접기.
- 2026-12-28 (v3 추가 개편 5종): ① 환급 큰 숫자 아래 **핵심 조건 1줄 고정**(`₩15,000+ per receipt · Instant refund under ₩1M (₩5M trip total)`) + 실시간 **경고 띠**(15,000 미만 / 결제 시 100만 이상→원클릭 `공항·시내로 전환` / 500만 초과 총한도) ② **매일 자동 환율** — `assets/data/fx.json`(무료·무키 `open.er-api.com`)을 클라이언트가 읽고 실패 시 `app.js`의 `FX_BUILTIN` 폴백, GitHub Actions `.github/workflows/update-fx.yml`이 매일 09:15 KST 자동 갱신(`scripts/update_fx.py`). 환율 기준일이 `fx.json` 날짜로 자동 표시 ③ 환급 탭 **`Show to cashier`** 버튼 → 한국어 큰 글씨 모달(즉시 환급 / 공항·시내 문구 전환, Esc·배경·닫기 지원) ④ `/en/` 중복 주소 정리 — 영어 정본은 `/`, `/en/`은 canonical→`/`인 진입 페이지로 두고 sitemap에서 제외 ⑤ 전 페이지 푸터 **비공식 안내 + VisitKorea 공식 링크 + 기준일**, LingoQR 배너에 `By the same maker` 표기.
- 방문자 수 측정: 2026-12-28 **연결 완료** — Cloudflare Web Analytics(쿠키 없음·개인정보/IP 저장 안 함, 토큰 끝자리 `151d`). 공개 HTML 88개 전부(루트 4쪽 · 7개 언어 진입 페이지 · 가이드 전편·허브)의 `</head>` 앞에 스니펫이 있고, `work/build_guides.py`·`work/build_lang_pages.py` 템플릿에도 들어 있어 앞으로 공개되는 글·페이지에 자동 포함됩니다. 로컬 미리보기(`localhost`·`127.0.0.1`·`::1`)에서는 비콘을 보내지 않는 가드를 두었고, `privacy.html` 7개 언어에 Cloudflare Web Analytics 문구를 반영했습니다.
- 브랜드: **K-Shop Pass** — 잉크 `#0B1220`, 틸 `#0D9488`, 코랄 `#F43F5E`. 승인된 시안 `work/design-v2-preview.html`의 편집 디자인(여행 패스 티켓, 2단 계산 카드, 모노 번호)을 3개 계산기·가이드·서브페이지 전체에 적용했습니다.

## 구조

```
korea-travel-calc/
├── index.html               계산기 3탭 + 가이드 3편 (영어 원문 · 기본 진입)
├── {en,ja,zh-cn,zh-tw,vi,id,th}/index.html
│                            언어별 정적 진입 페이지 (build_lang_pages.py 생성 · title/description/canonical/hreflang 언어별)
├── about.html               소개
├── privacy.html             개인정보처리방침
├── contact.html             문의 (사이트 내 비공개 1:1 폼 · LingoQR Worker /api/feedback · 7개 언어)
├── favicon.svg              KS 마크 (잉크 사각형)
├── robots.txt · sitemap.xml
├── guides/                  언어별 정보 글 허브 + 7개 언어 35편(기본 3편×7 + 새 글)
│   ├── index.html           영어 허브 (guides/en/*.html 카드만)
│   ├── {en,ja,zh-cn,zh-tw,vi,id,th}/{tax-refund,sizes,shopping-tips}.html   (기본 21편 = 7언어×3)
│   ├── {ja,zh-cn,zh-tw,vi,id,th}/index.html   언어별 허브 — 그 언어 글만 표시
│   └── {en,ja,zh-cn,zh-tw,vi,id,th}/<새 슬러그>.html   (drafts 대기 5편이 날짜마다 추가)
├── drafts/                  예약 공개 대기열 (사전 제작 5편 × 7개 언어)
│   ├── apply_guide.py       --list / next --date YYYY-MM-DD → guides·허브·sitemap 반영
│   ├── guides-metadata.json 대기 글 순서·권장 게시일·계산기 탭·언어별 제목
│   └── src/{en,ja,zh-cn,zh-tw,vi,id,th}/   초안 원본 (META + 본문 HTML)
├── assets/
│   ├── css/style.css        디자인 시스템 (틸·코랄·패스 티켓·반응형 + 가이드 기사 스타일)
│   ├── js/i18n.js           언어 팩 레지스트리(window.I18N)
│   ├── js/i18n/en.js        영어 문장 템플릿(계산 결과 문장)
│   ├── js/i18n/{ja,zh-cn,zh-tw,vi,id,th}.js   언어 팩 6종
│   ├── js/i18n/pages.js     서브페이지 3종 번역(6개 언어)
│   ├── data/fx.json         매일 갱신 환율(KRW per 1 USD·JPY·CNY·TWD·HKD + 기준일 `date`) — 워크플로가 갱신
│   ├── js/app.js            계산 3종, 탭, 언어 전환·지연 로딩, 경고 띠, 직원에게 보여주기 모달, fx.json 로드
│   ├── js/lang-menu.js      가이드 페이지용 언어 드롭다운 (홈과 같은 #langBtn/#langMenu)
│   ├── img/lingoqr-mark.svg · lingoqr-wordmark.svg   LingoQR 공식 CI (하단 배너용 2026-12-28)
│   ├── fonts/Pretendard-*.woff2
│   └── og-image.png         1200×630 (work/og-source.html 렌더)
├── scripts/update_fx.py     fx.json + app.js FX_BUILTIN 폴백 갱신 (무료 open.er-api.com)
├── .github/workflows/update-fx.yml   매일 00:15 UTC(09:15 KST) + 수동 실행, contents: write
└── work/
    ├── verify.py            계산기 검증 스크립트 (218개 항목)
    ├── verify_guides.py     게시된 가이드 전체·허브·연결 검증 스크립트 (게시 글 수에 따라 자동 확장, 기존 12편 기준 480개 항목)
    ├── verify_lang_pages.py 언어별 진입 페이지·hreflang·FAQPage·sitemap 검증 (동적, 기존 12편 기준 518개 항목)
    ├── verify_numbers.py    수치 정합성 정적 검수 — 환급표·한도·게시 표·예시 금액 (16개 항목, 브라우저 불필요)
    ├── verify_drafts.py     drafts 5편 구조 검사 + 임시 복사본에서 날짜별 순차 반영 시뮬레이션 (--with-existing로 기존 검증 4종까지)
    ├── build_guides.py      guides/ 빌드 (guides-src → guides)
    ├── build_lang_pages.py  index.html → {lang}/index.html 언어별 진입 페이지 빌드
    ├── guides-src/{en,ja,zh-cn,zh-tw}/   기사 원문(META + 본문 HTML)과 ui.json
    ├── guides-shots/        가이드 데스크톱·모바일 스크린샷
    ├── verify-report.json · verify-guides-report.json   검증 결과 원본
    ├── 검증_리포트.md        검증 요약 (한국어)
    ├── build_packs.py       ja/zh-cn/zh-tw 팩 생성·갱신
    ├── build_og.py          og-image 렌더
    ├── og-source.html       OG 카드 원본 HTML
    ├── live-desktop.png · live-mobile.png   최종 스크린샷
    ├── lang-*.png · mobile-*.png            언어별 스크린샷
    └── prev-site/           리디자인 직전(Korea Shop Calc) 원본 백업
```

## 계산기 3종

### 01 — 세금 환급(택스리펀) 예상액
- 입력: 영수증 1장 합계(KRW), `+10,000 / +50,000 / +100,000` 칩, 환급 방식(매장 즉시 / 공항·시내), 표시 통화(USD·JPY·CNY)와 편집 가능한 환율.
- 계산: 한국 부가세는 가격에 포함 → `VAT = 금액 × 10/110`. 환급액은 **Global Tax Free 공개 환급표 80구간**(구간별 고정액). 600만 원 이상은 `VAT × 90%`, 100원 미만 절사.
- 표시: 환급액, 포함된 VAT, 환급사 수수료(=VAT−환급액), 구간, 지급액 대비 비율, VAT 회수율, 다음 구간까지 필요한 금액.
- 제약 안내: 15,000원 미만 환급 불가, 즉시환급 1회 100만 원 미만·입국당 500만 원, 시내환급 1회 600만 원, 공항 무제한.

### 02 — 의류·신발 사이즈 변환
- 신발: 한국 mm(발 길이) ↔ US 여성/남성, EU, 일본 cm. `US남=7+(mm−250)/10`, `US여=8+(mm−250)/10`, `EU=1.5×cm+2` (0.5 단위 반올림). 220–290mm 표 제공, 범위(200–320) 밖 경고.
- 여성 상의: 85/90/95/100/105 ↔ XS~XL, 일본 S~3L, US, EU, **옛 표기 44/55/66/77/88**.
- 남성 상의: 90/95/100/105/110 ↔ XS~XL, 일본, US, EU.
- 원사이즈(FREE) 설명 포함.

### 03 — 할인·더치페이·환율
- 입력: 태그 가격, 할인율(10/20/30/50% 칩), VAT 제거 토글(÷1.1), 통화·환율, 분담 인원(1~4).
- 출력: 최종 결제액, 절약액, 1인 분담액(원화·외화), VAT 제거 시 빠지는 금액.

## 정보 글 (guides/) — 영·일·중 우선 12편

애드센스 승인과 검색 유입을 위해 방한객 비중이 큰 **영어·일본어·중국어(간체/번체) 4개 언어 × 3주제 = 12편**을 먼저 작성했습니다. 각 언어 3편은 서로 다른 현지 표현과 독자 관점으로 따로 쓴 글입니다(기계번역 아님).

| 주제 | 슬러그 | 내용 |
|---|---|---|
| ① 택스리펀(즉시환급 vs 사후환급) | `tax-refund.html` | 15,000원 최저, 즉시 100만/500만 원, 시내 600만 원, 공항 무제한, 90% 규칙, 80구간 표, 여권 주의사항, 공항 절차, FAQ 6 |
| ② 옷·신발 사이즈 | `sizes.html` | 신발 mm 표(220–290), 여성 85–105·옛 표기 44–88·일본/미국/EU, 남성 90–110, FREE(원사이즈) · 아동 사이즈, 한국어 쇼핑 문장 |
| ③ 올리브영·면세점·명동 팁 | `shopping-tips.html` | 세 가지 ‘면세’ 비교, 올리브영 즉시환급·명동 플래그십, 면세점 공항 인도, 할인 계산, 표지판 단어, DCC 결제 함정, WOWPASS, FAQ 6 |

- 주소: `guides/{en,ja,zh-cn,zh-tw}/{tax-refund,sizes,shopping-tips}.html` + 허브 `guides/index.html`
- 각 글: `hreflang` 4개 언어 교차 지정, 언어별 `<html lang>`, canonical/OG/Article JSON-LD, 언어 전환 링크 4개, 계산기 CTA(`../../../index.html?lang=xx#tab`), 같은 언어의 다른 글 카드 2개.
- 메인 페이지 연결: 상단 메뉴·바닥글 `Guides`, 결과 패널 아래 `res-more` 상자(환급→tax-refund, 사이즈→sizes, 할인→shopping-tips), 스트립 링크. 언어를 바꾸면 `data-lang-link`로 해당 언어 글 주소가 따라 바뀌고, 아직 글을 만들지 않은 **베트남어·인도네시아어·태국어는 영어 글로 폴백**(`app.js`의 `guideLang`).
- 서브페이지(about/privacy/contact) 상단 메뉴·바닥글에도 Guides 링크를 추가했습니다.
- 글 본문은 `work/guides-src/<언어>/<슬러그>.html`(META 주석 + HTML)에서 고치고 `python3 work/build_guides.py`로 `guides/`를 다시 생성합니다.
- `sitemap.xml`: 허브 7개(`/guides/` + `/guides/{ja,zh-cn,zh-tw,vi,id,th}/`) + 기본 21편 + 새 글 + 언어 페이지·서브페이지, 현재 53개 URL.

## 예약 공개 대기 글 5편 (`drafts/`) — 2026-12-22~26 하루 1편

`drafts/`에 7개 언어(en·ja·zh-cn·zh-tw·vi·id·th)로 미리 만들어 둔 정보 글 5편이 있습니다. `guides/`에는 아직 올리지 않았고, 정해진 날짜가 되면 `drafts/apply_guide.py`가 그날의 글 1편을 반영합니다.

| 순서 | 게시일 | 슬러그 | 주제 | 계산기 탭 |
|---|---|---|---|---|
| 4 | 2026-12-22 | `pharmacy-shopping-guide` | 한국 약국 인기 쇼핑템·복용·보관 주의 가이드 | 할인 (`#discount`) |
| 5 | 2026-12-23 | `tax-refund-city-vs-airport` | 시내 즉시환급 vs 공항 택스리펀드 한도·미개봉 규정 | 환급 (`#refund`) |
| 6 | 2026-12-24 | `tmoney-climate-card-payments` | 티머니·기후동행카드·해외카드 결제·환전 수수료 팁 | 할인 (`#discount`) |
| 7 | 2026-12-25 | `seongsu-myeongdong-hongdae-shopping` | 성수·명동·홍대 팝업/편집샵 쇼핑·면세·결제 실전 팁 | 할인 (`#discount`) |
| 8 | 2026-12-26 | `convenience-store-mart-oliveyoung-deals` | 편의점·마트·올리브영 1+1·증정품·할인 택스리펀드 | 할인 (`#discount`) |

- **원본**: `drafts/src/<언어>/<슬러그>.html` (META 주석 + HTML). 5편 모두 7개 언어 35개 파일.
- **반영 명령**: `python3 drafts/apply_guide.py --list` (상태·다음 차례) / `python3 drafts/apply_guide.py next --date YYYY-MM-DD` (그날까지 중 가장 먼저 대기 중인 글 1편 반영, 같은 날짜 재실행 시 건너뜀).
  반영하면 `work/guides-src/<언어>/<슬러그>.html`로 복사하고 `work/guides-src/order.json`에 추가한 뒤 `work/build_guides.build_all()`로 7개 언어 페이지와 `guides/index.html`을 다시 빌드하고, `sitemap.xml`에 7개 URL을 추가하며 `/guides/` lastmod를 갱신합니다. 초안 META의 `date`(apply 시 게시일로 기록)가 기사 JSON-LD `datePublished/dateModified`와 화면 “Updated” 문구, sitemap lastmod가 됩니다.
- **허브**: 언어별로 따로 있습니다. 영어는 `guides/index.html`, 나머지 6개 언어는 `guides/<lang>/index.html`이며 각 허브는 **그 언어의 글만** 카드로 보여 줍니다(다른 언어 글 0건). 허브 머리글·제목·설명·내비·푸터는 `work/guides-src/<lang>/ui.json`의 언어별 문안으로 빌드됩니다. 글마다 hreflang은 7개 언어 + x-default(8개)입니다.
- **검증**: `python3 work/verify_drafts.py` (구조 35파일 + 임시 복사본 5단계 시뮬레이션, 70항목), `python3 work/verify_drafts.py --with-existing` (같은 임시 복사본에서 `verify_numbers`·`verify_lang_pages`·`verify_guides`·`verify`까지 전원 통과 확인, 73항목).
- 기존 게시 글의 `hreflang`·언어 칩은 그 글이 실제로 존재하는 언어만 가리키고, 관련 글 카드는 같은 언어의 다른 글로 자동 갱신됩니다.

## 언어 처리 방식

- **영어가 HTML 원문**입니다(자바스크립트 없이도 읽히고 검색에 잡히도록).
- `i18n.js`는 `window.I18N` 레지스트리만 두고, `app.js`가 언어를 고를 때 `assets/js/i18n/<코드>.js`를 `<script>`로 그때 불러옵니다(첫 화면에는 영어만 내려감).
- 각 팩은 `ui`(라벨·도움말), `msg`(계산 결과 문장 템플릿), `guides`(가이드 3편 HTML), `doc`(title·description)을 가집니다. 영어 계산 문장은 `en.js`에 있습니다.
- 서브페이지 문안은 `pages.js`(6개 언어 × about/privacy/contact)에 모아 두고, 해당 페이지에서만 불러옵니다.
- 언어를 바꾸면 `applyLang()`이 `[data-i18n]` 요소와 가이드를 교체하고 `renderAll()`이 숫자는 그대로 둔 채 문장만 다시 만듭니다. `<html lang>`도 `en / ja / zh-Hans / zh-Hant / vi / id / th`로 바뀝니다.
- 선택 언어는 `localStorage('ksp_lang')`에 저장되고 `?lang=ja` 쿼리로도 진입할 수 있습니다.
- **언어별 정적 진입 페이지**: `/en/`, `/ja/`, `/zh-cn/`, `/zh-tw/`, `/vi/`, `/id/`, `/th/`는 `work/build_lang_pages.py`가 루트 `index.html`을 복사해 만듭니다. 각 페이지는 `<html lang>`·`data-lang`·언어 팩의 `doc.title/desc`로 채운 title·description·OG/Twitter·canonical·hreflang(7개 언어 + x-default)·WebApplication JSON-LD를 갖고, `data-asset-base="../"`로 같은 CSS·JS와 언어 팩을 루트에서 불러옵니다. 화면 문구는 기존과 같이 `app.js`가 그 언어 팩을 바로 적용합니다. 영어 대표 URL은 루트 `/`이고 `/en/`의 canonical은 `/`를 가리킵니다. **`index.html`을 고치면 `python3 work/build_lang_pages.py`를 다시 실행해 언어 페이지를 갱신하세요.**
- 타이·베트남어·인도네시아어 장문이 카드를 밀어내지 않도록 `overflow-wrap`, `min-width:0`, `flex-wrap`, 표는 `.table-wrap` 가로 스크롤로 처리했습니다.

## 데이터 출처와 기준일

| 항목 | 출처 | 기준일 |
|---|---|---|
| 환급 구간표 80개 | Global Tax Free 판매점 포털 공개 환급요율표 | 2026-12 확인 |
| 15,000원 최저, 즉시 100만/500만 원 | 외국인관광객 등에 대한 부가가치세 및 개별소비세 특례규정 제6조, 시행규칙 제2조 (2026-01-02 시행) | 2026-12 확인 |
| 시내환급 600만 원 한도 | 같은 규정 제10조의4 | 2026-12 확인 |
| 기본 환율 | exchangerate-api 공개 레이트 (USD 1,353 / JPY 8.35 / CNY 200.56) | 2026-12-17 |

환급표를 갱신할 때는 `assets/js/app.js`의 `BANDS` 배열만 고치면 됩니다(각 항목 `[최소, 미만, 환급액]`).

## 검증

```bash
python3 work/verify.py             # 계산기·7개 언어 218개 항목 (127.0.0.1:8772)
python3 work/verify_guides.py      # 게시된 가이드 전체·허브·메인 연결 (동적, 기존 12편 기준 480개 항목, 127.0.0.1:8773)
python3 work/verify_lang_pages.py  # 언어별 진입 페이지·hreflang·FAQPage·sitemap (동적, 기존 12편 기준 518개 항목, 127.0.0.1:8774)
python3 work/verify_numbers.py     # 2026 환급 기준·게시 표·예시 숫자 정합성 16개 항목 (정적 검수)
python3 work/verify_drafts.py      # drafts 5편 구조 + 임시 복사본에서 5단계 반영 시뮬레이션 70개 항목
python3 work/verify_drafts.py --with-existing   # 위 임시 복사본에서 기존 검증 4종까지 전원 통과 (73개 항목)
python3 drafts/apply_guide.py --list            # 대기·반영 상태와 다음 차례
python3 drafts/apply_guide.py next --date 2026-12-22   # 그날의 글 1편 반영 (guides/·허브·sitemap)
python3 work/build_guides.py       # guides/ 재빌드
python3 work/build_lang_pages.py   # {lang}/index.html 재빌드 (index.html 수정 후)
python3 work/build_og.py           # OG 카드 다시 렌더
```

- `verify.py` — 218개 항목: 공개 환급표 18개 금액 대조, 구간 경계, 한도, 600만 원 이상 90%, 통화 환산, 신발·상의 변환, 할인·분담·VAT 토글, 7개 언어 전환, 데스크톱 1280·모바일 390 × 3탭 × 7언어 가로 넘침 0, 서브페이지, 내부 링크 200, 콘솔·JS 오류 0. **2026-12-18 가이드 보강 후 218/218 통과.**
- `verify_guides.py` — 게시된 글 전부(현재 기존 12편 → 0편 추가 상태 480개 항목, 5편 추가 후 1285개): 허브와 모든 글 200, `<html lang>`·제목·설명·h1·본문 분량(≥1,500자)·h2/FAQ 수·JSON-LD·canonical·hreflang(존재하는 언어 + x-default, 주소 일치)·언어 전환 링크(존재하는 언어만), 상단 내비·CTA·관련 글 카드, 내부 링크 전부 200, 데스크톱 1280·모바일 390에서 모든 글+허브 넘침 0, index의 Guides 메뉴와 결과 아래 관련 글 상자가 **7개 언어**에서 올바른 언어의 글(기존 3편이 없는 3개 언어는 영어 폴백)을 가리키는지, 7개 언어 데스크톱 헤더 내비·언어 버튼 비겹침, 모바일 390 × 7개 언어 × 3탭 넘침 0. **0편 추가 480/480 · 1편 641/641 · 5편 1285/1285 통과.**
- `verify_numbers.py` — 16개 항목: app.js 80구간 환급표 = Global Tax Free 공표표, 기준 상수(15,000 / 100만 미만 / 500만 / 600만 / 90%), index·언어별 진입 페이지 7개·정보 글 12편·언어 팩 6종의 환급 표 118행·신발 표 96행·상의 표 110행이 계산기 출력과 일치하는지, 할인·분담 예시와 기본 상태 숫자, 패스 티켓 최대 8% 7개 언어 일치, 홈·언어 페이지 canonical·hreflang. **2026-12-20 수치 정합성 검수 후 16/16 통과.**
- 스크린샷: `work/guides-shots/` (`desktop-hub.png`, `desktop-en-tax-refund.png`, `desktop-ja-sizes.png`, `desktop-zh-cn-shopping-tips.png`, `desktop-zh-tw-tax-refund.png`, `mobile-*`, `desktop-index-related.png`, `mobile-index-related.png`).
- 결과 요약: `work/verify-report.json` · `work/verify-guides-report.json`, 한국어 요약은 `work/검증_리포트.md`.

## 배포 상태 (2026-12-21 GitHub Pages 첫 배포)

- 이 폴더는 빌드 도구 없이 정적 파일만으로 동작합니다. `main` / `/ (root)`로 GitHub Pages에 올라가 있으며 주소는 `https://sgersg-cmd.github.io/k-shop-pass/`입니다. `work/`는 `.gitignore`로 제외합니다.
- 첫 배포 때 canonical·hreflang·og:url·og:image·JSON-LD·`robots.txt`·`sitemap.xml`의 주소를 `https://sgersg-cmd.github.io/k-shop-pass` 기준으로 바꿨습니다.
- `guides/`의 모든 내부 링크는 상대 경로라 하위 폴더(`/guides/ja/...`)에서도 그대로 동작합니다.

## 예약 공개 일정

- `scheduled-actions/📝-웹툴-3종-정보-글-하루-1편-공개/`(매일 09:30)이 이 프로젝트에서는 `python3 drafts/apply_guide.py --list` → `next --date {오늘}` → 검증 4종 → `git add`(guides·sitemap)·commit·push 순으로 실행합니다.
- 12/22~12/26 하루 1편(위 표 순서)이 반영되며, 남은 대기 글이 없으면 `--list`가 “다음 차례: 없음”을 출력해 아무 일도 하지 않습니다.

## 아직 남은 일 (실서비스 전)

1. **도메인 확정** 후 `https://sgersg-cmd.github.io/k-shop-pass` 주소를 실제 도메인으로 교체(canonical·hreflang·og:url·robots·sitemap). 브랜드가 K-Shop Pass로 바뀌었으니 `kshoppass.com` 같은 도메인을 쓰면 canonical·OG·hreflang 주소도 함께 바꿔야 합니다.
2. **AdSense**: `index.html`의 AdSense 주석 해제 + `ca-pub-` 값 입력. 광고 슬롯은 아직 없음(승인 후 배치).
3. **문의 창구**: 2026-12-23부터 `contact.html`은 사이트 안에서 바로 보내는 비공개 1:1 문의 폼입니다(`POST https://pickscanqr.com/api/feedback`, `source=kshop-pass`). LingoQR Worker가 `Origin https://sgersg-cmd.github.io` CORS를 허용해야 하며, 엔드포인트가 응답하지 않으면 폼은 솔직한 오류 안내와 재시도만 보여 줍니다.
4. 번역 문안은 사람 검수 전입니다. 특히 태국어·베트남어·인도네시아어는 원어민 확인을 한 번 거치는 편이 좋습니다.
5. 사업자 정보·책임자 표기, 개인정보처리방침의 광고 쿠키 문구는 실제 운영 형태에 맞춰 보완 필요.
6. **정보 글 확장**: 2026-12-22~26 대기 5편이 7개 언어로 공개됩니다(위 “예약 공개 대기 글 5편”). 기본 3주제(tax-refund·sizes·shopping-tips)의 vi·id·th 번역을 2026-12-23에 추가해 기본 21편(7언어×3)이 모두 7개 언어가 됐고, `app.js`의 `guideLang` 폴백은 없앴습니다.
