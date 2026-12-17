import React, { useState, useEffect } from 'react';
import {
  Target,
  Plus,
  Flame,
  CheckCircle2,
  Clock,
  Sparkles,
  Award,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import api from '../api/client.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import Modal from '../components/common/Modal.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export const GoalsHabits = () => {
  const [goals, setGoals] = useState([]);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    goalType: 'DailyHours',
    targetValue: 4,
    unit: 'hours',
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [goalRes, progRes] = await Promise.all([
        api.get('/goals'),
        api.get('/progress'),
      ]);
      setGoals(goalRes.data || []);
      setProgress(progRes.data?.overall || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/goals', formData);
      setModalOpen(false);
      loadData();
    } catch (err) {
      alert(err.message || 'Error saving goal.');
    }
  };

  const handleDelete = async (id) => {
    if (confirm('Delete this study goal?')) {
      try {
        await api.delete(`/goals/${id}`);
        loadData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (loading && goals.length === 0) {
    return <LoadingSpinner text="Loading study goals & habits..." />;
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Study Goals & Habits</h1>
          <p className="text-sm text-slate-500">
            Define daily and weekly learning targets, track habits, and maintain active study streaks.
          </p>
        </div>

        <button
          onClick={() => {
            setFormData({
              title: '',
              goalType: 'DailyHours',
              targetValue: 4,
              unit: 'hours',
              endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            });
            setModalOpen(true);
          }}
          className="inline-flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 mr-2" />
          Set New Goal
        </button>
      </div>

      {/* Habit Streak Highlight Card */}
      <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 p-6 rounded-3xl text-white shadow-xl flex items-center justify-between">
        <div className="space-y-1">
          <span className="text-xs uppercase font-bold tracking-wider text-amber-100 flex items-center">
            <Flame className="w-4 h-4 mr-1.5 fill-current" /> Study Streak
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight">
            {progress?.studyStreakDays || 0} Consecutive Days
          </h2>
          <p className="text-xs text-amber-100/90 leading-relaxed max-w-md">
            Log at least one active study session each day to keep your learning momentum alive!
          </p>
        </div>

        <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-inner hidden sm:flex">
          <Flame className="w-9 h-9 fill-current" />
        </div>
      </div>

      {/* Goals Grid */}
      {goals.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {goals.map((goal) => {
            const isCompleted = goal.currentValue >= goal.targetValue;
            const progressPct = goal.progressPercentage || 0;

            return (
              <div
                key={goal._id}
                className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm card-hover flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant={isCompleted ? 'success' : 'primary'} size="sm">
                      {goal.goalType}
                    </Badge>
                    <span className="text-xs text-slate-400">
                      Target: {new Date(goal.endDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 leading-snug">{goal.title}</h3>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-600">Progress</span>
                      <span className="text-indigo-600 font-bold">{progressPct}%</span>
                    </div>

                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isCompleted ? 'bg-emerald-500' : 'bg-indigo-600'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>

                    <p className="text-xs text-slate-400">
                      {goal.currentValue} / {goal.targetValue} {goal.unit}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <span
                    className={`text-xs font-semibold flex items-center ${
                      isCompleted ? 'text-emerald-600' : 'text-slate-500'
                    }`}
                  >
                    {isCompleted ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 mr-1.5" /> Goal Achieved!
                      </>
                    ) : (
                      'In Progress'
                    )}
                  </span>

                  <button
                    onClick={() => handleDelete(goal._id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Target}
          title="No active study goals"
          description="Set study goals (e.g. 20 hours of study this week, or 10 quizzes practiced) to build consistent study habits."
          actionText="Set First Goal"
          onAction={() => setModalOpen(true)}
        />
      )}

      {/* Modal: Set Goal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Set Study Target Goal">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Goal Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Complete 15 Hours of Algorithms Study"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Goal Category
              </label>
              <select
                value={formData.goalType}
                onChange={(e) => {
                  const val = e.target.value;
                  let u = 'hours';
                  if (val === 'TopicsCompleted') u = 'topics';
                  if (val === 'QuizScore') u = 'quizzes';
                  if (val === 'TasksCompleted') u = 'tasks';
                  setFormData({ ...formData, goalType: val, unit: u });
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="DailyHours">Daily Study Hours</option>
                <option value="WeeklyHours">Weekly Study Hours</option>
                <option value="TopicsCompleted">Topics Completed</option>
                <option value="QuizScore">Quiz Practices</option>
                <option value="TasksCompleted">Assignments Completed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Target Value ({formData.unit}) *
              </label>
              <input
                type="number"
                min={1}
                required
                value={formData.targetValue}
                onChange={(e) => setFormData({ ...formData, targetValue: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Target End Date *
            </label>
            <input
              type="date"
              required
              value={formData.endDate}
              onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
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
              Activate Goal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default GoalsHabits;
