import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { FaCoins, FaSmile, FaStore, FaWallet } from 'react-icons/fa';
import './DesktopUserMenu.css';

export default function DesktopUserMenu({ isOpen, onClose }) {
  const { user, logout } = useContext(AuthContext);

  const handleLogout = () => {
    logout();
    onClose();
  };

  // if (!isOpen) return null; // 이 코드는 더 이상 필요 없으므로 삭제합니다.

  return (
    // 👇 이 부분이 핵심입니다. isOpen 값에 따라 'open' 클래스가 추가됩니다.
    <div className={`desktop-user-menu ${isOpen ? 'open' : ''}`}>
      <div className="popup-header">
        <button onClick={onClose} className="close-btn">X</button>
      </div>

      <div className="popup-content">
        {user ? (
          <div className="login-cta">
            <div className="cta-text">
              <span className="welcome-message">{user.nickname}님</span>
              <p>다양한 혜택을 누려보세요!</p>
            </div>
            <div className="cta-icon"><FaWallet /></div>
          </div>
        ) : (
          <div className="login-cta">
            <div className="cta-text">
              <h3>
                지금 <Link to="/login" onClick={onClose}>로그인</Link> 하고<br />
                다양한 혜택을 받아보세요.
              </h3>
            </div>
            <div className="cta-icon"><FaWallet /></div>
          </div>
        )}

        {user && (
          <div className="author-management">
            <Link to="/author" onClick={onClose} className="author-management-btn">작품 관리하기</Link>
          </div>
        )}

        <div className="quick-links">
          <Link to="/profile" onClick={onClose} className="quick-link-item"><FaSmile /><span>마이페이지</span></Link>
          <Link to="/profile" state={{ initialTab: 'subscription' }} onClick={onClose} className="quick-link-item"><FaCoins /><span>구독하기</span></Link>
          <Link to="/goods-shop" onClick={onClose} className="quick-link-item"><FaStore /><span>굿즈샵</span></Link>
        </div>
        
        <div className="menu-section">
          <h2>서비스</h2>
          <div className="menu-list">
            <Link to="/events" onClick={onClose} className="menu-list-item">이벤트</Link>
            <Link to="/gifts" onClick={onClose} className="menu-list-item">선물함</Link>
            <Link to="/coupons" onClick={onClose} className="menu-list-item">쿠폰 등록</Link>
            <Link to="/play" onClick={onClose} className="menu-list-item">놀이터</Link>
          </div>
        </div>
        
        <div className="menu-section">
          <h2>고객지원</h2>
          <div className="menu-list">
            <Link to="/notices" onClick={onClose} className="menu-list-item">공지사항</Link>
            <Link to="/qna" onClick={onClose} className="menu-list-item">1:1 문의하기</Link>
            <Link to="/payment-history" onClick={onClose} className="menu-list-item">결제 내역</Link>
            {user && (
              <>
                {(user.role === 'admin' || user.role === 'superadmin') && (
                  <Link to="/admin" onClick={onClose} className="menu-list-item">관리자</Link>
                )}
                <button onClick={handleLogout} className="menu-list-item logout-btn">로그아웃</button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}