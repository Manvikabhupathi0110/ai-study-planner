import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  BookOpen,
  CheckCircle2,
  Clock,
  Sparkles,
  Bot,
  HelpCircle,
  FileText,
  ChevronDown,
  ChevronRight,
  Trash2,
  Edit,
  Layers,
  Award,
  ExternalLink,
  RotateCcw,
  History,
  MoveUp,
  MoveDown,
} from 'lucide-react';
import api from '../api/client.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import Modal from '../components/common/Modal.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import TopicResourcesModal from '../components/study/TopicResourcesModal.jsx';

export const SubjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [subject, setSubject] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modals
  const [chapterModalOpen, setChapterModalOpen] = useState(false);
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [selectedChapterId, setSelectedChapterId] = useState('');

  // Chapter Quiz Launcher Modal
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [targetQuizChapter, setTargetQuizChapter] = useState(null);
  const [quizQuestionsCount, setQuizQuestionsCount] = useState(5);
  const [quizDifficulty, setQuizDifficulty] = useState('Medium');
  const [quizFormat, setQuizFormat] = useState('Multiple Choice');
  const [generatingQuiz, setGeneratingQuiz] = useState(false);

  // Chapter Quiz History Modal
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [historyData, setHistoryData] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Topic Resources Modal
  const [resourcesModalOpen, setResourcesModalOpen] = useState(false);
  const [selectedTopicForResources, setSelectedTopicForResources] = useState(null);

  // Loading state for AI topic generation
  const [generatingTopicsForChap, setGeneratingTopicsForChap] = useState(null);

  // Chapter form
  const [chapterName, setChapterName] = useState('');
  const [chapterDesc, setChapterDesc] = useState('');
  const [autoGenTopics, setAutoGenTopics] = useState(true);

  // Topic form
  const [topicName, setTopicName] = useState('');
  const [topicDiff, setTopicDiff] = useState('Medium');
  const [topicDuration, setTopicDuration] = useState(45);

  // Expanded subtopics state
  const [expandedTopics, setExpandedTopics] = useState(new Set());

  const loadSubjectDetail = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/subjects/${id}`);
      setSubject(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubjectDetail();
  }, [id]);

  const handleCreateChapter = async (e) => {
    e.preventDefault();
    try {
      await api.post('/chapters', {
        subjectId: id,
        name: chapterName,
        description: chapterDesc,
        order: (subject?.chapters?.length || 0) + 1,
        autoGenerateTopics: autoGenTopics,
      });
      setChapterModalOpen(false);
      setChapterName('');
      setChapterDesc('');
      loadSubjectDetail();
    } catch (err) {
      alert(err.message || 'Error creating chapter.');
    }
  };

  const handleCreateTopic = async (e) => {
    e.preventDefault();
    if (!selectedChapterId) {
      alert('Please select a chapter first.');
      return;
    }
    try {
      await api.post('/topics', {
        subjectId: id,
        chapterId: selectedChapterId,
        name: topicName,
        difficulty: topicDiff,
        estimatedDurationMinutes: Number(topicDuration),
      });
      setTopicModalOpen(false);
      setTopicName('');
      loadSubjectDetail();
    } catch (err) {
      alert(err.message || 'Error creating topic.');
    }
  };

  const handleToggleTopicStatus = async (topic) => {
    const nextStatus =
      topic.status === 'Completed'
        ? 'Not Started'
        : topic.status === 'In Progress'
        ? 'Completed'
        : 'In Progress';

    try {
      await api.put(`/topics/${topic._id}`, { status: nextStatus });
      loadSubjectDetail();
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerateTopicsAI = async (chapId) => {
    try {
      setGeneratingTopicsForChap(chapId);
      const res = await api.post(`/chapters/${chapId}/generate-topics`);
      alert(res.message);
      loadSubjectDetail();
    } catch (err) {
      alert(`Topic generation failed: ${err.message}`);
    } finally {
      setGeneratingTopicsForChap(null);
    }
  };

  const handleOpenQuizModal = (chapter) => {
    setTargetQuizChapter(chapter);
    setQuizQuestionsCount(5);
    setQuizDifficulty('Medium');
    setQuizFormat('Multiple Choice');
    setQuizModalOpen(true);
  };

  const handleLaunchChapterQuiz = async (e) => {
    e.preventDefault();
    if (!targetQuizChapter) return;
    try {
      setGeneratingQuiz(true);
      const res = await api.post('/quizzes/generate-chapter-quiz', {
        chapterId: targetQuizChapter._id,
        questionCount: Number(quizQuestionsCount),
        difficulty: quizDifficulty,
        questionType: quizFormat,
      });
      setQuizModalOpen(false);
      navigate(`/quizzes/${res.data._id}/attempt`);
    } catch (err) {
      alert(`Chapter quiz generation failed: ${err.message}`);
    } finally {
      setGeneratingQuiz(false);
    }
  };

  const handleViewQuizHistory = async (chapId) => {
    try {
      setLoadingHistory(true);
      setHistoryModalOpen(true);
      const res = await api.get(`/chapters/${chapId}/quiz-history`);
      setHistoryData(res);
    } catch (err) {
      alert(`Failed to load quiz history: ${err.message}`);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleDeleteChapter = async (chapId) => {
    if (confirm('Delete this chapter and all its topics?')) {
      try {
        await api.delete(`/chapters/${chapId}`);
        loadSubjectDetail();
      } catch (err) {
        alert(err.message || 'Error deleting chapter.');
      }
    }
  };

  const handleDeleteTopic = async (topId) => {
    if (confirm('Delete this topic?')) {
      try {
        await api.delete(`/topics/${topId}`);
        loadSubjectDetail();
      } catch (err) {
        alert(err.message || 'Error deleting topic.');
      }
    }
  };

  const toggleSubtopics = (topicId) => {
    setExpandedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(topicId)) next.delete(topicId);
      else next.add(topicId);
      return next;
    });
  };

  const handleReorderTopic = async (chapTopics, index, direction) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= chapTopics.length) return;

    const reordered = [...chapTopics];
    const temp = reordered[index];
    reordered[index] = reordered[targetIndex];
    reordered[targetIndex] = temp;

    try {
      const payload = reordered.map((t, i) => ({ id: t._id, order: i + 1 }));
      await api.put('/topics/reorder', { orderedTopics: payload });
      loadSubjectDetail();
    } catch (err) {
      console.error(err);
    }
  };

  const getTierBadge = (tier, score) => {
    if (!tier && typeof score !== 'number') {
      return <Badge size="sm" variant="default">Not Assessed</Badge>;
    }
    const s = score || 0;
    if (s >= 81 || tier === 'Excellent Understanding') {
      return <Badge size="sm" variant="success">🏆 Excellent ({s}%)</Badge>;
    }
    if (s >= 61 || tier === 'Good Understanding') {
      return <Badge size="sm" variant="primary">💡 Good ({s}%)</Badge>;
    }
    if (s >= 41 || tier === 'Basic Understanding') {
      return <Badge size="sm" variant="warning">📘 Basic ({s}%)</Badge>;
    }
    return <Badge size="sm" variant="danger">⚠️ Needs Work ({s}%)</Badge>;
  };

  if (loading) {
    return <LoadingSpinner text="Loading subject syllabus..." />;
  }

  if (!subject) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500">Subject not found.</p>
        <Link to="/subjects" className="text-indigo-600 font-semibold mt-2 inline-block">
          Return to Subjects
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back button & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-3">
          <Link
            to="/subjects"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-white border border-slate-200 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{subject.name}</h1>
              {subject.code && <Badge variant="primary">{subject.code}</Badge>}
              <Badge variant={subject.priority === 'High' ? 'danger' : 'default'}>
                {subject.priority} Priority
              </Badge>
            </div>
            <p className="text-xs text-slate-400 mt-1">{subject.description || 'Subject syllabus details'}</p>
          </div>
        </div>

        {/* Quick AI & Chapter actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate('/quizzes')}
            className="inline-flex items-center px-3 py-2 rounded-xl text-xs font-semibold bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200/60 transition"
          >
            <HelpCircle className="w-3.5 h-3.5 mr-1.5" />
            AI Quiz
          </button>
          <button
            onClick={() => navigate(`/ai-assistant?subjectId=${subject._id}&subjectName=${subject.name}`)}
            className="inline-flex items-center px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/60 transition"
          >
            <Bot className="w-3.5 h-3.5 mr-1.5" />
            AI Tutor
          </button>
          <button
            onClick={() => setChapterModalOpen(true)}
            className="inline-flex items-center px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Add Chapter
          </button>
        </div>
      </div>

      {/* Progress & Metrics card */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div>
          <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Completion</span>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className="text-3xl font-extrabold text-slate-900">{subject.progressPercentage || 0}%</span>
            <span className="text-xs text-slate-500">
              ({subject.completedTopics || 0}/{subject.totalTopics || 0} topics)
            </span>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full transition-all duration-300"
              style={{ width: `${subject.progressPercentage || 0}%` }}
            />
          </div>
        </div>

        <div>
          <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Chapters</span>
          <div className="mt-1">
            <span className="text-3xl font-extrabold text-slate-900">{subject.chapters?.length || 0}</span>
            <span className="text-xs text-slate-500 ml-2">units planned</span>
          </div>
        </div>

        <div>
          <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Semester</span>
          <div className="mt-1">
            <span className="text-lg font-bold text-slate-800">{subject.semester}</span>
            <p className="text-xs text-slate-400">Target: {subject.targetStudyHours || 30} hrs study</p>
          </div>
        </div>
      </div>

      {/* Chapters & Topics Accordion List */}
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 tracking-tight">Syllabus Breakdown</h2>
          <span className="text-xs text-slate-400">Click topics to cycle completion status</span>
        </div>

        {subject.chapters && subject.chapters.length > 0 ? (
          subject.chapters.map((chap, idx) => {
            const chapTopics = (subject.topics?.filter((t) => t.chapterId?.toString() === chap._id.toString()) || [])
              .sort((a, b) => (a.order || 0) - (b.order || 0));
            const completedCount = chapTopics.filter((t) => t.status === 'Completed').length;
            const completionPct = chapTopics.length > 0 ? Math.round((completedCount / chapTopics.length) * 100) : 0;
            const isGeneratingAI = generatingTopicsForChap === chap._id;

            return (
              <div
                key={chap._id}
                className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden"
              >
                {/* Chapter Header Card */}
                <div className="p-4 sm:p-5 bg-slate-50/80 border-b border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="flex items-start space-x-3">
                    <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white font-bold text-xs flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="flex items-center space-x-2.5 flex-wrap">
                        <h3 className="text-base font-bold text-slate-900">{chap.name}</h3>
                        {getTierBadge(chap.understandingTier, chap.understandingScore)}
                      </div>
                      <div className="flex items-center space-x-3 text-xs text-slate-500 mt-1">
                        <span>{completedCount} of {chapTopics.length} topics completed ({completionPct}%)</span>
                        <div className="w-24 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                            style={{ width: `${completionPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Chapter Actions (Take Quiz, AI Topics, Add Topic) */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Take Chapter Quiz CTA */}
                    <button
                      onClick={() => handleOpenQuizModal(chap)}
                      className="inline-flex items-center px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
                      title="Test understanding of this chapter"
                    >
                      <Award className="w-3.5 h-3.5 mr-1.5" />
                      Take Chapter Quiz
                    </button>

                    {/* Auto-generate topics with AI */}
                    <button
                      onClick={() => handleGenerateTopicsAI(chap._id)}
                      disabled={isGeneratingAI}
                      className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/60 transition disabled:opacity-50"
                      title="Automatically generate curriculum topics using AI"
                    >
                      <Sparkles className="w-3.5 h-3.5 mr-1" />
                      {isGeneratingAI ? 'Generating...' : 'Auto-Topics (AI)'}
                    </button>

                    {/* Quiz Attempts History */}
                    <button
                      onClick={() => handleViewQuizHistory(chap._id)}
                      className="p-1.5 text-slate-500 hover:text-slate-800 rounded-xl hover:bg-white border border-slate-200 transition"
                      title="Past Quiz Attempts"
                    >
                      <History className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => {
                        setSelectedChapterId(chap._id);
                        setTopicModalOpen(true);
                      }}
                      className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Add Topic
                    </button>

                    <button
                      onClick={() => handleDeleteChapter(chap._id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition"
                      title="Delete Chapter"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Topics List */}
                <div className="p-4 space-y-2">
                  {chapTopics.length > 0 ? (
                    chapTopics.map((top, tIdx) => {
                      const isExpanded = expandedTopics.has(top._id);
                      return (
                        <div
                          key={top._id}
                          className="rounded-2xl border border-slate-100 hover:border-slate-200 bg-white transition overflow-hidden"
                        >
                          <div className="p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            {/* Checkbox & Topic Info */}
                            <div className="flex items-center space-x-3 flex-1 min-w-0">
                              <div
                                onClick={() => handleToggleTopicStatus(top)}
                                className={`w-6 h-6 rounded-lg flex items-center justify-center cursor-pointer transition flex-shrink-0 ${
                                  top.status === 'Completed'
                                    ? 'bg-emerald-500 text-white'
                                    : top.status === 'In Progress'
                                    ? 'bg-amber-400 text-white'
                                    : 'border border-slate-300 text-transparent'
                                }`}
                                title="Click to toggle status (Not Started / In Progress / Completed)"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </div>

                              <div className="truncate">
                                <div className="flex items-center space-x-2">
                                  <span
                                    className={`text-sm font-semibold truncate ${
                                      top.status === 'Completed' ? 'line-through text-slate-400' : 'text-slate-800'
                                    }`}
                                  >
                                    {top.name}
                                  </span>
                                  {top.subtopics && top.subtopics.length > 0 && (
                                    <button
                                      onClick={() => toggleSubtopics(top._id)}
                                      className="text-slate-400 hover:text-slate-600 text-xs flex items-center space-x-0.5"
                                    >
                                      <span>({top.subtopics.length} subtopics)</span>
                                      {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                                    </button>
                                  )}
                                </div>
                                <span className="text-[11px] text-slate-400">
                                  {top.estimatedDurationMinutes} mins • {top.status}
                                </span>
                              </div>
                            </div>

                            {/* Quick Action Buttons per Topic */}
                            <div className="flex items-center space-x-2 flex-wrap">
                              {/* 📚 Resources */}
                              <button
                                onClick={() => {
                                  setSelectedTopicForResources(top);
                                  setResourcesModalOpen(true);
                                }}
                                className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/50 transition"
                                title="View Recommended Learning Resources"
                              >
                                <BookOpen className="w-3.5 h-3.5 mr-1" /> Resources
                              </button>

                              {/* 🗂️ Flashcards */}
                              <button
                                onClick={() => navigate(`/revision?tab=flashcards&topicId=${top._id}`)}
                                className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/50 transition"
                                title="Study Active Recall Flashcards"
                              >
                                <Layers className="w-3.5 h-3.5 mr-1" /> Flashcards
                              </button>

                              {/* 🤖 Ask AI (Pre-selects context!) */}
                              <button
                                onClick={() =>
                                  navigate(
                                    `/ai-assistant?subjectId=${subject._id}&subjectName=${encodeURIComponent(
                                      subject.name
                                    )}&chapterId=${chap._id}&chapterName=${encodeURIComponent(
                                      chap.name
                                    )}&topicId=${top._id}&topicName=${encodeURIComponent(top.name)}`
                                  )
                                }
                                className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200/50 transition"
                                title="Ask AI Tutor with this topic context"
                              >
                                <Bot className="w-3.5 h-3.5 mr-1" /> Ask AI
                              </button>

                              {/* Reorder Buttons */}
                              <div className="flex items-center space-x-0.5 border border-slate-200 rounded-lg p-0.5 bg-slate-50">
                                <button
                                  onClick={() => handleReorderTopic(chapTopics, tIdx, 'up')}
                                  disabled={tIdx === 0}
                                  className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded transition"
                                  title="Move Up"
                                >
                                  <MoveUp className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => handleReorderTopic(chapTopics, tIdx, 'down')}
                                  disabled={tIdx === chapTopics.length - 1}
                                  className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded transition"
                                  title="Move Down"
                                >
                                  <MoveDown className="w-3 h-3" />
                                </button>
                              </div>

                              <Badge
                                variant={
                                  top.difficulty === 'Hard'
                                    ? 'danger'
                                    : top.difficulty === 'Medium'
                                    ? 'warning'
                                    : 'success'
                                }
                                size="sm"
                              >
                                {top.difficulty}
                              </Badge>

                              <button
                                onClick={() => handleDeleteTopic(top._id)}
                                className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-100 transition"
                                title="Delete Topic"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Subtopics Accordion */}
                          {isExpanded && top.subtopics && top.subtopics.length > 0 && (
                            <div className="px-5 py-3 bg-slate-50/70 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                              <span className="font-semibold text-slate-400 uppercase tracking-wider text-[10px]">
                                Subtopics Covered:
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                                {top.subtopics.map((st, sIdx) => (
                                  <div
                                    key={sIdx}
                                    className="p-2 rounded-lg bg-white border border-slate-200/80 flex items-center space-x-2"
                                  >
                                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                                    <span>{st.name}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-6 text-center text-slate-400 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                      <p className="text-xs font-semibold">No topics in this chapter yet.</p>
                      <button
                        onClick={() => handleGenerateTopicsAI(chap._id)}
                        disabled={isGeneratingAI}
                        className="mt-2 inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 transition"
                      >
                        <Sparkles className="w-3.5 h-3.5 mr-1" />
                        Generate Topics with AI
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <EmptyState
            icon={BookOpen}
            title="No chapters yet"
            description="Add chapters (e.g. Unit 1: Introduction, Unit 2: Advanced Topics) to structure this subject."
            actionText="Add First Chapter"
            onAction={() => setChapterModalOpen(true)}
          />
        )}
      </div>

      {/* Modal: Add Chapter */}
      <Modal
        isOpen={chapterModalOpen}
        onClose={() => setChapterModalOpen(false)}
        title="Add Chapter / Unit"
      >
        <form onSubmit={handleCreateChapter} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Chapter Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Unit 1: Binary Search Trees & AVL Trees"
              value={chapterName}
              onChange={(e) => setChapterName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Key objectives covered in this chapter"
              value={chapterDesc}
              onChange={(e) => setChapterDesc(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </div>

          <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-100 flex items-center space-x-2">
            <input
              type="checkbox"
              id="autoGenTopics"
              checked={autoGenTopics}
              onChange={(e) => setAutoGenTopics(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
            />
            <label htmlFor="autoGenTopics" className="text-xs font-semibold text-indigo-900 cursor-pointer">
              ✨ Automatically generate curriculum topics and subtopics using AI
            </label>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setChapterModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm"
            >
              Create Chapter
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Add Topic */}
      <Modal
        isOpen={topicModalOpen}
        onClose={() => setTopicModalOpen(false)}
        title="Add Topic to Chapter"
      >
        <form onSubmit={handleCreateTopic} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Topic Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Balanced Tree Rotations"
              value={topicName}
              onChange={(e) => setTopicName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Difficulty
              </label>
              <select
                value={topicDiff}
                onChange={(e) => setTopicDiff(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Duration (mins)
              </label>
              <input
                type="number"
                min={10}
                max={240}
                value={topicDuration}
                onChange={(e) => setTopicDuration(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setTopicModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm"
            >
              Add Topic
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Take Chapter Quiz Launcher */}
      <Modal
        isOpen={quizModalOpen}
        onClose={() => setQuizModalOpen(false)}
        title={`Take Quiz: ${targetQuizChapter?.name || 'Chapter'}`}
      >
        <form onSubmit={handleLaunchChapterQuiz} className="space-y-4">
          <p className="text-xs text-slate-500">
            Generate an AI quiz covering all topics in this chapter to assess your understanding score.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Questions
              </label>
              <select
                value={quizQuestionsCount}
                onChange={(e) => setQuizQuestionsCount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value={5}>5 Questions</option>
                <option value={10}>10 Questions</option>
                <option value={15}>15 Questions</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Difficulty
              </label>
              <select
                value={quizDifficulty}
                onChange={(e) => setQuizDifficulty(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="Adaptive">Adaptive (Scales)</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Format
              </label>
              <select
                value={quizFormat}
                onChange={(e) => setQuizFormat(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="Multiple Choice">Multiple Choice</option>
                <option value="True/False">True / False</option>
                <option value="Mixed">Mixed Format</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setQuizModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={generatingQuiz}
              className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md transition disabled:opacity-50 flex items-center"
            >
              <Award className="w-4 h-4 mr-1.5" />
              {generatingQuiz ? 'Generating Chapter Test...' : 'Start Chapter Quiz'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Chapter Quiz History */}
      <Modal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        title={`Quiz History: ${historyData?.chapterTitle || 'Chapter'}`}
      >
        <div className="space-y-4 max-h-[60vh] overflow-y-auto">
          {loadingHistory ? (
            <div className="py-8 flex justify-center">
              <LoadingSpinner text="Loading attempt history..." />
            </div>
          ) : historyData?.data && historyData.data.length > 0 ? (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-center justify-between">
                <div>
                  <span className="text-xs font-mono uppercase text-indigo-700 font-bold">Understanding Score:</span>
                  <div className="flex items-baseline space-x-2 mt-0.5">
                    <span className="text-2xl font-extrabold text-indigo-900">{historyData.understandingScore || 0}%</span>
                    {getTierBadge(historyData.understandingTier, historyData.understandingScore)}
                  </div>
                </div>
                <span className="text-xs text-slate-500">{historyData.data.length} total attempts</span>
              </div>

              {historyData.data.map((att, i) => (
                <div
                  key={att._id}
                  className="p-3.5 rounded-xl border border-slate-100 bg-white flex items-center justify-between"
                >
                  <div>
                    <span className="text-xs font-bold text-slate-800">
                      Attempt #{historyData.data.length - i}
                    </span>
                    <p className="text-[11px] text-slate-400">
                      {new Date(att.attemptedAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className="text-sm font-bold text-slate-900">{att.score}/{att.totalMarks} ({att.percentage}%)</span>
                    <Badge
                      size="sm"
                      variant={att.percentage >= 70 ? 'success' : att.percentage >= 50 ? 'warning' : 'danger'}
                    >
                      {att.percentage}%
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-slate-400">
              <History className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-xs font-semibold">No quiz attempts recorded for this chapter yet.</p>
            </div>
          )}
        </div>
      </Modal>

      {/* Topic Learning Resources Modal */}
      <TopicResourcesModal
        isOpen={resourcesModalOpen}
        onClose={() => setResourcesModalOpen(false)}
        topic={selectedTopicForResources}
      />
    </div>
  );
};

export default SubjectDetail;
