import { create } from 'zustand';
import type { DrawingObject, DrawingProject, Layer, Point, SnapSettings, ToolId, ToolSettings } from '../types/drawing';
import { applySnap, createId, translateObject } from '../utils/geometry';

const defaultLayer: Layer = { id: 'layer-facade', name: '외벽', visible: true, locked: false, opacity: 1 };

const defaultSnap: SnapSettings = {
  enabled: true,
  gridEnabled: true,
  objectEnabled: true,
  gridSize: 40,
  subGridSize: 10,
  tolerance: 10,
  modes: { endpoint: true, midpoint: true, intersection: true, corner: true, center: true },
};

const defaultToolSettings: ToolSettings = {
  strokeWidth: 1,
  color: '#111827',
  fill: 'none',
  angleSnap: true,
  stabilization: 0.2,
  hatch: { spacing: 12, angle: 45, strokeWidth: 1, color: '#2563eb' },
};

const initialProject: DrawingProject = {
  id: 'project-local-mvp',
  name: '외관 조사 MVP',
  objects: [],
  layers: [defaultLayer, { id: 'layer-window', name: '창호', visible: true, locked: false, opacity: 1 }],
  activeLayerId: defaultLayer.id,
  snap: defaultSnap,
  presets: [],
  updatedAt: new Date().toISOString(),
};

interface DrawingState {
  project: DrawingProject;
  activeTool: ToolId;
  selectedIds: string[];
  clipboard: DrawingObject[];
  preview: DrawingObject | DrawingObject[] | null;
  toolSettings: ToolSettings;
  undoStack: DrawingProject[];
  redoStack: DrawingProject[];
  setActiveTool(tool: ToolId): void;
  setPreview(preview: DrawingObject | DrawingObject[] | null): void;
  addObject(object: DrawingObject | DrawingObject[]): void;
  updateObject(id: string, updater: (object: DrawingObject) => DrawingObject): void;
  selectObject(id?: string): void;
  setToolSettings(settings: Partial<ToolSettings>): void;
  setSnap(settings: Partial<SnapSettings>): void;
  copySelection(): void;
  pasteClipboard(): void;
  saveLocal(): void;
  loadLocal(): void;
  undo(): void;
  redo(): void;
  snapPoint(point: Point): Point;
}

const withHistory = (state: DrawingState) => ({ undoStack: [...state.undoStack, state.project], redoStack: [] });

export const useDrawingStore = create<DrawingState>((set, get) => ({
  project: initialProject,
  activeTool: 'straightLine',
  selectedIds: [],
  clipboard: [],
  preview: null,
  toolSettings: defaultToolSettings,
  undoStack: [],
  redoStack: [],
  setActiveTool: (activeTool) => set({ activeTool, preview: null }),
  setPreview: (preview) => set({ preview }),
  addObject: (object) => set((state) => {
    const objects = Array.isArray(object) ? object : [object];
    return {
      ...withHistory(state),
      project: { ...state.project, objects: [...state.project.objects, ...objects], updatedAt: new Date().toISOString() },
      preview: null,
    };
  }),
  updateObject: (id, updater) => set((state) => ({
    ...withHistory(state),
    project: {
      ...state.project,
      objects: state.project.objects.map((object) => (object.id === id ? updater(object) : object)),
      updatedAt: new Date().toISOString(),
    },
  })),
  selectObject: (id) => set({ selectedIds: id ? [id] : [] }),
  setToolSettings: (settings) => set((state) => ({ toolSettings: { ...state.toolSettings, ...settings } })),
  setSnap: (settings) => set((state) => ({ project: { ...state.project, snap: { ...state.project.snap, ...settings } } })),
  copySelection: () => set((state) => ({ clipboard: state.project.objects.filter((object) => state.selectedIds.includes(object.id)) })),
  pasteClipboard: () => set((state) => {
    if (state.clipboard.length === 0) return state;
    const pasted = state.clipboard.map((object, index) => {
      const moved = translateObject(object, state.project.snap.gridSize * (index + 1), state.project.snap.gridSize);
      const snappedFirst = applySnap(moved.points[0], state.project.objects, state.project.snap);
      const dx = snappedFirst.x - moved.points[0].x;
      const dy = snappedFirst.y - moved.points[0].y;
      return { ...moved, points: moved.points.map((point) => ({ ...point, x: point.x + dx, y: point.y + dy })) };
    });
    return {
      ...withHistory(state),
      selectedIds: pasted.map((object) => object.id),
      project: { ...state.project, objects: [...state.project.objects, ...pasted], updatedAt: new Date().toISOString() },
    };
  }),
  saveLocal: () => {
    localStorage.setItem('facade-field-project', JSON.stringify(get().project, null, 2));
  },
  loadLocal: () => {
    const raw = localStorage.getItem('facade-field-project');
    if (!raw) return;
    set({ project: JSON.parse(raw) as DrawingProject, selectedIds: [], preview: null });
  },
  undo: () => set((state) => {
    const previous = state.undoStack.at(-1);
    if (!previous) return state;
    return { project: previous, undoStack: state.undoStack.slice(0, -1), redoStack: [state.project, ...state.redoStack], preview: null };
  }),
  redo: () => set((state) => {
    const next = state.redoStack[0];
    if (!next) return state;
    return { project: next, redoStack: state.redoStack.slice(1), undoStack: [...state.undoStack, state.project], preview: null };
  }),
  snapPoint: (point) => applySnap(point, get().project.objects, get().project.snap),
}));

export const makeBaseObject = (type: DrawingObject['type'], points: Point[], settings = defaultToolSettings, layerId = defaultLayer.id) => ({
  id: createId(),
  type,
  points,
  strokeWidth: settings.strokeWidth,
  color: settings.color,
  layerId,
});
