// src/hooks/useWindowSize.js
import { useState, useEffect } from 'react';

export default function useWindowSize() {
  const [windowSize, setWindowSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  useEffect(() => {
    function handleResize() {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    }

    window.addEventListener('resize', handleResize);
    // 컴포넌트가 사라질 때 이벤트 리스너를 정리(clean up)합니다.
    return () => window.removeEventListener('resize', handleResize);
  }, []); // 빈 배열은 이펙트가 마운트/언마운트 시 한 번만 실행되도록 합니다.

  return windowSize;
}