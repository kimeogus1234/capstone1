import React, { useContext } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import AuthContext from '../context/AuthContext';

const ProtectedRoute = () => {
  const { user, loading } = useContext(AuthContext);

  if (loading) return <p>로딩중...</p>; // 🔹 로딩 중이면 기다림
  if (!user) return <Navigate to="/login" replace />; // 로그인 안 됐으면 로그인 페이지로

  return <Outlet />; // 로그인 됐으면 하위 라우트 렌더링
};

export default ProtectedRoute;
