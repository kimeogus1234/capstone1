import React from 'react';
import './Pagination.css';

export default function Pagination({ page, totalPages, setPage }) {
  const canPrev = page > 1;
  const canNext = page < totalPages;

  return (
    <nav className="pagination">
      <button disabled={!canPrev} onClick={() => setPage(page - 1)}>이전</button>
      <span>{page} / {totalPages}</span>
      <button disabled={!canNext} onClick={() => setPage(page + 1)}>다음</button>
    </nav>
  );
}
