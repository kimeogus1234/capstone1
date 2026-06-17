import React, { useEffect, useState } from 'react';
import { getReports, handleReport, suspendUser } from '../../api/admin';
import { getCommentById, updateComment, deleteComment } from '../../api/comment'; // ★추가

function Modal({ title, children, onClose }) {
  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
      background: 'rgba(0,0,0,0.5)', display: 'flex',
      justifyContent: 'center', alignItems: 'center',
      zIndex: 999
    }}>
      <div style={{
        background: 'white', padding: 20, borderRadius: 8,
        minWidth: 350, maxWidth: 450,
        maxHeight: '80%', overflowY: 'auto'
      }}>
        <h3>{title}</h3>
        <div>{children}</div>
        <button onClick={onClose} style={{ marginTop: 10 }}>닫기</button>
      </div>
    </div>
  );
}

export default function ReportsTab() {
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);

  // 댓글 내용 (comment 전용)
  const [commentDetail, setCommentDetail] = useState(null);
  const [editedComment, setEditedComment] = useState("");

  const [suspendDays, setSuspendDays] = useState('');
  const [suspendReason, setSuspendReason] = useState('');


  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const data = await getReports();
      setReports(data);
    } catch (e) {
      console.error('신고 리스트 로딩 실패', e);
    }
  };

  const openReportModal = async (report) => {
    setSelectedReport(report);

    // 대상이 댓글일 때만 fetch
    if (report.targetType === "comment") {
      try {
        const c = await getCommentById(report.targetId);
        setCommentDetail(c);
        setEditedComment(c.content);
      } catch (e) {
        console.error("댓글 불러오기 실패", e);
      }
    } else {
      setCommentDetail(null);
      setEditedComment("");
    }
  };

  const openNewTab = (report) => {
    if (report.targetType === "novel") {
      window.open(`/novels/${report.targetId}`, "_blank");
    }
    if (report.targetType === "chapter") {
      window.open(`/novels/${report.novelId}/chapter/${report.targetId}`, "_blank");
    }
    if (report.targetType === "comment") {
      window.open(`/comment/${report.targetId}`, "_blank");
    }
  };

  const confirmAction = async (report) => {
    try {
      if (report.targetType === 'user') {
        const days = prompt("정지 일수를 입력하세요:");
        if (!days) return;
        await suspendUser(report.targetId, {
          durationDays: Number(days),
          reason: '신고 처리'
        });
      }

      await handleReport(report._id, true);
      alert('신고 처리 완료');

      setSelectedReport(null);
      fetchReports();
    } catch (e) {
      console.error(e);
      alert('처리 중 오류 발생');
    }
  };

  const handleCommentUpdate = async () => {
    try {
      await updateComment(commentDetail._id, editedComment); // ★ 객체가 아니라 문자열 전달
      alert("댓글 수정 완료");
      
      // 모달 닫고 재조회
      setCommentDetail(null);
      setSelectedReport(null);
      fetchReports();
    } catch (e) {
      alert("수정 실패");
      console.error(e);
    }
  };


  const handleCommentDelete = async () => {
    if (!window.confirm("정말 삭제할까요?")) return;

    try {
      await deleteComment(commentDetail._id);
      alert("댓글 삭제 완료");

      // 신고도 처리
      if (selectedReport) {
        await handleReport(selectedReport._id, true);
      }

      setSelectedReport(null);
      fetchReports();
    } catch (e) {
      alert("삭제 실패");
      console.error(e);
    }
  };

  return (
    <section>
      <h2>신고 관리</h2>

      {reports.length === 0 ? (
        <p>신고 내역이 없습니다.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>신고자</th>
              <th>대상</th>
              <th>타입</th>
              <th>사유</th>
              <th>상세</th>
              <th>신고수</th>
              <th>상태</th>
              <th>작업</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r._id}>
                <td>{r.reporterId}</td>

                {/* 클릭 시 모달 open */}
                <td
                  style={{ cursor: "pointer", color: "blue" }}
                  onClick={() => openReportModal(r)}
                >
                  {r.targetType} : {r.targetId}
                </td>

                <td>{r.targetType}</td>
                <td>{r.reason}</td>
                <td>{r.detail || "-"}</td>
                <td>{r.reportCount || "-"}</td>
                <td>{r.handled ? "처리됨" : "미처리"}</td>

                <td>
                  {!r.handled && (
                    <button onClick={() => openReportModal(r)}>처리</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* 통합 모달 */}
      {selectedReport && (
        <Modal
          title={`신고 상세 - ${selectedReport.targetType}`}
          onClose={() => setSelectedReport(null)}
        >
          <p><strong>신고자:</strong> {selectedReport.reporterId}</p>
          <p><strong>대상 ID:</strong> {selectedReport.targetId}</p>
          <p><strong>타입:</strong> {selectedReport.targetType}</p>
          <p><strong>사유:</strong> {selectedReport.reason}</p>
          <p><strong>신고 상세:</strong> {selectedReport.detail}</p>
          <hr />

          {/* 🔥 댓글일 때만 댓글 내용 표시 + 수정 기능*/}
          {selectedReport.targetType === "comment" && commentDetail && (
            <div style={{ marginBottom: 20 }}>
              <h4>댓글 내용</h4>
              <textarea
                value={editedComment}
                onChange={(e) => setEditedComment(e.target.value)}
                style={{ width: "100%", minHeight: 80 }}
              />

              <button
                onClick={handleCommentUpdate}
                style={{ marginTop: 10, width: "100%", padding: 8 }}
              >
                댓글 수정
              </button>

              <button
                onClick={handleCommentDelete}
                style={{
                  marginTop: 10,
                  width: "100%",
                  padding: 8,
                  background: "red",
                  color: "white"
                }}
              >
                댓글 삭제
              </button>

              <hr />
              
            </div>
            
          )}
          {/* 정지 기능 블록 추가 */}
<div style={{ marginTop: 20, borderTop: "1px solid #ccc", paddingTop: 10 }}>
  <h4>정지 기능</h4>

  {/* 신고자 정지 */}
  {selectedReport.reporterId && (
    <div style={{ marginBottom: 10 }}>
      <input
        type="number"
        placeholder="정지 일수"
        value={suspendDays}
        onChange={e => setSuspendDays(e.target.value)}
        style={{ width: "60%", marginRight: 5 }}
      />
      <input
        type="text"
        placeholder="사유"
        value={suspendReason}
        onChange={e => setSuspendReason(e.target.value)}
        style={{ width: "60%", marginRight: 5 }}
      />
      <button
        onClick={async () => {
          if (!suspendDays || isNaN(suspendDays)) return alert("정지 일수 입력 필요");
          await suspendUser(selectedReport.reporterId, {
            durationDays: Number(suspendDays),
            reason: suspendReason || "관리자 조치"
          });
          alert("신고자 정지 완료");
          setSuspendDays(""); setSuspendReason("");
          fetchReports();
        }}
        style={{ padding: 8 }}
      >
        신고자 정지
      </button>
    </div>
  )}

  {/* 작성자 정지 */}
  {selectedReport.targetUserId && (
    <div>
      <input
        type="number"
        placeholder="정지 일수"
        value={suspendDays}
        onChange={e => setSuspendDays(e.target.value)}
        style={{ width: "60%", marginRight: 5 }}
      />
      <input
        type="text"
        placeholder="사유"
        value={suspendReason}
        onChange={e => setSuspendReason(e.target.value)}
        style={{ width: "60%", marginRight: 5 }}
      />
      <button
        onClick={async () => {
          if (!suspendDays || isNaN(suspendDays)) return alert("정지 일수 입력 필요");
          await suspendUser(selectedReport.targetUserId, {
            durationDays: Number(suspendDays),
            reason: suspendReason || "관리자 조치"
          });
          alert("작성자 정지 완료");
          setSuspendDays(""); setSuspendReason("");
          fetchReports();
        }}
        style={{ padding: 8 }}
      >
        작성자 정지
      </button>
    </div>
  )}
</div>

          <button
            onClick={() => openNewTab(selectedReport)}
            style={{ width: "100%", margin: "10px 0", padding: 10 }}
          >
            내용 보기 (새창)
          </button>

          {!selectedReport.handled && (
            <button
              onClick={() => confirmAction(selectedReport)}
              style={{
                width: "100%",
                background: "red",
                color: "white",
                padding: 10
              }}
            >
              신고 처리 완료
            </button>
          )}
        </Modal>
      )}
    </section>
  );
}
