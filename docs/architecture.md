# 건물 외관 조사용 태블릿 벡터 드로잉 앱 MVP 명세

## 1. 전체 아키텍처

이 MVP는 React, TypeScript, SVG, Zustand 기반의 벡터 편집 앱이다. 데이터 모델과 렌더링 레이어를 분리하고, 모든 드로잉 요소를 JSON 직렬화 가능한 벡터 객체로 저장한다.

- **입력 레이어**: Pointer Events 기반으로 S Pen, 스타일러스, 터치, 마우스 입력을 통합한다.
- **ToolPlugin 레이어**: 자유펜, 직선펜, 사각형, X 창호, 해치 창호 등 도구를 공통 인터페이스로 교체한다.
- **상태 레이어**: Zustand store가 프로젝트, 객체, 선택, 클립보드, 스냅, 툴 설정, undo/redo를 관리한다.
- **렌더링 레이어**: SVG가 벡터 객체를 렌더링하며, 해치와 X 창호는 경계 객체를 기준으로 매 렌더링 시 재계산한다.
- **저장 레이어**: MVP에서는 LocalStorage에 JSON 프로젝트 파일을 저장한다.

## 2. 기능 명세서

### 직선펜
- 시작점 터치 후 드래그하면 실시간 미리보기 직선을 표시한다.
- 손을 떼면 `StraightLine` 객체를 확정한다.
- 선 두께는 0.5px, 1px, 2px, 3px 등의 얇은 옵션을 제공한다.
- 옵션이 켜져 있으면 0/45/90도 각도로 끝점을 보정한다.
- stabilization 값으로 이전 미리보기 끝점과 현재 입력점을 보간한다.

### CAD식 스냅
- Grid Snap은 설정된 보조 그리드 또는 주 그리드 간격으로 좌표를 반올림한다.
- Object Snap은 끝점, 중점, 사각형 꼭짓점, 중심점을 후보로 만들고 tolerance 안의 최단 후보로 이동한다.
- 복사/붙여넣기 시 첫 번째 기준점을 스냅한 뒤 전체 객체를 같은 delta로 이동한다.

### 창문/사각형 도구
- 드래그로 `RectangleShape` 또는 `WindowSymbol`을 생성한다.
- Shift 키 또는 태블릿 옵션 버튼 확장으로 정사각형 고정을 적용한다.
- 생성 후에는 객체 점 배열을 수정하는 방식으로 꼭짓점 편집을 확장한다.
- 선 두께, 색상, fill, hatch 속성은 `ToolSettings`를 통해 공유한다.

### 창호 상태 마킹
- X 창호는 사각형 경계 안에 두 대각선을 자동 생성한다.
- 통창 해치는 사각형 경계에 대해 angle/spacing 기반 평행선을 만들고 Liang-Barsky clipping으로 내부만 남긴다.
- 경계가 바뀌면 렌더링 시 해치와 X 선이 다시 계산된다.

### 확장 가능한 구조
- `ToolPlugin` 등록만으로 새 입력 도구를 추가한다.
- 객체 타입은 `DrawingObjectType` union으로 관리하고 metadata에 확장 필드를 담는다.
- 심볼은 `DamageMarker.markerType`과 프리셋/템플릿 구조로 확장한다.

## 3. 화면 컴포넌트 구조

```text
App
├─ TopBar: 프로젝트명, 저장, 불러오기, undo, redo
├─ Toolbar: 선택, 자유펜, 직선펜, 사각형, X 창호, 해치 창호, 텍스트, 손상, 지우개, 복사/붙여넣기
├─ CanvasStage: SVG 캔버스, 그리드, 객체 렌더링, pointer event dispatch
└─ PropertiesPanel: 선 두께, 색상, 각도 스냅, stabilization, grid/object snap, hatch, layer 설정
```

## 4. 핵심 알고리즘

### 직선펜
1. `pointerdown`에서 시작점을 스냅한다.
2. `pointermove`에서 현재점을 스냅한다.
3. stabilization이 켜져 있으면 이전 preview 끝점과 현재점을 보간한다.
4. angle snap이 켜져 있으면 시작점 기준 가장 가까운 45도 단위 각도로 끝점을 투영한다.
5. `pointerup`에서 preview를 프로젝트 객체로 commit한다.

### Grid Snap
```ts
x = Math.round(point.x / step) * step
y = Math.round(point.y / step) * step
```

### Object Snap
1. 모든 객체에서 snap 후보점을 추출한다.
2. 활성화된 snap mode만 필터링한다.
3. 입력점과 후보점 사이 거리가 tolerance 이하인 후보 중 최단 후보를 선택한다.
4. 후보가 없으면 grid snap 결과를 유지한다.

### 사각형 생성/편집
- 사각형은 대각 두 점 `[start, end]`로 저장한다.
- 렌더링/스냅/해치는 항상 normalize된 `x, y, width, height`를 사용한다.
- 꼭짓점 편집은 선택 상태에서 해당 점 또는 파생 corner handle을 드래그해 두 점을 갱신하는 방식으로 확장한다.

### X 창호 자동 생성
- normalize된 사각형의 TL-BR, TR-BL을 계산해 두 개의 line을 렌더링한다.
- 별도 child 객체를 저장하지 않아 경계 변경과 항상 동기화된다.

### 해치 자동 생성
1. 해치 각도의 방향 벡터와 법선 벡터를 구한다.
2. 사각형 네 꼭짓점을 법선에 투영해 offset 범위를 구한다.
3. spacing 간격으로 충분히 긴 평행선을 생성한다.
4. 각 선분을 사각형에 clipping하여 내부 선분만 렌더링한다.

## 5. MVP 개발 순서

1. 프로젝트 스캐폴딩, TypeScript strict 설정, PWA viewport 기초 구성
2. 벡터 데이터 모델과 Zustand 프로젝트 store 구현
3. SVG CanvasStage와 기본 객체 렌더러 구현
4. ToolPlugin 인터페이스와 직선펜/자유펜 구현
5. Grid Snap/Object Snap 구현
6. 사각형, X 창호, 해치 창호 구현
7. 선택, 복사, 붙여넣기, undo/redo 구현
8. 속성 패널과 레이어 기초 구현
9. LocalStorage JSON 저장/불러오기 구현
10. S Pen 세부 입력, palm rejection, hover, 버튼 액션 확장
11. PDF/image 배경 주석, SVG/DXF/PDF export 확장
12. 대량 객체 성능 최적화와 spatial index 도입

## 6. S Pen 입력 처리 구조

- `PointerEvent.pointerType === "pen"`인 입력을 기본 드로잉 입력으로 취급한다.
- `pressure`, `tiltX`, `tiltY`를 `Point`에 저장해 자유펜과 향후 브러시에 활용한다.
- `touch-action: none`으로 브라우저 기본 제스처를 차단하고, 추후 손가락 입력은 pan/zoom 전용으로 분리한다.
- S Pen 버튼은 브라우저별 노출 차이가 있으므로 PointerEvent 버튼 상태를 확장 포인트로 남긴다.

## 7. 성능 최적화 전략

- 데이터 모델은 immutable update, 렌더링은 객체 타입별 pure renderer로 분리한다.
- 수천 개 객체 규모에서는 layer별 `<g>` 렌더링과 viewport culling을 추가한다.
- Object Snap 후보는 현재 MVP의 전체 순회에서 R-tree 또는 uniform grid spatial index로 교체한다.
- 해치 선분은 경계/설정 hash별 memoization을 적용한다.
- Canvas/WebGL 백엔드로 렌더러를 교체할 수 있도록 ToolPlugin과 store는 SVG에 의존하지 않는다.
