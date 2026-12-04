/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PeerTutorProvider } from './context/PeerTutorContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { TopicsPage } from './pages/TopicsPage';
import { TopicDetailPage } from './pages/TopicDetailPage';
import { BookingPaymentPage } from './pages/BookingPaymentPage';
import { MentorConfirmPage } from './pages/MentorConfirmPage';
import { PackagesPage } from './pages/PackagesPage';
import { StudyCornerPage } from './pages/StudyCornerPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <PeerTutorProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/topics" element={<TopicsPage />} />
              <Route path="/topics/:topicId" element={<TopicDetailPage />} />
              <Route path="/booking/:id" element={<BookingPaymentPage />} />
              <Route path="/mentor/confirm/:id" element={<MentorConfirmPage />} />
              <Route path="/packages" element={<PackagesPage />} />
              <Route path="/study-corner" element={<StudyCornerPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </PeerTutorProvider>
    </ErrorBoundary>
  );
}
