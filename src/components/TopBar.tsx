import { useDrawingStore } from '../store/drawingStore';

export const TopBar = () => {
  const { project, saveLocal, loadLocal, undo, redo } = useDrawingStore();
  return (
    <header className="topbar">
      <div>
        <strong>{project.name}</strong>
        <span>{project.objects.length} objects · JSON local MVP</span>
      </div>
      <nav>
        <button onClick={undo}>Undo</button>
        <button onClick={redo}>Redo</button>
        <button onClick={loadLocal}>불러오기</button>
        <button className="primary" onClick={saveLocal}>저장</button>
      </nav>
    </header>
  );
};
