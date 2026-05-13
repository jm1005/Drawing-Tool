import { useDrawingStore } from '../store/drawingStore';

export const PropertiesPanel = () => {
  const { project, toolSettings, setToolSettings, setSnap } = useDrawingStore();
  const snap = project.snap;
  return (
    <aside className="properties" aria-label="속성 패널">
      <h2>속성</h2>
      <label>선 두께
        <select value={toolSettings.strokeWidth} onChange={(e) => setToolSettings({ strokeWidth: Number(e.target.value) })}>
          {[0.5, 1, 2, 3, 5].map((width) => <option key={width} value={width}>{width}px</option>)}
        </select>
      </label>
      <label>색상
        <input type="color" value={toolSettings.color} onChange={(e) => setToolSettings({ color: e.target.value })} />
      </label>
      <label className="check"><input type="checkbox" checked={toolSettings.angleSnap} onChange={(e) => setToolSettings({ angleSnap: e.target.checked })} /> 수평/수직/45° 고정</label>
      <label>손떨림 보정
        <input type="range" min="0" max="0.9" step="0.1" value={toolSettings.stabilization} onChange={(e) => setToolSettings({ stabilization: Number(e.target.value) })} />
      </label>
      <h3>Snap</h3>
      <label className="check"><input type="checkbox" checked={snap.enabled} onChange={(e) => setSnap({ enabled: e.target.checked })} /> Snap ON/OFF</label>
      <label className="check"><input type="checkbox" checked={snap.gridEnabled} onChange={(e) => setSnap({ gridEnabled: e.target.checked })} /> Grid Snap</label>
      <label className="check"><input type="checkbox" checked={snap.objectEnabled} onChange={(e) => setSnap({ objectEnabled: e.target.checked })} /> Object Snap</label>
      <label>그리드 간격<input type="number" value={snap.gridSize} min="4" onChange={(e) => setSnap({ gridSize: Number(e.target.value) })} /></label>
      <label>보조 그리드<input type="number" value={snap.subGridSize} min="1" onChange={(e) => setSnap({ subGridSize: Number(e.target.value) })} /></label>
      <h3>해치</h3>
      <label>간격<input type="number" value={toolSettings.hatch.spacing} min="2" onChange={(e) => setToolSettings({ hatch: { ...toolSettings.hatch, spacing: Number(e.target.value) } })} /></label>
      <label>각도<input type="number" value={toolSettings.hatch.angle} onChange={(e) => setToolSettings({ hatch: { ...toolSettings.hatch, angle: Number(e.target.value) } })} /></label>
      <label>해치 두께<input type="number" value={toolSettings.hatch.strokeWidth} min="0.5" step="0.5" onChange={(e) => setToolSettings({ hatch: { ...toolSettings.hatch, strokeWidth: Number(e.target.value) } })} /></label>
      <h3>레이어</h3>
      {project.layers.map((layer) => <p key={layer.id}>{layer.visible ? '👁' : '—'} {layer.name}</p>)}
    </aside>
  );
};
