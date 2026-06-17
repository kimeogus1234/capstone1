// WARNING: Only use in development!
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const app = require('./app');

// 정기 결제 스케줄 실행
require('./cron/subscriptionCron'); // cron 실행

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`서버가 포트 ${PORT}에서 실행 중입니다.`);
});
