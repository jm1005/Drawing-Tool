import type { DrawingObject, HatchSettings, Point, SnapSettings } from '../types/drawing';

export const createId = () => `${Date.now().toString(36)}-${crypto.randomUUID()}`;

export const normalizeRect = (a: Point, b: Point) => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  width: Math.abs(b.x - a.x),
  height: Math.abs(b.y - a.y),
});

export const rectCenter = (a: Point, b: Point): Point => {
  const r = normalizeRect(a, b);
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
};

export const snapToGrid = (point: Point, settings: SnapSettings): Point => {
  if (!settings.enabled || !settings.gridEnabled) return point;
  const step = settings.subGridSize > 0 ? settings.subGridSize : settings.gridSize;
  return {
    ...point,
    x: Math.round(point.x / step) * step,
    y: Math.round(point.y / step) * step,
  };
};

export const constrainAngle = (start: Point, end: Point): Point => {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const distance = Math.hypot(dx, dy);
  if (distance === 0) return end;
  const angle = Math.atan2(dy, dx);
  const snapped = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
  return { ...end, x: start.x + Math.cos(snapped) * distance, y: start.y + Math.sin(snapped) * distance };
};

export const stabilizePoint = (prev: Point, next: Point, factor: number): Point => {
  const clamped = Math.max(0, Math.min(0.95, factor));
  return {
    ...next,
    x: prev.x * clamped + next.x * (1 - clamped),
    y: prev.y * clamped + next.y * (1 - clamped),
  };
};

export interface SnapCandidate {
  point: Point;
  mode: keyof SnapSettings['modes'];
  objectId: string;
  distance: number;
}

export const getObjectSnapPoints = (object: DrawingObject): Array<{ point: Point; mode: keyof SnapSettings['modes'] }> => {
  if (object.type === 'StraightLine' && object.points.length >= 2) {
    const [a, b] = object.points;
    return [
      { point: a, mode: 'endpoint' },
      { point: b, mode: 'endpoint' },
      { point: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, mode: 'midpoint' },
    ];
  }

  if ((object.type === 'RectangleShape' || object.type === 'WindowSymbol') && object.points.length >= 2) {
    const [a, b] = object.points;
    const r = normalizeRect(a, b);
    return [
      { point: { x: r.x, y: r.y }, mode: 'corner' },
      { point: { x: r.x + r.width, y: r.y }, mode: 'corner' },
      { point: { x: r.x + r.width, y: r.y + r.height }, mode: 'corner' },
      { point: { x: r.x, y: r.y + r.height }, mode: 'corner' },
      { point: { x: r.x + r.width / 2, y: r.y + r.height / 2 }, mode: 'center' },
    ];
  }

  return object.points.map((point) => ({ point, mode: 'endpoint' as const }));
};

export const snapToObjects = (point: Point, objects: DrawingObject[], settings: SnapSettings): Point => {
  if (!settings.enabled || !settings.objectEnabled) return point;

  let best: SnapCandidate | null = null;
  for (const object of objects) {
    for (const snapPoint of getObjectSnapPoints(object)) {
      if (!settings.modes[snapPoint.mode]) continue;
      const distance = Math.hypot(point.x - snapPoint.point.x, point.y - snapPoint.point.y);
      if (distance <= settings.tolerance && (!best || distance < best.distance)) {
        best = { ...snapPoint, objectId: object.id, distance };
      }
    }
  }

  return best ? { ...point, x: best.point.x, y: best.point.y } : point;
};

export const applySnap = (point: Point, objects: DrawingObject[], settings: SnapSettings): Point => {
  const gridPoint = snapToGrid(point, settings);
  return snapToObjects(gridPoint, objects, settings);
};

export const generateXWindowLines = (a: Point, b: Point): [Point, Point][] => {
  const r = normalizeRect(a, b);
  const tl = { x: r.x, y: r.y };
  const tr = { x: r.x + r.width, y: r.y };
  const br = { x: r.x + r.width, y: r.y + r.height };
  const bl = { x: r.x, y: r.y + r.height };
  return [[tl, br], [tr, bl]];
};

export const generateHatchLines = (a: Point, b: Point, hatch: HatchSettings): [Point, Point][] => {
  const rect = normalizeRect(a, b);
  if (rect.width === 0 || rect.height === 0) return [];

  const angle = (hatch.angle * Math.PI) / 180;
  const direction = { x: Math.cos(angle), y: Math.sin(angle) };
  const normal = { x: -Math.sin(angle), y: Math.cos(angle) };
  const corners = [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.width, y: rect.y },
    { x: rect.x + rect.width, y: rect.y + rect.height },
    { x: rect.x, y: rect.y + rect.height },
  ];
  const projections = corners.map((p) => p.x * normal.x + p.y * normal.y);
  const min = Math.min(...projections) - hatch.spacing;
  const max = Math.max(...projections) + hatch.spacing;
  const diagonal = Math.hypot(rect.width, rect.height) * 2;
  const lines: [Point, Point][] = [];

  for (let offset = min; offset <= max; offset += hatch.spacing) {
    const center = { x: normal.x * offset + rectCenter(corners[0], corners[2]).x * 0, y: normal.y * offset };
    const p1 = { x: center.x - direction.x * diagonal, y: center.y - direction.y * diagonal };
    const p2 = { x: center.x + direction.x * diagonal, y: center.y + direction.y * diagonal };
    const clipped = clipSegmentToRect(p1, p2, rect);
    if (clipped) lines.push(clipped);
  }
  return lines;
};

const clipSegmentToRect = (
  p1: Point,
  p2: Point,
  rect: { x: number; y: number; width: number; height: number },
): [Point, Point] | null => {
  let t0 = 0;
  let t1 = 1;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const checks = [
    [-dx, p1.x - rect.x],
    [dx, rect.x + rect.width - p1.x],
    [-dy, p1.y - rect.y],
    [dy, rect.y + rect.height - p1.y],
  ];

  for (const [p, q] of checks) {
    if (p === 0 && q < 0) return null;
    if (p !== 0) {
      const r = q / p;
      if (p < 0) t0 = Math.max(t0, r);
      else t1 = Math.min(t1, r);
      if (t0 > t1) return null;
    }
  }

  return [
    { x: p1.x + t0 * dx, y: p1.y + t0 * dy },
    { x: p1.x + t1 * dx, y: p1.y + t1 * dy },
  ];
};

export const translateObject = (object: DrawingObject, dx: number, dy: number): DrawingObject => ({
  ...object,
  id: createId(),
  points: object.points.map((point) => ({ ...point, x: point.x + dx, y: point.y + dy })),
});
