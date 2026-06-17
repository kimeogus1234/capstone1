import React, { useState } from 'react';
import { sendEmail } from '../../api/admin';

export default function EmailTab() {
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const handleSend = async () => {
    if(!to || !subject || !body) 
      return alert('받는 이메일, 제목, 내용을 모두 입력하세요');

    try {
      await sendEmail({ to, subject, text: body });   // ★ 백엔드 요구사항과 맞춤
      alert('이메일 발송 완료');
      setTo('');
      setSubject('');
      setBody('');
    } catch (e) {
      console.error(e);
      alert('발송 실패');
    }
  };

  return (
    <section>
      <h2>이메일 발송</h2>

      <input
        type="email"
        placeholder="받는 이메일 주소"
        value={to}
        onChange={e => setTo(e.target.value)}
      />

      <input
        type="text"
        placeholder="제목"
        value={subject}
        onChange={e => setSubject(e.target.value)}
      />

      <textarea
        placeholder="내용"
        value={body}
        onChange={e => setBody(e.target.value)}
      />

      <button onClick={handleSend}>발송</button>
    </section>
  );
}
