const User = require('../models/User');
const EmailVerification = require('../models/EmailVerification');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const transporter = require('../config/gmail');
const { sendVerificationEmail, generateVerificationCode } = require('../utils/emailUtil');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';

// 회원가입 요청
exports.register = async (req, res) => {
  try {
    const { email, password, nickname, verificationCode, userId } = req.body;

    // 필수값 체크
    if (!email || !password || !nickname || !verificationCode || !userId) {
      return res.status(400).json({ message: '필수 입력값이 누락되었습니다.' });
    }

    // 이메일 인증 코드 확인
    const verificationResult = await EmailVerification.verifyCode(email, verificationCode);
    if (!verificationResult.isValid) {
      return res.status(400).json({ message: '인증번호가 올바르지 않거나 만료되었습니다.' });
    }

    // 중복 체크
    const existUserId = await User.findOne({ where: { userId } });
    if (existUserId) return res.status(400).json({ message: '이미 존재하는 아이디입니다.' });

    const existEmail = await User.findOne({ where: { email } });
    if (existEmail) return res.status(400).json({ message: '이미 존재하는 이메일입니다.' });

    const existNickname = await User.findOne({ where: { nickname } });
    if (existNickname) return res.status(400).json({ message: '이미 존재하는 닉네임입니다.' });

    // 비밀번호 유효성 검사
    const pwRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+]).{8,}$/;
    if (!pwRegex.test(password)) {
      return res.status(400).json({ message: '비밀번호 형식이 올바르지 않습니다.' });
    }

    // ✅ 기본 프로필 이미지 설정
    const defaultProfileImage = '/uploads/images/default.png';

    // 신규 사용자 생성
    const newUser = await User.create({
      userId,
      email,
      password,
      nickname,
      emailVerified: true,
      profileImage: defaultProfileImage, // ✅ 추가된 부분
    });

    // 인증코드 삭제
    await EmailVerification.deleteByEmail(email);

    res.status(201).json({
      message: '회원가입이 완료되었습니다.',
      user: {
        userId: newUser.userId,
        nickname: newUser.nickname,
        email: newUser.email,
        profileImage: newUser.profileImage,
        passwordStatus: newUser.passwordStatus || 'ACTIVE', // ✅ 추가
      },
    });
  } catch (err) {
    console.error('회원가입 오류:', err);
    res.status(500).json({ message: '서버 오류가 발생했습니다.' });
  }
};


// 이메일 인증번호 요청
exports.sendVerificationCode = async (req, res) => {
  try {
    const { email } = req.body;

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: '이미 가입된 이메일입니다.' });
    }

    const code = generateVerificationCode();
    const expiresAt = new Date(Date.now() + 3 * 60 * 1000);

    await EmailVerification.deleteByEmail(email);
    await EmailVerification.create({ email, verificationCode: code, expiresAt });

    // ✅ 유틸 함수 사용
    await sendVerificationEmail(email, code);

    res.json({ message: '인증번호가 발송되었습니다.' });
  } catch (err) {
    console.error('인증번호 발송 중 오류:', err);
    res.status(500).json({ message: '인증번호 발송 중 오류가 발생했습니다.' });
  }
};

// 로그인 처리
exports.login = async (req, res) => {
  try {
    const { userId, password } = req.body;
    const user = await User.findOne({ where: { userId } });
    if (!user) return res.status(400).json({ message: '존재하지 않는 아이디입니다.' });

    const validPw = await bcrypt.compare(password, user.password);
    if (!validPw) return res.status(400).json({ message: '비밀번호가 일치하지 않습니다.' });

    if (user.suspended_until && new Date(user.suspended_until) > new Date()) {
      return res.status(403).json({
        message: `회원님은 ${new Date(user.suspended_until).toLocaleString()} 까지 정지 상태입니다.`
      });
    }

    if (!user.emailVerified) return res.status(403).json({ message: '이메일 인증이 필요합니다.' });

    const token = jwt.sign(
      { id: user.id, userId: user.userId, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    // login 함수 수정본 (중요한 부분만)
    res.json({
      message: '로그인 성공',
      token,
      user: {
        id: user.id,
        userId: user.userId,
        email: user.email,
        nickname: user.nickname,
        role: user.role,
        profileImage: user.profileImage || null,
        passwordStatus: user.passwordStatus || 'ACTIVE',
        
        // 이 두 줄 추가하면 끝!
        isSubscribed: user.isSubscribed,                    // 핵심!!
        subscriptionEndDate: user.subscriptionEndDate,      // 있으면 더 좋음
      }
    });

  } catch (err) {
    console.error('로그인 오류:', err);
    res.status(500).json({ message: '서버 오류가 발생했습니다.' });
  }
};



// 아이디 찾기
exports.findId = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(400).json({ message: '존재하지 않는 이메일입니다.' });

    const validPw = await bcrypt.compare(password, user.password);
    if (!validPw) return res.status(400).json({ message: '비밀번호가 일치하지 않습니다.' });

    // ✅ 유틸 함수 사용
    await sendEmail({
      to: email,
      subject: '[웹소설 플랫폼] 아이디 찾기 결과',
      text: `회원님의 아이디는 ${user.userId} 입니다.`,
    });

    res.json({ message: '아이디가 이메일로 전송되었습니다.' });
  } catch (err) {
    console.error('아이디 찾기 오류:', err);
    res.status(500).json({ message: '서버 오류가 발생했습니다.' });
  }
};

