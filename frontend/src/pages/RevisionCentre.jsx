import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  RotateCcw,
  Plus,
  Layers,
  Sparkles,
  Calendar,
  CheckCircle2,
  Trash2,
  Edit2,
  Search,
  BookOpen,
  ArrowRight,
  Play,
  Check,
  Folder,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import api from '../api/client.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import Modal from '../components/common/Modal.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import FlashcardDeck from '../components/study/FlashcardDeck.jsx';

export const RevisionCentre = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'flashcards' ? 'flashcards' : 'notes';
  const initialTopicId = searchParams.get('topicId') || null;

  const [activeTab, setActiveTab] = useState(initialTab);
  const [notes, setNotes] = useState([]);
  const [flashcards, setFlashcards] = useState([]);
  const [topicSummaries, setTopicSummaries] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [cardSearchTerm, setCardSearchTerm] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('');

  // Active topic deck selection
  const [selectedTopicId, setSelectedTopicId] = useState(initialTopicId);
  const [generatingCardsForTopic, setGeneratingCardsForTopic] = useState(null);

  // Modals
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [aiNoteModalOpen, setAiNoteModalOpen] = useState(false);
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Forms
  const [noteForm, setNoteForm] = useState({ title: '', content: '', subjectId: '' });
  const [aiNoteForm, setAiNoteForm] = useState({ title: '', content: '', subjectId: '', createCards: true });
  const [cardForm, setCardForm] = useState({ front: '', back: '', deckTitle: 'General Deck', subjectId: '', topicId: '' });

  const loadData = async () => {
    try {
      setLoading(true);
      const [noteRes, cardRes, topicRes, subRes] = await Promise.all([
        api.get('/revision-notes'),
        api.get('/flashcards'),
        api.get('/flashcards/topics-summary'),
        api.get('/subjects'),
      ]);
      setNotes(noteRes.data || []);
      setFlashcards(cardRes.data || []);
      setTopicSummaries(topicRes.data || []);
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

  useEffect(() => {
    const qTopicId = searchParams.get('topicId');
    if (qTopicId) {
      setSelectedTopicId(qTopicId);
      setActiveTab('flashcards');
    }
  }, [searchParams]);

  const handleMarkRevised = async (noteId) => {
    try {
      const res = await api.patch(`/revision-notes/${noteId}/revised`);
      alert(res.message);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateNote = async (e) => {
    e.preventDefault();
    try {
      await api.post('/revision-notes', noteForm);
      setNoteModalOpen(false);
      setNoteForm({ title: '', content: '', subjectId: '' });
      loadData();
    } catch (err) {
      alert(err.message || 'Error saving note.');
    }
  };

  const handleGenerateAINote = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await api.post('/revision-notes/generate', aiNoteForm);
      alert(res.message);
      setAiNoteModalOpen(false);
      setAiNoteForm({ title: '', content: '', subjectId: '', createCards: true });
      loadData();
    } catch (err) {
      alert(`Generation failed: ${err.message}`);
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateCard = async (e) => {
    e.preventDefault();
    try {
      await api.post('/flashcards', cardForm);
      setCardModalOpen(false);
      setCardForm({ front: '', back: '', deckTitle: 'General Deck', subjectId: '', topicId: '' });
      loadData();
    } catch (err) {
      alert(err.message || 'Error creating flashcard.');
    }
  };

  const handleGenerateTopicCards = async (topicId, topicName) => {
    try {
      setGeneratingCardsForTopic(topicId);
      const res = await api.post('/flashcards/generate-topic-deck', { topicId });
      alert(res.message);
      await loadData();
      setSelectedTopicId(topicId);
    } catch (err) {
      alert(`AI Flashcards generation failed: ${err.message}`);
    } finally {
      setGeneratingCardsForTopic(null);
    }
  };

  const handleDeleteNote = async (id) => {
    if (confirm('Delete this revision note?')) {
      try {
        await api.delete(`/revision-notes/${id}`);
        loadData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Filter notes
  const filteredNotes = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Filter topics for Flashcards
  const filteredTopics = topicSummaries.filter((top) => {
    const matchesSearch =
      top.topicName.toLowerCase().includes(cardSearchTerm.toLowerCase()) ||
      (top.chapter?.name && top.chapter.name.toLowerCase().includes(cardSearchTerm.toLowerCase())) ||
      (top.subject?.name && top.subject.name.toLowerCase().includes(cardSearchTerm.toLowerCase()));

    const matchesSubject = !selectedSubjectFilter || top.subject?.id === selectedSubjectFilter;

    return matchesSearch && matchesSubject;
  });

  // Cards for active selected topic
  const activeTopicCards = selectedTopicId
    ? flashcards.filter(
        (c) =>
          c.topicId?._id?.toString() === selectedTopicId.toString() ||
          c.topicId?.toString() === selectedTopicId.toString()
      )
    : flashcards;

  const activeTopicSummary = topicSummaries.find((t) => t.topicId?.toString() === selectedTopicId?.toString());

  if (loading && notes.length === 0 && flashcards.length === 0 && topicSummaries.length === 0) {
    return <LoadingSpinner text="Loading revision centre..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Revision Centre</h1>
          <p className="text-sm text-slate-500">
            Spaced repetition notes, topic-wise active recall flashcards, and automated mastery tracking.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setAiNoteModalOpen(true)}
            className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition"
          >
            <Sparkles className="w-4 h-4 mr-1.5 text-indigo-600" />
            AI Generate Revision
          </button>

          <button
            onClick={() => (activeTab === 'notes' ? setNoteModalOpen(true) : setCardModalOpen(true))}
            className="inline-flex items-center px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            {activeTab === 'notes' ? 'Add Revision Note' : 'Add Flashcard'}
          </button>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center space-x-2 border-b border-slate-200">
        <button
          onClick={() => {
            setActiveTab('notes');
            setSelectedTopicId(null);
          }}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition flex items-center space-x-2 ${
            activeTab === 'notes'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <RotateCcw className="w-4 h-4" />
          <span>Spaced Revision Notes ({notes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('flashcards')}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition flex items-center space-x-2 ${
            activeTab === 'flashcards'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Topic-Wise Flashcards ({topicSummaries.length} Topics)</span>
        </button>
      </div>

      {/* Tab 1: Revision Notes */}
      {activeTab === 'notes' && (
        <div className="space-y-6">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search revision notes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {filteredNotes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredNotes.map((note) => (
                <div
                  key={note._id}
                  className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm card-hover flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Badge variant="primary" size="sm">
                        {note.sourceType}
                      </Badge>
                      <span className="text-[11px] text-slate-400 font-semibold">
                        Revised {note.revisionCount || 0} times
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 mb-2">{note.title}</h3>

                    <div className="prose prose-xs max-h-48 overflow-y-auto text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-100 mb-3">
                      <ReactMarkdown>{note.content}</ReactMarkdown>
                    </div>

                    {note.nextReviewDate && (
                      <p className="text-[11px] text-slate-500 flex items-center">
                        <Calendar className="w-3.5 h-3.5 mr-1 text-indigo-500" />
                        Next review:{' '}
                        <span className="font-semibold text-slate-800 ml-1">
                          {new Date(note.nextReviewDate).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <button
                      onClick={() => handleMarkRevised(note._id)}
                      className="inline-flex items-center px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                      Mark as Revised
                    </button>

                    <button
                      onClick={() => handleDeleteNote(note._id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={RotateCcw}
              title="No revision notes found"
              description="Create concise notes or use the AI generator to extract key formulas and principles."
              actionText="Create Revision Note"
              onAction={() => setNoteModalOpen(true)}
            />
          )}
        </div>
      )}

      {/* Tab 2: Topic-Wise Flashcards Navigation */}
      {activeTab === 'flashcards' && (
        <div className="space-y-6">
          {selectedTopicId ? (
            /* Step 2: Dedicated Topic Flashcard Study Deck with Breadcrumbs */
            <div className="space-y-6">
              <FlashcardDeck
                cards={activeTopicCards}
                onCardUpdated={loadData}
                onBackToTopics={() => setSelectedTopicId(null)}
                topicTitle={activeTopicSummary?.topicName || 'Topic Flashcards'}
                breadcrumbInfo={{
                  subject: activeTopicSummary?.subject?.name,
                  chapter: activeTopicSummary?.chapter?.name,
                  topic: activeTopicSummary?.topicName,
                }}
              />
            </div>
          ) : (
            /* Step 1: Topic Listing Page */
            <div className="space-y-6">
              {/* Filter and Search Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    placeholder="Search by topic, chapter, or subject..."
                    value={cardSearchTerm}
                    onChange={(e) => setCardSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <select
                    value={selectedSubjectFilter}
                    onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 text-slate-700 font-medium"
                  >
                    <option value="">All Subjects</option>
                    {subjects.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() => {
                      setCardForm({
                        front: '',
                        back: '',
                        deckTitle: 'General Deck',
                        subjectId: subjects[0]?._id || '',
                        topicId: '',
                      });
                      setCardModalOpen(true);
                    }}
                    className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> New Card
                  </button>
                </div>
              </div>

              {/* Topics Grid */}
              {filteredTopics.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredTopics.map((top) => {
                    const isGenerating = generatingCardsForTopic === top.topicId;

                    return (
                      <div
                        key={top.topicId}
                        className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4"
                      >
                        <div>
                          {/* Subject & Chapter Badges */}
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-lg truncate max-w-[180px]">
                              {top.subject?.name || 'General'}
                            </span>
                            <Badge
                              size="sm"
                              variant={
                                top.difficulty === 'Hard'
                                  ? 'danger'
                                  : top.difficulty === 'Medium'
                                  ? 'warning'
                                  : 'success'
                              }
                            >
                              {top.difficulty || 'Medium'}
                            </Badge>
                          </div>

                          <h3 className="text-base font-bold text-slate-900 leading-snug">{top.topicName}</h3>
                          {top.chapter?.name && (
                            <p className="text-xs text-slate-400 mt-1 flex items-center">
                              <Folder className="w-3.5 h-3.5 mr-1 text-slate-400" />
                              {top.chapter.name}
                            </p>
                          )}

                          {/* Mastery Status bar */}
                          <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5">
                            <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
                              <span>{top.totalCards} Flashcards</span>
                              <span className="text-emerald-600">{top.masteryPercentage}% Mastered</span>
                            </div>
                            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                                style={{ width: `${top.masteryPercentage}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                              <span>{top.masteredCount} Mastered</span>
                              <span>{top.learningCount} Learning</span>
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="pt-2 flex items-center space-x-2">
                          {top.totalCards > 0 ? (
                            <button
                              onClick={() => setSelectedTopicId(top.topicId)}
                              className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition flex items-center justify-center"
                            >
                              <Play className="w-3.5 h-3.5 mr-1.5 fill-current" /> Study Deck
                            </button>
                          ) : (
                            <button
                              onClick={() => handleGenerateTopicCards(top.topicId, top.topicName)}
                              disabled={isGenerating}
                              className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition flex items-center justify-center disabled:opacity-50"
                            >
                              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                              {isGenerating ? 'Generating...' : 'AI Generate Cards'}
                            </button>
                          )}

                          {top.totalCards > 0 && (
                            <button
                              onClick={() => handleGenerateTopicCards(top.topicId, top.topicName)}
                              disabled={isGenerating}
                              className="p-2 text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-xl border border-indigo-200 transition"
                              title="Generate more flashcards using AI"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={Layers}
                  title="No topics found"
                  description="Add syllabus topics to generate and organize flashcard decks."
                  actionText="View Chapters & Topics"
                  onAction={() => (window.location.href = '/chapters-topics')}
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal: Manual Revision Note */}
      <Modal isOpen={noteModalOpen} onClose={() => setNoteModalOpen(false)} title="Add Revision Note">
        <form onSubmit={handleCreateNote} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Dijkstra's Algorithm Key Steps"
              value={noteForm.title}
              onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Subject (Optional)
            </label>
            <select
              value={noteForm.subjectId}
              onChange={(e) => setNoteForm({ ...noteForm, subjectId: e.target.value })}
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Content (Markdown supported) *
            </label>
            <textarea
              rows={6}
              required
              placeholder="Bullet points, formulas, high-yield facts"
              value={noteForm.content}
              onChange={(e) => setNoteForm({ ...noteForm, content: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-mono"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setNoteModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm"
            >
              Save Note
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: AI Revision Generator */}
      <Modal isOpen={aiNoteModalOpen} onClose={() => setAiNoteModalOpen(false)} title="AI Revision Generator">
        <form onSubmit={handleGenerateAINote} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Concept / Topic *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Memory Virtualization & Paging"
              value={aiNoteForm.title}
              onChange={(e) => setAiNoteForm({ ...aiNoteForm, title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Subject (Optional)
            </label>
            <select
              value={aiNoteForm.subjectId}
              onChange={(e) => setAiNoteForm({ ...aiNoteForm, subjectId: e.target.value })}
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Context / Notes to Summarize (Optional)
            </label>
            <textarea
              rows={3}
              placeholder="Paste specific points or formulas..."
              value={aiNoteForm.content}
              onChange={(e) => setAiNoteForm({ ...aiNoteForm, content: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="createCards"
              checked={aiNoteForm.createCards}
              onChange={(e) => setAiNoteForm({ ...aiNoteForm, createCards: e.target.checked })}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <label htmlFor="createCards" className="text-xs text-slate-600 font-medium cursor-pointer">
              Automatically create active recall flashcards alongside this revision note
            </label>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setAiNoteModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={generating}
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition disabled:opacity-50 flex items-center"
            >
              <Sparkles className="w-4 h-4 mr-1.5" />
              {generating ? 'Synthesizing...' : 'Generate Notes & Cards'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Manual Flashcard */}
      <Modal isOpen={cardModalOpen} onClose={() => setCardModalOpen(false)} title="Add Flashcard">
        <form onSubmit={handleCreateCard} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Target Subject
            </label>
            <select
              value={cardForm.subjectId}
              onChange={(e) => setCardForm({ ...cardForm, subjectId: e.target.value })}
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Front (Question / Prompt) *
            </label>
            <textarea
              rows={2}
              required
              placeholder="e.g. What is the worst-case time complexity of QuickSort?"
              value={cardForm.front}
              onChange={(e) => setCardForm({ ...cardForm, front: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Back (Answer / Explanation) *
            </label>
            <textarea
              rows={3}
              required
              placeholder="e.g. O(n²) when the pivot chosen is consistently the smallest or largest element."
              value={cardForm.back}
              onChange={(e) => setCardForm({ ...cardForm, back: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setCardModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm"
            >
              Save Flashcard
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default RevisionCentre;
