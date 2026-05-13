export type ToolId =
  | 'select'
  | 'freehand'
  | 'straightLine'
  | 'rectangle'
  | 'xWindow'
  | 'hatchWindow'
  | 'text'
  | 'damageMarker'
  | 'eraser';

export type DrawingObjectType =
  | 'FreehandStroke'
  | 'StraightLine'
  | 'Polyline'
  | 'RectangleShape'
  | 'CircleShape'
  | 'WindowSymbol'
  | 'HatchFill'
  | 'DamageMarker'
  | 'TextNote';

export interface Point {
  x: number;
  y: number;
  pressure?: number;
  tiltX?: number;
  tiltY?: number;
  pointerType?: string;
}

export interface BaseObject {
  id: string;
  type: DrawingObjectType;
  points: Point[];
  strokeWidth: number;
  color: string;
  layerId: string;
  metadata?: Record<string, unknown>;
}

export interface FreehandStroke extends BaseObject {
  type: 'FreehandStroke';
  metadata?: {
    smoothing?: number;
    stabilization?: number;
    inputType?: string;
  };
}

export interface StraightLine extends BaseObject {
  type: 'StraightLine';
  points: Point[];
  metadata?: {
    angleSnap?: boolean;
    stabilized?: boolean;
  };
}

export interface RectangleShape extends BaseObject {
  type: 'RectangleShape';
  points: Point[];
  fill: 'none' | 'transparent' | 'hatch';
  fillColor?: string;
  opacity?: number;
  metadata?: {
    presetId?: string;
    lockedAspectRatio?: number;
  };
}

export interface WindowSymbol extends BaseObject {
  type: 'WindowSymbol';
  points: Point[];
  symbol: 'x-window' | 'hatch-window';
  fill: 'none' | 'transparent' | 'hatch';
  hatch?: HatchSettings;
}

export interface HatchFill extends BaseObject {
  type: 'HatchFill';
  boundaryObjectId: string;
  hatch: HatchSettings;
}

export interface DamageMarker extends BaseObject {
  type: 'DamageMarker';
  markerType: 'crack' | 'leak' | 'spalling' | 'rebar' | 'efflorescence' | 'tile-drop';
}

export interface TextNote extends BaseObject {
  type: 'TextNote';
  text: string;
  fontSize: number;
}

export type DrawingObject =
  | FreehandStroke
  | StraightLine
  | RectangleShape
  | WindowSymbol
  | HatchFill
  | DamageMarker
  | TextNote;

export interface HatchSettings {
  spacing: number;
  angle: number;
  strokeWidth: number;
  color: string;
}

export interface SnapSettings {
  enabled: boolean;
  gridEnabled: boolean;
  objectEnabled: boolean;
  gridSize: number;
  subGridSize: number;
  tolerance: number;
  modes: {
    endpoint: boolean;
    midpoint: boolean;
    intersection: boolean;
    corner: boolean;
    center: boolean;
  };
}

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
}

export interface ToolSettings {
  strokeWidth: number;
  color: string;
  fill: 'none' | 'transparent' | 'hatch';
  angleSnap: boolean;
  stabilization: number;
  hatch: HatchSettings;
}

export interface DrawingProject {
  id: string;
  name: string;
  objects: DrawingObject[];
  layers: Layer[];
  activeLayerId: string;
  snap: SnapSettings;
  presets: Preset[];
  updatedAt: string;
}

export interface Preset {
  id: string;
  name: string;
  toolId: ToolId;
  settings: Partial<ToolSettings>;
  metadata?: Record<string, unknown>;
}
