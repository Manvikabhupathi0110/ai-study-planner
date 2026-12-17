import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ChevronRight,
  RotateCcw,
  Award,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import api from '../../api/client.js';

export const FlashcardDeck = ({
  cards,
  onCardUpdated,
  onBackToTopics,
  topicTitle = '',
  breadcrumbInfo = null,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [completedSession, setCompletedSession] = useState(false);
  const [sessionStats, setSessionStats] = useState({ mastered: 0, needsReview: 0 });

  if (!cards || cards.length === 0) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
        <p className="text-sm font-semibold text-slate-700">No flashcards in this deck yet.</p>
        {onBackToTopics && (
          <button
            onClick={onBackToTopics}
            className="inline-flex items-center text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Return to Topics
          </button>
        )}
      </div>
    );
  }

  const currentCard = cards[currentIndex];

  const handleNext = () => {
    setIsFlipped(false);
    if (currentIndex === cards.length - 1) {
      setCompletedSession(true);
      confetti({ particleCount: 70, spread: 60 });
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  };

  const handleMastery = async (status) => {
    try {
      const res = await api.patch(`/flashcards/${currentCard._id}/mastery`, {
        masteryStatus: status,
      });

      if (status === 'Mastered') {
        setSessionStats((s) => ({ ...s, mastered: s.mastered + 1 }));
      } else {
        setSessionStats((s) => ({ ...s, needsReview: s.needsReview + 1 }));
      }

      if (onCardUpdated) onCardUpdated(res.data);
      handleNext();
    } catch (err) {
      console.error('Failed to update mastery:', err);
    }
  };

  // Keyboard controls listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (completedSession) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === '1') {
        e.preventDefault();
        handleMastery('Learning');
      } else if (e.key === '2') {
        e.preventDefault();
        handleMastery('Mastered');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, cards, completedSession, currentCard]);

  // Session Completed Screen
  if (completedSession) {
    return (
      <div className="max-w-md mx-auto bg-white p-8 rounded-3xl border border-slate-100 shadow-xl text-center space-y-5 animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto shadow-inner text-2xl">
          <Award className="w-8 h-8" />
        </div>

        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Topic Deck Completed</span>
          <h2 className="text-xl font-bold text-slate-900 mt-1">{topicTitle || 'Active Recall Session'}</h2>
          <p className="text-xs text-slate-500 mt-1">You reviewed all {cards.length} cards in this topic.</p>
        </div>

        <div className="grid grid-cols-2 gap-3 py-2">
          <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100">
            <span className="text-2xl font-extrabold text-emerald-700">{sessionStats.mastered}</span>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Mastered</p>
          </div>
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-100">
            <span className="text-2xl font-extrabold text-amber-700">{sessionStats.needsReview}</span>
            <p className="text-[11px] text-amber-600 font-semibold mt-0.5">Needs Review</p>
          </div>
        </div>

        <div className="flex items-center justify-center space-x-3 pt-3 border-t border-slate-100">
          <button
            onClick={() => {
              setCurrentIndex(0);
              setIsFlipped(false);
              setCompletedSession(false);
              setSessionStats({ mastered: 0, needsReview: 0 });
            }}
            className="inline-flex items-center px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Review Again
          </button>

          {onBackToTopics && (
            <button
              onClick={onBackToTopics}
              className="inline-flex items-center px-4 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition"
            >
              Back to Topic Listing
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center max-w-xl mx-auto space-y-5">
      {/* Step 3: Breadcrumb Navigation */}
      {breadcrumbInfo && (
        <div className="w-full flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center space-x-1.5 flex-wrap truncate">
            {onBackToTopics && (
              <button
                onClick={onBackToTopics}
                className="font-semibold text-indigo-600 hover:text-indigo-800 flex items-center"
              >
                Flashcards
              </button>
            )}
            {breadcrumbInfo.subject && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="truncate">{breadcrumbInfo.subject}</span>
              </>
            )}
            {breadcrumbInfo.chapter && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="truncate">{breadcrumbInfo.chapter}</span>
              </>
            )}
            {breadcrumbInfo.topic && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-bold text-slate-900 truncate">{breadcrumbInfo.topic}</span>
              </>
            )}
          </div>

          {onBackToTopics && (
            <button
              onClick={onBackToTopics}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition flex-shrink-0"
              title="Return to Topic Listing"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Deck Progress Bar */}
      <div className="w-full flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
        <span>
          Card {currentIndex + 1} of {cards.length}
        </span>
        <span className="flex items-center text-indigo-600">
          <Sparkles className="w-3.5 h-3.5 mr-1" />
          Status: {currentCard.masteryStatus || 'Learning'}
        </span>
      </div>

      <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
        <div
          className="bg-indigo-600 h-full transition-all duration-300"
          style={{ width: `${((currentIndex + 1) / cards.length) * 100}%` }}
        />
      </div>

      {/* 3D Flip Card */}
      <div
        onClick={() => setIsFlipped(!isFlipped)}
        className="w-full min-h-[300px] cursor-pointer perspective-1000 group select-none"
      >
        <div
          className={`relative w-full min-h-[300px] p-8 rounded-3xl shadow-xl transition-all duration-500 flex flex-col justify-between border ${
            isFlipped
              ? 'bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 border-indigo-700 text-white'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          {/* Top Label */}
          <div className="flex items-center justify-between">
            <span
              className={`text-xs uppercase tracking-widest font-mono font-bold ${
                isFlipped ? 'text-indigo-400' : 'text-slate-400'
              }`}
            >
              {isFlipped ? 'ANSWER / CORE CONCEPT' : 'QUESTION / PROMPT'}
            </span>
            <RotateCw className="w-4 h-4 opacity-50 group-hover:opacity-100 transition" />
          </div>

          {/* Card Body */}
          <div className="py-6 flex items-center justify-center text-center">
            <p className="text-xl md:text-2xl font-semibold leading-relaxed">
              {isFlipped ? currentCard.back : currentCard.front}
            </p>
          </div>

          {/* Bottom Flip Hint & Keyboard Hints */}
          <div className="flex items-center justify-between text-[11px] opacity-60">
            <span>Press Space or click to flip</span>
            <span>Keys [1] Review • [2] Master</span>
          </div>
        </div>
      </div>

      {/* Action / Mastery Buttons */}
      <div className="flex items-center justify-between w-full pt-2">
        <button
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className="p-3 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-2xl shadow-sm transition disabled:opacity-30"
          title="Previous Card (Left Arrow)"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => handleMastery('Learning')}
            className="inline-flex items-center px-4 py-2.5 text-xs font-semibold rounded-xl bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 transition"
            title="Mark as Needs Review (Key 1)"
          >
            <AlertCircle className="w-3.5 h-3.5 mr-1.5" />
            Needs Review (1)
          </button>
          <button
            onClick={() => handleMastery('Mastered')}
            className="inline-flex items-center px-4 py-2.5 text-xs font-semibold rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition"
            title="Mark as Mastered (Key 2)"
          >
            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
            Mastered (2)
          </button>
        </div>

        <button
          onClick={handleNext}
          className="p-3 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-2xl shadow-sm transition"
          title="Next Card (Right Arrow)"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export default FlashcardDeck;
