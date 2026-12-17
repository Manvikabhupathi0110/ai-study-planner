import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ListTree,
  Plus,
  BookOpen,
  CheckCircle,
  Clock,
  Filter,
  Trash2,
  Award,
  Sparkles,
  Bot,
  Layers,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import api from '../api/client.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Modal from '../components/common/Modal.jsx';
import TopicResourcesModal from '../components/study/TopicResourcesModal.jsx';

export const ChaptersTopics = () => {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [chapters, setChapters] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter
  const [statusFilter, setStatusFilter] = useState('');
  const [diffFilter, setDiffFilter] = useState('');

  // Topic Modal
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [targetChapterId, setTargetChapterId] = useState('');
  const [topicName, setTopicName] = useState('');
  const [topicDiff, setTopicDiff] = useState('Medium');
  const [topicDuration, setTopicDuration] = useState(45);

  // Quiz Modal
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [targetQuizChapter, setTargetQuizChapter] = useState(null);
  const [quizCount, setQuizCount] = useState(5);
  const [quizDiff, setQuizDiff] = useState('Medium');
  const [quizFormat, setQuizFormat] = useState('Multiple Choice');
  const [generatingQuiz, setGeneratingQuiz] = useState(false);

  // Resources Modal
  const [resourcesModalOpen, setResourcesModalOpen] = useState(false);
  const [selectedTopicForResources, setSelectedTopicForResources] = useState(null);

  // AI Topic generation state
  const [generatingChapterId, setGeneratingChapterId] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const subRes = await api.get('/subjects');
      setSubjects(subRes.data || []);

      const activeSub = selectedSubject || subRes.data?.[0]?._id;
      if (activeSub) {
        setSelectedSubject(activeSub);
        const [chapRes, topRes] = await Promise.all([
          api.get(`/chapters?subjectId=${activeSub}`),
          api.get(`/topics?subjectId=${activeSub}`),
        ]);
        setChapters(chapRes.data || []);
        setTopics(topRes.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedSubject]);

  const handleToggleTopic = async (topic) => {
    const nextStatus =
      topic.status === 'Completed'
        ? 'Not Started'
        : topic.status === 'In Progress'
        ? 'Completed'
        : 'In Progress';

    try {
      await api.put(`/topics/${topic._id}`, { status: nextStatus });
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateTopic = async (e) => {
    e.preventDefault();
    try {
      await api.post('/topics', {
        subjectId: selectedSubject,
        chapterId: targetChapterId,
        name: topicName,
        difficulty: topicDiff,
        estimatedDurationMinutes: Number(topicDuration),
      });
      setTopicModalOpen(false);
      setTopicName('');
      loadData();
    } catch (err) {
      alert(err.message || 'Error creating topic.');
    }
  };

  const handleGenerateTopicsAI = async (chapId) => {
    try {
      setGeneratingChapterId(chapId);
      const res = await api.post(`/chapters/${chapId}/generate-topics`);
      alert(res.message);
      loadData();
    } catch (err) {
      alert(`AI topic generation failed: ${err.message}`);
    } finally {
      setGeneratingChapterId(null);
    }
  };

  const handleOpenQuizModal = (chap) => {
    setTargetQuizChapter(chap);
    setQuizCount(5);
    setQuizDiff('Medium');
    setQuizFormat('Multiple Choice');
    setQuizModalOpen(true);
  };

  const handleLaunchQuiz = async (e) => {
    e.preventDefault();
    if (!targetQuizChapter) return;
    try {
      setGeneratingQuiz(true);
      const res = await api.post('/quizzes/generate-chapter-quiz', {
        chapterId: targetQuizChapter._id,
        questionCount: Number(quizCount),
        difficulty: quizDiff,
        questionType: quizFormat,
      });
      setQuizModalOpen(false);
      navigate(`/quizzes/${res.data._id}/attempt`);
    } catch (err) {
      alert(`Quiz generation failed: ${err.message}`);
    } finally {
      setGeneratingQuiz(false);
    }
  };

  const filteredTopics = (chapId) => {
    return topics.filter((t) => {
      const matchesChapter =
        t.chapterId?._id?.toString() === chapId.toString() ||
        t.chapterId?.toString() === chapId.toString();
      const matchesStatus = !statusFilter || t.status === statusFilter;
      const matchesDiff = !diffFilter || t.difficulty === diffFilter;
      return matchesChapter && matchesStatus && matchesDiff;
    });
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

  if (loading && subjects.length === 0) {
    return <LoadingSpinner text="Loading chapters & topics..." />;
  }

  const selectedSubjectObj = subjects.find((s) => s._id === selectedSubject);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Chapters & Topics</h1>
          <p className="text-sm text-slate-500">
            Granular syllabus units with difficulty ratings, topic learning resources, and chapter understanding quizzes.
          </p>
        </div>

        {/* Subject Filter Dropdown */}
        <div className="flex items-center space-x-3">
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} {s.code ? `(${s.code})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm text-xs">
        <span className="font-semibold text-slate-500 flex items-center">
          <Filter className="w-3.5 h-3.5 mr-1 text-slate-400" /> Filters:
        </span>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 bg-slate-50 text-slate-700 font-medium"
        >
          <option value="">All Statuses</option>
          <option value="Not Started">Not Started</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>

        <select
          value={diffFilter}
          onChange={(e) => setDiffFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 bg-slate-50 text-slate-700 font-medium"
        >
          <option value="">All Difficulties</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>

        {(statusFilter || diffFilter) && (
          <button
            onClick={() => {
              setStatusFilter('');
              setDiffFilter('');
            }}
            className="text-indigo-600 font-semibold hover:underline"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Chapters list */}
      {chapters.length > 0 ? (
        <div className="space-y-5">
          {chapters.map((chap, idx) => {
            const chapTopics = filteredTopics(chap._id);
            const completedCount = chapTopics.filter((t) => t.status === 'Completed').length;
            const completionPct = chapTopics.length > 0 ? Math.round((completedCount / chapTopics.length) * 100) : 0;
            const isGeneratingAI = generatingChapterId === chap._id;

            return (
              <div
                key={chap._id}
                className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden"
              >
                {/* Chapter Header */}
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

                  {/* Chapter Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleOpenQuizModal(chap)}
                      className="inline-flex items-center px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
                      title="Take Chapter Quiz"
                    >
                      <Award className="w-3.5 h-3.5 mr-1.5" />
                      Take Chapter Quiz
                    </button>

                    <button
                      onClick={() => handleGenerateTopicsAI(chap._id)}
                      disabled={isGeneratingAI}
                      className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/60 transition disabled:opacity-50"
                      title="Generate Topics using AI"
                    >
                      <Sparkles className="w-3.5 h-3.5 mr-1" />
                      {isGeneratingAI ? 'Generating...' : 'Auto-Topics (AI)'}
                    </button>

                    <button
                      onClick={() => {
                        setTargetChapterId(chap._id);
                        setTopicModalOpen(true);
                      }}
                      className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm transition"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" /> Add Topic
                    </button>
                  </div>
                </div>

                {/* Topics Stream */}
                <div className="p-4 space-y-2">
                  {chapTopics.length > 0 ? (
                    chapTopics.map((top) => (
                      <div
                        key={top._id}
                        className="p-3 sm:p-3.5 rounded-2xl border border-slate-100 hover:border-slate-200 bg-white transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                      >
                        <div
                          onClick={() => handleToggleTopic(top)}
                          className="flex items-center space-x-3 cursor-pointer flex-1 min-w-0"
                        >
                          <div
                            className={`w-5 h-5 rounded-md flex items-center justify-center transition flex-shrink-0 ${
                              top.status === 'Completed'
                                ? 'bg-emerald-500 text-white'
                                : top.status === 'In Progress'
                                ? 'bg-amber-400 text-white'
                                : 'border border-slate-300'
                            }`}
                            title="Toggle status"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                          </div>
                          <div className="truncate">
                            <span
                              className={`text-xs sm:text-sm font-semibold block truncate ${
                                top.status === 'Completed' ? 'line-through text-slate-400' : 'text-slate-800'
                              }`}
                            >
                              {top.name}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {top.estimatedDurationMinutes} mins • {top.status}
                            </span>
                          </div>
                        </div>

                        {/* Actions per Topic */}
                        <div className="flex items-center space-x-2 flex-wrap">
                          <button
                            onClick={() => {
                              setSelectedTopicForResources(top);
                              setResourcesModalOpen(true);
                            }}
                            className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/50 transition"
                            title="Recommended Learning Resources"
                          >
                            <BookOpen className="w-3.5 h-3.5 mr-1" /> Resources
                          </button>

                          <button
                            onClick={() => navigate(`/revision?tab=flashcards&topicId=${top._id}`)}
                            className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/50 transition"
                            title="Study Flashcards"
                          >
                            <Layers className="w-3.5 h-3.5 mr-1" /> Cards
                          </button>

                          <button
                            onClick={() =>
                              navigate(
                                `/ai-assistant?subjectId=${selectedSubject}&subjectName=${encodeURIComponent(
                                  selectedSubjectObj?.name || ''
                                )}&chapterId=${chap._id}&chapterName=${encodeURIComponent(
                                  chap.name
                                )}&topicId=${top._id}&topicName=${encodeURIComponent(top.name)}`
                              )
                            }
                            className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200/50 transition"
                            title="Ask AI Tutor"
                          >
                            <Bot className="w-3.5 h-3.5 mr-1" /> Ask AI
                          </button>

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
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 italic py-3 text-center">
                      No matching topics found in this chapter.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={ListTree}
          title="No chapters for this subject"
          description="Open the subject details page to create units and chapters."
          actionText="View Subjects"
          onAction={() => (window.location.href = '/subjects')}
        />
      )}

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
              placeholder="e.g. Graph Traversal: BFS & DFS"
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
                Est. Duration (mins)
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

      {/* Modal: Take Chapter Quiz */}
      <Modal
        isOpen={quizModalOpen}
        onClose={() => setQuizModalOpen(false)}
        title={`Take Quiz: ${targetQuizChapter?.name || 'Chapter'}`}
      >
        <form onSubmit={handleLaunchQuiz} className="space-y-4">
          <p className="text-xs text-slate-500">
            Generate an AI quiz covering all topics in this chapter to assess your understanding score.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Questions
              </label>
              <select
                value={quizCount}
                onChange={(e) => setQuizCount(e.target.value)}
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
                value={quizDiff}
                onChange={(e) => setQuizDiff(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="Adaptive">Adaptive</option>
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
              {generatingQuiz ? 'Generating...' : 'Start Chapter Quiz'}
            </button>
          </div>
        </form>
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

export default ChaptersTopics;
