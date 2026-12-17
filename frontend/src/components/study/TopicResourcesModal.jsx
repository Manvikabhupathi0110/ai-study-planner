import React, { useState, useEffect } from 'react';
import {
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Video,
  FileText,
  BookOpen,
  Code2,
  Sparkles,
  Plus,
  Clock,
  X,
  Filter,
} from 'lucide-react';
import api from '../../api/client.js';
import LoadingSpinner from '../common/LoadingSpinner.jsx';
import Badge from '../common/Badge.jsx';

export const TopicResourcesModal = ({ isOpen, onClose, topic }) => {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [activeFilter, setActiveFilter] = useState('All');
  const [showAddForm, setShowAddForm] = useState(false);

  // Manual form state
  const [manualTitle, setManualTitle] = useState('');
  const [manualPlatform, setManualPlatform] = useState('Documentation');
  const [manualType, setManualType] = useState('Article');
  const [manualUrl, setManualUrl] = useState('');
  const [manualDesc, setManualDesc] = useState('');

  const loadResources = async () => {
    if (!topic?._id) return;
    try {
      setLoading(true);
      const res = await api.get(`/resources?topicId=${topic._id}`);
      const existing = res.data || [];
      if (existing.length === 0) {
        // Automatically pre-generate verified resources if empty so user never has to click button
        try {
          const genRes = await api.post('/resources/generate', { topicId: topic._id });
          setResources(genRes.data || []);
          return;
        } catch (genErr) {
          console.warn('Auto-resource generation fallback:', genErr);
        }
      }
      setResources(existing);
    } catch (err) {
      console.error('Failed to load topic resources:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && topic?._id) {
      loadResources();
    }
  }, [isOpen, topic]);

  if (!isOpen || !topic) return null;

  const handleGenerateAI = async () => {
    try {
      setGenerating(true);
      const res = await api.post('/resources/generate', { topicId: topic._id });
      setResources([...res.data, ...resources]);
    } catch (err) {
      alert(`AI Resource generation failed: ${err.message}`);
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleBookmark = async (id) => {
    try {
      const res = await api.patch(`/resources/${id}/bookmark`);
      setResources(resources.map((r) => (r._id === id ? res.data : r)));
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleComplete = async (id) => {
    try {
      const res = await api.patch(`/resources/${id}/complete`);
      setResources(resources.map((r) => (r._id === id ? res.data : r)));
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateManual = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/resources', {
        topicId: topic._id,
        title: manualTitle,
        platform: manualPlatform,
        type: manualType,
        url: manualUrl,
        description: manualDesc,
      });
      setResources([res.data, ...resources]);
      setShowAddForm(false);
      setManualTitle('');
      setManualUrl('');
      setManualDesc('');
    } catch (err) {
      alert(`Failed to add resource: ${err.message}`);
    }
  };

  const filteredResources = resources.filter((r) => {
    if (activeFilter === 'All') return true;
    if (activeFilter === 'Bookmarked') return r.isBookmarked;
    if (activeFilter === 'Completed') return r.isCompleted;
    return r.type === activeFilter;
  });

  const getTypeIcon = (type) => {
    switch (type) {
      case 'Video':
        return <Video className="w-4 h-4 text-rose-500" />;
      case 'Documentation':
        return <BookOpen className="w-4 h-4 text-emerald-500" />;
      case 'Tutorial':
        return <Code2 className="w-4 h-4 text-amber-500" />;
      default:
        return <FileText className="w-4 h-4 text-sky-500" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-100 flex flex-col max-h-[88vh] overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-lg font-bold text-slate-900 tracking-tight">Recommended Learning Resources</h3>
                <Badge size="sm" variant="primary">{topic.difficulty || 'Medium'}</Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Topic: <span className="font-semibold text-slate-800">{topic.name}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleGenerateAI}
              disabled={generating}
              className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              {generating ? 'Finding Resources...' : 'Find AI Resources'}
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-200/50 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <div className="px-6 py-3 border-b border-slate-100 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center space-x-1.5 overflow-x-auto">
            {['All', 'Video', 'Article', 'Documentation', 'Tutorial', 'Bookmarked', 'Completed'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveFilter(tab)}
                className={`px-3 py-1.5 rounded-xl font-semibold transition ${
                  activeFilter === tab
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="inline-flex items-center px-3 py-1.5 rounded-xl font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 transition"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            {showAddForm ? 'Cancel Manual' : 'Add Link'}
          </button>
        </div>

        {/* Manual Add Resource Drawer */}
        {showAddForm && (
          <form onSubmit={handleCreateManual} className="p-5 bg-slate-50/90 border-b border-slate-200 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Add Custom Educational Link</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Title (e.g. MIT OpenCourseWare Video Lecture)"
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              />
              <input
                type="url"
                required
                placeholder="URL (https://...)"
                value={manualUrl}
                onChange={(e) => setManualUrl(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={manualPlatform}
                onChange={(e) => setManualPlatform(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="YouTube">YouTube</option>
                <option value="GeeksforGeeks">GeeksforGeeks</option>
                <option value="MDN Web Docs">MDN Web Docs</option>
                <option value="W3Schools">W3Schools</option>
                <option value="Documentation">Official Docs</option>
                <option value="Wikipedia">Wikipedia</option>
              </select>
              <select
                value={manualType}
                onChange={(e) => setManualType(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="Video">Video</option>
                <option value="Article">Article</option>
                <option value="Documentation">Documentation</option>
                <option value="Tutorial">Tutorial</option>
                <option value="Practice">Practice</option>
              </select>
            </div>
            <textarea
              rows={2}
              placeholder="Brief description of what this resource explains..."
              value={manualDesc}
              onChange={(e) => setManualDesc(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            />
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm"
              >
                Save Resource
              </button>
            </div>
          </form>
        )}

        {/* Resources Stream */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loading ? (
            <div className="py-12 flex justify-center">
              <LoadingSpinner text="Loading verified resources..." />
            </div>
          ) : filteredResources.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredResources.map((res) => (
                <div
                  key={res._id}
                  className={`p-4 rounded-2xl border transition flex flex-col justify-between space-y-3 ${
                    res.isCompleted
                      ? 'bg-slate-50/80 border-slate-200 opacity-80'
                      : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-md'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-1.5">
                        {getTypeIcon(res.type)}
                        <span className="text-[11px] font-bold text-slate-700">{res.platform}</span>
                      </div>
                      <Badge
                        size="sm"
                        variant={
                          res.difficulty === 'Advanced'
                            ? 'danger'
                            : res.difficulty === 'Beginner'
                            ? 'success'
                            : 'warning'
                        }
                      >
                        {res.difficulty}
                      </Badge>
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                      {res.title}
                    </h4>
                    {res.description && (
                      <p className="text-xs text-slate-500 mt-1 line-clamp-3">
                        {res.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center space-x-3 text-xs text-slate-400">
                      <span className="flex items-center">
                        <Clock className="w-3.5 h-3.5 mr-1" />
                        {res.estimatedDurationMinutes || 15}m
                      </span>

                      <button
                        onClick={() => handleToggleComplete(res._id)}
                        className={`flex items-center font-semibold transition ${
                          res.isCompleted ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-700'
                        }`}
                        title={res.isCompleted ? 'Completed' : 'Mark as Studied'}
                      >
                        <CheckCircle2 className="w-4 h-4 mr-1" />
                        {res.isCompleted ? 'Done' : 'Study'}
                      </button>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleToggleBookmark(res._id)}
                        className={`p-1.5 rounded-lg border transition ${
                          res.isBookmarked
                            ? 'bg-amber-50 text-amber-600 border-amber-200'
                            : 'text-slate-400 hover:text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                        title={res.isBookmarked ? 'Bookmarked' : 'Bookmark for Later'}
                      >
                        {res.isBookmarked ? (
                          <BookmarkCheck className="w-4 h-4" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>

                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition"
                      >
                        Open <ExternalLink className="w-3.5 h-3.5 ml-1" />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 space-y-3">
              <BookOpen className="w-10 h-10 mx-auto opacity-40" />
              <p className="text-sm font-semibold">No learning resources found for this topic yet.</p>
              <button
                onClick={handleGenerateAI}
                disabled={generating}
                className="inline-flex items-center px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition"
              >
                <Sparkles className="w-4 h-4 mr-1.5" />
                {generating ? 'Finding Resources...' : 'Generate Verified AI Resources'}
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between text-xs text-slate-400">
          <span>All resource links open real verified platforms (YouTube, GeeksforGeeks, MDN, Docs)</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-200/60 font-semibold transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default TopicResourcesModal;
