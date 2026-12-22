import React, { useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { MobileNav } from './components/MobileNav';
import { AuthModal } from './components/AuthModal';
import { SaveModal } from './components/SaveModal';
import { ShareModal } from './components/ShareModal';
import { DownloadModal } from './components/DownloadModal';
import { InstallAppModal } from './components/InstallAppModal';
import { HomePage } from './pages/HomePage';
import { WatchPage } from './pages/WatchPage';
import { ShortsPage } from './pages/ShortsPage';
import { SearchPage } from './pages/SearchPage';
import { ChannelPage } from './pages/ChannelPage';
import { SubscriptionsPage } from './pages/SubscriptionsPage';
import { LibraryPage } from './pages/LibraryPage';
import { DownloadsPage } from './pages/DownloadsPage';
import { PlaylistPage } from './pages/PlaylistPage';
import { UploadPage } from './pages/UploadPage';
import { SettingsPage } from './pages/SettingsPage';

const AppShell: React.FC = () => {
  const location = useLocation();
  const isWatch = location.pathname.startsWith('/watch');

  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleToggleSidebar = () => {
    if (window.innerWidth < 768 || isWatch) {
      setMobileMenuOpen((o) => !o);
    } else {
      setSidebarExpanded((e) => !e);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <Header onToggleSidebar={handleToggleSidebar} />
      <div className="flex flex-1 min-w-0">
        <Sidebar
          expanded={sidebarExpanded}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          forceOverlay={isWatch}
        />
        <main className="flex-1 min-w-0">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/watch/:id" element={<WatchPage />} />
            <Route path="/shorts" element={<ShortsPage />} />
            <Route path="/shorts/:id" element={<ShortsPage />} />
            <Route path="/results" element={<SearchPage />} />
            <Route path="/channel/:handle" element={<ChannelPage />} />
            <Route path="/subscriptions" element={<SubscriptionsPage />} />
            <Route path="/library" element={<LibraryPage mode="library" />} />
            <Route path="/downloads" element={<DownloadsPage />} />
            <Route path="/history" element={<LibraryPage mode="history" />} />
            <Route path="/liked" element={<LibraryPage mode="liked" />} />
            <Route path="/playlists" element={<LibraryPage mode="playlists" />} />
            <Route path="/playlist/:id" element={<PlaylistPage />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route
              path="*"
              element={
                <div className="max-w-md mx-auto px-6 py-24 text-center space-y-4">
                  <h1 className="text-3xl font-extrabold">404</h1>
                  <p className="text-sm text-[var(--text-secondary)]">
                    This page isn&apos;t available on TraTube.
                  </p>
                  <Link
                    to="/"
                    className="inline-flex items-center px-5 h-10 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] text-sm font-semibold"
                  >
                    Back to Home
                  </Link>
                </div>
              }
            />
          </Routes>
        </main>
      </div>
      <MobileNav />
      <AuthModal />
      <SaveModal />
      <ShareModal />
      <DownloadModal />
      <InstallAppModal />
    </div>
  );
};

export const App: React.FC = () => (
  <BrowserRouter>
    <AppProvider>
      <AppShell />
    </AppProvider>
  </BrowserRouter>
);

export default App;
