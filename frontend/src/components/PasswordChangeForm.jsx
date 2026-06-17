import React, { useState, useContext } from 'react';
import { changePassword } from '../api/user';
import AuthContext from '../context/AuthContext'; // 사용자 상태를 가져오기 위해 import

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+]).{8,}$/;

const PasswordChangeForm = () => {
  // 1. Context에서 현재 로그인한 사용자 정보를 가져옵니다.
  const { user } = useContext(AuthContext);

  // 2. 폼 데이터를 하나의 객체로 관리합니다.
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // 3. alert 대신 사용할 메시지 상태를 만듭니다.
  const [message, setMessage] = useState({ text: '', type: '' });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
  e.preventDefault();
  setMessage({ text: '', type: '' });

  if (formData.newPassword !== formData.confirmPassword) {
    setMessage({ text: '새 비밀번호가 일치하지 않습니다.', type: 'error' });
    return;
  }
  if (!passwordRegex.test(formData.newPassword)) {
    setMessage({ text: '비밀번호는 영문 대소문자, 숫자, 특수문자를 포함한 8자 이상이어야 합니다.', type: 'error' });
    return;
  }

  setLoading(true);
  try {
    // ACTIVE가 아니면 currentPassword 제외
    const payload = { newPassword: formData.newPassword };
    if (user?.passwordStatus === 'ACTIVE') {
      payload.currentPassword = formData.currentPassword;
    }
    

    console.log('서버로 보내는 payload:', payload); // 확인용
    const response = await changePassword(payload);
    setMessage({ text: response.message, type: 'success' });
    setFormData({ currentPassword: '', newPassword: '', confirmPassword: '' });
  } catch (err) {
    setMessage({ text: err.message, type: 'error' });
  } finally {
    setLoading(false);
  }
};



  return (
    // 4. CSS 클래스를 적용하여 전체적인 레이아웃을 잡습니다.
    <div className="form-section">
      <form onSubmit={handleSubmit}>
        <h3>비밀번호 변경</h3>
        {message.text && <div className={`form-message ${message.type}`}>{message.text}</div>}
        
        {/* 5. 사용자의 passwordStatus가 'ACTIVE'일 때만 '현재 비밀번호' 입력창을 보여줍니다. */}
        {user?.passwordStatus === 'ACTIVE' && (
          <div className="input-group">
            <label htmlFor="currentPassword">현재 비밀번호</label>
            <input
              id="currentPassword"
              name="currentPassword"
              type="password"
              value={formData.currentPassword}
              onChange={handleChange}
              required
            />
          </div>
        )}

        <div className="input-group">
          <label htmlFor="newPassword">새 비밀번호</label>
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            value={formData.newPassword}
            onChange={handleChange}
            required
          />
        </div>

        <div className="input-group">
          <label htmlFor="confirmPassword">새 비밀번호 확인</label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            value={formData.confirmPassword}
            onChange={handleChange}
            required
          />
        </div>

        <button type="submit" className="submit-button" disabled={loading}>
          {loading ? '변경 중...' : '비밀번호 변경'}
        </button>
      </form>
    </div>
  );
};

export default PasswordChangeForm;