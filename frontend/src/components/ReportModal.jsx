import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { createReport } from '../api/report';
import './ReportModal.css';

const ReportModal = ({ isOpen, onClose, targetType, targetId }) => {
  const [reason, setReason] = useState('');
  const [detail, setDetail] = useState('');
  const [loading, setLoading] = useState(false);

  // 신고 사유 목록
  const reasonOptions = [
    '욕설 및 비방',
    '스팸 / 광고',
    '음란물 / 불쾌한 내용',
    '도배',
    '개인정보 노출',
    '기타',
  ];

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    // 선택 안 했을 경우
    if (!reason) {
      alert('신고 사유를 선택해주세요.');
      return;
    }

    // "기타"인데 상세내용이 없을 경우
    if (reason === '기타' && !detail.trim()) {
      alert('기타 사유를 선택하셨습니다. 상세 내용을 입력해주세요.');
      return;
    }

    setLoading(true);
    try {
      await createReport(targetType, targetId, reason, detail);
      alert('신고가 접수되었습니다.');
      onClose();
      setReason('');
      setDetail('');
    } catch (error) {
      alert(error.message || '신고 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return ReactDOM.createPortal(
    <div className="report-modal-overlay" onClick={onClose}>
      <div className="report-modal" onClick={(e) => e.stopPropagation()}>
        <h3>🚨 신고하기</h3>
        <p className="report-modal-target">
          대상: {targetType} ({targetId})
        </p>

        <form onSubmit={handleSubmit}>
          <label>신고 사유</label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
          >
            <option value="">-- 선택하세요 --</option>
            {reasonOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          {/* 기타 선택 시에만 표시 */}
          {reason === '기타' && (
            <>
              <label>상세 내용 (필수)</label>
              <textarea
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                placeholder="자세한 내용을 적어주세요."
                required
              />
            </>
          )}

          {/* 기타 외에는 선택적으로 */}
          {reason !== '기타' && (
            <>
              <label>상세 내용 (선택)</label>
              <textarea
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                placeholder="필요시 구체적인 내용을 입력해주세요."
              />
            </>
          )}

          <div className="report-modal-buttons">
            <button type="submit" disabled={loading}>
              {loading ? '신고 중...' : '신고 제출'}
            </button>
            <button type="button" onClick={onClose} className="cancel">
              취소
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default ReportModal;
