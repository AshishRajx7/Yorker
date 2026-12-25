import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Navbar } from './components/layout/Navbar';
import { SettingsModal } from './components/ui/SettingsModal';
import { GamePage } from './pages/GamePage';
import { HomePage } from './pages/HomePage';
import { ModeSelectionPage } from './pages/ModeSelectionPage';
import { ResultsPage } from './pages/ResultsPage';

export function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-[#070b14] text-slate-100">
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/modes" element={<ModeSelectionPage />} />
            <Route path="/play" element={<GamePage />} />
            <Route path="/results" element={<ResultsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <SettingsModal />
      </div>
      <Analytics />
      <SpeedInsights />
    </BrowserRouter>
  );
}

export default App;
