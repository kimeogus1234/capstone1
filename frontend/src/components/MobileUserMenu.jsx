import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { FaTimes, FaCoins, FaSmile, FaStore, FaWallet } from 'react-icons/fa';
import './MobileUserMenu.css';

// menuRef prop을 제거했습니다.
export default function MobileUserMenu({ isOpen, onClose }) {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLinkClick = (path) => {
    navigate(path);
    onClose();
  };

  const handleLogout = () => {
    logout();
    onClose();
  };

  return (
    <>
      {/* 👇 이 div에 onClick={onClose}를 다시 추가하여 바깥 클릭 시 닫기 기능을 구현합니다. */}
      <div className={`popup-overlay ${isOpen ? 'open' : ''}`} onClick={onClose}></div>
      
      {/* ref를 제거했습니다. */}
      <div className={`mobile-user-menu ${isOpen ? 'open' : ''}`}>
        <div className="popup-header">
          <button onClick={onClose} className="close-btn"><FaTimes /></button>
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
                  지금 <Link to="/login" onClick={() => handleLinkClick('/login')}>로그인</Link> 하고<br />
                  다양한 혜택을 받아보세요.
                </h3>
              </div>
              <div className="cta-icon"><FaWallet /></div>
            </div>
          )}

          {user && ((user.role === 'admin' || user.role === 'superadmin') && 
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
              <Link to="/events" onClick={() => handleLinkClick('/events')} className="menu-list-item">이벤트</Link>
              <Link to="/gifts" onClick={() => handleLinkClick('/gifts')} className="menu-list-item">선물함</Link>
              <Link to="/coupons" onClick={() => handleLinkClick('/coupons')} className="menu-list-item">쿠폰 등록</Link>
              <Link to="/play" onClick={() => handleLinkClick('/play')} className="menu-list-item">놀이터</Link>
            </div>
          </div>
          
          <div className="menu-section">
            <h2>고객지원</h2>
            <div className="menu-list">
              <Link to="/notices" onClick={() => handleLinkClick('/notices')} className="menu-list-item">공지사항</Link>
              <Link to="/qna" onClick={() => handleLinkClick('/qna')} className="menu-list-item">1:1 문의하기</Link>
              <Link to="/payment-history" onClick={() => handleLinkClick('/payment-history')} className="menu-list-item">결제 내역</Link>
              {user && (
                <>
                  {(user.role === 'admin' || user.role === 'superadmin') && (
                    <Link to="/admin" onClick={() => handleLinkClick('/admin')} className="menu-list-item">관리자</Link>
                  )}
                  <button onClick={handleLogout} className="menu-list-item logout-btn">로그아웃</button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}