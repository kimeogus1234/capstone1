// src/components/Header.jsx
import React, { useContext, useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import useWindowSize from '../hooks/useWindowSize';
import MobileUserMenu from './MobileUserMenu';
import DesktopUserMenu from './DesktopUserMenu';
import { FaUserCircle, FaSearch, FaBell, FaShoppingBag } from 'react-icons/fa';
import './Header.css';

const DESKTOP_BREAKPOINT = 768;

export default function Header() {
  const { user } = useContext(AuthContext);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false); // 👈 모바일 검색창 상태
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const { width } = useWindowSize();
  const menuRef = useRef(null);
  const isDesktop = width >= DESKTOP_BREAKPOINT;

  // 검색 실행 함수
  const executeSearch = () => {
    if (searchTerm.trim() !== '') {
      navigate(`/search?q=${searchTerm.trim()}`);
      setSearchTerm('');
      setIsMobileSearchOpen(false); // 검색 후 모바일 검색창 닫기
    }
  };

  // 엔터 키로 검색
  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      executeSearch();
    }
  };

  const toggleUserMenu = () => {
    setIsMenuOpen(prev => !prev);
  };

  useEffect(() => {
    if (!isDesktop || !isMenuOpen) return;
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isDesktop, isMenuOpen]);

  const profileImageUrl = user?.profileImage
    ? (user.profileImage.startsWith('http')
        ? user.profileImage
        : `${import.meta.env.VITE_API_BASE_URL}${user.profileImage}`)
    : null;


  return (
    <>
      <header className="site-header">
        <div className="header-left">
          <Link to="/" className="logo-link">
            <img src="/images/logo.png" alt="NOVELHIGH" className="logo-icon" />
            <h1 className="logo-text">
              <span className="logo-part1">NOVEL</span>
              <span className="logo-part2"> HIGH</span>
            </h1>
          </Link>
        </div>
        
        <div className="header-right">
          {isDesktop && (
            <div className="desktop-search-bar">
              <input 
                type="text" 
                placeholder="제목, 작가를 입력하세요." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleSearchKeyDown}
              />
              <button onClick={executeSearch}><FaSearch /></button>
            </div>
          )}
          
          {/* 👇 모바일일 때만 돋보기 아이콘 표시 */}
          {!isDesktop && (
            <button className="icon-btn" onClick={() => setIsMobileSearchOpen(prev => !prev)}>
              <FaSearch />
            </button>
          )}
          
          <button className="icon-btn"><FaBell /></button>
          <button className="icon-btn"><FaShoppingBag /></button>
          
          <div className="user-info-container" ref={menuRef}>
            <button onClick={toggleUserMenu} className="user-icon-btn">
              {profileImageUrl ? (
                <img src={profileImageUrl} alt="프로필" className="header-profile-img" />
              ) : (
                <FaUserCircle />
              )}
            </button>
            {isDesktop && (
              <DesktopUserMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
            )}
          </div>
        </div>
      </header>

      {/* --- 👇 모바일 전용 검색창 (헤더 바깥에 렌더링) --- */}
      {!isDesktop && (
        <div className={`mobile-search-bar ${isMobileSearchOpen ? 'open' : ''}`}>
          <input
            type="text"
            placeholder="제목, 작가를 입력하세요."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleSearchKeyDown}
          />
          <button onClick={executeSearch}><FaSearch /></button>
        </div>
      )}
      
      {!isDesktop && (
        <MobileUserMenu 
          isOpen={isMenuOpen} 
          onClose={() => setIsMenuOpen(false)}
        />
      )}
    </>
  );
}