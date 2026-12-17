import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Settings,
  Lock,
  Clock,
  Bell,
  Trash2,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
  Sparkles,
  Search,
  Plus,
  Check,
  Compass,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../api/client.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import Modal from '../components/common/Modal.jsx';
import Badge from '../components/common/Badge.jsx';

export const ProfileSettings = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  // Profile Form
  const [profileData, setProfileData] = useState({
    name: '',
    institution: '',
    course: '',
    semester: '',
    academicYear: '',
    bio: '',
  });

  // Preferences Form
  const [prefData, setPrefData] = useState({
    dailyTargetHours: 4,
    preferredStudyTimes: 'Flexible',
    breakDurationMinutes: 15,
    reminderEnabled: true,
  });

  // Password Form
  const [passData, setPassData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Areas of Interest State
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [interestCategories, setInterestCategories] = useState([]);
  const [activeCategoryTab, setActiveCategoryTab] = useState('all');
  const [interestSearchQuery, setInterestSearchQuery] = useState('');
  const [customInterest, setCustomInterest] = useState('');
  const [savingInterests, setSavingInterests] = useState(false);
  const [interestMsg, setInterestMsg] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPref, setSavingPref] = useState(false);
  const [savingPass, setSavingPass] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Delete Account Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchInterests = async () => {
      try {
        const res = await api.get('/profile/interests');
        if (res.data?.categories) {
          setInterestCategories(res.data.categories);
        }
        if (res.data?.interests) {
          setSelectedInterests(res.data.interests);
        }
      } catch (err) {
        console.warn('Failed to load interests library:', err);
      }
    };
    fetchInterests();
  }, []);

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        institution: user.institution || '',
        course: user.course || '',
        semester: user.semester || '',
        academicYear: user.academicYear || '',
        bio: user.bio || '',
      });

      if (user.interests && user.interests.length > 0) {
        setSelectedInterests(user.interests);
      }

      if (user.preferences) {
        setPrefData({
          dailyTargetHours: user.preferences.dailyTargetHours || 4,
          preferredStudyTimes: user.preferences.preferredStudyTimes || 'Flexible',
          breakDurationMinutes: user.preferences.breakDurationMinutes || 15,
          reminderEnabled: user.preferences.reminderEnabled !== false,
        });
      }
    }
  }, [user]);

  const toggleInterest = (interest) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  };

  const handleAddCustomInterest = (e) => {
    e.preventDefault();
    const trimmed = customInterest.trim();
    if (!trimmed) return;
    if (!selectedInterests.includes(trimmed)) {
      setSelectedInterests((prev) => [...prev, trimmed]);
    }
    setCustomInterest('');
  };

  const handleSaveInterests = async () => {
    setSavingInterests(true);
    setInterestMsg('');
    try {
      const res = await api.put('/profile/interests', { interests: selectedInterests });
      if (user) {
        updateUser({ ...user, interests: res.data?.interests || selectedInterests });
      }
      setInterestMsg('Areas of interest saved! Recommendations will now tailor to your selections.');
      setTimeout(() => setInterestMsg(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to save interests.');
    } finally {
      setSavingInterests(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setMessage('');
    setError('');

    try {
      const res = await api.put('/profile', profileData);
      updateUser(res.user);
      setMessage('Profile details updated successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePreferences = async (e) => {
    e.preventDefault();
    setSavingPref(true);
    setMessage('');
    setError('');

    try {
      const res = await api.put('/profile', { preferences: prefData });
      updateUser(res.user);
      setMessage('Study preferences saved! Future timetable generations will use these settings.');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to update preferences.');
    } finally {
      setSavingPref(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passData.newPassword !== passData.confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setSavingPass(true);
    setMessage('');
    setError('');

    try {
      await api.put('/auth/change-password', {
        currentPassword: passData.currentPassword,
        newPassword: passData.newPassword,
      });
      setMessage('Password changed successfully.');
      setPassData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err.message || 'Password update failed.');
    } finally {
      setSavingPass(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await api.delete('/profile');
      alert('Your account and all academic data have been permanently deleted.');
      await logout();
      navigate('/login');
    } catch (err) {
      alert(`Deletion error: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Student Profile & Settings</h1>
        <p className="text-sm text-slate-500">
          Manage your personal details, timetable preferences, password, and account settings.
        </p>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center">
          <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-600" />
          {message}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center">
          <AlertCircle className="w-4 h-4 mr-2 text-rose-600" />
          {error}
        </div>
      )}

      {/* Section 1: Academic Profile Information */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
        <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center">
          <GraduationCap className="w-5 h-5 mr-2 text-indigo-600" />
          Academic Information
        </h2>

        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={profileData.name}
                onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Email Address (Read-only)
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-slate-50 text-slate-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Institution / College
              </label>
              <input
                type="text"
                value={profileData.institution}
                onChange={(e) => setProfileData({ ...profileData, institution: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Course / Branch
              </label>
              <input
                type="text"
                value={profileData.course}
                onChange={(e) => setProfileData({ ...profileData, course: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Academic Year
              </label>
              <input
                type="text"
                value={profileData.academicYear}
                onChange={(e) => setProfileData({ ...profileData, academicYear: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Current Semester
              </label>
              <input
                type="text"
                value={profileData.semester}
                onChange={(e) => setProfileData({ ...profileData, semester: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition disabled:opacity-50"
            >
              {savingProfile ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Section 2: Areas of Academic Interest (Engineering Domains) */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center">
              <Compass className="w-5 h-5 mr-2 text-indigo-600" />
              Areas of Academic Interest & Specializations
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select your focus disciplines to receive personalized study recommendations and curated topic tracks.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant="indigo" size="md">
              {selectedInterests.length} Selected
            </Badge>
          </div>
        </div>

        {interestMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center">
            <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-600 shrink-0" />
            {interestMsg}
          </div>
        )}

        {/* Search & Category Filter Toolbar */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search engineering domains (e.g. Machine Learning, VLSI, Robotics, Fluid Mechanics)..."
              value={interestSearchQuery}
              onChange={(e) => setInterestSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs scrollbar-none">
            <button
              type="button"
              onClick={() => setActiveCategoryTab('all')}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition ${
                activeCategoryTab === 'all'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              All Domains
            </button>
            {interestCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategoryTab(cat.id)}
                className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition ${
                  activeCategoryTab === cat.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Interest Chips Grid */}
        <div className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/70">
          <div className="flex flex-wrap gap-2 max-h-64 overflow-y-auto pr-1">
            {interestCategories
              .flatMap((cat) =>
                cat.interests.map((interest) => ({
                  interest,
                  categoryId: cat.id,
                  categoryName: cat.name,
                }))
              )
              .filter((item) => {
                const matchesTab = activeCategoryTab === 'all' || item.categoryId === activeCategoryTab;
                const matchesSearch =
                  !interestSearchQuery ||
                  item.interest.toLowerCase().includes(interestSearchQuery.toLowerCase());
                return matchesTab && matchesSearch;
              })
              .map(({ interest }) => {
                const isSelected = selectedInterests.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => toggleInterest(interest)}
                    className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span>{interest}</span>
                  </button>
                );
              })}
          </div>

          {/* Custom Interests Display */}
          {selectedInterests.filter(
            (si) =>
              !interestCategories.some((c) =>
                c.interests.some((ci) => ci.toLowerCase() === si.toLowerCase())
              )
          ).length > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-200/80">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block mb-2">
                Custom Added Interests
              </span>
              <div className="flex flex-wrap gap-2">
                {selectedInterests
                  .filter(
                    (si) =>
                      !interestCategories.some((c) =>
                        c.interests.some((ci) => ci.toLowerCase() === si.toLowerCase())
                      )
                  )
                  .map((custom) => (
                    <span
                      key={custom}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-indigo-50 border border-indigo-200 text-indigo-700"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                      <span>{custom}</span>
                      <button
                        type="button"
                        onClick={() => toggleInterest(custom)}
                        className="p-0.5 text-indigo-400 hover:text-indigo-700"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Add Custom Interest Input & Save Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <form onSubmit={handleAddCustomInterest} className="flex items-center space-x-2 max-w-md w-full">
            <input
              type="text"
              placeholder="Add other engineering topic..."
              value={customInterest}
              onChange={(e) => setCustomInterest(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <button
              type="submit"
              disabled={!customInterest.trim()}
              className="px-3.5 py-2 rounded-xl bg-slate-800 text-white hover:bg-slate-900 disabled:opacity-40 text-xs font-medium flex items-center space-x-1 transition shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </form>

          <button
            type="button"
            onClick={handleSaveInterests}
            disabled={savingInterests}
            className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition disabled:opacity-50 shrink-0 self-end sm:self-auto"
          >
            {savingInterests ? 'Saving Interests...' : 'Save Areas of Interest'}
          </button>
        </div>
      </div>

      {/* Section 3: Study Habits & Timetable Preferences */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
        <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center">
          <Clock className="w-5 h-5 mr-2 text-indigo-600" />
          Study Habits & Scheduling Preferences
        </h2>

        <form onSubmit={handleUpdatePreferences} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Daily Target Hours
              </label>
              <input
                type="number"
                min={1}
                max={16}
                value={prefData.dailyTargetHours}
                onChange={(e) => setPrefData({ ...prefData, dailyTargetHours: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">Hours/day for timetable</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Preferred Study Time
              </label>
              <select
                value={prefData.preferredStudyTimes}
                onChange={(e) => setPrefData({ ...prefData, preferredStudyTimes: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="Morning">Morning (7 AM - 12 PM)</option>
                <option value="Afternoon">Afternoon (2 PM - 6 PM)</option>
                <option value="Evening">Evening (5 PM - 9 PM)</option>
                <option value="Night">Night (8 PM - 11 PM)</option>
                <option value="Flexible">Flexible / Distributed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Break Duration
              </label>
              <input
                type="number"
                min={5}
                max={60}
                value={prefData.breakDurationMinutes}
                onChange={(e) => setPrefData({ ...prefData, breakDurationMinutes: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">Minutes between sessions</span>
            </div>
          </div>

          <div className="flex items-center space-x-2 pt-2">
            <input
              type="checkbox"
              id="remindersPref"
              checked={prefData.reminderEnabled}
              onChange={(e) => setPrefData({ ...prefData, reminderEnabled: e.target.checked })}
              className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
            />
            <label htmlFor="remindersPref" className="text-xs text-slate-700 font-medium">
              Enable automated in-app notifications for upcoming sessions and task deadlines
            </label>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingPref}
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition disabled:opacity-50"
            >
              {savingPref ? 'Saving...' : 'Update Preferences'}
            </button>
          </div>
        </form>
      </div>

      {/* Section 3: Change Password */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
        <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center">
          <Lock className="w-5 h-5 mr-2 text-indigo-600" />
          Security & Password
        </h2>

        <form onSubmit={handleChangePassword} className="space-y-4 max-w-lg">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={passData.currentPassword}
              onChange={(e) => setPassData({ ...passData, currentPassword: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                New Password (min 6 chars)
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={passData.newPassword}
                onChange={(e) => setPassData({ ...passData, newPassword: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={passData.confirmPassword}
                onChange={(e) => setPassData({ ...passData, confirmPassword: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingPass}
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition disabled:opacity-50"
            >
              {savingPass ? 'Updating...' : 'Change Password'}
            </button>
          </div>
        </form>
      </div>

      {/* Section 4: Danger Zone (Account Deletion with Full Cascade) */}
      <div className="bg-rose-50/50 p-6 sm:p-8 rounded-3xl border border-rose-100 space-y-4">
        <h2 className="text-base font-bold text-rose-900 tracking-tight flex items-center">
          <Trash2 className="w-5 h-5 mr-2 text-rose-600" />
          Danger Zone
        </h2>
        <p className="text-xs text-rose-700 leading-relaxed max-w-xl">
          Permanently delete your account. This will irreversibly remove all your subjects, chapters, topics,
          timetable sessions, recorded study hours, quiz attempts, summaries, uploaded files, and revision notes.
        </p>

        <button
          onClick={() => setDeleteModalOpen(true)}
          className="inline-flex items-center px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-sm transition"
        >
          Delete Account Permanently
        </button>
      </div>

      {/* Modal: Confirm Account Deletion */}
      <Modal isOpen={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Confirm Permanent Deletion">
        <div className="space-y-4">
          <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200 text-rose-800 text-xs leading-relaxed">
            <span className="font-bold block mb-1">Warning: This action cannot be undone!</span>
            All academic progress records, quiz scores, mind maps, and uploaded materials will be permanently erased.
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              onClick={() => setDeleteModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-500 hover:bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              onClick={handleDeleteAccount}
              disabled={deleting}
              className="px-5 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-sm transition disabled:opacity-50"
            >
              {deleting ? 'Deleting...' : 'Yes, Delete My Account'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ProfileSettings;
