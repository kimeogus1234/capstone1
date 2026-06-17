const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const bcrypt = require('bcryptjs');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },

  userId: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
  },

  email: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
  },

  password: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },

  nickname: {
    type: DataTypes.STRING(30),
    allowNull: false,
    unique: true,
  },

  emailVerified: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    field: 'email_verified',
  },

  // ✔ subscriber 제거 (user/author/admin/superadmin)
  role: {
    type: DataTypes.ENUM('user', 'author', 'admin', 'superadmin'),
    defaultValue: 'user',
  },

  // ✔ 프로필 이미지
  profileImage: {
    type: DataTypes.STRING(255),
    allowNull: true,
    field: 'profile_image',
  },

  // ✔ 정지 정보
  suspendedUntil: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'suspended_until',
  },

  suspendReason: {
    type: DataTypes.STRING(255),
    allowNull: true,
    field: 'suspend_reason',
  },

  passwordStatus: {
    type: DataTypes.ENUM('ACTIVE', 'TEMP'),
    allowNull: false,
    defaultValue: 'ACTIVE',
    field: 'password_status',
  },

  // ⭐⭐⭐ 구독 여부 (OX)
  isSubscribed: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    field: 'is_subscribed',
  },

  // ⭐⭐⭐ 구독 만료일
  subscriptionEndDate: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'subscription_end_date',
  },

}, {
  tableName: 'users',
  timestamps: true,
  underscored: false,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});


// 🔐 비밀번호 암호화
User.beforeCreate(async (user) => {
  user.password = await hashPassword(user.password);
});

User.beforeUpdate(async (user) => {
  if (user.changed('password')) {
    user.password = await hashPassword(user.password);
  }
});

// 📌 비밀번호 비교 메서드
User.prototype.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// 해시 함수
async function hashPassword(password) {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
}

// 사용자 찾기
User.findByUserId = async function(userId) {
  return await User.findOne({ where: { userId } });
};

// 회원 정지 업데이트
User.updateSuspend = async function(userId, suspendedUntil, suspendReason) {
  return await User.update(
    { suspendedUntil, suspendReason },
    { where: { userId } }
  );
};

module.exports = User;
