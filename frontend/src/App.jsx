import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import LoadingSpinner from './components/common/LoadingSpinner.jsx';

// Pages
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Subjects from './pages/Subjects.jsx';
import SubjectDetail from './pages/SubjectDetail.jsx';
import ChaptersTopics from './pages/ChaptersTopics.jsx';
import Timetable from './pages/Timetable.jsx';
import Tasks from './pages/Tasks.jsx';
import AIAssistant from './pages/AIAssistant.jsx';
import QuizGenerator from './pages/QuizGenerator.jsx';
import QuizAttempt from './pages/QuizAttempt.jsx';
import Summaries from './pages/Summaries.jsx';
import RevisionCentre from './pages/RevisionCentre.jsx';
import Transcripts from './pages/Transcripts.jsx';
import MindMaps from './pages/MindMaps.jsx';
import CalendarPage from './pages/CalendarPage.jsx';
import ProgressAnalytics from './pages/ProgressAnalytics.jsx';
import GoalsHabits from './pages/GoalsHabits.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import ProfileSettings from './pages/ProfileSettings.jsx';

// Protected Route Guard
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner text="Checking authentication status..." fullScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Public Route Guard (redirects to dashboard if already logged in)
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner text="Loading..." fullScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Auth Routes */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            }
          />

          {/* Protected Application Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="subjects" element={<Subjects />} />
            <Route path="subjects/:id" element={<SubjectDetail />} />
            <Route path="chapters-topics" element={<ChaptersTopics />} />
            <Route path="timetable" element={<Timetable />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="ai-assistant" element={<AIAssistant />} />
            <Route path="quizzes" element={<QuizGenerator />} />
            <Route path="quizzes/:id/attempt" element={<QuizAttempt />} />
            <Route path="summaries" element={<Summaries />} />
            <Route path="revision" element={<RevisionCentre />} />
            <Route path="transcripts" element={<Transcripts />} />
            <Route path="mindmaps" element={<MindMaps />} />
            <Route path="calendar" element={<CalendarPage />} />
            <Route path="progress" element={<ProgressAnalytics />} />
            <Route path="goals" element={<GoalsHabits />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<ProfileSettings />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
