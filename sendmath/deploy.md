# 배포 절차 (GitHub Pages)

사이트는 빌드 결과물만으로 동작하는 순수 정적 파일입니다(서버·DB·빌드 도구 불필요).
`site/` 폴더를 그대로 올리면 됩니다.

## 실제 배포 상태 (2026-12-02)

| 항목 | 값 |
| --- | --- |
| 배포 URL | https://h2yj8j9c84-commits.github.io/Harugyeol/sendmath/ |
| 저장소 | `h2yj8j9c84-commits/Harugyeol`, 브랜치 `main`, 경로 `sendmath/` |
| canonical/sitemap 기준 | `python3 site/build.py --base https://h2yj8j9c84-commits.github.io/Harugyeol/sendmath` |
| 배포 커밋 | `d28a05d` "Add SendMath: independent email platform cost comparisons" |
| 남은 자리표시자 | `about.html` 문의 메일 `hello@sendmath.example` (사용자 결정 대기) |

새 저장소(`sendmath-site`)는 만들지 못했습니다. GitHub 연동 토큰에 저장소 생성 권한이 없어
`gh repo create` 가 `Resource not accessible by integration (createRepository)` 로 실패합니다.
그래서 이 문서 0절이 허용한 "안전한 경로" 방식으로 기존 Harugyeol 저장소 하위 `sendmath/` 에
배포했습니다(기존 `norma/` 와 같은 방식). 기존 경로는 그대로 200 응답입니다.

저장소를 옮기거나 도메인을 붙이면 아래를 갱신해야 합니다: `data/programs.json` 의 `meta.site_url`,
재빌드, 재배포.

### 재배포 절차(현재 구성)

```bash
cd business/tracks/track-b
python3 site/build.py --base https://h2yj8j9c84-commits.github.io/Harugyeol/sendmath
python3 site/verify.py                       # 107 checks, 0 failed 확인
git clone https://github.com/h2yj8j9c84-commits/Harugyeol.git repos/Harugyeol   # 최초 1회
rm -rf repos/Harugyeol/sendmath && mkdir -p repos/Harugyeol/sendmath
(cd site && tar -cf - --exclude=.git --exclude=preview .) | (cd ../repos/Harugyeol/sendmath && tar -xf -)
cd ../repos/Harugyeol && git add sendmath && git commit -m "sendmath: rebuild" && git push origin main
```

`/tmp` 은 셸 호출마다 초기화되므로 클론은 워크스페이스 안(`repos/`)에 둡니다.

## 0. 배포 전 3가지 확인

| 항목 | 현재 값 | 바꿀 곳 |
| --- | --- | --- |
| 사이트 주소(canonical·sitemap) | `https://sendmath.pages.dev` | `data/programs.json` 의 `meta.site_url` (또는 `--base` 옵션) |
| 문의 메일 | `hello@sendmath.example` | `build.py` 의 about 페이지 문자열 |
| 제휴 링크 | 전부 자리표시자(공식 페이지로 연결) | `affiliates.json` → `build.py --links` |

```bash
cd business/tracks/track-b
python3 site/build.py --base https://<실제-주소>/     # canonical·sitemap 갱신
python3 site/verify.py                               # 0 failed 확인
```

## 1. 저장소 만들고 올리기 (GitHub CLI 사용)

```bash
cd business/tracks/track-b/site
git init
git add .
git commit -m "SendMath: independent email platform cost comparisons (Dec 2026)"
gh repo create sendmath-site --public --source . --remote origin --push
```

## 2. Pages 켜기

**웹에서**: 저장소 → Settings → Pages → Source `Deploy from a branch` → Branch `main` / `/ (root)` → Save.

**CLI로**:

```bash
gh api -X POST repos/{owner}/sendmath-site/pages \
  -f "source[branch]=main" -f "source[path]=/"
```

2~3분 뒤 `https://<계정>.github.io/sendmath-site/` 에서 열립니다.

> 저장소 이름을 `<계정>.github.io` 로 만들면 루트 주소(`https://<계정>.github.io/`)로 바로 서비스됩니다.

## 3. 도메인 연결 (선택)

1. 도메인 구매(예: `sendmath.com`) 후 DNS에 `CNAME  www → <계정>.github.io` 추가
2. Settings → Pages → Custom domain 입력 → `Enforce HTTPS` 체크
3. 저장소 루트에 `CNAME` 파일이 생기면 그대로 커밋
4. `python3 site/build.py --base https://sendmath.com` 으로 canonical 재생성 후 재배포

## 4. 제휴 링크 반영 → 재배포

```bash
# 1) 사이트 루트에서
python3 build.py --links affiliates.json
python3 verify.py
# 2) 커밋·푸시
git add -A && git commit -m "add affiliate links" && git push
```

## 5. 배포 후 체크리스트

- [ ] 8페이지 모두 200 응답 (`/`, `/compare.html`, `/calculator.html`, `/reviews.html`, `/about.html`, `/comparisons/*.html` 3편)
- [ ] 계산기 2종이 모바일에서 동작 (숫자 입력 → 막대·표 갱신)
- [ ] 제휴 링크 클릭 → 실제 제휴 페이지로 이동, 주소에 추적 파라미터 확인
- [ ] `robots.txt` · `sitemap.xml` 접근 가능
- [ ] Search Console / 네이버 서치어드바이저에 사이트 등록, 사이트맵 제출
- [ ] 애드센스·GA 같은 스크립트는 **넣지 않음**(초기 속도·신뢰 우선, 필요해지면 그때)

## 6. 운영 리듬 (내가 돌릴 것)

| 주기 | 할 일 |
| --- | --- |
| 주 1회 | 제휴 대시보드 클릭·전환·승인 상태 확인, 죽은 링크 점검 |
| 격주 | 아티클 1편 추가 발행 → `content/` 에 md 추가 후 `build.py` |
| 월 1회 | 가격 변동 확인(7곳) → `data/programs.json` 갱신 → 재빌드·재검증 |
| 분기 1회 | `PROGRAMS.md` 재실사(커미션율·기간·정산 변경) |

가격이 바뀌면 **`data/programs.json` 한 곳만 고치면** 표·계산기·기사 표가 함께 갱신됩니다(기사 본문 숫자는 md에 있으므로 함께 손봐야 합니다).
