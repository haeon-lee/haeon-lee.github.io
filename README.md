# 이하언 (HAEON LEE) — 기계공학 R&D 웹 포트폴리오

경상국립대학교 기계융합공학과 이하언의 LinkedIn 연결 및 기계공학 R&D 직무 지원용 정적 웹 포트폴리오입니다.

## 폴더 구조

- `index.html` — 메인 페이지 (Hero, About & Experience, Skills, Projects, Contact)
- `css/style.css` — 다크모드 엔지니어링·테크 반응형 스타일시트
- `js/data.js` — 프로젝트(10건) 및 리더십 증빙 갤러리 데이터 (상대 경로 기반)
- `js/main.js` — 필터링, 프로젝트 상세 모달, 전체 화면 이미지 라이트박스, 이메일 복사 인터랙션
- `assets/images/` — 프로필 증명사진 및 웹 최적화된 고해상도 연구·설계·현장 이미지(총 57장)

## 무료 배포 방법 (별도 서버·빌드 불필요)

### 1. GitHub Pages
1. GitHub에 새 저장소(예: `portfolio`)를 생성하고 `C:\Portfolio_Web` 내부 파일을 모두 업로드합니다.
2. 저장소 **Settings → Pages → Source**에서 `Deploy from a branch` (`main` / `/ (root)`)를 선택하고 저장합니다.
3. 모든 리소스가 `./assets/...` 상대 경로로 연결되어 있어 서브경로(`username.github.io/portfolio/`)에서도 이미지가 깨지지 않고 바로 동작합니다.

### 2. Vercel
1. [Vercel](https://vercel.com)에서 GitHub 저장소를 연결하거나 `C:\Portfolio_Web` 폴더를 배포합니다.
2. Framework Preset은 `Other` (Build Command 없음, Output Directory `.`)로 바로 배포됩니다.
