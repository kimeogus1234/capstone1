// src/App.jsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// --- 페이지 컴포넌트 ---
import Layout from './components/Layout.jsx';
import MainPage from './pages/MainPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import NovelDetailPage from './pages/NovelDetailPage.jsx';
import ChapterCreatePage from './pages/ChapterCreatePage.jsx';
import ChapterEditPage from './pages/ChapterEditPage';
import ProfileEditPage from './pages/ProfileEditPage.jsx';
import AuthorPage from './pages/AuthorPage.jsx';
import AuthorVerificationPage from './pages/AuthorVerificationPage';
import AuthorVerificationSelectPage from './pages/AuthorVerificationSelectPage';
import NovelCreatePage from './pages/NovelCreatePage.jsx';
import NovelEditPage from './pages/NovelEditPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import FindIdPage from './pages/FindIdPage.jsx';
import FindPasswordPage from './pages/FindPasswordPage.jsx';
import ChapterPage from './pages/ChapterPage.jsx';
import SearchPage from './pages/SearchPage.jsx';
import RankingPage from './pages/RankingPage.jsx';
import AIGenerationPage from './pages/AIGenerationPage.jsx';
import FavoriteNovelsPage from './pages/FavoriteNovelsPage';
import BannerPageDetailPage from './pages/BannerPageDetailPage.jsx';
import BannerPageCreateEditPage from './components/admin/BannerPageCreateEditPage.jsx';
import BannerPageListPage from './components/admin/BannerPageListPage.jsx';

// --- 보호 경로 컴포넌트 ---
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AdminProtectedRoute from './components/AdminProtectedRoute.jsx';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Layout 포함 전체 틀 */}
          <Route path="/" element={<Layout />}>
            
            {/* --- 누구나 접근 가능한 경로 --- */}
            <Route index element={<MainPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="find-id" element={<FindIdPage />} />
            <Route path="find-password" element={<FindPasswordPage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="ranking" element={<RankingPage />} />
            <Route path="banner-page/:id" element={<BannerPageDetailPage />} />
            {/* --- 소설 관련 --- */}
            <Route path="novels/:novelId" element={<NovelDetailPage />} />
            <Route path="novels/:novelId/edit" element={<NovelEditPage />} />
            <Route path="novels/:novelId/create-chapter" element={<ChapterCreatePage />} />
            <Route path="novels/:novelId/chapter/:chapterId" element={<ChapterPage />} />

            {/* --- 로그인한 사용자만 접근 --- */}
            <Route element={<ProtectedRoute />}>
              <Route path="profile" element={<ProfileEditPage />} />
              <Route path="novels/create" element={<NovelCreatePage />} />
              <Route path="/novels/:novelId/chapter/:chapterId/edit" element={<ChapterEditPage />} />
              <Route path="author" element={<AuthorPage />} />
              <Route path="/verify/toss" element={<AuthorVerificationPage />} />
              <Route path="/verify" element={<AuthorVerificationSelectPage />} />
              <Route path="ai-generator" element={<AIGenerationPage />} />
              <Route path="/favorites" element={<FavoriteNovelsPage />} />
              
              {/* --- 관리자만 접근 --- */}
              <Route element={<AdminProtectedRoute />}>
                <Route path="admin" element={<AdminPage />} />
                <Route path="admin/banner-pages" element={<BannerPageListPage />} />   {/* ✅ 추가 */}
                <Route path="admin/banner-pages/create" element={<BannerPageCreateEditPage mode="create" />} />
                <Route path="admin/banner-pages/edit/:id" element={<BannerPageCreateEditPage mode="edit" />} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
