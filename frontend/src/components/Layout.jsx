import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import QuickMenu from './QuickMenu.jsx';

export default function Layout() {
  const location = useLocation();

  // "/chapter/" 경로가 포함되면 헤더/푸터 숨김
  const hideHeaderFooter = location.pathname.includes("/chapter/");
  const hideQuickMunu = location.pathname.includes("/admin") 
  || location.pathname.includes("/login") 
  || location.pathname.includes("/register")
  || location.pathname.includes("/find-id")
  || location.pathname.includes("/find-password")
  || location.pathname.includes("/verify")
  || location.pathname.includes("/author")
  || location.pathname.includes("/edit")
  || location.pathname.includes("/create")
  || location.pathname.includes("/chapter/");

  return (
    <>
      {!hideHeaderFooter && <Header />}
      {!hideQuickMunu && <QuickMenu />}
      <main>
        <Outlet />  
      </main>
      {!hideHeaderFooter && <Footer />}
    </>
  );
}
