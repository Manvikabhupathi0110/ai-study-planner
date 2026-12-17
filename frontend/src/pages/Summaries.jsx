import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Upload,
  Sparkles,
  BookOpen,
  Copy,
  Download,
  Check,
  RotateCcw,
  GitFork,
  Trash2,
  FileCheck,
  Search,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import api from '../api/client.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import Modal from '../components/common/Modal.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export const Summaries = () => {
  const navigate = useNavigate();
  const [materials, setMaterials] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals & upload state
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [activeSummary, setActiveSummary] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Forms
  const [uploadSubjectId, setUploadSubjectId] = useState('');
  const [summaryTargetMaterialId, setSummaryTargetMaterialId] = useState('');
  const [summaryType, setSummaryType] = useState('Quick');

  const loadData = async () => {
    try {
      setLoading(true);
      const [matRes, sumRes, subRes] = await Promise.all([
        api.get('/materials'),
        api.get('/materials/summaries'),
        api.get('/subjects'),
      ]);
      setMaterials(matRes.data || []);
      setSummaries(sumRes.data || []);
      setSubjects(subRes.data || []);
      if (sumRes.data?.length > 0 && !activeSummary) {
        setActiveSummary(sumRes.data[0]);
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

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;

    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', selectedFile);
      if (uploadSubjectId) form.append('subjectId', uploadSubjectId);

      await api.post('/materials/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setUploadModalOpen(false);
      setSelectedFile(null);
      loadData();
    } catch (err) {
      alert(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleGenerateSummary = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await api.post('/materials/summarize', {
        materialId: summaryTargetMaterialId,
        summaryType,
      });

      setSummaryModalOpen(false);
      loadData();
      setActiveSummary(res.data);
    } catch (err) {
      alert(`Summarization failed: ${err.message}`);
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDownload = (summary) => {
    const blob = new Blob([summary.content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${summary.title.replace(/[^a-zA-Z0-9]/g, '_')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConvertToNotes = async (summary) => {
    try {
      await api.post('/revision-notes', {
        title: summary.title,
        content: summary.content,
        subjectId: summary.subjectId?._id || summary.subjectId,
        sourceType: 'Summary',
      });
      alert('Summary converted and saved to your Revision Centre!');
      navigate('/revision');
    } catch (err) {
      alert(`Conversion error: ${err.message}`);
    }
  };

  const handleConvertToMindMap = async (summary) => {
    try {
      await api.post('/mindmaps/generate', {
        title: summary.title,
        topicContext: summary.content,
        subjectId: summary.subjectId?._id || summary.subjectId,
        sourceType: 'Summary',
      });
      alert('Mind map generated from summary!');
      navigate('/mindmaps');
    } catch (err) {
      alert(`Mind map generation error: ${err.message}`);
    }
  };

  const filteredSummaries = summaries.filter((s) =>
    s.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading && summaries.length === 0 && materials.length === 0) {
    return <LoadingSpinner text="Loading study materials & notes..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">AI Notes Summarization</h1>
          <p className="text-sm text-slate-500">
            Extract, chunk, and synthesize high-yield summaries, key terms, and formulas from PDFs.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setUploadModalOpen(true)}
            className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm transition"
          >
            <Upload className="w-4 h-4 mr-1.5 text-indigo-600" />
            Upload PDF
          </button>

          <button
            onClick={() => {
              if (materials.length === 0) {
                alert('Please upload a PDF document first.');
                setUploadModalOpen(true);
                return;
              }
              setSummaryTargetMaterialId(materials[0]._id);
              setSummaryModalOpen(true);
            }}
            className="inline-flex items-center px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Generate Summary
          </button>
        </div>
      </div>

      {/* Main Split Layout: Summaries List & Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[500px]">
        {/* Left Column: Summary Selector & Uploaded Docs */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search saved summaries..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="space-y-2 max-h-[450px] overflow-y-auto">
              {filteredSummaries.map((s) => (
                <div
                  key={s._id}
                  onClick={() => setActiveSummary(s)}
                  className={`p-3.5 rounded-2xl border text-left cursor-pointer transition ${
                    activeSummary?._id === s._id
                      ? 'bg-indigo-50/80 border-indigo-200 text-indigo-900 shadow-sm'
                      : 'bg-white border-slate-100 hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                      {s.summaryType}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(s.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold truncate">{s.title}</h4>
                  <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                    {s.keyPoints?.length || 0} key takeaways
                  </p>
                </div>
              ))}

              {filteredSummaries.length === 0 && (
                <p className="text-xs text-slate-400 italic text-center py-6">
                  No summaries saved yet.
                </p>
              )}
            </div>
          </div>

          {/* Uploaded Documents List */}
          <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center">
              <FileCheck className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
              Uploaded Source Materials ({materials.length})
            </h3>
            <div className="space-y-2 max-h-40 overflow-y-auto text-xs">
              {materials.map((m) => (
                <div key={m._id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <div className="truncate mr-2">
                    <p className="font-semibold text-slate-800 truncate">{m.originalName}</p>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {(m.fileSize / 1024 / 1024).toFixed(2)} MB • {m.processingStatus}
                    </span>
                  </div>
                  <Badge variant={m.processingStatus === 'Processed' ? 'success' : 'warning'} size="sm">
                    {m.processingStatus}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Active Summary Viewer */}
        <div className="lg:col-span-8">
          {activeSummary ? (
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
              {/* Summary Header & Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-slate-100 gap-3">
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <Badge variant="primary" size="sm">
                      {activeSummary.summaryType} Mode
                    </Badge>
                    {activeSummary.subjectId && (
                      <span className="text-xs text-slate-400 font-medium">
                        {activeSummary.subjectId.name}
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 tracking-tight">{activeSummary.title}</h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handleCopy(activeSummary.content, activeSummary._id)}
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition"
                    title="Copy Markdown"
                  >
                    {copiedId === activeSummary._id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => handleDownload(activeSummary)}
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition"
                    title="Download Markdown"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleConvertToNotes(activeSummary)}
                    className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1" />
                    Revision Note
                  </button>
                  <button
                    onClick={() => handleConvertToMindMap(activeSummary)}
                    className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 transition"
                  >
                    <GitFork className="w-3.5 h-3.5 mr-1" />
                    Mind Map
                  </button>
                </div>
              </div>

              {/* Key Bullet Points */}
              {activeSummary.keyPoints && activeSummary.keyPoints.length > 0 && (
                <div className="bg-indigo-50/50 p-5 rounded-2xl border border-indigo-100/80 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                    Key Highlights & Takeaways
                  </h3>
                  <ul className="list-disc list-inside space-y-1 text-xs sm:text-sm text-slate-700">
                    {activeSummary.keyPoints.map((pt, idx) => (
                      <li key={idx} className="leading-relaxed">{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Key Terms */}
              {activeSummary.keyTerms && activeSummary.keyTerms.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Technical Terminology & Definitions
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeSummary.keyTerms.map((t, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                        <span className="font-bold text-slate-900 block">{t.term}</span>
                        <span className="text-slate-600 mt-0.5 block leading-relaxed">{t.definition}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Markdown Content */}
              <div className="prose prose-sm sm:prose-base max-w-none text-slate-800 pt-3">
                <ReactMarkdown>{activeSummary.content}</ReactMarkdown>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={FileText}
              title="No summary selected"
              description="Upload a course PDF or select an existing summary from the list."
              actionText="Upload Document"
              onAction={() => setUploadModalOpen(true)}
            />
          )}
        </div>
      </div>

      {/* Modal: Upload PDF */}
      <Modal isOpen={uploadModalOpen} onClose={() => setUploadModalOpen(false)} title="Upload Course Material (PDF)">
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Select PDF File *
            </label>
            <input
              type="file"
              required
              accept=".pdf,.txt"
              onChange={(e) => setSelectedFile(e.target.files[0])}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
            />
            <p className="text-[11px] text-slate-400 mt-1">Supports PDF & plain text files up to 15MB.</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Subject (Optional)
            </label>
            <select
              value={uploadSubjectId}
              onChange={(e) => setUploadSubjectId(e.target.value)}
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

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setUploadModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md transition disabled:opacity-50"
            >
              {uploading ? 'Extracting Text...' : 'Upload & Extract'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Generate Summary */}
      <Modal isOpen={summaryModalOpen} onClose={() => setSummaryModalOpen(false)} title="Generate AI Summary">
        <form onSubmit={handleGenerateSummary} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Select Document *
            </label>
            <select
              required
              value={summaryTargetMaterialId}
              onChange={(e) => setSummaryTargetMaterialId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {materials.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.originalName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Summary Mode
            </label>
            <select
              value={summaryType}
              onChange={(e) => setSummaryType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="Quick">Quick Summary (High-level concepts)</option>
              <option value="Detailed">Detailed Notes (Complete coverage)</option>
              <option value="Exam-Oriented">Exam-Oriented (Formulas & high-yield topics)</option>
              <option value="Key-Terms">Key Terms & Definitions Only</option>
            </select>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setSummaryModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={generating}
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md transition disabled:opacity-50 flex items-center"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              {generating ? 'Summarizing...' : 'Generate Summary'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Summaries;
