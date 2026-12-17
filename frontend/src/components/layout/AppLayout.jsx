import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Navbar from './Navbar.jsx';
import StudyTimerModal from '../study/StudyTimerModal.jsx';
import FloatingAIAssistant from '../ai/FloatingAIAssistant.jsx';

export const AppLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [timerModalOpen, setTimerModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar Navigation */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <Navbar
          onOpenSidebar={() => setSidebarOpen(true)}
          onOpenTimer={() => setTimerModalOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          <Outlet />
        </main>
      </div>

      {/* Global Interactive Study Session Timer */}
      <StudyTimerModal
        isOpen={timerModalOpen}
        onClose={() => setTimerModalOpen(false)}
        onSessionSaved={() => {
          // Trigger refresh event across dashboard if needed
          window.dispatchEvent(new Event('study-session-saved'));
        }}
      />

      {/* Persistent Floating AI Assistant */}
      <FloatingAIAssistant />
    </div>
  );
};

export default AppLayout;
