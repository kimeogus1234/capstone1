const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Subscription = sequelize.define('Subscription', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  userId: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  customerKey: { type: DataTypes.STRING(50), allowNull: true }, // null 허용
  billingKey: { type: DataTypes.STRING(255), allowNull: true },  // null 허용
  amount: { type: DataTypes.INTEGER, allowNull: false },
  type: { type: DataTypes.ENUM('RECURRING', 'SINGLE'), allowNull: false },
  startAt: { type: DataTypes.DATE, allowNull: false },
  expiredAt: { type: DataTypes.DATE, allowNull: false },
  status: {
  type: DataTypes.ENUM('ACTIVE', 'CANCELED_PENDING', 'EXPIRED'),
  defaultValue: 'ACTIVE'
}

}, { tableName: 'Subscription', timestamps: true });

module.exports = Subscription;
