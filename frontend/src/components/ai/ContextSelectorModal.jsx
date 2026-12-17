import React, { useState, useEffect } from 'react';
import { Search, ChevronRight, ChevronDown, BookOpen, Layers, Check, X, Sparkles, Folder } from 'lucide-react';
import api from '../../api/client.js';
import LoadingSpinner from '../common/LoadingSpinner.jsx';
import Badge from '../common/Badge.jsx';

export const ContextSelectorModal = ({ isOpen, onClose, onSelectTopic, currentContext }) => {
  const [hierarchy, setHierarchy] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedSubjects, setExpandedSubjects] = useState(new Set());
  const [expandedChapters, setExpandedChapters] = useState(new Set());

  useEffect(() => {
    if (isOpen) {
      const fetchHierarchy = async () => {
        try {
          setLoading(true);
          const res = await api.get('/subjects/hierarchy');
          setHierarchy(res.data || []);

          // Auto-expand first subject and first chapter for quick access
          if (res.data && res.data.length > 0) {
            setExpandedSubjects(new Set([res.data[0].id]));
            if (res.data[0].chapters && res.data[0].chapters.length > 0) {
              setExpandedChapters(new Set([res.data[0].chapters[0].id]));
            }
          }
        } catch (err) {
          console.error('Failed to load syllabus hierarchy:', err);
        } finally {
          setLoading(false);
        }
      };
      fetchHierarchy();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const toggleSubject = (subId) => {
    setExpandedSubjects((prev) => {
      const next = new Set(prev);
      if (next.has(subId)) next.delete(subId);
      else next.add(subId);
      return next;
    });
  };

  const toggleChapter = (chapId) => {
    setExpandedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(chapId)) next.delete(chapId);
      else next.add(chapId);
      return next;
    });
  };

  // Filter hierarchy based on search query
  const filteredHierarchy = hierarchy
    .map((sub) => {
      const filteredChapters = (sub.chapters || [])
        .map((ch) => {
          const filteredTopics = (ch.topics || []).filter(
            (t) =>
              t.name.toLowerCase().includes(search.toLowerCase()) ||
              ch.name.toLowerCase().includes(search.toLowerCase()) ||
              sub.name.toLowerCase().includes(search.toLowerCase())
          );
          return { ...ch, topics: filteredTopics };
        })
        .filter(
          (ch) =>
            ch.topics.length > 0 ||
            ch.name.toLowerCase().includes(search.toLowerCase()) ||
            sub.name.toLowerCase().includes(search.toLowerCase())
        );

      return { ...sub, chapters: filteredChapters };
    })
    .filter(
      (sub) =>
        sub.chapters.length > 0 || sub.name.toLowerCase().includes(search.toLowerCase())
    );

  const handleSelect = (sub, ch, top) => {
    onSelectTopic({
      subjectId: sub.id,
      subjectName: sub.name,
      chapterId: ch.id,
      chapterName: ch.name,
      topicId: top.id,
      topicName: top.name,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-100 flex flex-col max-h-[85vh] overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 tracking-tight">Select Academic Context</h3>
              <p className="text-xs text-slate-500">
                Ground the AI Tutor's explanations, examples, and formulas in a specific curriculum topic.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-200/50 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-slate-100 bg-white">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search subjects, chapters, or topics (e.g. CPU Scheduling, Binary Trees)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              autoFocus
            />
          </div>
        </div>

        {/* Hierarchy Tree Stream */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
          {loading ? (
            <div className="py-12 flex justify-center">
              <LoadingSpinner text="Loading curriculum structure..." />
            </div>
          ) : filteredHierarchy.length > 0 ? (
            filteredHierarchy.map((sub) => {
              const isSubOpen = expandedSubjects.has(sub.id) || search.length > 0;
              return (
                <div key={sub.id} className="rounded-2xl border border-slate-200/80 overflow-hidden bg-white shadow-sm">
                  {/* Subject Node */}
                  <div
                    onClick={() => toggleSubject(sub.id)}
                    className="p-3.5 bg-slate-50/80 hover:bg-slate-100/70 flex items-center justify-between cursor-pointer transition select-none"
                  >
                    <div className="flex items-center space-x-2.5">
                      {isSubOpen ? (
                        <ChevronDown className="w-4 h-4 text-slate-500" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-500" />
                      )}
                      <BookOpen className="w-4 h-4 text-indigo-600" />
                      <span className="text-sm font-bold text-slate-900">{sub.name}</span>
                      {sub.code && <Badge size="sm" variant="primary">{sub.code}</Badge>}
                    </div>
                    <span className="text-xs text-slate-400 font-medium">
                      {sub.chapters?.length || 0} chapters
                    </span>
                  </div>

                  {/* Chapters List */}
                  {isSubOpen && (
                    <div className="p-2 sm:p-3 space-y-2 border-t border-slate-100 bg-slate-50/30">
                      {sub.chapters && sub.chapters.length > 0 ? (
                        sub.chapters.map((ch) => {
                          const isChapOpen = expandedChapters.has(ch.id) || search.length > 0;
                          return (
                            <div key={ch.id} className="rounded-xl border border-slate-200/70 bg-white overflow-hidden">
                              {/* Chapter Header */}
                              <div
                                onClick={() => toggleChapter(ch.id)}
                                className="p-3 hover:bg-slate-50 flex items-center justify-between cursor-pointer transition select-none"
                              >
                                <div className="flex items-center space-x-2 pl-2">
                                  {isChapOpen ? (
                                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                                  ) : (
                                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                                  )}
                                  <Folder className="w-3.5 h-3.5 text-sky-500" />
                                  <span className="text-xs sm:text-sm font-semibold text-slate-800">
                                    {ch.name}
                                  </span>
                                </div>
                                <span className="text-[11px] text-slate-400">
                                  {ch.topics?.length || 0} topics
                                </span>
                              </div>

                              {/* Topics List */}
                              {isChapOpen && (
                                <div className="p-2 space-y-1.5 border-t border-slate-100 bg-slate-50/50">
                                  {ch.topics && ch.topics.length > 0 ? (
                                    ch.topics.map((top) => {
                                      const isSelected = currentContext?.topicId === top.id;
                                      return (
                                        <div
                                          key={top.id}
                                          onClick={() => handleSelect(sub, ch, top)}
                                          className={`p-2.5 rounded-lg flex items-center justify-between cursor-pointer transition ${
                                            isSelected
                                              ? 'bg-indigo-600 text-white shadow-sm'
                                              : 'hover:bg-white text-slate-700 border border-transparent hover:border-slate-200'
                                          }`}
                                        >
                                          <div className="flex items-center space-x-2 pl-4">
                                            <Layers className={`w-3.5 h-3.5 ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`} />
                                            <span className="text-xs font-medium">{top.name}</span>
                                          </div>

                                          <div className="flex items-center space-x-2">
                                            <Badge
                                              size="sm"
                                              variant={
                                                isSelected
                                                  ? 'default'
                                                  : top.difficulty === 'Hard'
                                                  ? 'danger'
                                                  : top.difficulty === 'Medium'
                                                  ? 'warning'
                                                  : 'success'
                                              }
                                            >
                                              {top.difficulty || 'Medium'}
                                            </Badge>
                                            {isSelected && <Check className="w-4 h-4 text-white" />}
                                          </div>
                                        </div>
                                      );
                                    })
                                  ) : (
                                    <p className="text-xs text-slate-400 italic py-2 text-center">
                                      No topics in this chapter yet.
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-xs text-slate-400 italic py-2 text-center">
                          No chapters created for this subject yet.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="text-center py-12 text-slate-400">
              <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm font-semibold">No matching topics or chapters found.</p>
              <p className="text-xs mt-1">Try a different search term or add topics to your syllabus.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between text-xs text-slate-500">
          <span>Click any topic to set active tutor context</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-200/60 font-semibold transition"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default ContextSelectorModal;
