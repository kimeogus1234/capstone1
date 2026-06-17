import React, { useEffect, useState } from 'react';
import { detectUncountedRevenue } from '../../api/admin';

export default function UncountedTab() {
  const [items, setItems] = useState([]);

  useEffect(() => { fetchUncounted(); }, []);

  const fetchUncounted = async () => {
    try { const res = await detectUncountedRevenue(); setItems(res?.data || []); }
    catch(e){ console.error('누락 내역 불러오기 실패', e); }
  };

  return (
    <section>
      <h2>정산 누락</h2>
      <table>
        <thead><tr><th>ID</th><th>작가</th><th>금액</th><th>누락 사유</th></tr></thead>
        <tbody>
          {items.map(i=>(
            <tr key={i.id}>
              <td>{i.id}</td><td>{i.author}</td><td>{i.amount}</td><td>{i.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
