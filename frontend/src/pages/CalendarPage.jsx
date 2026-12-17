import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Plus,
  Clock,
  CheckSquare,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Award,
  CheckCircle2,
} from 'lucide-react';
import api from '../api/client.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import Modal from '../components/common/Modal.jsx';
import Badge from '../components/common/Badge.jsx';

export const CalendarPage = () => {
  const [data, setData] = useState({ customEvents: [], allEvents: [], upcomingExams: [] });
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    eventType: 'Exam',
    startTime: new Date().toISOString().split('T')[0] + 'T09:00',
    endTime: new Date().toISOString().split('T')[0] + 'T12:00',
    subjectId: '',
    isExam: true,
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [calRes, subRes] = await Promise.all([
        api.get('/calendar'),
        api.get('/subjects'),
      ]);
      setData(calRes.data || { customEvents: [], allEvents: [], upcomingExams: [] });
      setSubjects(subRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    try {
      await api.post('/calendar', formData);
      setModalOpen(false);
      loadData();
    } catch (err) {
      alert(err.message || 'Error scheduling event.');
    }
  };

  const handleToggleChecklist = async (examId, itemIdx, currentStatus) => {
    try {
      const exam = data.upcomingExams.find((e) => e._id === examId);
      if (!exam) return;

      const updatedChecklist = [...(exam.examChecklist || [])];
      updatedChecklist[itemIdx].completed = !currentStatus;

      await api.put(`/calendar/${examId}`, { examChecklist: updatedChecklist });
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  // Build calendar days for the current month
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  // Get events on a specific day (1 to daysInMonth)
  const getEventsForDay = (dayNum) => {
    const targetDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    return data.allEvents.filter((ev) => {
      const evDateStr = new Date(ev.startTime).toISOString().split('T')[0];
      return evDateStr === targetDateStr;
    });
  };

  if (loading && data.allEvents.length === 0) {
    return <LoadingSpinner text="Loading academic calendar..." />;
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Calendar & Academic Planner</h1>
          <p className="text-sm text-slate-500">
            Synchronized timetable sessions, assignment due dates, and major examination countdowns.
          </p>
        </div>

        <button
          onClick={() => {
            setFormData({
              title: '',
              description: '',
              eventType: 'Exam',
              startTime: new Date().toISOString().split('T')[0] + 'T09:00',
              endTime: new Date().toISOString().split('T')[0] + 'T12:00',
              subjectId: subjects[0]?._id || '',
              isExam: true,
            });
            setModalOpen(true);
          }}
          className="inline-flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 mr-2" />
          Schedule Event / Exam
        </button>
      </div>

      {/* Upcoming Exams Countdown & Checklist Ticker */}
      {data.upcomingExams && data.upcomingExams.length > 0 && (
        <div className="bg-gradient-to-r from-rose-950 via-slate-900 to-indigo-950 p-6 rounded-3xl text-white shadow-xl space-y-4 border border-rose-800/30">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold tracking-tight flex items-center">
              <Award className="w-5 h-5 mr-2 text-rose-400" />
              Upcoming Examinations Countdown
            </h2>
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-300 bg-rose-500/20 px-3 py-1 rounded-full border border-rose-500/30">
              Exam Alert
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.upcomingExams.map((exam) => (
              <div
                key={exam._id}
                className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-rose-300">{exam.subjectId?.name || 'Exam'}</span>
                    <span className="text-lg font-extrabold text-white">
                      {exam.daysLeft} {exam.daysLeft === 1 ? 'day' : 'days'} left
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{exam.title}</h3>
                  <p className="text-xs text-slate-300 mt-1">
                    {new Date(exam.startTime).toLocaleDateString([], { month: 'short', day: 'numeric' })} at{' '}
                    {new Date(exam.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>

                {/* Exam checklist */}
                {exam.examChecklist && exam.examChecklist.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-white/10">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Checklist:</span>
                    {exam.examChecklist.map((item, idx) => (
                      <div
                        key={idx}
                        onClick={() => handleToggleChecklist(exam._id, idx, item.completed)}
                        className="flex items-center space-x-2 text-xs cursor-pointer select-none"
                      >
                        <div
                          className={`w-4 h-4 rounded flex items-center justify-center transition ${
                            item.completed ? 'bg-emerald-500 text-white' : 'border border-white/40'
                          }`}
                        >
                          {item.completed && <CheckCircle2 className="w-3 h-3" />}
                        </div>
                        <span className={item.completed ? 'line-through text-slate-400' : 'text-slate-200'}>
                          {item.item}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Month Calendar Grid */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
        {/* Month Navigation */}
        <div className="flex items-center justify-between pb-2">
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">{monthName}</h2>
          <div className="flex items-center space-x-1">
            <button
              onClick={prevMonth}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => setCurrentDate(new Date())}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
            >
              Today
            </button>
            <button
              onClick={nextMonth}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Weekday Header */}
        <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold uppercase tracking-wider text-slate-400 py-2 border-b border-slate-100">
          <span>Sun</span>
          <span>Mon</span>
          <span>Tue</span>
          <span>Wed</span>
          <span>Thu</span>
          <span>Fri</span>
          <span>Sat</span>
        </div>

        {/* Days Matrix */}
        <div className="grid grid-cols-7 gap-2">
          {/* Empty prefix slots */}
          {Array.from({ length: firstDayIndex }).map((_, i) => (
            <div key={`empty-${i}`} className="min-h-[90px] p-2 bg-slate-50/50 rounded-2xl" />
          ))}

          {/* Days */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const dayEvents = getEventsForDay(dayNum);
            const isToday =
              new Date().getFullYear() === year &&
              new Date().getMonth() === month &&
              new Date().getDate() === dayNum;

            return (
              <div
                key={dayNum}
                className={`min-h-[95px] p-2 rounded-2xl border transition flex flex-col justify-between ${
                  isToday
                    ? 'bg-indigo-50/50 border-indigo-300 ring-2 ring-indigo-500/10'
                    : 'bg-white border-slate-100 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      isToday ? 'bg-indigo-600 text-white' : 'text-slate-700'
                    }`}
                  >
                    {dayNum}
                  </span>
                  {dayEvents.length > 0 && (
                    <span className="text-[10px] font-bold text-indigo-600">
                      {dayEvents.length}
                    </span>
                  )}
                </div>

                <div className="space-y-1 mt-1 overflow-hidden">
                  {dayEvents.slice(0, 2).map((ev, evIdx) => (
                    <div
                      key={evIdx}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold truncate ${
                        ev.eventType === 'Exam'
                          ? 'bg-rose-100 text-rose-700'
                          : ev.eventType === 'Assignment'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      {ev.title}
                    </div>
                  ))}
                  {dayEvents.length > 2 && (
                    <span className="text-[9px] text-slate-400 pl-1 block">
                      +{dayEvents.length - 2} more
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal: Create Event */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Event or Exam">
        <form onSubmit={handleCreateEvent} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Event Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Midterm Examination - Cloud Computing"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Event Type
              </label>
              <select
                value={formData.eventType}
                onChange={(e) => {
                  const val = e.target.value;
                  setFormData({ ...formData, eventType: val, isExam: val === 'Exam' });
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="Exam">Exam (with Countdown)</option>
                <option value="Lecture">Lecture / Class</option>
                <option value="StudySession">Study Session</option>
                <option value="Revision">Revision Session</option>
                <option value="Custom">Custom Event</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Subject
              </label>
              <select
                value={formData.subjectId}
                onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="">-- General Academic --</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Start Date & Time *
              </label>
              <input
                type="datetime-local"
                required
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                End Date & Time *
              </label>
              <input
                type="datetime-local"
                required
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm"
            >
              Save Event
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default CalendarPage;
