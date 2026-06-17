const bcrypt = require('bcryptjs');

const inputPassword = 'Junhyeok2!';
const hashedPassword = '$2b$10$wpPz4ABrf3GYwtzrOWbXNObQi8/pFENzsFg0qr08.UAv4I7R0qqzO';

bcrypt.compare(inputPassword, hashedPassword)
  .then(result => {
    console.log('비밀번호 일치 여부:', result);
  })
  .catch(err => console.error('오류:', err));
