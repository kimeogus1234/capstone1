const User = require('../models/User');
const Subscription = require('../models/Subscription');
const bcrypt = require('bcryptjs');

// 프로필 조회
// 프로필 조회
exports.getProfile = async (req, res) => {
  try {
    const { userId } = req.user; // 인증 미들웨어에서 세팅된 사용자 ID

    const user = await User.findOne({ where: { userId } });
    if (!user) return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });

    res.json({
      userId: user.userId,
      email: user.email,
      nickname: user.nickname,
      profileImage: user.profileImage,
      role: user.role,
      passwordStatus: user.passwordStatus,  

      // ✅ 구독 정보
      isSubscriber: user.isSubscribed,                // Boolean
      subscriptionEndDate: user.subscriptionEndDate, // 구독 만료일
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '서버 오류가 발생했습니다.' });
  }
};


// 프로필 수정 (닉네임 중복검사, 프로필 이미지 및 이메일 수정 가능)
exports.updateProfile = async (req, res) => {
  try {
    const { userId } = req.user;
    const { nickname, profileImage, email } = req.body;

    const nicknameRegex = /^[a-zA-Z0-9가-힣]{2,20}$/;
    if (!nicknameRegex.test(nickname)) {
      return res.status(400).json({ message: '닉네임은 특수문자를 제외한 2~20자여야 합니다.' });
    }

    const existing = await User.findOne({ where: { nickname } });
    if (existing && existing.userId !== userId) {
      return res.status(400).json({ message: '이미 사용중인 닉네임입니다.' });
    }

    // DB 업데이트
    await User.update(
      { nickname, profileImage, email },
      { where: { userId } }
    );

    // ✅ 최신 사용자 객체 가져오기
    const updatedUser = await User.findOne({ where: { userId } });

    res.json({ message: '프로필이 성공적으로 수정되었습니다.', user: updatedUser });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '서버 오류가 발생했습니다.' });
  }
};

// 비밀번호 변경 (기존 비밀번호 확인 후 새 비밀번호 암호화 저장)
exports.changePassword = async (req, res) => {
  try {
    const { userId } = req.user;
    const { currentPassword, newPassword } = req.body;

    const user = await User.findOne({ where: { userId } });
    if (!user) return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });

    // passwordStatus가 ACTIVE일 때만 currentPassword 확인
    if (user.passwordStatus === 'ACTIVE') {
      if (!currentPassword) {
        return res.status(400).json({ message: '현재 비밀번호를 입력해주세요.' });
      }

      const match = await bcrypt.compare(currentPassword, user.password);
      if (!match) return res.status(400).json({ message: '현재 비밀번호가 일치하지 않습니다.' });
    }

    // 새 비밀번호 유효성 검사
    const pwRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+]).{8,}$/;
    if (!pwRegex.test(newPassword)) {
      return res.status(400).json({ message: '새 비밀번호 형식이 올바르지 않습니다.' });
    }

    // 평문 비밀번호 할당 후 save() 호출 — 모델 훅에서 해싱 처리
    user.password = newPassword;

    // ✅ 비밀번호 변경 시 passwordStatus를 ACTIVE로 업데이트
    user.passwordStatus = 'ACTIVE';

    await user.save();

    res.json({ message: '비밀번호가 성공적으로 변경되었습니다.' });
  } catch (err) {
    console.error('비밀번호 변경 오류:', err);
    res.status(500).json({ message: '서버 오류가 발생했습니다.' });
  }
};

// 권한(role) 변경 API
exports.updateUserRole = async (req, res) => {
  try {
    const { userId } = req.user;  // authenticate 미들웨어에서 userId 세팅되어 있다고 가정
    const { role } = req.body;

    // 허용할 역할만 제한
    const allowedRoles = ['author', 'admin', 'superadmin'];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ message: '유효하지 않은 역할입니다.' });
    }

    // 사용자 조회
    const user = await User.findOne({ where: { userId } });
    if (!user) return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });

    // 역할 변경
    user.role = role;
    await user.save();

    res.json({ message: '권한이 성공적으로 변경되었습니다.', role: user.role });
  } catch (err) {
    console.error('권한 변경 오류:', err);
    res.status(500).json({ message: '서버 오류가 발생했습니다.' });
  }
};
