# Facade Field Vector Marker

Samsung Galaxy Tab + S Pen 현장 조사자를 위한 React/TypeScript 기반 CAD-lite 벡터 드로잉 MVP입니다.

## 실행

```bash
npm install
npm run dev
```

## 구현된 MVP

- SVG 기반 벡터 캔버스
- ToolPlugin 기반 자유펜, 직선펜, 사각형, X 창호, 해치 창호
- 얇은 선 두께 옵션, 색상, 각도 스냅, stabilization
- Grid Snap, Object Snap 기본 구조
- 선택, 복사, 붙여넣기, undo/redo
- LocalStorage JSON 저장/불러오기
- S Pen PointerEvent 필압/기울기 저장 구조

상세 명세는 [`docs/architecture.md`](docs/architecture.md)를 참고하세요.
