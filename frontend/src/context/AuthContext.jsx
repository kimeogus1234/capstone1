import React, { createContext, useState, useEffect } from 'react';

// ✅ AuthContext 생성
const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // 초기 로딩 상태

  // ✅ 초기 로컬스토리지에서 사용자 정보 로드
  useEffect(() => {
    loadUserFromStorage();
  }, []);

  // 🔄 로컬스토리지에서 사용자 정보 불러오는 함수
  const loadUserFromStorage = () => {
    try {
      const storedUser = localStorage.getItem('user');
      if (storedUser && storedUser !== 'undefined') {
        setUser(JSON.parse(storedUser));
      } else {
        setUser(null);
        localStorage.removeItem('user');
      }
    } catch (err) {
      console.error('localStorage user parse error:', err);
      setUser(null);
      localStorage.removeItem('user');
    } finally {
      setLoading(false);
    }
  };

  // ✅ 로그인 시 user 상태 + localStorage 업데이트
  const login = (userData) => {
    if (!userData) return;
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData); // 상태 업데이트 → 구독하는 컴포넌트에 즉시 반영
  };

  // ✅ 로그아웃 시 상태 초기화 + localStorage 제거
  const logout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        login,
        logout,
        loading,
        reloadUser: loadUserFromStorage, // 필요 시 강제 리로드 가능
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
