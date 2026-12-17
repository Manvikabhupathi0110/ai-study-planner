import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mic,
  Upload,
  Clock,
  Sparkles,
  FileText,
  GitFork,
  Trash2,
  Edit2,
  Check,
  RotateCcw,
  Volume2,
  Link as LinkIcon,
  Search,
  ExternalLink,
  BookOpen,
  CheckCircle2,
  Play,
  ListOrdered,
  FileCode,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import api from '../api/client.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import Modal from '../components/common/Modal.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export const Transcripts = () => {
  const navigate = useNavigate();
  const [transcripts, setTranscripts] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTranscript, setActiveTranscript] = useState(null);

  // Modal State & Tabs ('file' | 'url')
  const [transcribeModalOpen, setTranscribeModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState('url'); // default to URL
  const [processing, setProcessing] = useState(false);

  // File Upload Form
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileTitle, setFileTitle] = useState('');
  const [fileSubjectId, setFileSubjectId] = useState('');

  // URL Transcribe Form
  const [videoUrl, setVideoUrl] = useState('');
  const [urlSubjectId, setUrlSubjectId] = useState('');

  // Active View Tab ('segments' | 'summary' | 'keypoints' | 'revision' | 'raw')
  const [activeContentTab, setActiveContentTab] = useState('segments');
  const [segmentSearch, setSegmentSearch] = useState('');

  // Editing state
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [transRes, subRes] = await Promise.all([
        api.get('/transcripts'),
        api.get('/subjects'),
      ]);
      const list = transRes.data || [];
      setTranscripts(list);
      setSubjects(subRes.data || []);

      if (list.length > 0 && !activeTranscript) {
        setActiveTranscript(list[0]);
        setEditedText(list[0].transcriptText || '');
      } else if (activeTranscript) {
        const refreshed = list.find((t) => t._id === activeTranscript._id);
        if (refreshed) {
          setActiveTranscript(refreshed);
          setEditedText(refreshed.transcriptText || '');
        }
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

  const handleUploadFile = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;

    setProcessing(true);
    try {
      const form = new FormData();
      form.append('file', selectedFile);
      form.append('title', fileTitle || selectedFile.name);
      if (fileSubjectId) form.append('subjectId', fileSubjectId);

      const res = await api.post('/transcripts/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setTranscribeModalOpen(false);
      setSelectedFile(null);
      setFileTitle('');
      await loadData();
      if (res.data) setActiveTranscript(res.data);
    } catch (err) {
      alert(`File transcription failed: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const handleTranscribeFromUrl = async (e) => {
    e.preventDefault();
    if (!videoUrl.trim()) return;

    setProcessing(true);
    try {
      const res = await api.post('/transcripts/from-url', {
        url: videoUrl.trim(),
        subjectId: urlSubjectId || null,
      });

      setTranscribeModalOpen(false);
      setVideoUrl('');
      setUrlSubjectId('');
      await loadData();
      if (res.data) {
        setActiveTranscript(res.data);
        setActiveContentTab('segments');
      }
    } catch (err) {
      alert(`URL transcription failed: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!activeTranscript) return;
    try {
      await api.put(`/transcripts/${activeTranscript._id}`, {
        transcriptText: editedText,
      });
      setIsEditing(false);
      loadData();
    } catch (err) {
      alert(err.message || 'Error updating transcript.');
    }
  };

  const handleConvertToSummary = async () => {
    if (!activeTranscript?.transcriptText) return;
    try {
      await api.post('/materials/summarize', {
        title: `${activeTranscript.title} Summary`,
        textContent: activeTranscript.transcriptText,
        subjectId: activeTranscript.subjectId?._id || activeTranscript.subjectId,
        summaryType: 'Quick',
      });
      navigate('/summaries');
    } catch (err) {
      alert(`Summary generation failed: ${err.message}`);
    }
  };

  const handleConvertToMindMap = async () => {
    if (!activeTranscript?.transcriptText) return;
    try {
      await api.post('/mindmaps/generate', {
        title: activeTranscript.title,
        topicContext: activeTranscript.transcriptText,
        subjectId: activeTranscript.subjectId?._id || activeTranscript.subjectId,
        sourceType: 'Transcript',
      });
      navigate('/mindmaps');
    } catch (err) {
      alert(`Mind Map generation failed: ${err.message}`);
    }
  };

  const handleDelete = async (id) => {
    if (confirm('Delete this transcript?')) {
      try {
        await api.delete(`/transcripts/${id}`);
        setActiveTranscript(null);
        loadData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (loading && transcripts.length === 0) {
    return <LoadingSpinner text="Loading lecture transcripts..." />;
  }

  // Filtered segments based on search
  const filteredSegments = (activeTranscript?.timestampedSegments || []).filter((seg) => {
    if (!segmentSearch.trim()) return true;
    return (seg.text || '').toLowerCase().includes(segmentSearch.toLowerCase());
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Audio & Video Transcripts</h1>
          <p className="text-sm text-slate-500">
            Transcribe YouTube lectures or upload audio recordings to automatically generate timestamped notes, AI summaries, and revision sheets.
          </p>
        </div>

        <button
          onClick={() => setTranscribeModalOpen(true)}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition self-start sm:self-auto"
        >
          <Sparkles className="w-4 h-4" />
          <span>New Transcription</span>
        </button>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[550px]">
        {/* Left Column: Transcript List */}
        <div className="lg:col-span-4 bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Saved Transcripts ({transcripts.length})
            </h3>
            <button
              onClick={() => setTranscribeModalOpen(true)}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              + Add
            </button>
          </div>

          <div className="space-y-2 max-h-[580px] overflow-y-auto pr-0.5">
            {transcripts.map((t) => {
              const isSelected = activeTranscript?._id === t._id;
              const isYouTube = t.sourceType === 'URL' || t.platform === 'YouTube';

              return (
                <div
                  key={t._id}
                  onClick={() => {
                    setActiveTranscript(t);
                    setEditedText(t.transcriptText || '');
                    setIsEditing(false);
                  }}
                  className={`p-3.5 rounded-2xl border text-left cursor-pointer transition ${
                    isSelected
                      ? 'bg-indigo-50/80 border-indigo-200 text-indigo-900 shadow-2xs'
                      : 'bg-white border-slate-200/70 hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center space-x-1.5">
                      <Badge
                        variant={t.processingStatus === 'Completed' ? 'success' : 'warning'}
                        size="sm"
                      >
                        {t.processingStatus}
                      </Badge>
                      <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                        {isYouTube ? 'YouTube' : 'Audio File'}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {t.durationSeconds ? `${Math.round(t.durationSeconds / 60)}m` : ''}
                    </span>
                  </div>

                  <h4 className="text-xs sm:text-sm font-bold truncate leading-snug">{t.title}</h4>
                  <p className="text-[11px] text-slate-400 mt-1 truncate">
                    {t.summary ? t.summary.slice(0, 70) + '...' : t.transcriptText ? t.transcriptText.slice(0, 60) + '...' : 'Transcript processed'}
                  </p>
                </div>
              );
            })}

            {transcripts.length === 0 && (
              <p className="text-xs text-slate-400 italic text-center py-10">
                No transcripts yet. Paste a YouTube URL or upload a lecture file to start.
              </p>
            )}
          </div>
        </div>

        {/* Right Column: Active Transcript Detailed Viewer */}
        <div className="lg:col-span-8">
          {activeTranscript ? (
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
              {/* YouTube Video Preview Banner (if applicable) */}
              {activeTranscript.sourceType === 'URL' && activeTranscript.thumbnailUrl && (
                <div className="p-4 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row items-center gap-4">
                  <div className="relative w-full sm:w-44 h-28 rounded-xl overflow-hidden bg-slate-800 shrink-0">
                    <img
                      src={activeTranscript.thumbnailUrl}
                      alt={activeTranscript.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-lg">
                        <Play className="w-5 h-5 ml-0.5 fill-slate-900" />
                      </div>
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-400 bg-indigo-950/70 px-2 py-0.5 rounded border border-indigo-800/60">
                      YouTube Video Lecture
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-white truncate">
                      {activeTranscript.title}
                    </h3>
                    <p className="text-xs text-slate-300">
                      Duration: ~{Math.round(activeTranscript.durationSeconds / 60)} minutes
                    </p>
                    {activeTranscript.sourceUrl && (
                      <a
                        href={activeTranscript.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center space-x-1 text-xs text-indigo-300 hover:text-white transition"
                      >
                        <span>Open on YouTube</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Title & Metadata Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100 gap-3">
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <Badge variant={activeTranscript.processingStatus === 'Completed' ? 'success' : 'danger'}>
                      {activeTranscript.processingStatus}
                    </Badge>
                    {activeTranscript.subjectId?.name && (
                      <Badge variant="indigo">{activeTranscript.subjectId.name}</Badge>
                    )}
                    {activeTranscript.durationSeconds > 0 && (
                      <span className="text-xs text-slate-400 font-mono">
                        {Math.round(activeTranscript.durationSeconds / 60)} minutes
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">{activeTranscript.title}</h2>
                </div>

                {/* Conversion actions */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleConvertToSummary}
                    disabled={!activeTranscript.transcriptText}
                    className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition disabled:opacity-40"
                  >
                    <FileText className="w-3.5 h-3.5 mr-1" />
                    AI Summary
                  </button>
                  <button
                    onClick={handleConvertToMindMap}
                    disabled={!activeTranscript.transcriptText}
                    className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 transition disabled:opacity-40"
                  >
                    <GitFork className="w-3.5 h-3.5 mr-1" />
                    Mind Map
                  </button>
                  <button
                    onClick={() => handleDelete(activeTranscript._id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                    title="Delete Transcript"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Content Navigation Tabs */}
              <div className="flex items-center space-x-2 border-b border-slate-200/80 pb-2 overflow-x-auto text-xs">
                {[
                  { id: 'segments', label: 'Timed Segments', icon: Clock },
                  { id: 'summary', label: 'AI Summary', icon: Sparkles },
                  { id: 'keypoints', label: 'Key Takeaways', icon: CheckCircle2 },
                  { id: 'revision', label: 'Revision Notes', icon: FileText },
                  { id: 'raw', label: 'Raw Full Text', icon: FileCode },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeContentTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveContentTab(tab.id)}
                      className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition cursor-pointer ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Tab 1: Timed Segments */}
              {activeContentTab === 'segments' && (
                <div className="space-y-3">
                  {/* Search within transcript */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search within timestamped segments..."
                      value={segmentSearch}
                      onChange={(e) => setSegmentSearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1.5 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                    {filteredSegments.length > 0 ? (
                      filteredSegments.map((seg, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-slate-50/70 hover:bg-slate-50 border border-slate-200/70 flex items-start space-x-3 transition group"
                        >
                          <span className="font-mono text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 shrink-0 select-all">
                            {seg.startFormatted || `[00:${String(Math.floor(seg.start || 0)).padStart(2, '0')}]`}
                          </span>
                          <p className="text-xs text-slate-700 leading-relaxed flex-1">
                            {seg.text}
                          </p>
                        </div>
                      ))
                    ) : (
                      <div className="p-8 text-center text-slate-400 text-xs">
                        {segmentSearch
                          ? 'No matching segments found for your search term.'
                          : 'No timestamped caption segments available for this recording.'}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 2: AI Summary */}
              {activeContentTab === 'summary' && (
                <div className="p-6 bg-slate-50/60 rounded-2xl border border-slate-200/70 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center">
                    <Sparkles className="w-3.5 h-3.5 mr-1 text-indigo-600" />
                    Lecture Synthesis & Overview
                  </h4>
                  <div className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                    {activeTranscript.summary || (
                      <span className="italic text-slate-400">
                        AI summary not generated yet. Use the 'AI Summary' button above to generate one.
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 3: Key Points */}
              {activeContentTab === 'keypoints' && (
                <div className="p-6 bg-slate-50/60 rounded-2xl border border-slate-200/70 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Key Academic Takeaways
                  </h4>
                  {Array.isArray(activeTranscript.keyPoints) && activeTranscript.keyPoints.length > 0 ? (
                    <ul className="space-y-2">
                      {activeTranscript.keyPoints.map((pt, idx) => (
                        <li key={idx} className="flex items-start space-x-2 text-xs text-slate-700">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-400 italic">No key points extracted yet.</p>
                  )}
                </div>
              )}

              {/* Tab 4: Revision Notes */}
              {activeContentTab === 'revision' && (
                <div className="p-6 bg-slate-50/60 rounded-2xl border border-slate-200/70 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    High-Yield Exam Revision Notes
                  </h4>
                  {activeTranscript.revisionNotes ? (
                    <div className="prose prose-xs max-w-none prose-slate prose-headings:text-slate-900 prose-code:text-indigo-600">
                      <ReactMarkdown>{activeTranscript.revisionNotes}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">No revision notes available.</p>
                  )}
                </div>
              )}

              {/* Tab 5: Raw Transcript (Editable) */}
              {activeContentTab === 'raw' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Full Text Transcription
                    </h4>
                    <button
                      onClick={() => {
                        if (isEditing) handleSaveEdit();
                        else setIsEditing(true);
                      }}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center"
                    >
                      {isEditing ? (
                        <>
                          <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" /> Save Changes
                        </>
                      ) : (
                        <>
                          <Edit2 className="w-3.5 h-3.5 mr-1" /> Edit Text
                        </>
                      )}
                    </button>
                  </div>

                  {isEditing ? (
                    <textarea
                      rows={14}
                      value={editedText}
                      onChange={(e) => setEditedText(e.target.value)}
                      className="w-full p-4 rounded-2xl border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  ) : (
                    <div className="p-5 bg-slate-50/70 rounded-2xl border border-slate-200/70 text-xs font-mono text-slate-800 leading-relaxed max-h-[460px] overflow-y-auto whitespace-pre-wrap">
                      {activeTranscript.transcriptText || (
                        <span className="italic text-slate-400">
                          {activeTranscript.processingStatus === 'Failed'
                            ? `Transcription error: ${activeTranscript.errorMessage}`
                            : 'No transcribed text available.'}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              icon={Mic}
              title="No Transcript Selected"
              description="Transcribe video lectures from YouTube URLs or upload audio recordings."
              actionText="Transcribe a Lecture"
              onAction={() => setTranscribeModalOpen(true)}
            />
          )}
        </div>
      </div>

      {/* Modal: New Transcription (URL vs File) */}
      <Modal
        isOpen={transcribeModalOpen}
        onClose={() => setTranscribeModalOpen(false)}
        title="Transcribe Lecture Recording"
      >
        <div className="space-y-4">
          {/* Modal Tab Switcher */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setModalTab('url')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition ${
                modalTab === 'url' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Transcribe from Video URL
            </button>
            <button
              type="button"
              onClick={() => setModalTab('file')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition ${
                modalTab === 'file' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Upload Audio / Video File
            </button>
          </div>

          {/* URL Form */}
          {modalTab === 'url' ? (
            <form onSubmit={handleTranscribeFromUrl} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  YouTube Video URL *
                </label>
                <div className="relative">
                  <LinkIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="url"
                    required
                    placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Supports YouTube standard watch URLs, shortlinks (youtu.be), shorts, and embed links. Timed captions and Groq AI notes are synthesized automatically.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Associate with Subject (Optional)
                </label>
                <select
                  value={urlSubjectId}
                  onChange={(e) => setUrlSubjectId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white"
                >
                  <option value="">-- General Academic --</option>
                  {subjects.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setTranscribeModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing || !videoUrl.trim()}
                  className="px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition disabled:opacity-50 flex items-center space-x-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{processing ? 'Processing & Transcribing...' : 'Transcribe & Generate Notes'}</span>
                </button>
              </div>
            </form>
          ) : (
            /* File Upload Form */
            <form onSubmit={handleUploadFile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Lecture Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Operating Systems Lecture 12 - Virtual Memory"
                  value={fileTitle}
                  onChange={(e) => setFileTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Select Audio or Video File (Max 25MB) *
                </label>
                <input
                  type="file"
                  required
                  accept="audio/*,video/*,.mp3,.wav,.m4a,.mp4,.webm"
                  onChange={(e) => setSelectedFile(e.target.files[0])}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Subject (Optional)
                </label>
                <select
                  value={fileSubjectId}
                  onChange={(e) => setFileSubjectId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white"
                >
                  <option value="">-- General Academic --</option>
                  {subjects.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setTranscribeModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing || !selectedFile}
                  className="px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition disabled:opacity-50 flex items-center space-x-1.5"
                >
                  <Mic className="w-4 h-4" />
                  <span>{processing ? 'Transcribing...' : 'Upload & Transcribe'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default Transcripts;
