// models/Settlement.js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/db'); // db 연결

const Settlement = sequelize.define('Settlement', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  authorId: { // 작가 아이디
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  period: { // 정산 기간 (예: "2025-10")
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  amount: { // 정산 금액
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  status: { // 정산 상태 (예: "완료", "대기")
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: '대기',
  },
}, {
  tableName: 'settlements',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

module.exports = Settlement;
