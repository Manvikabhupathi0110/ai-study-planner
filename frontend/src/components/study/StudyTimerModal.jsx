import React, { useState, useEffect } from 'react';
import { Play, Pause, Square, Clock, BookOpen, CheckCircle, RotateCcw } from 'lucide-react';
import Modal from '../common/Modal.jsx';
import api from '../../api/client.js';

export const StudyTimerModal = ({ isOpen, onClose, onSessionSaved }) => {
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [notes, setNotes] = useState('');

  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [timerMode, setTimerMode] = useState('stopwatch'); // 'stopwatch' or 'pomodoro'
  const [pomoMinutes, setPomoMinutes] = useState(25);

  // Load subjects
  useEffect(() => {
    if (isOpen) {
      api.get('/subjects').then((res) => {
        setSubjects(res.data || []);
        if (res.data?.length > 0 && !selectedSubject) {
          setSelectedSubject(res.data[0]._id);
        }
      }).catch(console.error);
    }
  }, [isOpen]);

  // Load topics for selected subject
  useEffect(() => {
    if (selectedSubject) {
      api.get(`/topics?subjectId=${selectedSubject}`).then((res) => {
        setTopics(res.data || []);
        if (res.data?.length > 0) {
          setSelectedTopic(res.data[0]._id);
        } else {
          setSelectedTopic('');
        }
      }).catch(console.error);
    } else {
      setTopics([]);
      setSelectedTopic('');
    }
  }, [selectedSubject]);

  // Timer tick
  useEffect(() => {
    let interval = null;
    if (isActive) {
      interval = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isActive]);

  const toggleTimer = () => setIsActive(!isActive);

  const resetTimer = () => {
    setIsActive(false);
    setSeconds(0);
  };

  const handleFinishSession = async () => {
    if (seconds < 10) {
      alert('Study session too brief to record (minimum 10 seconds).');
      return;
    }

    setSaving(true);
    try {
      const durationMinutes = Math.max(1, Math.round(seconds / 60));
      const res = await api.post('/study-sessions', {
        subjectId: selectedSubject || null,
        topicId: selectedTopic || null,
        durationMinutes,
        notes,
        status: 'Completed',
      });

      if (onSessionSaved) onSessionSaved(res.data);
      resetTimer();
      setNotes('');
      onClose();
    } catch (err) {
      alert(`Failed to save study session: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const formatTime = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;

    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(remMins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Active Study Session Timer" maxWidth="max-w-lg">
      <div className="flex flex-col items-center space-y-6">
        {/* Digital Clock Display */}
        <div className="w-full flex flex-col items-center justify-center p-8 bg-gradient-to-b from-indigo-50/50 to-slate-50 border border-indigo-100/60 rounded-3xl shadow-sm">
          <span className="text-5xl font-extrabold tracking-tight font-mono text-indigo-950 mb-2">
            {formatTime(seconds)}
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 bg-indigo-100/80 px-3 py-1 rounded-full">
            {isActive ? 'Session in Progress' : seconds > 0 ? 'Paused' : 'Ready to Start'}
          </span>
        </div>

        {/* Controls */}
        <div className="flex items-center space-x-3">
          <button
            onClick={toggleTimer}
            className={`inline-flex items-center px-6 py-3 rounded-2xl text-base font-semibold shadow-md transition ${
              isActive
                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
          >
            {isActive ? (
              <>
                <Pause className="w-5 h-5 mr-2" /> Pause
              </>
            ) : (
              <>
                <Play className="w-5 h-5 mr-2" /> Start Studying
              </>
            )}
          </button>

          {seconds > 0 && (
            <>
              <button
                onClick={resetTimer}
                title="Reset timer"
                className="p-3 text-slate-500 hover:bg-slate-100 rounded-2xl transition border border-slate-200"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
              <button
                onClick={handleFinishSession}
                disabled={saving}
                className="inline-flex items-center px-5 py-3 rounded-2xl text-base font-semibold shadow-md bg-emerald-600 hover:bg-emerald-700 text-white transition disabled:opacity-50"
              >
                <CheckCircle className="w-5 h-5 mr-2" />
                {saving ? 'Saving...' : 'Finish & Save'}
              </button>
            </>
          )}
        </div>

        {/* Subject & Topic Selectors */}
        <div className="w-full space-y-4 text-left border-t border-slate-100 pt-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Select Subject
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            >
              <option value="">-- General Study (No Specific Subject) --</option>
              {subjects.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {sub.name} {sub.code ? `(${sub.code})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Select Topic (Optional)
            </label>
            <select
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              disabled={topics.length === 0}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="">-- Entire Subject / General --</option>
              {topics.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name} ({t.difficulty})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Session Notes
            </label>
            <input
              type="text"
              placeholder="e.g. Read chapters 3 & 4, solved 10 practice problems"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default StudyTimerModal;
