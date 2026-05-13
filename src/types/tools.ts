import type { PointerEvent } from 'react';
import type { DrawingObject, Point, ToolId } from './drawing';

export interface ToolContext {
  worldPoint: Point;
  rawEvent: PointerEvent<SVGSVGElement>;
  pointerId: number;
}

export interface ToolPlugin {
  id: ToolId;
  name: string;
  icon: string;
  onPointerDown(ctx: ToolContext): void;
  onPointerMove(ctx: ToolContext): void;
  onPointerUp(ctx: ToolContext): void;
  renderPreview(): DrawingObject | DrawingObject[] | null;
  commit(): DrawingObject | DrawingObject[] | null;
  getSettingsSchema(): Record<string, unknown>;
}
