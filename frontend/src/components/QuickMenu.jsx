// src/components/QuickMenu.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import './QuickMenu.css';

function QuickMenu() {
  return (
    <nav className="quick-menu">
      <ul>
        <li><Link to="/ranking">공모전</Link></li>
        <li><Link to="/ranking">자유</Link></li>
        <li><Link to="/ranking">플러스</Link></li>
        <li><Link to="/ranking">랭킹</Link></li>
        <li><Link to="/ranking">만화</Link></li>
        <li><Link to="/favorites">내 서재</Link></li>
      </ul>
    </nav>
  );
}

export default QuickMenu;
