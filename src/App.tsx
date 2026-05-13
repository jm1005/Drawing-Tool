import { CanvasStage } from './components/CanvasStage';
import { PropertiesPanel } from './components/PropertiesPanel';
import { Toolbar } from './components/Toolbar';
import { TopBar } from './components/TopBar';
import './styles.css';

export default function App() {
  return (
    <div className="app-shell">
      <TopBar />
      <div className="workspace">
        <Toolbar />
        <CanvasStage />
        <PropertiesPanel />
      </div>
    </div>
  );
}
