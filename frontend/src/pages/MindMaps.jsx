import React, { useState, useEffect } from 'react';
import {
  GitFork,
  Plus,
  Sparkles,
  Layers,
  Trash2,
  BookOpen,
} from 'lucide-react';
import api from '../api/client.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import Modal from '../components/common/Modal.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import MindMapViewer from '../components/study/MindMapViewer.jsx';

export const MindMaps = () => {
  const [mindMaps, setMindMaps] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeMindMap, setActiveMindMap] = useState(null);
  const [switchingLayout, setSwitchingLayout] = useState(false);

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    topicContext: '',
    subjectId: '',
    requestedLayout: '',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [mapRes, subRes] = await Promise.all([
        api.get('/mindmaps'),
        api.get('/subjects'),
      ]);
      setMindMaps(mapRes.data || []);
      setSubjects(subRes.data || []);
      if (mapRes.data?.length > 0 && !activeMindMap) {
        setActiveMindMap(mapRes.data[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const payload = {
        title: formData.title,
        topicContext: formData.topicContext,
        subjectId: formData.subjectId || undefined,
        requestedLayout: formData.requestedLayout || undefined,
      };
      const res = await api.post('/mindmaps/generate', payload);
      setModalOpen(false);
      setFormData({ title: '', topicContext: '', subjectId: '', requestedLayout: '' });
      loadData();
      setActiveMindMap(res.data);
    } catch (err) {
      alert(`Mind map generation failed: ${err.message}`);
    } finally {
      setGenerating(false);
    }
  };

  const handleSwitchLayout = async (newLayout) => {
    if (!activeMindMap?._id) return;
    try {
      setSwitchingLayout(true);
      const res = await api.patch(`/mindmaps/${activeMindMap._id}/layout`, {
        layoutType: newLayout,
      });
      setActiveMindMap(res.data);
      setMindMaps(mindMaps.map((m) => (m._id === activeMindMap._id ? res.data : m)));
    } catch (err) {
      alert(`Layout switch failed: ${err.message}`);
    } finally {
      setSwitchingLayout(false);
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (confirm('Delete this mind map?')) {
      try {
        await api.delete(`/mindmaps/${id}`);
        const updated = mindMaps.filter((m) => m._id !== id);
        setMindMaps(updated);
        setActiveMindMap(updated.length > 0 ? updated[0] : null);
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (loading && mindMaps.length === 0) {
    return <LoadingSpinner text="Loading your concept mind maps..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Adaptive AI Mind Maps</h1>
          <p className="text-sm text-slate-500">
            Intelligent concept visualizations across 6 adaptive formats: Tree Hierarchy, Flowchart, Concept Map, Comparison Table, Timeline, and Network.
          </p>
        </div>

        <button
          onClick={() => {
            setFormData({
              title: '',
              topicContext: '',
              subjectId: subjects[0]?._id || '',
              requestedLayout: '',
            });
            setModalOpen(true);
          }}
          className="inline-flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition self-start sm:self-auto"
        >
          <Sparkles className="w-4 h-4 mr-2" />
          Generate AI Mind Map
        </button>
      </div>

      {/* Mind Maps Tabs Selector */}
      {mindMaps.length > 0 && (
        <div className="flex items-center space-x-2 overflow-x-auto pb-2">
          {mindMaps.map((map) => (
            <div
              key={map._id}
              onClick={() => setActiveMindMap(map)}
              className={`px-4 py-2 rounded-2xl border text-xs font-semibold cursor-pointer whitespace-nowrap flex items-center space-x-2 transition ${
                activeMindMap?._id === map._id
                  ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <GitFork className="w-3.5 h-3.5" />
              <span>{map.title}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/20 text-indigo-300 font-mono uppercase">
                {map.layoutType || 'tree'}
              </span>
              <button
                onClick={(e) => handleDelete(map._id, e)}
                className="ml-1 opacity-50 hover:opacity-100 hover:text-rose-400"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Mind Map Canvas */}
      {activeMindMap ? (
        <MindMapViewer
          mindMap={activeMindMap}
          onSwitchLayout={handleSwitchLayout}
          switching={switchingLayout}
        />
      ) : (
        <EmptyState
          icon={GitFork}
          title="No mind maps generated yet"
          description="Create structured concept visualizations to understand topics, algorithms, timelines, and comparisons."
          actionText="Generate AI Mind Map"
          onAction={() => setModalOpen(true)}
        />
      )}

      {/* Modal: Generate Mind Map */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Generate Adaptive Mind Map">
        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Central Concept / Topic *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Distributed Consensus: Paxos vs Raft"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Academic Course
              </label>
              <select
                value={formData.subjectId}
                onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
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
                Visualization Format
              </label>
              <select
                value={formData.requestedLayout}
                onChange={(e) => setFormData({ ...formData, requestedLayout: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="">🤖 Auto-Detect Best Format (AI)</option>
                <option value="tree">🌳 Tree Hierarchy</option>
                <option value="flowchart">🔀 Flowchart Process</option>
                <option value="concept">🔗 Concept Map</option>
                <option value="table">📊 Comparison Table</option>
                <option value="timeline">⏳ Timeline Milestones</option>
                <option value="network">🕸️ Network Graph</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Context Details / Notes (Optional)
            </label>
            <textarea
              rows={3}
              placeholder="Specific algorithms, properties, historical milestones, or comparison criteria..."
              value={formData.topicContext}
              onChange={(e) => setFormData({ ...formData, topicContext: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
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
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md transition disabled:opacity-50 flex items-center"
            >
              <Sparkles className="w-4 h-4 mr-1.5" />
              {generating ? 'Synthesizing Visual Layout...' : 'Generate Mind Map'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default MindMaps;
