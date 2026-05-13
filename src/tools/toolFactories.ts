import type { DrawingObject, Point, ToolId } from '../types/drawing';
import type { ToolPlugin, ToolContext } from '../types/tools';
import { useDrawingStore } from '../store/drawingStore';
import { constrainAngle, createId, stabilizePoint } from '../utils/geometry';

abstract class BaseTool implements ToolPlugin {
  abstract id: ToolId;
  abstract name: string;
  abstract icon: string;
  protected draft: DrawingObject | null = null;
  onPointerDown(_ctx: ToolContext) {}
  onPointerMove(_ctx: ToolContext) {}
  onPointerUp(_ctx: ToolContext) {}
  renderPreview() { return this.draft; }
  commit() { const value = this.draft; this.draft = null; return value; }
  getSettingsSchema() { return {}; }
}

class StraightLineTool extends BaseTool {
  id: ToolId = 'straightLine';
  name = '직선펜';
  icon = '／';
  private start: Point | null = null;

  onPointerDown(ctx: ToolContext) {
    const store = useDrawingStore.getState();
    const start = store.snapPoint(ctx.worldPoint);
    this.start = start;
    this.draft = this.makeLine(start, start);
    store.setPreview(this.draft);
  }

  onPointerMove(ctx: ToolContext) {
    if (!this.start) return;
    const store = useDrawingStore.getState();
    const settings = store.toolSettings;
    let end = store.snapPoint(ctx.worldPoint);
    if (settings.stabilization > 0 && this.draft?.points[1]) end = stabilizePoint(this.draft.points[1], end, settings.stabilization);
    if (settings.angleSnap) end = constrainAngle(this.start, end);
    this.draft = this.makeLine(this.start, end);
    store.setPreview(this.draft);
  }

  onPointerUp(ctx: ToolContext) {
    this.onPointerMove(ctx);
    const committed = this.commit();
    if (committed) useDrawingStore.getState().addObject(committed);
    this.start = null;
  }

  private makeLine(start: Point, end: Point): DrawingObject {
    const { toolSettings, project } = useDrawingStore.getState();
    return {
      id: createId(),
      type: 'StraightLine',
      points: [start, end],
      strokeWidth: toolSettings.strokeWidth,
      color: toolSettings.color,
      layerId: project.activeLayerId,
      metadata: { angleSnap: toolSettings.angleSnap, stabilized: toolSettings.stabilization > 0 },
    };
  }
}

class FreehandTool extends BaseTool {
  id: ToolId = 'freehand';
  name = '자유펜';
  icon = '✎';

  onPointerDown(ctx: ToolContext) {
    const { toolSettings, project } = useDrawingStore.getState();
    this.draft = {
      id: createId(),
      type: 'FreehandStroke',
      points: [ctx.worldPoint],
      strokeWidth: toolSettings.strokeWidth,
      color: toolSettings.color,
      layerId: project.activeLayerId,
      metadata: { inputType: ctx.rawEvent.pointerType, smoothing: 0.5, stabilization: toolSettings.stabilization },
    };
    useDrawingStore.getState().setPreview(this.draft);
  }

  onPointerMove(ctx: ToolContext) {
    if (!this.draft) return;
    const next = { ...ctx.worldPoint, pressure: ctx.rawEvent.pressure, tiltX: ctx.rawEvent.tiltX, tiltY: ctx.rawEvent.tiltY };
    this.draft = { ...this.draft, points: [...this.draft.points, next] };
    useDrawingStore.getState().setPreview(this.draft);
  }

  onPointerUp(ctx: ToolContext) {
    this.onPointerMove(ctx);
    const committed = this.commit();
    if (committed) useDrawingStore.getState().addObject(committed);
  }
}

class RectangleTool extends BaseTool {
  id: ToolId;
  name: string;
  icon: string;
  private start: Point | null = null;
  constructor(id: ToolId, name: string, icon: string) { super(); this.id = id; this.name = name; this.icon = icon; }

  onPointerDown(ctx: ToolContext) {
    const start = useDrawingStore.getState().snapPoint(ctx.worldPoint);
    this.start = start;
    this.draft = this.makeRect(start, start);
    useDrawingStore.getState().setPreview(this.draft);
  }

  onPointerMove(ctx: ToolContext) {
    if (!this.start) return;
    const event = ctx.rawEvent;
    let end = useDrawingStore.getState().snapPoint(ctx.worldPoint);
    if (event.shiftKey) {
      const size = Math.max(Math.abs(end.x - this.start.x), Math.abs(end.y - this.start.y));
      end = { ...end, x: this.start.x + Math.sign(end.x - this.start.x || 1) * size, y: this.start.y + Math.sign(end.y - this.start.y || 1) * size };
    }
    this.draft = this.makeRect(this.start, end);
    useDrawingStore.getState().setPreview(this.draft);
  }

  onPointerUp(ctx: ToolContext) {
    this.onPointerMove(ctx);
    const committed = this.commit();
    if (committed) useDrawingStore.getState().addObject(committed);
    this.start = null;
  }

  private makeRect(start: Point, end: Point): DrawingObject {
    const { toolSettings, project } = useDrawingStore.getState();
    const isWindow = this.id === 'xWindow' || this.id === 'hatchWindow';
    if (isWindow) {
      return {
        id: createId(),
        type: 'WindowSymbol',
        points: [start, end],
        strokeWidth: toolSettings.strokeWidth,
        color: toolSettings.color,
        layerId: project.activeLayerId,
        symbol: this.id === 'xWindow' ? 'x-window' : 'hatch-window',
        fill: this.id === 'hatchWindow' ? 'hatch' : toolSettings.fill,
        hatch: toolSettings.hatch,
      };
    }
    return {
      id: createId(),
      type: 'RectangleShape',
      points: [start, end],
      strokeWidth: toolSettings.strokeWidth,
      color: toolSettings.color,
      layerId: project.activeLayerId,
      fill: toolSettings.fill,
      opacity: toolSettings.fill === 'transparent' ? 0.18 : 1,
    };
  }
}

class SelectTool extends BaseTool {
  id: ToolId = 'select';
  name = '선택';
  icon = '↖';
}

class StubTool extends BaseTool {
  constructor(public id: ToolId, public name: string, public icon: string) { super(); }
}

export const toolRegistry: Record<ToolId, ToolPlugin> = {
  select: new SelectTool(),
  freehand: new FreehandTool(),
  straightLine: new StraightLineTool(),
  rectangle: new RectangleTool('rectangle', '사각형', '▭'),
  xWindow: new RectangleTool('xWindow', 'X 창호', '▧'),
  hatchWindow: new RectangleTool('hatchWindow', '해치 창호', '▨'),
  text: new StubTool('text', '텍스트', 'T'),
  damageMarker: new StubTool('damageMarker', '손상', '◆'),
  eraser: new StubTool('eraser', '지우개', '⌫'),
};
