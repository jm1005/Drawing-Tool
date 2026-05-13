import type { PointerEvent } from 'react';
import { useMemo, useRef } from 'react';
import { useDrawingStore } from '../store/drawingStore';
import type { DrawingObject, Point } from '../types/drawing';
import { generateHatchLines, generateXWindowLines, normalizeRect } from '../utils/geometry';
import { toolRegistry } from '../tools/toolFactories';

const toPath = (points: Point[]) => points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');

const ObjectView = ({ object, selected }: { object: DrawingObject; selected?: boolean }) => {
  const common = { stroke: object.color, strokeWidth: object.strokeWidth, vectorEffect: 'non-scaling-stroke' as const };
  if (object.type === 'StraightLine' && object.points.length >= 2) {
    const [a, b] = object.points;
    return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} {...common} className={selected ? 'selected-object' : ''} />;
  }

  if (object.type === 'FreehandStroke') {
    return <path d={toPath(object.points)} fill="none" strokeLinecap="round" strokeLinejoin="round" {...common} />;
  }

  if ((object.type === 'RectangleShape' || object.type === 'WindowSymbol') && object.points.length >= 2) {
    const [a, b] = object.points;
    const rect = normalizeRect(a, b);
    const fill = object.type === 'RectangleShape' && object.fill === 'transparent' ? object.color : 'none';
    const opacity = object.type === 'RectangleShape' && object.fill === 'transparent' ? object.opacity ?? 0.18 : 1;
    return (
      <g className={selected ? 'selected-object' : ''}>
        <rect x={rect.x} y={rect.y} width={rect.width} height={rect.height} fill={fill} fillOpacity={opacity} {...common} />
        {object.type === 'WindowSymbol' && object.symbol === 'x-window' &&
          generateXWindowLines(a, b).map(([p1, p2], index) => (
            <line key={index} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} {...common} />
          ))}
        {object.type === 'WindowSymbol' && object.symbol === 'hatch-window' && object.hatch &&
          generateHatchLines(a, b, object.hatch).map(([p1, p2], index) => (
            <line key={index} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={object.hatch?.color ?? object.color} strokeWidth={object.hatch?.strokeWidth ?? object.strokeWidth} vectorEffect="non-scaling-stroke" />
          ))}
      </g>
    );
  }

  return null;
};

export const CanvasStage = () => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { project, activeTool, preview, selectedIds, selectObject } = useDrawingStore();
  const grid = project.snap;
  const tool = toolRegistry[activeTool];
  const previewObjects = useMemo(() => (preview ? (Array.isArray(preview) ? preview : [preview]) : []), [preview]);

  const getWorldPoint = (event: PointerEvent<SVGSVGElement>): Point => {
    const rect = svgRef.current?.getBoundingClientRect();
    return {
      x: event.clientX - (rect?.left ?? 0),
      y: event.clientY - (rect?.top ?? 0),
      pressure: event.pressure,
      tiltX: event.tiltX,
      tiltY: event.tiltY,
      pointerType: event.pointerType,
    };
  };

  const dispatch = (event: PointerEvent<SVGSVGElement>, phase: 'down' | 'move' | 'up') => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const ctx = { worldPoint: getWorldPoint(event), rawEvent: event, pointerId: event.pointerId };
    if (phase === 'down') tool.onPointerDown(ctx);
    if (phase === 'move') tool.onPointerMove(ctx);
    if (phase === 'up') tool.onPointerUp(ctx);
  };

  return (
    <main className="canvas-shell">
      <svg
        ref={svgRef}
        className="drawing-canvas"
        role="application"
        aria-label="건물 외관 벡터 드로잉 캔버스"
        onPointerDown={(event) => dispatch(event, 'down')}
        onPointerMove={(event) => dispatch(event, 'move')}
        onPointerUp={(event) => dispatch(event, 'up')}
        onPointerCancel={(event) => dispatch(event, 'up')}
      >
        <defs>
          <pattern id="minor-grid" width={grid.subGridSize} height={grid.subGridSize} patternUnits="userSpaceOnUse">
            <path d={`M ${grid.subGridSize} 0 L 0 0 0 ${grid.subGridSize}`} fill="none" stroke="#e2e8f0" strokeWidth="0.5" />
          </pattern>
          <pattern id="major-grid" width={grid.gridSize} height={grid.gridSize} patternUnits="userSpaceOnUse">
            <rect width={grid.gridSize} height={grid.gridSize} fill="url(#minor-grid)" />
            <path d={`M ${grid.gridSize} 0 L 0 0 0 ${grid.gridSize}`} fill="none" stroke="#cbd5e1" strokeWidth="1" />
          </pattern>
        </defs>
        {grid.enabled && grid.gridEnabled && <rect width="100%" height="100%" fill="url(#major-grid)" />}
        <g>
          {project.objects.map((object) => (
            <g key={object.id} onPointerDown={(event) => { if (activeTool === 'select') { event.stopPropagation(); selectObject(object.id); } }}>
              <ObjectView object={object} selected={selectedIds.includes(object.id)} />
            </g>
          ))}
        </g>
        <g opacity="0.65" pointerEvents="none">
          {previewObjects.map((object) => <ObjectView key={object.id} object={object} />)}
        </g>
      </svg>
      <div className="spen-hint">S Pen 권장 · 펜 입력은 드로잉, 손가락은 추후 Pan/Zoom으로 확장</div>
    </main>
  );
};
