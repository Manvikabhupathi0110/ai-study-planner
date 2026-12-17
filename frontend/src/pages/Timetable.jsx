import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  Sparkles,
  RotateCcw,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Trash2,
  HelpCircle,
  ArrowRight,
} from 'lucide-react';
import api from '../api/client.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import Modal from '../components/common/Modal.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export const Timetable = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);

  // Modals
  const [generateModalOpen, setGenerateModalOpen] = useState(false);
  const [daysAhead, setDaysAhead] = useState(7);
  const [clearExisting, setClearExisting] = useState(true);

  // View state
  const [viewMode, setViewMode] = useState('week'); // 'week' or 'list'
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const loadTimetable = async () => {
    try {
      setLoading(true);
      const res = await api.get('/timetable');
      setSessions(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimetable();
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await api.post('/timetable/generate', {
        daysAhead: parseInt(daysAhead, 10),
        clearExisting,
      });
      setGenerateModalOpen(false);
      loadTimetable();
      alert(`Success! ${res.message}`);
    } catch (err) {
      alert(`Timetable generation failed: ${err.message}`);
    } finally {
      setGenerating(false);
    }
  };

  const handleRescheduleMissed = async () => {
    setRescheduling(true);
    try {
      const res = await api.post('/timetable/reschedule');
      loadTimetable();
      alert(res.message);
    } catch (err) {
      alert(`Rescheduling failed: ${err.message}`);
    } finally {
      setRescheduling(false);
    }
  };

  const handleUpdateStatus = async (sessionId, newStatus) => {
    try {
      await api.put(`/timetable/${sessionId}`, { status: newStatus });
      loadTimetable();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteSession = async (sessionId) => {
    if (confirm('Delete this scheduled session?')) {
      try {
        await api.delete(`/timetable/${sessionId}`);
        loadTimetable();
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Group sessions by Date string (YYYY-MM-DD)
  const sessionsByDate = sessions.reduce((acc, sess) => {
    const d = new Date(sess.startTime).toISOString().split('T')[0];
    if (!acc[d]) acc[d] = [];
    acc[d].push(sess);
    return acc;
  }, {});

  const datesList = Object.keys(sessionsByDate).sort();

  if (loading && sessions.length === 0) {
    return <LoadingSpinner text="Loading study timetable..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Smart Study Timetable</h1>
          <p className="text-sm text-slate-500">
            AI-optimized, conflict-free study sessions respecting your daily target hours and deadlines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleRescheduleMissed}
            disabled={rescheduling}
            className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm transition disabled:opacity-50"
          >
            <RotateCcw className={`w-4 h-4 mr-1.5 text-amber-500 ${rescheduling ? 'animate-spin' : ''}`} />
            Reschedule Missed
          </button>

          <button
            onClick={() => setGenerateModalOpen(true)}
            className="inline-flex items-center px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Generate AI Timetable
          </button>
        </div>
      </div>

      {/* Sessions schedule */}
      {datesList.length > 0 ? (
        <div className="space-y-6">
          {datesList.map((dateStr) => {
            const daySessions = sessionsByDate[dateStr];
            const dateObj = new Date(`${dateStr}T00:00:00`);
            const isToday = new Date().toISOString().split('T')[0] === dateStr;

            return (
              <div
                key={dateStr}
                className={`bg-white rounded-3xl border shadow-sm p-6 ${
                  isToday ? 'border-indigo-300 ring-2 ring-indigo-500/10' : 'border-slate-100'
                }`}
              >
                {/* Day Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                  <div className="flex items-center space-x-3">
                    <div
                      className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center font-bold shadow-sm ${
                        isToday
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <span className="text-[10px] uppercase tracking-wider font-semibold">
                        {dateObj.toLocaleDateString('en-US', { weekday: 'short' })}
                      </span>
                      <span className="text-base leading-none">{dateObj.getDate()}</span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                        {isToday && (
                          <span className="ml-2 text-xs font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
                            Today
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {daySessions.length} session{daySessions.length > 1 ? 's' : ''} planned •{' '}
                        {daySessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0)} mins total
                      </p>
                    </div>
                  </div>
                </div>

                {/* Day Session Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {daySessions.map((sess) => {
                    const startStr = new Date(sess.startTime).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    });
                    const endStr = new Date(sess.endTime).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    });

                    return (
                      <div
                        key={sess._id}
                        className={`p-4 rounded-2xl border transition flex flex-col justify-between ${
                          sess.status === 'Completed'
                            ? 'bg-emerald-50/40 border-emerald-200/60'
                            : sess.status === 'Missed'
                            ? 'bg-rose-50/40 border-rose-200/60'
                            : sess.status === 'Skipped'
                            ? 'bg-slate-50 border-slate-200 opacity-60'
                            : sess.sessionType === 'Quiz'
                            ? 'bg-purple-50/40 border-purple-200/80 hover:border-purple-300 shadow-xs'
                            : 'bg-white border-slate-200/80 hover:border-indigo-300'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${
                              sess.sessionType === 'Quiz'
                                ? 'text-purple-700 bg-purple-100/70'
                                : 'text-indigo-600 bg-indigo-50'
                            }`}>
                              {startStr} - {endStr}
                            </span>
                            <div className="flex items-center space-x-1.5">
                              {sess.sessionType === 'Quiz' && (
                                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                                  Quiz
                                </span>
                              )}
                              <Badge
                                variant={
                                  sess.status === 'Completed'
                                    ? 'success'
                                    : sess.status === 'Missed'
                                    ? 'danger'
                                    : 'default'
                                }
                                size="sm"
                              >
                                {sess.status}
                              </Badge>
                            </div>
                          </div>

                          <h4 className="text-sm font-bold text-slate-900 leading-snug mb-1">
                            {sess.title}
                          </h4>

                          <p className="text-xs text-slate-500 line-clamp-2 mb-3">
                            {sess.notes || `${sess.sessionType} block • ${sess.durationMinutes} mins`}
                          </p>

                          {sess.sessionType === 'Quiz' && (
                            <Link
                              to={sess.quizId ? `/quizzes/${sess.quizId?._id || sess.quizId}/attempt` : `/quizzes`}
                              className="inline-flex items-center text-xs font-semibold text-purple-700 hover:text-purple-900 bg-purple-100/70 hover:bg-purple-100 px-3 py-1.5 rounded-xl border border-purple-200 transition mb-3"
                            >
                              <HelpCircle className="w-3.5 h-3.5 mr-1 text-purple-600" />
                              Take Chapter Quiz <ArrowRight className="w-3 h-3 ml-1" />
                            </Link>
                          )}
                        </div>

                        {/* Status Controls */}
                        <div className="flex items-center justify-between pt-3 border-t border-slate-100/80">
                          <div className="flex items-center space-x-1">
                            <button
                              onClick={() => handleUpdateStatus(sess._id, 'Completed')}
                              className={`p-1.5 rounded-lg text-xs font-medium transition ${
                                sess.status === 'Completed'
                                  ? 'text-emerald-700 bg-emerald-100'
                                  : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                              }`}
                              title="Mark Completed"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(sess._id, 'Skipped')}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
                              title="Skip Session"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </div>

                          <button
                            onClick={() => handleDeleteSession(sess._id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                            title="Delete Session"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={CalendarDays}
          title="No study timetable active"
          description="Use the AI timetable generator to build a customized study plan tailored to your subjects, deadlines, and preferred hours."
          actionText="Generate AI Timetable"
          onAction={() => setGenerateModalOpen(true)}
        />
      )}

      {/* Modal: Generate AI Timetable */}
      <Modal
        isOpen={generateModalOpen}
        onClose={() => setGenerateModalOpen(false)}
        title="Generate AI Study Timetable"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            The intelligent planner evaluates your syllabus difficulty, imminent assignment deadlines, and
            daily target study hours to schedule structured, conflict-free study sessions with built-in breaks.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Plan Duration (Days Ahead)
            </label>
            <select
              value={daysAhead}
              onChange={(e) => setDaysAhead(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value={3}>Next 3 Days</option>
              <option value={7}>Full Week (7 Days)</option>
              <option value={14}>Next 2 Weeks (14 Days)</option>
            </select>
          </div>

          <div className="flex items-center space-x-2 pt-2">
            <input
              type="checkbox"
              id="clearExisting"
              checked={clearExisting}
              onChange={(e) => setClearExisting(e.target.checked)}
              className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
            />
            <label htmlFor="clearExisting" className="text-xs text-slate-700 font-medium">
              Replace existing scheduled sessions in this date window
            </label>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              onClick={() => setGenerateModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md transition disabled:opacity-50 flex items-center"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              {generating ? 'Generating Schedule...' : 'Generate Plan'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Timetable;
