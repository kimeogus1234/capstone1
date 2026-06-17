import React, { useState, useEffect, useContext } from 'react';
import { updateUserProfile } from '../api/user';
import { uploadImage } from '../api/upload'; // ✅ 외부 upload 모듈 사용
import AuthContext from '../context/AuthContext';

const nicknameRegex = /^[a-zA-Z0-9가-힣]{2,20}$/;

const ProfileForm = () => {
  const { user, setUser } = useContext(AuthContext);
  
  const [formData, setFormData] = useState({
    email: '',
    nickname: '',
    profileImage: '',
  });

  const [file, setFile] = useState(null);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        email: user.email || '',
        nickname: user.nickname || '',
        profileImage: user.profileImage || '/uploads/default.png',
      });
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => setFile(e.target.files[0]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ text: '', type: '' });

    if (!nicknameRegex.test(formData.nickname)) {
      setMessage({ text: '닉네임은 특수문자를 제외한 2~20자여야 합니다.', type: 'error' });
      return;
    }

    setLoading(true);
    try {
      let imageUrl = formData.profileImage;

      // ✅ 새 파일이 있을 경우에만 업로드 실행
      if (file) {
        const res = await uploadImage(file);
        imageUrl = res.url;
      }

      const updateData = {
        nickname: formData.nickname,
        profileImage: imageUrl,
      };

      const response = await updateUserProfile(updateData);

      const updatedUser = { ...user, ...updateData };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));

      setMessage({ text: response.message || '프로필이 성공적으로 수정되었습니다.', type: 'success' });
      setFile(null);
    } catch (err) {
      setMessage({ text: err.message || '프로필 수정에 실패했습니다.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-section">
      <form onSubmit={handleSubmit}>
        <h3>프로필 수정</h3>

        {message.text && <div className={`form-message ${message.type}`}>{message.text}</div>}

        <div className="input-group">
          <label htmlFor="email">이메일</label>
          <p id="email" className="static-text">{formData.email}</p>
        </div>

        <div className="input-group">
          <label htmlFor="nickname">닉네임</label>
          <input
            id="nickname"
            name="nickname"
            type="text"
            value={formData.nickname}
            onChange={handleChange}
            required
          />
        </div>

        <div className="input-group">
          <label htmlFor="profileImage">프로필 이미지</label>
          <input id="profileImage" type="file" onChange={handleFileChange} />
          <div className="image-preview">
            {file ? (
              <>
                <p>선택한 이미지:</p>
                <img
                  src={URL.createObjectURL(file)}
                  alt="선택 이미지"
                  style={{ width: 100, height: 100, borderRadius: 25, objectFit: 'cover' }}
                />
              </>
            ) : (
              formData.profileImage && (
                <>
                  <p>현재 이미지:</p>
                  <img
                    src={
                      formData.profileImage?.startsWith('http')
                        ? formData.profileImage
                        : `${import.meta.env.VITE_API_BASE_URL}${formData.profileImage}`
                    }
                    alt="프로필"
                    style={{ width: 100, height: 100, borderRadius: 25, objectFit: 'cover' }}
                  />
                </>
              )
            )}
          </div>
        </div>

        <button type="submit" className="submit-button" disabled={loading}>
          {loading ? '수정 중...' : '프로필 수정'}
        </button>
      </form>
    </div>
  );
};

export default ProfileForm;
