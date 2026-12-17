import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Clock,
  Award,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Calendar,
  Layers,
  Flame,
  Trophy,
  Activity,
  CheckSquare,
  HelpCircle,
  FileCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../api/client.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import Badge from '../components/common/Badge.jsx';

export const ProgressAnalytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/progress');
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return <LoadingSpinner text="Analyzing your academic progress metrics..." />;
  }

  const overall = data?.overall || {};
  const streakStats = data?.streakStats || {};
  const heatmap = streakStats.activityHeatmap || [];
  const recentActivities = streakStats.recentActivities || [];
  const subjects = data?.subjectProgress || [];
  const trend = data?.studyHoursTrend || [];
  const weakTopics = data?.weakTopics || [];

  const currentStreak = streakStats.currentStreak ?? overall.studyStreakDays ?? 0;
  const highestStreak = streakStats.highestStreak ?? overall.highestStreak ?? currentStreak;
  const totalActiveDays = streakStats.totalActiveDays ?? overall.totalActiveDays ?? 0;

  const getActivityIcon = (type) => {
    switch (type) {
      case 'TopicCompletion':
        return <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />;
      case 'ChapterCompletion':
        return <Layers className="w-3.5 h-3.5 text-purple-600" />;
      case 'QuizAttempt':
        return <HelpCircle className="w-3.5 h-3.5 text-sky-600" />;
      case 'StudySession':
        return <Clock className="w-3.5 h-3.5 text-emerald-600" />;
      case 'TaskCompletion':
        return <CheckSquare className="w-3.5 h-3.5 text-amber-600" />;
      default:
        return <Activity className="w-3.5 h-3.5 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Progress Tracking & Analytics</h1>
        <p className="text-sm text-slate-500">
          Syllabus completion, study consistency streaks, quiz performance, and active study day heatmap.
        </p>
      </div>

      {/* Top High-level KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Syllabus
          </span>
          <div className="my-2">
            <span className="text-3xl font-bold text-slate-900">
              {overall.overallSyllabusPercentage || 0}%
            </span>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            {overall.completedTopics || 0} / {overall.totalTopics || 0} topics completed
          </span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Study Hours
          </span>
          <div className="my-2">
            <span className="text-3xl font-bold text-indigo-600">
              {overall.totalStudyHours || 0}
            </span>
            <span className="text-xs font-semibold text-slate-400 ml-1">hours</span>
          </div>
          <span className="text-xs text-slate-500 font-medium">Recorded via Study Timer</span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Average Quiz Score
          </span>
          <div className="my-2">
            <span className="text-3xl font-bold text-emerald-600">
              {overall.averageQuizScore || 0}%
            </span>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Across {overall.totalQuizzesAttempted || 0} test attempts
          </span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Current Streak
          </span>
          <div className="my-2 flex items-baseline space-x-1.5">
            <span className="text-3xl font-bold text-amber-500">
              {currentStreak}
            </span>
            <span className="text-xs font-semibold text-slate-400">days</span>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Peak record: <span className="font-semibold text-amber-700">{highestStreak} days</span>
          </span>
        </div>
      </div>

      {/* HIGHEST STREAK & CONSISTENCY HERO SECTION */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center">
              <Flame className="w-5 h-5 mr-2 text-amber-500" />
              Learning Consistency & Streak Tracking
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Streaks require qualifying academic activities: completing topics, finishing chapters, taking quizzes, or logging timer sessions.
            </p>
          </div>
          <Badge variant="indigo" size="md">
            Qualifying Activity Only
          </Badge>
        </div>

        {/* 3 Metric Cards: Current Streak, Highest Streak, Total Active Days */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Current Streak */}
          <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/70 flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm shadow-amber-500/30">
              <Flame className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 block">
                Current Streak
              </span>
              <div className="flex items-baseline space-x-1">
                <span className="text-2xl font-extrabold text-slate-900">{currentStreak}</span>
                <span className="text-xs font-medium text-slate-500">consecutive days</span>
              </div>
            </div>
          </div>

          {/* Highest Streak (Preserved Historical Peak) */}
          <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-200/70 flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-indigo-600/30">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 block">
                Highest Streak Record
              </span>
              <div className="flex items-baseline space-x-1">
                <span className="text-2xl font-extrabold text-slate-900">{highestStreak}</span>
                <span className="text-xs font-medium text-slate-500">days (all-time peak)</span>
              </div>
            </div>
          </div>

          {/* Total Active Days */}
          <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200/70 flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-emerald-600/30">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 block">
                Total Active Days
              </span>
              <div className="flex items-baseline space-x-1">
                <span className="text-2xl font-extrabold text-slate-900">{totalActiveDays}</span>
                <span className="text-xs font-medium text-slate-500">lifetime days</span>
              </div>
            </div>
          </div>
        </div>

        {/* 35-Day Activity Calendar Heatmap */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center">
              <Activity className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
              Activity Heatmap (Last 5 Weeks / 35 Days)
            </h3>
            <div className="flex items-center space-x-3 text-[11px] text-slate-500">
              <span className="flex items-center space-x-1">
                <span className="w-3 h-3 rounded bg-slate-100 border border-slate-200 block" />
                <span>Inactive</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-3 h-3 rounded bg-emerald-500 block" />
                <span>Active Learning</span>
              </span>
            </div>
          </div>

          {/* Heatmap Grid */}
          <div className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/70 overflow-x-auto">
            <div className="grid grid-cols-7 gap-2 min-w-[320px]">
              {heatmap.map((item, idx) => {
                const dateObj = new Date(item.date);
                const formatted = dateObj.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                });

                return (
                  <div
                    key={idx}
                    className={`p-2 rounded-xl text-center transition group relative cursor-default ${
                      item.isActive
                        ? 'bg-emerald-500 text-white shadow-2xs font-bold'
                        : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-100'
                    }`}
                    title={`${item.date}: ${item.isActive ? 'Active Learning Day' : 'No Activity'}`}
                  >
                    <span className="text-[10px] block opacity-80 uppercase tracking-tight">
                      {item.dayName}
                    </span>
                    <span className="text-xs block mt-0.5 font-mono">
                      {formatted.split(' ')[1]}
                    </span>

                    {item.isActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-white mx-auto mt-1 block" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent Qualifying Activities Feed */}
        {recentActivities.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Recent Qualifying Learning Activities
            </h3>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {recentActivities.map((act, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-slate-50/60 border border-slate-100 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                    {getActivityIcon(act.activityType)}
                    <span className="font-medium text-slate-800 truncate">{act.title}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0 font-mono">
                    {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {act.date}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Study Hours Trend Visual Chart */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center">
              <Clock className="w-4 h-4 mr-2 text-indigo-600" />
              Study Hours Trend (Last 7 Days)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Recorded study time logged by day</p>
          </div>
        </div>

        <div className="h-64 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} unit="h" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderRadius: '12px',
                  border: 'none',
                  color: '#fff',
                  fontSize: '12px',
                }}
                formatter={(val) => [`${val} hours`, 'Study Time']}
              />
              <Bar dataKey="hours" fill="#4F46E5" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Two Columns: Subject-wise Syllabus Completion & Weak Topics Detection */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Subject-wise Syllabus Progress */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
          <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center">
            <BookOpen className="w-4 h-4 mr-2 text-indigo-600" />
            Subject-wise Completion
          </h2>

          <div className="space-y-4">
            {subjects.map((sub) => (
              <div key={sub.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-800">{sub.name}</span>
                  <span className="text-indigo-600 font-bold">{sub.percentage}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${sub.percentage}%`,
                      backgroundColor: sub.color || '#4F46E5',
                    }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>{sub.completedTopics} / {sub.totalTopics} topics</span>
                  <span>{sub.studyHours}h studied</span>
                </div>
              </div>
            ))}

            {subjects.length === 0 && (
              <p className="text-xs text-slate-400 italic text-center py-6">
                No subjects enrolled yet. Add your semester subjects to track syllabus completion.
              </p>
            )}
          </div>
        </div>

        {/* Weak Topics Detection */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center">
              <AlertTriangle className="w-4 h-4 mr-2 text-amber-500" />
              Targeted Weak Topics (&lt; 60% Accuracy)
            </h2>
            <Badge variant="warning" size="sm">
              Quiz Analytics
            </Badge>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Topics where your test accuracy is below 60% across multiple quiz attempts. Not studied topics are excluded.
          </p>

          <div className="space-y-3">
            {weakTopics.map((item, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200/70 flex items-center justify-between"
              >
                <div>
                  <h4 className="text-xs font-bold text-slate-900">{item.topicName}</h4>
                  <span className="text-[11px] text-slate-500">
                    {item.subjectName} • {item.attempts} questions tested
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-extrabold text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded-lg">
                    {item.accuracy}% Accuracy
                  </span>
                </div>
              </div>
            ))}

            {weakTopics.length === 0 && (
              <div className="p-8 text-center text-slate-400 text-xs">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                <p className="font-semibold text-slate-700">No weak topics identified!</p>
                <p className="mt-1">Keep attempting chapter quizzes to assess conceptual mastery.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProgressAnalytics;
