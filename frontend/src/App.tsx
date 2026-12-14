import { useEffect } from 'react';
import { useSimulationStore } from './store/useSimulationStore';
import { LandingPage } from './pages/LandingPage';
import { TopToolbar } from './components/layout/TopToolbar';
import { LeftSidebar } from './components/layout/LeftSidebar';
import { RightInspector } from './components/layout/RightInspector';
import { BottomPanel } from './components/layout/BottomPanel';
import { PresentationOverlay } from './components/layout/PresentationOverlay';
import { BridgeScene } from './simulation/BridgeScene';

export function App() {
  const { appPage, presentationMode, runAllAnalyses } = useSimulationStore();

  useEffect(() => {
    runAllAnalyses();
  }, [runAllAnalyses]);

  if (appPage === 'landing') {
    return <LandingPage />;
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0B1016] text-[#F1F5F9]">
      <TopToolbar />
      <div className="flex min-h-0 flex-1">
        {!presentationMode && <LeftSidebar />}
        <main className="relative min-w-0 flex-1">
          <BridgeScene />
        </main>
        <RightInspector />
      </div>
      {!presentationMode && <BottomPanel />}
      <PresentationOverlay />
    </div>
  );
}

export default App;
