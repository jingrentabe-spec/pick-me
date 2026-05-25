# PICK ME Color Studio

PICK ME Color Studio는 사용자가 얼굴 사진을 업로드하면 퍼스널컬러를 진단하고, 추천 컬러 팔레트, 가상 드레이핑, 네이버 쇼핑 API 기반 화장품 추천을 제공하는 MVP 서비스입니다. 이 프로젝트는 Render Web Service 하나에서 프론트엔드와 Node/Express 백엔드가 함께 동작하도록 구성되어 있습니다.

## 주요 기능

- 사진 업로드 기반 기본 퍼스널컬러 진단
- 추천 9색 컬러 팔레트 제공
- 가상 드레이핑 패널 제공
- 컬러서클 기반 자유 색상 선택
- 최근 직접 선택 색상 5개 저장
- 네이버 쇼핑 API 기반 화장품 추천
- 쿠션, 아이라인, 립, 아이섀도우, 블러셔, 하이라이터 카테고리 필터
- 1만원부터 10만원까지 가격 슬라이더 필터
- Premium 안내 모달

## 가상 드레이핑 기능

결과 화면 오른쪽의 플로팅 `가상 드레이핑` 버튼을 누르면 패널이 열립니다. 추천 팔레트 색상이나 직접 선택한 색상을 사진에 대보며 어울림을 비교할 수 있습니다.

드레이핑 미리보기는 다음 레이어 구조로 동작합니다.

```html
<div class="draping-preview-frame">
  <div class="draping-photo-stage" style="background-color: selectedColor">
    <img class="transparent-person-image" alt="가상 드레이핑 미리보기">
    <div class="drape-cloth-shape" style="background-color: selectedColor"></div>
  </div>
</div>
```

`selectedColor` 하나가 사진 뒤 배경색, 사진 프레임 톤, 하단 드레이프 천, HEX 표시, 선택 칩 활성 상태에 동시에 반영됩니다. 사람 이미지 자체의 색은 바꾸지 않습니다.

## 사진 배경색 변경 기능

업로드된 이미지가 투명 배경 PNG라면, 사진 뒤의 `draping-photo-stage` 배경색이 선택한 색상으로 즉시 바뀝니다. 하단의 `drape-cloth-shape`도 같은 색상으로 변경되어 실제 천을 얼굴 아래에 댄 것처럼 보입니다.

가상 드레이핑 패널의 `투명 배경 확인` 토글을 켜면 사진 뒤에 체크무늬 배경이 표시됩니다. 이 기능으로 업로드 이미지의 배경 투명 여부를 확인할 수 있습니다. 이미지가 투명하지 않으면 안내 문구가 표시됩니다.

## 컬러서클 자유 색상 선택

`직접 선택 컬러` 영역의 컬러 피커를 사용하면 추천 팔레트 외의 색상도 자유롭게 비교할 수 있습니다. 색상을 선택하면 즉시 사진 배경과 드레이프 천에 적용되고, 선택한 HEX 코드가 표시됩니다. 직접 고른 색상은 최근 5개까지 저장됩니다.

## 무료 플랜 / 프리미엄 플랜

무료 플랜:

- 기본 퍼스널컬러 진단
- 기본 추천 컬러 팔레트
- 가상 드레이핑
- 화장품 6종 카테고리 추천

프리미엄 플랜 안내:

- 12가지 세부 퍼스널컬러 타입 진단
- 베스트 컬러 / 워스트 컬러 상세 분석
- 상황별 메이크업 추천
- 내 기존 화장품 적합도 분석
- 상의 색상 변경 Beta
- 헤어 컬러 미리보기
- 렌즈, 네일 컬러 추천

현재 Premium 버튼은 안내 모달만 제공하며 실제 결제 기능은 연결되어 있지 않습니다.

## 프로젝트 구조

```text
server.js
package.json
package-lock.json
scripts/
  build.js
src/
  client/
    script.js
    styles.css
public/
  index.html
  config.js
  assets/
    logo.png
frontend/
  index.html
  config.js
  script.js
  styles.css
  assets/
    logo.png
README.md
.gitignore
.env.example
render.yaml
```

`public/`과 `src/client/`가 원본 프론트 파일이며, `npm run build`를 실행하면 `frontend/`로 복사됩니다. Express 서버는 `frontend/` 폴더를 정적 파일로 제공합니다.

## 환경변수 설정

`.env.example`을 복사해 로컬 테스트용 `.env` 파일을 만들고 아래 값을 입력합니다.

```env
NAVER_CLIENT_ID=your_client_id_here
NAVER_CLIENT_SECRET=your_client_secret_here
```

네이버 API Secret은 브라우저에 노출되지 않습니다. 프론트엔드는 같은 서버의 `/api/recommend`만 호출하고, Express 서버가 네이버 쇼핑 API를 프록시합니다.

## 로컬 실행 방법

```bash
npm install
npm run build
npm start
```

브라우저에서 아래 주소로 접속합니다.

```text
http://localhost:3000
```

## GitHub 업로드 방법

1. GitHub에서 새 repository를 만듭니다.
2. `render-fullstack-project.zip` 압축을 풉니다.
3. 압축을 푼 전체 파일을 repository에 업로드합니다.
4. `.env`와 `node_modules`는 업로드하지 않습니다.

## Render 배포 방법

1. Render에서 **New Web Service**를 선택합니다.
2. GitHub repository를 연결합니다.
3. Runtime은 Node를 선택합니다.
4. Build Command를 입력합니다.

```bash
npm install && npm run build
```

5. Start Command를 입력합니다.

```bash
npm start
```

6. Environment Variables에 아래 값을 추가합니다.

```text
NAVER_CLIENT_ID
NAVER_CLIENT_SECRET
```

7. **Deploy**를 누릅니다.
8. 배포 주소로 접속합니다.

## Render 배포 후 확인 체크리스트

- 업로드 화면이 정상 표시되는지 확인
- 사진 업로드 후 로딩 화면이 표시되는지 확인
- 결과 화면이 정상 표시되는지 확인
- Premium 모달이 열리는지 확인
- 가상 드레이핑 패널이 열리는지 확인
- 추천 컬러칩 클릭 시 사진 배경색과 드레이프 천 색이 동시에 바뀌는지 확인
- 컬러서클 색상 선택 시 사진 배경색과 드레이프 천 색이 동시에 바뀌는지 확인
- `투명 배경 확인` 토글로 체크무늬 배경이 표시되는지 확인
- 네이버 쇼핑 API 상품 카드에 이미지, 가격, 링크가 표시되는지 확인
- 모바일 화면에서 바텀시트와 컬러칩 터치가 정상 동작하는지 확인

## API

- `GET /api/health`
- `GET /api/recommend?query=여름쿨톤%20립스틱&display=5`
- `GET /api/shopping?query=여름쿨톤%20립스틱&display=5`

`/api/shopping`은 기존 호환용이고, 프론트엔드는 `/api/recommend`를 사용합니다.
