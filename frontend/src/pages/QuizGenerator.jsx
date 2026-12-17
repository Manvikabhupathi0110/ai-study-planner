import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HelpCircle,
  Plus,
  Play,
  Award,
  Sparkles,
  BookOpen,
  Calendar,
  Clock,
  ArrowRight,
  TrendingUp,
  Folder,
} from 'lucide-react';
import api from '../api/client.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import Modal from '../components/common/Modal.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export const QuizGenerator = () => {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [formData, setFormData] = useState({
    subjectId: '',
    chapterId: '',
    difficulty: 'Medium',
    questionCount: 5,
    questionType: 'Multiple Choice',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [quizRes, attRes, subRes] = await Promise.all([
        api.get('/quizzes'),
        api.get('/quizzes/attempts'),
        api.get('/subjects'),
      ]);
      setQuizzes(quizRes.data || []);
      setAttempts(attRes.data || []);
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

  // When subject changes in modal, load chapters
  useEffect(() => {
    if (formData.subjectId) {
      api.get(`/chapters?subjectId=${formData.subjectId}`).then((res) => {
        setChapters(res.data || []);
      });
    } else {
      setChapters([]);
    }
  }, [formData.subjectId]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await api.post('/quizzes/generate', {
        ...formData,
        isChapterQuiz: Boolean(formData.chapterId),
      });
      setModalOpen(false);
      loadData();
      navigate(`/quizzes/${res.data._id}/attempt`);
    } catch (err) {
      alert(`Quiz generation failed: ${err.message}`);
    } finally {
      setGenerating(false);
    }
  };

  if (loading && quizzes.length === 0) {
    return <LoadingSpinner text="Loading your quiz records..." />;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">AI Quiz Generator</h1>
          <p className="text-sm text-slate-500">
            Generate customized test questions, practice chapter mastery, and evaluate topic-wise understanding.
          </p>
        </div>

        <button
          onClick={() => {
            setFormData({
              subjectId: subjects[0]?._id || '',
              chapterId: '',
              difficulty: 'Medium',
              questionCount: 5,
              questionType: 'Multiple Choice',
            });
            setModalOpen(true);
          }}
          className="inline-flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition self-start sm:self-auto"
        >
          <Sparkles className="w-4 h-4 mr-2" />
          Generate New Quiz
        </button>
      </div>

      {/* Available Quizzes to Practice */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900 tracking-tight">Available Practice Quizzes</h2>

        {quizzes.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {quizzes.map((quiz) => (
              <div
                key={quiz._id}
                className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm card-hover flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <Badge
                      variant={
                        quiz.difficulty === 'Hard'
                          ? 'danger'
                          : quiz.difficulty === 'Medium'
                          ? 'warning'
                          : quiz.difficulty === 'Adaptive'
                          ? 'primary'
                          : 'success'
                      }
                      size="sm"
                    >
                      {quiz.difficulty}
                    </Badge>
                    <span className="text-xs text-slate-400">
                      {quiz.questionCount || quiz.questions?.length || 5} Questions
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 leading-snug mb-2">{quiz.title}</h3>

                  <div className="flex flex-col space-y-1 text-xs text-slate-500 mb-5">
                    <div className="flex items-center space-x-2">
                      <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{quiz.subjectId?.name || 'General Academic'}</span>
                    </div>
                    {quiz.chapterId && (
                      <div className="flex items-center space-x-2 text-indigo-700">
                        <Folder className="w-3.5 h-3.5 text-indigo-500" />
                        <span>Chapter: {quiz.chapterId.name}</span>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => navigate(`/quizzes/${quiz._id}/attempt`)}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 transition flex items-center justify-center"
                >
                  <Play className="w-3.5 h-3.5 mr-2 fill-current" />
                  Start Quiz
                </button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={HelpCircle}
            title="No quizzes generated yet"
            description="Create your first AI quiz from any of your registered subjects, chapters, or topics."
            actionText="Generate AI Quiz"
            onAction={() => setModalOpen(true)}
          />
        )}
      </div>

      {/* Past Quiz Attempts */}
      {attempts.length > 0 && (
        <div className="space-y-4 pt-6 border-t border-slate-100">
          <h2 className="text-base font-bold text-slate-900 tracking-tight">Recent Quiz Attempts</h2>

          <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-bold">
                    <th className="p-4">Quiz Title</th>
                    <th className="p-4">Score</th>
                    <th className="p-4">Performance Tier</th>
                    <th className="p-4">Date</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attempts.map((att) => (
                    <tr key={att._id} className="hover:bg-slate-50/50 transition">
                      <td className="p-4">
                        <span className="font-bold text-slate-900 block">{att.quizId?.title || 'Academic Quiz'}</span>
                        <span className="text-[11px] text-slate-400">
                          {att.chapterId ? `Chapter Quiz` : att.subjectId?.name || 'General Course'}
                        </span>
                      </td>
                      <td className="p-4 font-bold text-indigo-600">
                        {att.score}/{att.totalMarks} ({att.percentage}%)
                      </td>
                      <td className="p-4">
                        <Badge
                          variant={
                            att.percentage >= 81
                              ? 'success'
                              : att.percentage >= 61
                              ? 'primary'
                              : att.percentage >= 41
                              ? 'warning'
                              : 'danger'
                          }
                          size="sm"
                        >
                          {att.understandingTier || (att.percentage >= 70 ? 'Passed' : 'Needs Review')}
                        </Badge>
                      </td>
                      <td className="p-4 text-slate-500 text-xs">
                        {new Date(att.attemptedAt).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => navigate(`/quizzes/${att.quizId?._id || att.quizId}/attempt`)}
                          className="inline-flex items-center text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                        >
                          Retake <ArrowRight className="w-3.5 h-3.5 ml-1" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Generate New Quiz */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Generate AI Quiz">
        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Academic Subject *
            </label>
            <select
              required
              value={formData.subjectId}
              onChange={(e) => setFormData({ ...formData, subjectId: e.target.value, chapterId: '' })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="">-- Select Subject --</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Specific Chapter (Optional)
            </label>
            <select
              value={formData.chapterId}
              onChange={(e) => setFormData({ ...formData, chapterId: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="">-- All Chapters in Subject --</option>
              {chapters.map((ch) => (
                <option key={ch._id} value={ch._id}>
                  {ch.name}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-400 mt-1">
              Selecting a chapter generates a Chapter Understanding Quiz that updates the chapter's assessment score.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Difficulty Level
              </label>
              <select
                value={formData.difficulty}
                onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="Adaptive">Adaptive (Scales with performance)</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Questions Count
              </label>
              <select
                value={formData.questionCount}
                onChange={(e) => setFormData({ ...formData, questionCount: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value={5}>5 Questions</option>
                <option value={10}>10 Questions</option>
                <option value={15}>15 Questions</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Question Format
            </label>
            <select
              value={formData.questionType}
              onChange={(e) => setFormData({ ...formData, questionType: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="Multiple Choice">Multiple Choice (4 options)</option>
              <option value="True/False">True / False</option>
              <option value="Mixed">Mixed Format (MCQ + True/False)</option>
            </select>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={generating}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md transition disabled:opacity-50 flex items-center"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              {generating ? 'Structuring Questions...' : 'Generate & Start Quiz'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default QuizGenerator;
