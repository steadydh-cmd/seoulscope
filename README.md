# 서울스코프 (SEOUL SCOPE) — 라이브 포트폴리오

상세페이지·랜딩 기획/카피/디자인 스튜디오 **서울스코프**의 공개 포트폴리오입니다.
GitHub Pages로 배포되며, 숨고 채팅과 메일에서 링크 하나로 보낼 수 있습니다.

- 라이브: https://steadydh-cmd.github.io/seoulscope/
- 문의: hellomoon7777@gmail.com

## 구성

```
index.html            메인 포트폴리오 (Hero → 작업 인덱스 → Case 01~04 → 진행 방식 → 가격 → 문의)
case/food.html        식품·음료 상세페이지 시안 (들녘 · 설향 딸기 500g)
case/beauty.html      뷰티·스킨케어 상세페이지 시안 (서리 · 레티날 0.1% 앰플)
case/fashion.html     패션·어패럴 상세페이지 시안 (노을 · 폭닥 울 캐시미어 니트)
case/brand.html       브랜드·구독 랜딩 시안 (모닝슬로우 · 홈카페 정기구독)
assets/base.css       토큰·타이포·리빌 등 공통 스타일
assets/site.css       메인 페이지 스타일
assets/case.css       상세페이지 시안 스타일 (카테고리별 팔레트 변수 포함)
assets/case-v3.css    Case 03·04 큰 글씨 카드형 시안 스타일 (1080px 기준)
assets/site.js        스크롤 리빌, 시안 전체 화면(모달)
assets/img/           사진 (01·02는 Pexels 무료 라이선스, 03·04는 시안용 AI 생성 이미지)
assets/fonts/         Pretendard·Noto Serif KR 서브셋 (woff2)
```

## 디자인 기준

`work/soomgo_portfolio_2026-12/trend_reference_db.md` 5·8·9장을 그대로 따릅니다.

- 바탕은 종이색(#FAF8F4 / #FAF7F2 / #FDFAF6 / #F4F3EF / #FFFFFF), 잉크는 #1A1A1A.
- 액센트는 카테고리당 1색(식품 #C8452B · 뷰티 #B4695A · 패션 #9A4B32 · B2B #2B4ACB), 면적 5% 이내.
- 그라데이션·글로우·그림자 카드·알약 배지·아이콘 3단 카드·근거 없는 상승 수치 없음.
- 1px 헤어라인, 컨테이너 1200px, 섹션 리듬 96/120/160px, radius 0~2px.
- 타이포: Pretendard(본문) + Noto Serif KR(히어로·케이스 후킹), 제목 자간 -0.02~-0.035em, 본문 행간 1.7.
- 한국어 줄바꿈은 `word-break: keep-all` (단어 중간에서 끊기지 않게).

## 사진

Pexels 무료 라이선스 사진 14장을 내려받아 800/1600px로 리사이즈해 사용했습니다.
(Ani Coloca, Gizem Gökce, elif tekkaya, freestocks.org, Kiersten Williams, Shiny Diamond,
Alesia Kozik, kaboompics, cottonbro studio, J-Scott Photography, Tima Miroshnichenko, RDNE Stock project)

## 주의

이 페이지의 브랜드·상품·가격·후기·수치는 **포트폴리오용 가상 시안**입니다. 실제 판매 페이지가 아니며,
본명·집 주소·사업자번호·소속 법인명은 넣지 않았습니다.

## 수정 방법

`index.html`의 문구·가격은 그대로 고치면 됩니다. 색을 바꾸려면 `assets/case.css` 상단의
`.p-food / .p-beauty / .p-fashion / .p-b2b` 변수(`--bg`, `--accent`, `--line`)를 수정합니다.

폰트를 새로 서브셋할 때:

```bash
# 원본 가변 폰트: https://unpkg.com/pretendard@1.3.9/dist/web/variable/woff2/PretendardVariable.woff2
pyftsubset PretendardVariable.woff2 \
  --text-file=_src_chars.txt --flavor=woff2 \
  --layout-features='kern,liga,calt,tnum,ccmp,locl,mark,mkmk' \
  --output-file=assets/fonts/Pretendard.subset.woff2
```

## Case 03·04 (2026.12 리뉴얼)

- 1080×1350(4:5) 카드형 시안. 본문 29px·헤드라인 68~76px 기준으로 폰에서도 크게 읽히게 만들었습니다.
- Case 03 패션: 크림(#FAF8F5) 바탕, 큰 화보 컷 + 두께·핏·촉감 3포인트. 사진은 시안용 AI 생성 이미지입니다.
- Case 04 랜딩: 화이트 + 미스트(#F4F6F9) + 코랄(#FF6B4A). 검정 배경과 고대비를 쓰지 않습니다.
- 숨고 업로드용 이미지: `_shots/c-fashion-v3.png|jpg`, `_shots/c-brand-v3.png|jpg` (1080×1350)
