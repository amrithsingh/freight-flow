import { useState } from 'react';
import Sidebar from './Sidebar';
import TopNav from './TopNav';
import { useSearchParams } from 'react-router-dom';

export default function AppLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [, setSearchParams] = useSearchParams();

  function handleSearch(query) {
    if (query) {
      setSearchParams((prev) => {
        prev.set('search', query);
        return prev;
      });
    }
  }

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-900">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex flex-col flex-1 min-w-0">
        <TopNav
          onMenuClick={() => setSidebarOpen(true)}
          onSearch={handleSearch}
        />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
