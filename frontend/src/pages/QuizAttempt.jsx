import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Clock,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Award,
  RotateCcw,
  BookOpen,
  AlertCircle,
  AlertTriangle,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import api from '../api/client.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import Badge from '../components/common/Badge.jsx';
import Modal from '../components/common/Modal.jsx';

export const QuizAttempt = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({}); // { [index]: optionString }
  const [timeSpent, setTimeSpent] = useState(0);

  // Submit confirmation modal
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/quizzes/${id}`);
        setQuiz(res.data);
      } catch (err) {
        alert(err.message || 'Error loading quiz.');
        navigate('/quizzes');
      } finally {
        setLoading(false);
      }
    };
    fetchQuiz();
  }, [id]);

  // Quiz timer
  useEffect(() => {
    let interval = null;
    if (!result && quiz) {
      interval = setInterval(() => {
        setTimeSpent((t) => t + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [result, quiz]);

  const handleSelectOption = (option) => {
    setSelectedAnswers({
      ...selectedAnswers,
      [currentIndex]: option,
    });
  };

  const handleOpenSubmitConfirm = () => {
    setConfirmModalOpen(true);
  };

  const handleFinalSubmit = async () => {
    setConfirmModalOpen(false);
    setSubmitting(true);
    try {
      const answersPayload = quiz.questions.map((q, idx) => ({
        questionIndex: idx,
        userAnswer: selectedAnswers[idx] || '',
      }));

      const res = await api.post(`/quizzes/${id}/attempt`, {
        answers: answersPayload,
        timeSpentSeconds: timeSpent,
      });

      setResult(res.data);

      if (res.data?.percentage >= 70) {
        confetti({
          particleCount: 90,
          spread: 70,
          origin: { y: 0.6 },
        });
      }
    } catch (err) {
      alert(`Submission failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Preparing test questions..." />;
  }

  if (!quiz) return null;

  const currentQ = quiz.questions[currentIndex];
  const totalQ = quiz.questions.length;
  const answeredCount = Object.keys(selectedAnswers).filter((k) => selectedAnswers[k] && selectedAnswers[k].trim().length > 0).length;
  const unansweredCount = totalQ - answeredCount;

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const getTierDisplay = (tier, pct) => {
    if (pct >= 81 || tier === 'Excellent Understanding') {
      return {
        title: 'Excellent Understanding',
        badgeVariant: 'success',
        icon: '🏆',
        textColor: 'text-emerald-700',
        bgColor: 'bg-emerald-50 border-emerald-200',
        summary: 'Outstanding! You have demonstrated exceptional mastery across all chapter topics.',
      };
    }
    if (pct >= 61 || tier === 'Good Understanding') {
      return {
        title: 'Good Understanding',
        badgeVariant: 'primary',
        icon: '💡',
        textColor: 'text-sky-700',
        bgColor: 'bg-sky-50 border-sky-200',
        summary: 'Great job! You have a solid grasp of core principles. Review flagged topics to reach excellence.',
      };
    }
    if (pct >= 41 || tier === 'Basic Understanding') {
      return {
        title: 'Basic Understanding',
        badgeVariant: 'warning',
        icon: '📘',
        textColor: 'text-amber-800',
        bgColor: 'bg-amber-50 border-amber-200',
        summary: 'Basic familiarity achieved. Focus on active recall and recommended resources to strengthen weak spots.',
      };
    }
    return {
      title: 'Needs Improvement',
      badgeVariant: 'danger',
      icon: '⚠️',
      textColor: 'text-rose-700',
      bgColor: 'bg-rose-50 border-rose-200',
      summary: 'Foundational gaps identified. Re-read chapter notes and practice flashcards before retaking.',
    };
  };

  // Results View
  if (result) {
    const tier = getTierDisplay(result.understandingTier, result.percentage);

    return (
      <div className="max-w-3xl mx-auto space-y-8 pb-16 animate-fade-in">
        {/* Results Banner */}
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto shadow-inner text-3xl">
            {tier.icon}
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Quiz Completed</span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">{quiz.title}</h1>
            {quiz.chapterId && (
              <p className="text-xs text-indigo-600 font-semibold mt-1">
                Chapter: {quiz.chapterId.name}
              </p>
            )}
          </div>

          {/* Performance Tier Card */}
          <div className={`p-4 rounded-2xl border ${tier.bgColor} text-left space-y-1`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold uppercase tracking-wider ${tier.textColor}`}>
                Performance Tier: {tier.title}
              </span>
              <Badge variant={tier.badgeVariant} size="sm">
                Score: {result.percentage}%
              </Badge>
            </div>
            <p className="text-xs text-slate-600">{tier.summary}</p>
          </div>

          {/* Score breakdown metrics */}
          <div className="flex items-center justify-center space-x-8 py-3">
            <div>
              <span className="text-4xl font-extrabold text-indigo-600">{result.percentage}%</span>
              <p className="text-xs text-slate-400 mt-1">Overall Accuracy</p>
            </div>
            <div className="w-px h-10 bg-slate-200" />
            <div>
              <span className="text-4xl font-extrabold text-slate-800">
                {result.score}/{result.totalMarks}
              </span>
              <p className="text-xs text-slate-400 mt-1">Questions Correct</p>
            </div>
            <div className="w-px h-10 bg-slate-200" />
            <div>
              <span className="text-4xl font-extrabold text-slate-700">
                {formatTimer(result.timeSpentSeconds || timeSpent)}
              </span>
              <p className="text-xs text-slate-400 mt-1">Time Elapsed</p>
            </div>
          </div>

          {/* Topic Performance breakdown */}
          {result.topicPerformance && result.topicPerformance.length > 0 && (
            <div className="border-t border-slate-100 pt-5 text-left">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Topic-by-Topic Performance
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {result.topicPerformance.map((tp, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800">{tp.topicName}</p>
                      <p className="text-[11px] text-slate-400">{tp.correct}/{tp.total} correct</p>
                    </div>
                    <Badge variant={tp.accuracy >= 60 ? 'success' : 'danger'}>
                      {tp.accuracy}%
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-4 border-t border-slate-100">
            <button
              onClick={() => {
                setResult(null);
                setSelectedAnswers({});
                setCurrentIndex(0);
                setTimeSpent(0);
              }}
              className="inline-flex items-center px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
            >
              <RotateCcw className="w-4 h-4 mr-1.5" />
              Retake Quiz
            </button>

            {quiz.subjectId && (
              <button
                onClick={() => navigate(`/subjects/${quiz.subjectId._id || quiz.subjectId}`)}
                className="inline-flex items-center px-4 py-2.5 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition"
              >
                <BookOpen className="w-4 h-4 mr-1.5" />
                Return to Syllabus
              </button>
            )}

            <button
              onClick={() => navigate('/quizzes')}
              className="inline-flex items-center px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md transition"
            >
              All Quizzes
            </button>
          </div>
        </div>

        {/* Detailed Question Explanations Review */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Answer Key & Detailed Explanations</h2>
            <span className="text-xs text-slate-400">{result.answers.length} questions reviewed</span>
          </div>

          {result.answers.map((ans, idx) => {
            const originalQ = quiz.questions[ans.questionIndex];
            return (
              <div
                key={idx}
                className={`p-6 rounded-3xl border shadow-sm space-y-3 ${
                  ans.isCorrect ? 'bg-white border-slate-100' : 'bg-rose-50/20 border-rose-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Question {idx + 1}
                    </span>
                    {originalQ?.topicName && (
                      <Badge variant="primary" size="sm">
                        {originalQ.topicName}
                      </Badge>
                    )}
                  </div>
                  <Badge variant={ans.isCorrect ? 'success' : 'danger'} size="sm">
                    {ans.isCorrect ? 'Correct' : 'Incorrect'}
                  </Badge>
                </div>

                <p className="text-sm font-bold text-slate-900">{originalQ?.question}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                  <div
                    className={`p-3 rounded-xl border ${
                      ans.isCorrect
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    <span className="font-semibold block text-[10px] uppercase">Your Answer:</span>
                    <span className="font-bold">{ans.userAnswer || '(Skipped / Unanswered)'}</span>
                  </div>

                  {!ans.isCorrect && (
                    <div className="p-3 rounded-xl border bg-emerald-50 border-emerald-200 text-emerald-800">
                      <span className="font-semibold block text-[10px] uppercase">Correct Answer:</span>
                      <span className="font-bold">{ans.correctAnswer}</span>
                    </div>
                  )}
                </div>

                {ans.explanation && (
                  <div className="mt-2 p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 leading-relaxed">
                    <span className="font-bold text-slate-800 block mb-0.5">Explanation:</span>
                    {ans.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Active Test-Taking View
  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-16">
      {/* Test Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
        <div>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            {quiz.subjectId?.name || 'Academic Quiz'}
          </span>
          <h2 className="text-base font-bold text-slate-900 truncate max-w-sm">{quiz.title}</h2>
        </div>

        <div className="flex items-center space-x-2 text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-xl font-mono text-sm font-bold">
          <Clock className="w-4 h-4" />
          <span>{formatTimer(timeSpent)}</span>
        </div>
      </div>

      {/* Question Navigation Dots Panel */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
          <span>Question Navigation</span>
          <span className="text-indigo-600">
            {answeredCount} of {totalQ} answered
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {quiz.questions.map((_, qIdx) => {
            const isCurrent = currentIndex === qIdx;
            const isAnswered = selectedAnswers[qIdx] && selectedAnswers[qIdx].trim().length > 0;

            return (
              <button
                key={qIdx}
                type="button"
                onClick={() => setCurrentIndex(qIdx)}
                className={`w-8 h-8 rounded-xl font-bold text-xs transition flex items-center justify-center ${
                  isCurrent
                    ? 'bg-indigo-600 text-white ring-2 ring-indigo-400 ring-offset-2'
                    : isAnswered
                    ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                    : 'bg-slate-50 text-slate-500 border border-slate-200 hover:bg-slate-100'
                }`}
                title={`Jump to Question ${qIdx + 1}${isAnswered ? ' (Answered)' : ' (Unanswered)'}`}
              >
                {qIdx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Question Stepper Indicator */}
      <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
        <span>Question {currentIndex + 1} of {totalQ}</span>
        <span>{Math.round(((currentIndex + 1) / totalQ) * 100)}% Progress</span>
      </div>

      <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
        <div
          className="bg-indigo-600 h-full transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / totalQ) * 100}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-xl space-y-6">
        <div>
          <Badge variant="primary" size="sm" className="mb-3">
            {currentQ.topicName || 'General Topic'}
          </Badge>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
            {currentQ.question}
          </h3>
        </div>

        {/* Options */}
        <div className="space-y-3">
          {currentQ.options.map((option, optIdx) => {
            const isSelected = selectedAnswers[currentIndex] === option;
            const letters = ['A', 'B', 'C', 'D'];

            return (
              <button
                key={optIdx}
                type="button"
                onClick={() => handleSelectOption(option)}
                className={`w-full p-4 rounded-2xl border text-left text-sm font-medium transition flex items-center space-x-3.5 ${
                  isSelected
                    ? 'bg-indigo-50/80 border-indigo-600 text-indigo-900 ring-2 ring-indigo-500/20 shadow-sm'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0 transition ${
                    isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {letters[optIdx] || optIdx + 1}
                </span>
                <span className="flex-1">{option}</span>
              </button>
            );
          })}
        </div>

        {/* Navigation & Submit Buttons */}
        <div className="flex items-center justify-between pt-6 border-t border-slate-100">
          <button
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            disabled={currentIndex === 0}
            className="inline-flex items-center px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition disabled:opacity-30"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Previous
          </button>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleOpenSubmitConfirm}
              className="inline-flex items-center px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
            >
              Submit Quiz
            </button>

            {currentIndex === totalQ - 1 ? (
              <button
                onClick={handleOpenSubmitConfirm}
                disabled={submitting}
                className="inline-flex items-center px-5 py-2.5 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 transition disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4 mr-1.5" />
                Finish Test
              </button>
            ) : (
              <button
                onClick={() => setCurrentIndex((prev) => Math.min(totalQ - 1, prev + 1))}
                className="inline-flex items-center px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition"
              >
                Next <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Submit Confirmation Modal */}
      <Modal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        title="Ready to Submit Quiz?"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-100">
              <span className="text-2xl font-extrabold text-indigo-700">{answeredCount}</span>
              <p className="text-xs text-slate-500 mt-0.5">Answered</p>
            </div>
            <div className={`p-3 rounded-xl border ${unansweredCount > 0 ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
              <span className="text-2xl font-extrabold">{unansweredCount}</span>
              <p className="text-xs mt-0.5">Unanswered</p>
            </div>
          </div>

          {unansweredCount > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start space-x-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <span>
                You have <strong>{unansweredCount} unanswered questions</strong>. You can review them before submitting.
              </span>
            </div>
          )}

          <p className="text-xs text-slate-500">
            Once submitted, your answers will be evaluated immediately with a comprehensive performance tier and explanations.
          </p>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setConfirmModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Keep Answering
            </button>
            <button
              type="button"
              onClick={handleFinalSubmit}
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md transition disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Yes, Submit Test'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default QuizAttempt;
