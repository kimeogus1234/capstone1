const bcrypt = require('bcryptjs');

const inputPassword = 'Junhyeok2!';
const storedHash = '$2b$10$8cavNElpe5avMLi5MGnkH.4BBBb7hB7IUaAhLseOJk0JhV5yQ0SYy';

bcrypt.compare(inputPassword, storedHash, (err, isMatch) => {
  if (err) {
    console.error('오류 발생:', err);
    return;
  }
  if (isMatch) {
    console.log('비밀번호가 일치합니다!');
  } else {
    console.log('비밀번호가 일치하지 않습니다.');
  }
});
