import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, BookOpen, Clock, Target, MoreVertical, Trash2, Edit2, ArrowRight, Sparkles, Loader2, CheckCircle2 } from 'lucide-react';
import api from '../api/client.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import Modal from '../components/common/Modal.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export const Subjects = () => {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    priority: 'Medium',
    color: '#4F46E5',
    targetStudyHours: 35,
    semester: 'Semester 1',
    autoGenerateFullPlan: true,
  });

  const loadSubjects = async () => {
    try {
      setLoading(true);
      const res = await api.get('/subjects');
      setSubjects(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubjects();
  }, []);

  const openCreateModal = () => {
    setEditingSubject(null);
    setFormData({
      name: '',
      code: '',
      description: '',
      priority: 'Medium',
      color: '#4F46E5',
      targetStudyHours: 35,
      semester: 'Semester 1',
      autoGenerateFullPlan: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (sub) => {
    setEditingSubject(sub);
    setFormData({
      name: sub.name,
      code: sub.code || '',
      description: sub.description || '',
      priority: sub.priority || 'Medium',
      color: sub.color || '#4F46E5',
      targetStudyHours: sub.targetStudyHours || 35,
      semester: sub.semester || 'Semester 1',
      autoGenerateFullPlan: false,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      if (editingSubject) {
        await api.put(`/subjects/${editingSubject._id}`, formData);
      } else {
        await api.post('/subjects', formData);
      }
      setModalOpen(false);
      loadSubjects();
    } catch (err) {
      alert(err.message || 'Error saving subject.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (confirm(`Are you sure you want to delete subject "${name}"? This will delete all its chapters and topics.`)) {
      try {
        await api.delete(`/subjects/${id}`);
        loadSubjects();
      } catch (err) {
        alert(err.message || 'Error deleting subject.');
      }
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading your subjects..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Academic Subjects</h1>
          <p className="text-sm text-slate-500">
            Manage your courses, syllabus completion, and target study allocations.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Subject
        </button>
      </div>

      {/* Subjects Grid */}
      {subjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {subjects.map((sub) => (
            <div
              key={sub._id}
              className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm card-hover flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div
                      className="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-bold text-sm shadow-sm"
                      style={{ backgroundColor: sub.color || '#4F46E5' }}
                    >
                      {sub.code ? sub.code.slice(0, 3) : sub.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900 leading-tight">{sub.name}</h3>
                      <span className="text-xs text-slate-400">{sub.code || sub.semester}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => openEditModal(sub)}
                      className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition"
                      title="Edit Subject"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(sub._id, sub.name)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                      title="Delete Subject"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {sub.description && (
                  <p className="text-xs text-slate-500 mb-4 line-clamp-2">{sub.description}</p>
                )}

                {/* Progress bar */}
                <div className="space-y-1.5 mb-5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-600">Syllabus Progress</span>
                    <span className="text-indigo-600 font-bold">{sub.progressPercentage || 0}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${sub.progressPercentage || 0}%`,
                        backgroundColor: sub.color || '#4F46E5',
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>{sub.completedTopics || 0} / {sub.totalTopics || 0} topics completed</span>
                    <span>{sub.chaptersCount || 0} chapters</span>
                  </div>
                </div>

                {/* Study Hours metrics */}
                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs mb-5">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Logged Time</span>
                    <span className="font-bold text-slate-800">{sub.actualStudyHours || 0} hrs</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Target</span>
                    <span className="font-bold text-slate-800">{sub.targetStudyHours || 30} hrs</span>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <Link
                to={`/subjects/${sub._id}`}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-center bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 transition flex items-center justify-center"
              >
                View Syllabus & Topics <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={BookOpen}
          title="No subjects registered yet"
          description="Create your subjects (e.g. Data Structures, Cloud Computing, Operating Systems) to get started."
          actionText="Add First Subject"
          onAction={openCreateModal}
        />
      )}

      {/* Modal for Creating/Editing Subject */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSubject ? 'Edit Subject' : 'Add New Subject'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Subject Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Computer Networks"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Subject Code
              </label>
              <input
                type="text"
                placeholder="e.g. CS3201"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Priority
              </label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Target Study Hours
              </label>
              <input
                type="number"
                min={1}
                value={formData.targetStudyHours}
                onChange={(e) => setFormData({ ...formData, targetStudyHours: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Color Tag
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="h-10 w-14 rounded-xl border border-slate-200 cursor-pointer p-0.5 bg-white"
                />
                <span className="text-xs font-mono text-slate-500">{formData.color}</span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Description (Optional)
            </label>
            <textarea
              rows={3}
              placeholder="Syllabus overview or key course focus"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </div>

          {!editingSubject && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50/80 via-purple-50/60 to-slate-50 border border-indigo-100 flex items-start space-x-3">
              <input
                type="checkbox"
                id="autoGenPlan"
                checked={formData.autoGenerateFullPlan}
                onChange={(e) => setFormData({ ...formData, autoGenerateFullPlan: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
              />
              <label htmlFor="autoGenPlan" className="text-xs text-slate-700 cursor-pointer select-none">
                <span className="font-bold text-indigo-950 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600 inline" />
                  Auto-generate complete curriculum, topic resources, quizzes & study timetable
                </span>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Automatically synthesizes chapters, structured topics with subtopics, curates verified video & article resources, pre-generates chapter quizzes, and allocates your study schedule in the Timetable.
                </p>
              </label>
            </div>
          )}

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition flex items-center space-x-2 disabled:opacity-75"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Building Curriculum & Schedule...</span>
                </>
              ) : editingSubject ? (
                'Save Changes'
              ) : (
                'Create Subject'
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Subjects;
