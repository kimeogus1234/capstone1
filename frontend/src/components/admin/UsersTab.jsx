import React, { useState, useEffect, useContext } from 'react';
import { getAllUsers, suspendUser, updateUserRole } from '../../api/admin';
import AuthContext from '../../context/AuthContext';

export default function UsersTab() {
  const { user, logout } = useContext(AuthContext);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [suspendDays, setSuspendDays] = useState('');
  const [suspendReason, setSuspendReason] = useState('');

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    try { const res = await getAllUsers(); setUsers(res?.data || []); } 
    catch(e){console.error('사용자 로딩 실패', e);} 
  };

  const handleSuspend = async () => {
    if(!selectedUser) return alert('사용자를 선택하세요');
    if(!suspendDays || isNaN(suspendDays)) return alert('정지 일수를 입력하세요');

    try{
      await suspendUser(selectedUser.userId, {durationDays: Number(suspendDays), reason: suspendReason||'관리자 조치'});
      alert(`${selectedUser.nickname}님이 ${suspendDays}일 동안 정지되었습니다.`);
      setSuspendDays(''); setSuspendReason(''); setSelectedUser(null); fetchUsers();
    } catch(e){console.error(e); alert('정지 실패');}
  };

  const handleUpdateRole = async () => {
    if (!selectedUser) return alert('사용자를 선택하세요');

    try {
      await updateUserRole(selectedUser.userId, { role: selectedUser.role });
      alert(`${selectedUser.nickname}님의 권한이 ${selectedUser.role}로 변경되었습니다.`);

      if (selectedUser.userId === user.userId &&
          selectedUser.role !== 'admin' &&
          selectedUser.role !== 'superadmin') {
        alert('권한이 낮아져 로그아웃됩니다.');
        logout();
        return;
      }

      fetchUsers(); 
    } catch (err) { console.error(err); alert('권한 변경 실패'); }
  };

  return (
    <section>
      <h2>사용자 목록</h2>
      <table>
        <thead>
          <tr>
            <th>아이디</th><th>닉네임</th><th>이메일</th><th>권한</th><th>가입일</th>
            <th>프로필</th><th>이메일 인증</th><th>정지일</th><th>정지사유</th>
          </tr>
        </thead>
        <tbody>
          {users.map(u=>(
            <tr key={u.userId} onClick={()=>setSelectedUser(u)} style={{cursor:'pointer', background:selectedUser?.userId===u.userId?'#3333ff22':''}}>
              <td>{u.userId}</td><td>{u.nickname}</td><td>{u.email}</td><td>{u.role}</td>
              <td>{new Date(u.created_at).toLocaleDateString()}</td>
              <td>{u.profileImage||'-'}</td><td>{u.emailVerified?'예':'아니오'}</td>
              <td>{u.suspendedUntil ? new Date(u.suspendedUntil).toLocaleDateString() : '-'}</td>
              <td>{u.suspendReason || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {selectedUser && (
        <div className="modal-overlay" onClick={()=>setSelectedUser(null)}>
          <div className="modal-box" onClick={(e)=>e.stopPropagation()}>
            <h3>👤 {selectedUser.nickname} 관리</h3>

            <div className="role-box">
              <label>권한 변경: </label>
              <select value={selectedUser.role} onChange={(e)=>setSelectedUser({...selectedUser, role:e.target.value})}>
                <option value="user">user</option>
                <option value="author">author</option>
                <option value="admin">admin</option>
                <option value="superadmin">superadmin</option>
              </select>
              <button onClick={handleUpdateRole}>권한 변경</button>
            </div>

            <input type="number" placeholder="정지 일수" value={suspendDays} onChange={e=>setSuspendDays(e.target.value)}/>
            <input type="text" placeholder="사유" value={suspendReason} onChange={e=>setSuspendReason(e.target.value)}/>
            <button onClick={handleSuspend}>정지하기</button>
            <button onClick={()=>setSelectedUser(null)} className="cancel-btn">취소</button>
          </div>
        </div>
      )}
    </section>
  );
}
