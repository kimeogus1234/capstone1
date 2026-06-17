const { Sequelize, DataTypes, Op } = require('sequelize');
const sequelize = require('../config/db');

const EmailVerification = sequelize.define('EmailVerification', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  email: { type: DataTypes.STRING(100), allowNull: false },
  verificationCode: { type: DataTypes.STRING(6), allowNull: false },
  expiresAt: { type: DataTypes.DATE, allowNull: false },
  createdAt: { type: DataTypes.DATE, defaultValue: Sequelize.NOW },
}, {
  tableName: 'email_verifications',
  timestamps: false,
});

// 유효한 인증 코드 확인
EmailVerification.verifyCode = async function (email, code) {
  const verification = await this.findOne({
    where: {
      email: email,
      verificationCode: code,
      expiresAt: { [Op.gt]: new Date() } // ✅ 수정
    }
  });

  if (!verification) {
    return { isValid: false, message: '인증번호가 올바르지 않거나 만료되었습니다.' };
  }

  return { isValid: true, message: '인증번호가 유효합니다.' };
};

// 인증 코드 삭제
EmailVerification.deleteByEmail = async function (email) {
  await this.destroy({ where: { email } });
};

module.exports = EmailVerification;
