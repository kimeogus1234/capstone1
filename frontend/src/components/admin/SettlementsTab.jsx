import React, { useEffect, useState } from 'react';
import { getSettlements, updateSettlementStatus } from '../../api/admin';

export default function SettlementsTab() {
  const [settlements, setSettlements] = useState([]);

  useEffect(() => { fetchSettlements(); }, []);

  const fetchSettlements = async () => {
    try { const res = await getSettlements(); setSettlements(res?.data || []); }
    catch(e){ console.error('정산 불러오기 실패', e); }
  };

  const handleApprove = async (id) => {
    try { await updateSettlementStatus(settlementId, '완료'); fetchSettlements(); alert('정산 승인 완료'); }
    catch(e){ console.error(e); alert('승인 실패'); }
  };

  return (
    <section>
      <h2>정산 관리</h2>
      <table>
        <thead><tr><th>ID</th><th>작가</th><th>금액</th><th>상태</th><th>승인</th></tr></thead>
        <tbody>
          {settlements.map(s=>(
            <tr key={s.id}>
              <td>{s.id}</td>
              <td>{s.author}</td>
              <td>{s.amount}</td>
              <td>{s.status}</td>
              <td>{s.status==='pending' && <button onClick={()=>handleApprove(s.id)}>승인</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
