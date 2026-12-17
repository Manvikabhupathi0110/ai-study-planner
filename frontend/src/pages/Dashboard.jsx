import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  CheckSquare,
  Bot,
  HelpCircle,
  FileText,
  RotateCcw,
  Clock,
  Flame,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Calendar,
  Layers,
  Award,
  Bookmark,
  ThumbsUp,
  PlusCircle,
  RefreshCw,
  X,
  Compass,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../api/client.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Modal from '../components/common/Modal.jsx';

export const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshingRecs, setRefreshingRecs] = useState(false);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState('All');

  // Learning Path Modal State
  const [selectedRecForModal, setSelectedRecForModal] = useState(null);
  const [enrollingRecId, setEnrollingRecId] = useState(null);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [progRes, recRes] = await Promise.all([
        api.get('/progress'),
        api.get('/recommendations'),
      ]);
      setData(progRes.data);
      setRecommendations(recRes.data || []);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();

    window.addEventListener('study-session-saved', loadDashboardData);
    return () => window.removeEventListener('study-session-saved', loadDashboardData);
  }, []);

  const handleRefreshRecommendations = async () => {
    try {
      setRefreshingRecs(true);
      const res = await api.post('/recommendations/refresh');
      setRecommendations(res.data || []);
    } catch (err) {
      console.warn('Failed to refresh recommendations:', err);
    } finally {
      setRefreshingRecs(false);
    }
  };

  const handleStatusUpdate = async (recId, newStatus) => {
    try {
      const res = await api.patch(`/recommendations/${recId}/status`, { status: newStatus });
      setRecommendations((prev) =>
        prev.map((r) => (r._id === recId ? { ...r, status: newStatus } : r))
      );
    } catch (err) {
      console.error('Failed to update recommendation status:', err);
    }
  };

  const handleEnrollAsSubject = async (rec) => {
    try {
      setEnrollingRecId(rec._id);
      const res = await api.post(`/recommendations/${rec._id}/create-subject`);
      if (res.data?.subject?._id) {
        setSelectedRecForModal(null);
        navigate(`/subjects/${res.data.subject._id}`);
      } else {
        loadDashboardData();
      }
    } catch (err) {
      alert(`Enrollment failed: ${err.message}`);
    } finally {
      setEnrollingRecId(null);
    }
  };

  const handleActionRecommendation = async (rec) => {
    try {
      await api.patch(`/recommendations/${rec._id}/action`);
      if (rec.actionType === 'PracticeQuiz') navigate('/quizzes');
      else if (rec.actionType === 'CompleteTask') navigate('/tasks');
      else if (rec.actionType === 'ReviseTopic') navigate('/revision');
      else if (rec.actionType === 'ScheduleSession') navigate('/timetable');
      else navigate('/subjects');
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading your academic dashboard..." />;
  }

  const overall = data?.overall || {};
  const todayDateStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const categories = [
    'All',
    'Computer Science & IT',
    'Electronics & Communication',
    'Electrical & Electronics',
    'Mechanical Engineering',
    'Civil Engineering',
    'Chemical Engineering',
    'Emerging & Interdisciplinary',
  ];

  const filteredRecommendations = recommendations.filter((rec) => {
    if (activeCategoryFilter === 'All') return true;
    return (
      (rec.interestCategory || '').toLowerCase() === activeCategoryFilter.toLowerCase()
    );
  });

  return (
    <div className="space-y-8 pb-12">
      {/* Human-Centered Clean Academic Welcome Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
            <Calendar className="w-3.5 h-3.5" />
            <span>{todayDateStr}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Welcome back, {user?.name || 'Student'}
          </h1>
          <p className="text-sm text-slate-500 leading-relaxed">
            {overall.totalTopics > 0
              ? `You have covered ${overall.overallSyllabusPercentage}% of your total course curriculum with ${overall.totalStudyHours} hours logged.`
              : 'Add your semester subjects to start organizing syllabus chapters, topics, and automated study schedules.'}
          </p>
        </div>

        <div className="flex items-center space-x-3 shrink-0">
          <Link
            to="/timetable"
            className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition shadow-xs flex items-center space-x-2"
          >
            <CalendarDays className="w-4 h-4" />
            <span>Smart Timetable</span>
          </Link>
          <Link
            to="/subjects"
            className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200/80 transition"
          >
            Manage Subjects
          </Link>
        </div>
      </div>

      {/* KPI Overview Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Metric 1: Overall Syllabus Progress */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Syllabus Completion
            </span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div>
            <span className="text-2xl sm:text-3xl font-bold text-slate-900">
              {overall.overallSyllabusPercentage || 0}%
            </span>
            <p className="text-xs text-slate-500 mt-1">
              {overall.completedTopics || 0} of {overall.totalTopics || 0} topics mastered
            </p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${overall.overallSyllabusPercentage || 0}%` }}
            />
          </div>
        </div>

        {/* Metric 2: Total Study Time */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Study Hours
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div>
            <span className="text-2xl sm:text-3xl font-bold text-slate-900">
              {overall.totalStudyHours || 0}
              <span className="text-sm font-medium text-slate-400 ml-1">hrs</span>
            </span>
            <p className="text-xs text-slate-500 mt-1">Recorded via Study Timer</p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
            <div className="bg-emerald-500 h-full rounded-full w-full opacity-60" />
          </div>
        </div>

        {/* Metric 3: Study Streak & Highest Streak */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Study Streak
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div>
            <span className="text-2xl sm:text-3xl font-bold text-slate-900">
              {overall.studyStreakDays || 0}
              <span className="text-sm font-medium text-slate-400 ml-1">days</span>
            </span>
            <p className="text-xs text-slate-500 mt-1">
              Peak: <span className="font-semibold text-amber-700">{overall.highestStreak || overall.studyStreakDays || 0} days</span>
            </p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
            <div className="bg-amber-500 h-full rounded-full w-full opacity-60" />
          </div>
        </div>

        {/* Metric 4: Tasks Pending */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Pending Tasks
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <div>
            <span className="text-2xl sm:text-3xl font-bold text-slate-900">
              {data?.tasksSummary?.pending || 0}
            </span>
            <p className="text-xs text-rose-600 mt-1 font-medium">
              {data?.tasksSummary?.overdue || 0} overdue
            </p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
            <div className="bg-rose-500 h-full rounded-full w-full opacity-60" />
          </div>
        </div>
      </div>

      {/* RECOMMENDED FOR YOU (Interest-Based & Progress-Driven) */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <Compass className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                Recommended for You
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Personalized tracks curated from your profile interests and learning performance.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleRefreshRecommendations}
              disabled={refreshingRecs}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition"
              title="Refresh Recommendations"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingRecs ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <Link
              to="/settings"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 px-2 py-1"
            >
              Edit Interests
            </Link>
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition cursor-pointer ${
                activeCategoryFilter === cat
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Recommendation Cards Grid */}
        {filteredRecommendations.length === 0 ? (
          <div className="p-8 text-center bg-slate-50/60 rounded-2xl border border-slate-100">
            <Compass className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-700">No tracks found in this category.</p>
            <p className="text-xs text-slate-400 mt-1">
              Select another domain or configure your Areas of Interest in Profile Settings.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredRecommendations.slice(0, 6).map((rec) => {
              const isSaved = rec.status === 'Saved';
              const isInterested = rec.status === 'Interested';

              return (
                <div
                  key={rec._id}
                  className="bg-white p-5 rounded-2xl border border-slate-200/90 hover:border-indigo-200 transition-all shadow-2xs hover:shadow-xs flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2.5">
                    {/* Header tags */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {rec.interestCategory && (
                          <Badge variant="indigo" size="sm">
                            {rec.interestCategory}
                          </Badge>
                        )}
                        {rec.difficulty && (
                          <Badge variant="default" size="sm">
                            {rec.difficulty}
                          </Badge>
                        )}
                        {rec.estimatedDuration && (
                          <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                            {rec.estimatedDuration}
                          </span>
                        )}
                      </div>

                      {/* Save & Interested Quick Actions */}
                      <div className="flex items-center space-x-1 shrink-0">
                        <button
                          onClick={() => handleStatusUpdate(rec._id, isSaved ? 'Active' : 'Saved')}
                          className={`p-1.5 rounded-lg border transition ${
                            isSaved
                              ? 'bg-indigo-50 border-indigo-200 text-indigo-600'
                              : 'border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-50'
                          }`}
                          title={isSaved ? 'Saved to Bookmarks' : 'Save for later'}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-indigo-600' : ''}`} />
                        </button>
                        <button
                          onClick={() => handleStatusUpdate(rec._id, isInterested ? 'Active' : 'Interested')}
                          className={`p-1.5 rounded-lg border transition ${
                            isInterested
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                              : 'border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-50'
                          }`}
                          title={isInterested ? 'Marked Interested' : 'Mark as Interested'}
                        >
                          <ThumbsUp className={`w-3.5 h-3.5 ${isInterested ? 'fill-emerald-600' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                        {rec.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed line-clamp-2">
                        {rec.description}
                      </p>
                    </div>

                    {/* Why Recommended Callout */}
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 text-[11px] text-slate-600">
                      <span className="font-semibold text-slate-800">Why recommended: </span>
                      {rec.reason}
                    </div>

                    {/* Skills Gained Tags */}
                    {Array.isArray(rec.skillsGained) && rec.skillsGained.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {rec.skillsGained.slice(0, 3).map((skill, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600"
                          >
                            ✓ {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Action Buttons Footer */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    {Array.isArray(rec.learningPathOverview) && rec.learningPathOverview.length > 0 && (
                      <button
                        onClick={() => setSelectedRecForModal(rec)}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 py-1.5 px-2.5 rounded-lg hover:bg-indigo-50 transition"
                      >
                        View Learning Path
                      </button>
                    )}

                    <button
                      onClick={() => handleEnrollAsSubject(rec)}
                      disabled={enrollingRecId === rec._id}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs transition disabled:opacity-60 ml-auto"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>{enrollingRecId === rec._id ? 'Enrolling...' : 'Enroll as Subject'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Two Column Layout: Today's Schedule & Focus Areas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Schedule */}
        <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Today's Schedule</h2>
            <Link
              to="/timetable"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center"
            >
              Full Timetable <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>

          {data?.todaySessions && data.todaySessions.length > 0 ? (
            <div className="space-y-3">
              {data.todaySessions.map((session) => (
                <div
                  key={session._id}
                  className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200/70 bg-slate-50/50 hover:bg-slate-50 transition"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-100/70 text-indigo-700 flex flex-col items-center justify-center font-bold text-xs">
                      {new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900">{session.title}</h4>
                      <p className="text-xs text-slate-400">
                        {session.durationMinutes} mins • {session.sessionType}
                      </p>
                    </div>
                  </div>
                  <Badge variant={session.status === 'Completed' ? 'success' : 'default'} size="sm">
                    {session.status}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={CalendarDays}
              title="No Study Sessions Scheduled for Today"
              description="Generate a smart study timetable or allocate practice sessions."
              actionText="Generate Timetable"
              onAction={() => navigate('/timetable')}
            />
          )}
        </div>

        {/* Focus Areas & Chapter Understanding */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center">
              <AlertTriangle className="w-4 h-4 mr-1.5 text-amber-500" />
              Focus Areas
            </h2>
            <Link
              to="/quizzes"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Practice Quiz
            </Link>
          </div>

          {/* Chapters needing improvement */}
          {data?.chapterUnderstanding?.weakChapters && data.chapterUnderstanding.weakChapters.length > 0 && (
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Chapters Needing Review
              </span>
              {data.chapterUnderstanding.weakChapters.slice(0, 3).map((ch) => (
                <div
                  key={ch._id}
                  className="p-3 rounded-2xl bg-rose-50/70 border border-rose-100 flex items-center justify-between"
                >
                  <div className="min-w-0 pr-2">
                    <h4 className="text-xs font-bold text-slate-900 truncate">{ch.name}</h4>
                    <p className="text-[11px] text-slate-500 truncate">{ch.subjectName}</p>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <span className="text-xs font-extrabold text-rose-700 bg-rose-100/80 px-2 py-0.5 rounded-lg">
                      {ch.understandingScore}%
                    </span>
                    <Link
                      to={`/subjects/${ch.subjectId}`}
                      className="text-[11px] font-semibold text-rose-700 hover:text-rose-900 bg-white px-2 py-1 rounded-lg border border-rose-200 shadow-xs"
                      title="Take Chapter Quiz"
                    >
                      Quiz
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Weak Topics */}
          {data?.weakTopics && data.weakTopics.length > 0 ? (
            <div className="space-y-2">
              {data?.chapterUnderstanding?.weakChapters?.length > 0 && (
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block pt-2 border-t border-slate-100">
                  Weak Topics
                </span>
              )}
              {data.weakTopics.slice(0, 3).map((topic, idx) => (
                <div key={idx} className="p-3 rounded-2xl bg-amber-50/60 border border-amber-200/60">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-xs font-bold text-slate-900 truncate">{topic.topicName}</h4>
                    <span className="text-xs font-extrabold text-amber-700">{topic.accuracy}%</span>
                  </div>
                  <p className="text-[11px] text-slate-500">{topic.subjectName} • {topic.attempts} attempts</p>
                </div>
              ))}
            </div>
          ) : (!data?.chapterUnderstanding?.weakChapters || data.chapterUnderstanding.weakChapters.length === 0) && (
            <div className="p-6 text-center text-slate-400 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
              <p className="font-semibold text-slate-700">No weak areas detected!</p>
              <p className="mt-1">Take chapter quizzes to test your mastery across syllabus.</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Links Navigation Grid */}
      <div>
        <h2 className="text-base font-bold text-slate-900 tracking-tight mb-4">Quick Navigation</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'My Subjects', to: '/subjects', icon: BookOpen, color: 'text-indigo-600 bg-indigo-50' },
            { label: 'AI Quizzes', to: '/quizzes', icon: HelpCircle, color: 'text-sky-600 bg-sky-50' },
            { label: 'PDF Summaries', to: '/summaries', icon: FileText, color: 'text-purple-600 bg-purple-50' },
            { label: 'Revision Centre', to: '/revision', icon: RotateCcw, color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Transcripts', to: '/transcripts', icon: Sparkles, color: 'text-rose-600 bg-rose-50' },
            { label: 'Progress Stats', to: '/progress', icon: Award, color: 'text-amber-600 bg-amber-50' },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.to}
                to={card.to}
                className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-xs card-hover flex flex-col items-center text-center space-y-2 transition"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-slate-800">{card.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Learning Path Modal */}
      {selectedRecForModal && (
        <Modal
          isOpen={!!selectedRecForModal}
          onClose={() => setSelectedRecForModal(null)}
          title={selectedRecForModal.title}
        >
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="indigo" size="sm">
                  {selectedRecForModal.interestCategory || 'Engineering'}
                </Badge>
                <Badge variant="default" size="sm">
                  {selectedRecForModal.difficulty || 'Intermediate'}
                </Badge>
                <span className="text-xs text-slate-500">
                  Estimated: {selectedRecForModal.estimatedDuration || '4-6 Weeks'}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {selectedRecForModal.description}
              </p>
            </div>

            {/* Step-by-Step Milestones */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Milestone Curriculum Steps
              </h4>
              <div className="space-y-2.5">
                {(selectedRecForModal.learningPathOverview || []).map((step, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-start space-x-3"
                  >
                    <div className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {step.stepNumber || idx + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <h5 className="text-xs font-bold text-slate-900">{step.title}</h5>
                        <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                          ~{step.estimatedHours || 6} hrs
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Skills Acquired */}
            {Array.isArray(selectedRecForModal.skillsGained) && selectedRecForModal.skillsGained.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Skills You Will Master
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedRecForModal.skillsGained.map((skill, idx) => (
                    <span
                      key={idx}
                      className="text-xs font-medium px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700"
                    >
                      ✓ {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-3">
              <button
                type="button"
                onClick={() => setSelectedRecForModal(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleEnrollAsSubject(selectedRecForModal)}
                disabled={enrollingRecId === selectedRecForModal._id}
                className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition disabled:opacity-50"
              >
                {enrollingRecId === selectedRecForModal._id ? 'Enrolling...' : 'Enroll as New Subject'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Dashboard;