// 비밀번호 찾기
exports.resetPassword = async (req, res) => {
  try {
    const { email, userId } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user || user.userId !== userId) {
      return res.status(400).json({ message: '입력 정보가 올바르지 않습니다.' });
    }

    const tempPassword = Math.random().toString(36).slice(-8);
    const hashedTempPassword = await bcrypt.hash(tempPassword, 10);

    await User.update(
      { 
        password: hashedTempPassword,
        passwordStatus: 'TEMP'  // 임시 비밀번호 상태로 변경
      },
      { where: { userId } }
    );

    // ✅ 유틸 함수 사용
    await sendEmail({
      to: email,
      subject: '[웹소설 플랫폼] 임시 비밀번호 안내',
      text: `임시 비밀번호는 ${tempPassword} 입니다. 로그인 후 반드시 비밀번호를 변경해주세요.`,
    });

    res.json({ message: '임시 비밀번호가 이메일로 전송되었습니다.' });
  } catch (err) {
    console.error('비밀번호 재설정 오류:', err);
    res.status(500).json({ message: '서버 오류가 발생했습니다.' });
  }
};

// 이메일 인증 코드 확인 (사용자 테이블 업데이트 없음)
exports.verifyEmail = async (req, res) => {
  try {
    const { email, verificationCode } = req.body;
    const verificationRecord = await EmailVerification.verifyCode(email, verificationCode);

    if (!verificationRecord.isValid) {
      return res.status(400).json({ success: false, message: verificationRecord.message });
    }

    // DB 사용자 업데이트 안함, 프론트에서 인증완료 플래그 관리
    res.json({ success: true, message: '이메일 인증이 완료되었습니다.' });
  } catch (err) {
    console.error('이메일 인증 확인 오류:', err);
    res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
  }
};


// 아이디 중복 확인
exports.checkUserId = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ message: 'userId가 필요합니다.' });

    const existingUser = await User.findOne({ where: { userId } });
    if (existingUser) {
      return res.json({ available: false });
    } else {
      return res.json({ available: true });
    }
  } catch (err) {
    console.error('아이디 중복 확인 오류:', err);
    res.status(500).json({ message: '서버 오류가 발생했습니다.' });
  }
};

// 닉네임 중복 확인
exports.checkNickname = async (req, res) => {
  try {
    const { nickname } = req.body;
    if (!nickname) return res.status(400).json({ message: 'nickname이 필요합니다.' });

    const existingNickname = await User.findOne({ where: { nickname } });
    if (existingNickname) {
      return res.json({ available: false });
    } else {
      return res.json({ available: true });
    }
  } catch (err) {
    console.error('닉네임 중복 확인 오류:', err);
    res.status(500).json({ message: '서버 오류가 발생했습니다.' });
  }
};
// 이메일 인증번호 삭제 (예: 회원가입 중 이탈 시 호출)
exports.deleteVerification = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: '이메일이 필요합니다.' });

    await EmailVerification.deleteByEmail(email);
    res.json({ message: '인증 정보가 삭제되었습니다.' });
  } catch (err) {
    console.error('인증 정보 삭제 오류:', err);
    res.status(500).json({ message: '서버 오류가 발생했습니다.' });
  }
};
  