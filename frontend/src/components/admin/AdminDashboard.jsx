// components/AdminDashboard.jsx
import React, { useEffect, useState } from 'react';
import { getStats } from '../../api/admin';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
} from '@mui/material';

const StatCard = ({ title, value }) => (
  <Card variant="outlined" sx={{ minWidth: 150, textAlign: 'center' }}>
    <CardContent>
      <Typography variant="h6" gutterBottom>
        {title}
      </Typography>
      <Typography variant="h4">{value}</Typography>
    </CardContent>
  </Card>
);

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await getStats();
        if (res.data.success) {
          setStats(res.data.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) return <CircularProgress sx={{ mt: 5, display: 'block', mx: 'auto' }} />;

  if (!stats) return <Typography color="error">데이터를 불러오지 못했습니다.</Typography>;

  const { users, subscriptions, novels, comments, authors } = stats;

  return (
    <Grid container spacing={3}>
      {/* 사용자 통계 */}
      <Grid sx={{ flexBasis: { xs: '100%' } }}>
        <Typography variant="h5" gutterBottom>
          회원 통계
        </Typography>
        <Grid container spacing={2}>
          <StatCard title="총 회원" value={users.total} />
          <StatCard title="오늘 가입" value={users.daily} />
          <StatCard title="이번 주 가입" value={users.weekly} />
          <StatCard title="이번 달 가입" value={users.monthly} />
          <StatCard title="정지 회원" value={users.suspended} />
        </Grid>
      </Grid>

      {/* 구독 통계 */}
      <Grid sx={{ flexBasis: { xs: '100%' } }}>
        <Typography variant="h5" gutterBottom>
          구독 통계
        </Typography>
        <Grid container spacing={2}>
          <StatCard title="활성 구독자" value={subscriptions.active} />
          <StatCard title="오늘 신규" value={subscriptions.daily} />
          <StatCard title="이번 주 신규" value={subscriptions.weekly} />
          <StatCard title="이번 달 신규" value={subscriptions.monthly} />
          <StatCard title="총 수익" value={subscriptions.totalRevenue?.toLocaleString() + '원'} />
        </Grid>
      </Grid>

      {/* 인기 소설 */}
      <Grid sx={{ flexBasis: { xs: '100%' } }}>
        <Typography variant="h5" gutterBottom>
          인기 소설 TOP 5
        </Typography>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>순위</TableCell>
              <TableCell>제목</TableCell>
              <TableCell>조회수</TableCell>
              <TableCell>작가 ID</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(novels?.popularTop5 || []).map((novel, idx) => (
              <TableRow key={novel._id || idx}>
                <TableCell>{idx + 1}</TableCell>
                <TableCell>{novel.title}</TableCell>
                <TableCell>{novel.views}</TableCell>
                <TableCell>{novel.authorId}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Grid>

      {/* 댓글 통계 */}
      <Grid sx={{ flexBasis: { xs: '100%' } }}>
        <Typography variant="h5" gutterBottom>
          댓글 통계
        </Typography>
        <Grid container spacing={2}>
          <StatCard title="총 댓글" value={comments.total} />
          <StatCard title="오늘 댓글" value={comments.daily} />
          <StatCard title="이번 주 댓글" value={comments.weekly} />
          <StatCard title="이번 달 댓글" value={comments.monthly} />
          <StatCard title="신고 댓글" value={comments.reported} />
        </Grid>
      </Grid>

      {/* 작가별 작품 수 */}
      <Grid sx={{ flexBasis: { xs: '100%' } }}>
        <Typography variant="h5" gutterBottom>
          상위 10 작가별 작품 수
        </Typography>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>작가 ID</TableCell>
              <TableCell>작품 수</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(authors || []).map((author) => (
              <TableRow key={author._id}>
                <TableCell>{author._id}</TableCell>
                <TableCell>{author.novelCount}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Grid>
    </Grid>
  );
};

export default AdminDashboard;
