// src/components/AdminProtectedRoute.jsx
import React, { useContext } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import AuthContext from '../context/AuthContext';

const AdminProtectedRoute = () => {
  const { user } = useContext(AuthContext);

  // 사용자가 없거나, 역할이 'admin' 또는 'superadmin'이 아니면 메인 페이지로 이동
  if (!user || (user.role !== 'admin' && user.role !== 'superadmin')) {
    // 접근 권한이 없다는 페이지를 따로 만들어도 좋습니다.
    return <Navigate to="/" replace />;
  }

  // 관리자라면 자식 경로(Outlet)를 보여줌
  return <Outlet />;
};

export default AdminProtectedRoute;