import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  ListTree,
  CalendarDays,
  CheckSquare,
  Bot,
  HelpCircle,
  FileText,
  RotateCcw,
  Mic,
  GitFork,
  Calendar,
  BarChart3,
  Target,
  Bell,
  Settings,
  GraduationCap,
  X,
} from 'lucide-react';

export const Sidebar = ({ isOpen, onClose }) => {
  const navItems = [
    { label: 'Dashboard', to: '/', icon: LayoutDashboard },
    { label: 'My Subjects', to: '/subjects', icon: BookOpen },
    { label: 'Chapters & Topics', to: '/chapters-topics', icon: ListTree },
    { label: 'Smart Timetable', to: '/timetable', icon: CalendarDays },
    { label: 'Tasks & Assignments', to: '/tasks', icon: CheckSquare },
    { label: 'Quiz Generator', to: '/quizzes', icon: HelpCircle, badge: 'AI' },
    { label: 'Notes & Summaries', to: '/summaries', icon: FileText, badge: 'AI' },
    { label: 'Revision Centre', to: '/revision', icon: RotateCcw },
    { label: 'Transcripts', to: '/transcripts', icon: Mic, badge: 'Whisper' },
    { label: 'Mind Maps', to: '/mindmaps', icon: GitFork, badge: 'AI' },
    { label: 'Calendar & Planner', to: '/calendar', icon: Calendar },
    { label: 'Progress Analytics', to: '/progress', icon: BarChart3 },
    { label: 'Goals & Habits', to: '/goals', icon: Target },
    { label: 'Notifications', to: '/notifications', icon: Bell },
    { label: 'Profile & Settings', to: '/settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-white border-r border-slate-200/80 flex flex-col transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* App Logo & Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <NavLink to="/" className="flex items-center space-x-3 group" onClick={onClose}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 group-hover:scale-105 transition">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <span className="text-base font-bold text-slate-900 tracking-tight block">
                StudyPlanner<span className="text-indigo-600">.ai</span>
              </span>
              <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider block">
                RGUKT Basar
              </span>
            </div>
          </NavLink>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 font-semibold shadow-sm'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                <div className="flex items-center space-x-3">
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{item.label}</span>
                </div>
                {item.badge && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-indigo-100 text-indigo-700 uppercase tracking-wider">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer info */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>AI Study Planner v1.0</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500" title="API Active" />
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
