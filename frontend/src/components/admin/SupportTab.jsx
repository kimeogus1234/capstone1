import React, { useEffect, useState } from 'react';
import { getSupportRanking } from '../../api/admin';

export default function SupportTab() {
  const [supports, setSupports] = useState([]);

  useEffect(() => { fetchSupports(); }, []);

  const fetchSupports = async () => {
    try { const res = await getSupportRanking(); setSupports(res?.data || []); }
    catch(e){ console.error('후원 불러오기 실패', e); }
  };

  return (
    <section>
      <h2>후원 내역</h2>
      <table>
        <thead><tr><th>ID</th><th>후원자</th><th>받는사람</th><th>금액</th><th>일시</th></tr></thead>
        <tbody>
          {supports.map(s=>(
            <tr key={s.id}>
              <td>{s.id}</td><td>{s.from}</td><td>{s.to}</td><td>{s.amount}</td><td>{new Date(s.date).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
