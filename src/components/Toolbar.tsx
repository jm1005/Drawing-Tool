import { useDrawingStore } from '../store/drawingStore';
import type { ToolId } from '../types/drawing';
import { toolRegistry } from '../tools/toolFactories';

const tools: ToolId[] = ['select', 'freehand', 'straightLine', 'rectangle', 'xWindow', 'hatchWindow', 'text', 'damageMarker', 'eraser'];

export const Toolbar = () => {
  const { activeTool, setActiveTool, copySelection, pasteClipboard } = useDrawingStore();
  return (
    <aside className="toolbar" aria-label="도구 모음">
      {tools.map((id) => (
        <button key={id} className={activeTool === id ? 'active' : ''} onClick={() => setActiveTool(id)} title={toolRegistry[id].name}>
          <span>{toolRegistry[id].icon}</span>
          <small>{toolRegistry[id].name}</small>
        </button>
      ))}
      <div className="toolbar-divider" />
      <button onClick={copySelection}><span>⧉</span><small>복사</small></button>
      <button onClick={pasteClipboard}><span>⧠</span><small>붙여넣기</small></button>
    </aside>
  );
};
