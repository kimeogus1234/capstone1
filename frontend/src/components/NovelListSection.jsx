import React, { useEffect, useState } from 'react';
import NovelCard from './NovelCard';
import Pagination from './Pagination';
import { getNovels } from '../api/novel';
import './NovelListSection.css';

export default function NovelListSection({ title }) {
  const [novels, setNovels] = useState([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const limit = 12;

  useEffect(() => {
    setLoading(true);
    setError(null);
    getNovels(page, limit)
      .then(({ novels, totalCount }) => {
        setNovels(novels);
        setTotalCount(totalCount);
      })
      .catch(() => setError('소설 목록을 불러오는 중 오류가 발생했습니다.'))
      .finally(() => setLoading(false));
  }, [page]);

  const totalPages = Math.ceil(totalCount / limit);

  return (
    <section className="novel-list-section">
      <h2>{title}</h2>

      {loading ? (
        <p className="center-text">로딩 중...</p>
      ) : error ? (
        <p className="center-text error">{error}</p>
      ) : novels.length === 0 ? (
        <p className="center-text">등록된 소설이 없습니다.</p>
      ) : (
        <>
          <ul className="novel-list">
            {novels.map((novel) => (
              <NovelCard key={novel._id} novel={novel} />
            ))}
          </ul>
          <Pagination page={page} totalPages={totalPages} setPage={setPage} />
        </>
      )}
    </section>
  );
}
