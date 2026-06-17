const { DataTypes } = require('sequelize');
const db = require('../config/db');
const User = require('./User');
const Subscription = require('./Subscription');

const Payment = db.define('Payment', {
  amount: { type: DataTypes.INTEGER, allowNull: false },
  status: { type: DataTypes.ENUM('success','fail'), allowNull: false },
  paidAt: DataTypes.DATE,
  transactionId: DataTypes.STRING,
  billingKey: DataTypes.STRING,
  cancelReason: DataTypes.STRING,
  retryCount: { type: DataTypes.INTEGER, defaultValue: 0 }
}, {
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

Payment.belongsTo(User, { foreignKey: 'userId', targetKey: 'userId' });
Payment.belongsTo(Subscription, { foreignKey: 'subscriptionId' });

module.exports = Payment;
