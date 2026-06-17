import React, { useEffect, useState } from 'react';
import { getAuthorRevenueReport } from '../../api/admin';

export default function RevenueTab() {
  const [revenue, setRevenue] = useState([]);

  useEffect(() => { fetchRevenue(); }, []);

  const fetchRevenue = async () => {
    try { 
        const res = await getAuthorRevenueReport(); // 각 요소에 authorId 있는지 확인
        setRevenue(res.data || []);  // ← 여기서 data 배열만 넣음
    } catch(e) { 
        console.error('수익 불러오기 실패', e); 
    }
    };


  return (
    <section>
      <h2>작가 수익 리포트</h2>
      <table>
        <thead><tr><th>작가</th><th>총 수익</th><th>월별</th></tr></thead>
        <tbody>
        {revenue.map((r, index) => (
            <tr key={index}>
            <td>{r.author}</td>
            <td>{r.total}</td>
            <td>{r.monthly}</td>
            </tr>
        ))}
        </tbody>
      </table>
    </section>
  );
}
