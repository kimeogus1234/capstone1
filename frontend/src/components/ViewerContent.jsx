import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  IoSettingsSharp, IoHeartOutline, IoList, IoChevronBack, IoChevronForward,
  IoChatbubbleOutline, IoThumbsUpOutline, IoTimerOutline, IoHomeOutline,
  IoBookmark, IoBookmarkOutline, IoCloseSharp, IoChevronUp, IoChevronDown
} from 'react-icons/io5';
import ReportModal from './ReportModal';
import CommentBox from './CommentBox';
import './ViewerContent.css';

const renderLines = (lines) => lines.map(line => `<p class="content-line">${line || '&nbsp;'}</p>`).join('');

function ViewerContent({ 
  chapterData, settings, advancedSettings, updateAdvancedSetting,
  bookmarks, setBookmarks, isBookmarked,
  onToList, onPrev, onNext, onSelectChapter, allChapters, novelCoverImageUrl,
  isSettingsOpen, setIsSettingsOpen, toggleSettings,
  isChapterListOpen, setIsChapterListOpen,
  isToolbarVisible, 
  // setIsToolbarVisible, // Viewer.jsx에서 더미 함수로 대체됨
  isTracking,
  bingeReadIntervalRef,
  onBingeEnd,
  chapterLiked, 
  chapterLikeCount, 
  onToggleChapterLike
  // ▼▼▼ 전달받은 핸들러 ▼▼▼
}) 

{
  const contentRef = useRef(null);
  const measureRef = useRef(null);
  const [pages, setPages] = useState([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [scrollPercent, setScrollPercent] = useState(0);
  
  // [추가] 페이지 이동 잠금 Ref 및 시간
  const pageLockRef = useRef(false);
  const LOCK_DURATION_MS = 3000; // 3초 제약

  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportTargetId, setReportTargetId] = useState(null);
  const [isCommentPopup, setIsCommentPopup] = useState(false);
  const [isMarquee, setIsMarquee] = useState(false);

  // 스타일 계산
  const getContentStyle = () => {
    const style = {
      fontSize: `${settings.fontSize}px`, lineHeight: settings.lineHeight,
      color: settings.isDarkMode ? '#d8d8d8' : settings.textColor,
    };
    const strokeColor = settings.isDarkMode ? '#d8d8d8' : settings.textColor;
    if (settings.font === 'noto') {
      style.fontWeight = settings.fontWeight;
    } else {
      const weightMap = {
        '400': { fontWeight: '400', strokeWidth: '0px' },
        '500': { fontWeight: '400', strokeWidth: '0.3px' },
        '600': { fontWeight: '400', strokeWidth: '0.6px' },
        '700': { fontWeight: '700', strokeWidth: '0.3px' },
        '800': { fontWeight: '700', strokeWidth: '0.6px' },
      };
      const { fontWeight, strokeWidth } = weightMap[settings.fontWeight] || weightMap['400'];
      style.fontWeight = fontWeight;
      style.WebkitTextStroke = `${strokeWidth} ${strokeColor}`;
    }
    return style;
  };
  const contentStyle = getContentStyle();

  // 페이지 계산
  useEffect(() => {
    if (advancedSettings.viewerMode !== 'page' || !contentRef.current || !measureRef.current || !chapterData) {
      setPages([]); return;
    }
    const contentEl = contentRef.current;
    const measureEl = measureRef.current;
    const visibleWidth = contentEl.clientWidth;
    measureEl.style.width = `${visibleWidth}px`;
    const visibleHeight = contentEl.clientHeight;
    if (visibleHeight === 0) return; 
    
    // ▼▼▼ [수정된 부분: 일러스트 페이지 분리 및 하단 여백 확보] ▼▼▼
    const novelCoverIsShown = advancedSettings.illustration === 'show' && novelCoverImageUrl;
    
    const BOTTOM_PADDING = 210; // 페이지 하단 여백 (조정 가능)
    const adjustedHeight = visibleHeight - BOTTOM_PADDING;
    if (adjustedHeight < 100) return; // 안전장치

    const textContent = (new DOMParser()).parseFromString(chapterData.content || "", "text/html").documentElement.textContent;
    const allLines = textContent.split('\n');

    const newPages = [];
    
    // 1. 일러스트가 있다면, 첫 페이지는 일러스트 전용으로 비워둡니다.
    if (novelCoverIsShown) {
        // 일러스트만 포함할 첫 페이지 (글이 없는 빈 페이지)
        newPages.push(''); 
    }

    let currentPageLines = []; 
    for (const line of allLines) {
        currentPageLines.push(line);
        measureEl.innerHTML = renderLines(currentPageLines);
        
        // 조정된 높이(여백 제외)를 사용하여 페이지 분할
        if (measureEl.scrollHeight > adjustedHeight) {
            const linesThatFit = currentPageLines.slice(0, -1);
            if (linesThatFit.length === 0) {
                // 한 줄도 안 맞으면 강제 페이지 분할 (매우 긴 줄)
                newPages.push(renderLines([line])); currentPageLines = [];
            } else {
                newPages.push(renderLines(linesThatFit)); currentPageLines = [line];
            }
        }
    }
    if (currentPageLines.length > 0) newPages.push(renderLines(currentPageLines));
    // ▲▲▲ [수정된 부분 끝] ▲▲▲
    
    setPages(newPages);

    const bookmark = bookmarks[chapterData.title];
    // 북마크된 페이지 번호가 새로 계산된 페이지 수를 초과하면 첫 페이지로 이동
    if (bookmark && bookmark.type === 'page' && bookmark.page < newPages.length) {
      setCurrentPage(bookmark.page);
    } else {
      setCurrentPage(0);
    }
  }, [chapterData, advancedSettings.viewerMode, settings.font, settings.fontSize, settings.lineHeight, bookmarks, novelCoverImageUrl, advancedSettings.illustration]);
  useEffect(() => {
    if (chapterData && chapterData.title) {
      // 글자 수 기준 (예: 15글자 이상)
      if (chapterData.title.length > 15) {
        setIsMarquee(true);
      } else {
        setIsMarquee(false);
      }
    }
  }, [chapterData]);

  // 스크롤/페이지 모드 전환 및 초기화
  useEffect(() => {
    if (advancedSettings.viewerMode === 'page') {
      setTotalPages(pages.length > 0 ? pages.length : 1);
      window.scrollTo(0, 0);
    } else {
      setTotalPages(1);
    }
  }, [pages, advancedSettings.viewerMode]);

  useEffect(() => {
    const bookmark = chapterData ? bookmarks[chapterData.title] : null;
    if (advancedSettings.viewerMode === 'scroll' && bookmark && bookmark.type === 'scroll') {
      setTimeout(() => window.scrollTo(0, bookmark.position), 0);
    }
  }, [chapterData, advancedSettings.viewerMode, bookmarks]);

  // 스크롤 퍼센트
  const handleScroll = useCallback(() => {
    const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
    if (scrollHeight <= clientHeight) { setScrollPercent(100); return; }
    const percent = (scrollTop / (scrollHeight - clientHeight)) * 100;
    setScrollPercent(Math.round(percent));
  }, []);

  useEffect(() => {
    if (advancedSettings.viewerMode === 'scroll' && !isCommentPopup) {
      window.addEventListener('scroll', handleScroll);
      handleScroll(); 
      return () => window.removeEventListener('scroll', handleScroll);
    } else {
      setScrollPercent(0);
    }
  }, [advancedSettings.viewerMode, isCommentPopup, handleScroll]);

  // 네비게이션
  const handleNextPage = useCallback(() => {
    // [수정] 잠금 상태일 경우 이동 불가
    if (advancedSettings.viewerMode !== 'page' || pageLockRef.current) return;
    
    if (currentPage < totalPages - 1) {
      setCurrentPage(prev => prev + 1);
      
      // [추가] 페이지 이동 성공 시 3초 잠금 설정
      pageLockRef.current = true;
      setTimeout(() => {
        pageLockRef.current = false;
      }, LOCK_DURATION_MS);
    }
  }, [advancedSettings.viewerMode, currentPage, totalPages]);
  
  const handlePrevPage = useCallback(() => {
    // [수정] 잠금 상태일 경우 이동 불가
    if (advancedSettings.viewerMode !== 'page' || pageLockRef.current) return;
    
    if (currentPage > 0) {
      setCurrentPage(prev => prev - 1);
      
      // [추가] 페이지 이동 성공 시 3초 잠금 설정
      pageLockRef.current = true;
      setTimeout(() => {
        pageLockRef.current = false;
      }, LOCK_DURATION_MS);
    }
  }, [advancedSettings.viewerMode, currentPage]);

  // 키보드 이벤트
  useEffect(() => {
    const handleKeyDown = (event) => {
      // **헤드 트래킹이 활성화된 경우, 키보드 이벤트로 인한 페이지 이동을 무시합니다.**
      if (isTracking) return; 
      
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) return;
      if (advancedSettings.viewerMode === 'scroll') {
         if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') event.preventDefault();
         return;
      }
      if (event.key === 'ArrowRight') { event.preventDefault(); handleNextPage(); } 
      else if (event.key === 'ArrowLeft') { event.preventDefault(); handlePrevPage(); }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [advancedSettings.viewerMode, handleNextPage, handlePrevPage, isTracking]);

  // ▼▼▼ [수정] 정주행 로직 (끝 감지 시 onBingeEnd 호출) ▼▼▼
  useEffect(() => {
    // 1. 기존 인터벌 정리
    if (bingeReadIntervalRef.current) {
      clearInterval(bingeReadIntervalRef.current);
      bingeReadIntervalRef.current = null;
    }

    // 2. 정주행 시작
    if (advancedSettings.bingeRead === 'on') {
      const speed = advancedSettings.bingeReadSpeed || 1.0;

      // [A] 스크롤 모드
      if (advancedSettings.viewerMode === 'scroll') {
        const scrollInterval = 25 / speed;
        bingeReadIntervalRef.current = setInterval(() => {
          const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
          
          // 바닥 감지 (여유값 2px)
          if (scrollTop + clientHeight >= scrollHeight - 2) {
            clearInterval(bingeReadIntervalRef.current);
            bingeReadIntervalRef.current = null;
            
            // 부모에게 정주행 끝났음을 알림
            if (onBingeEnd) onBingeEnd(); 
            
            updateAdvancedSetting('bingeRead', 'off');
          } else {
            window.scrollTo(0, scrollTop + 1);
          }
        }, scrollInterval);
      } 
      // [B] 페이지 모드
      else {
        const pageInterval = 5000 / speed;
        bingeReadIntervalRef.current = setInterval(() => {
          setCurrentPage(currentPg => {
            // 마지막 페이지 감지
            if (currentPg >= totalPages - 1) {
              clearInterval(bingeReadIntervalRef.current);
              bingeReadIntervalRef.current = null;
              
              // 부모에게 정주행 끝났음을 알림
              if (onBingeEnd) onBingeEnd();
              
              updateAdvancedSetting('bingeRead', 'off');
              return currentPg;
            } else {
              return currentPg + 1;
            }
          });
        }, pageInterval);
      }
    }
    
    return () => {
       if (bingeReadIntervalRef.current) {
          clearInterval(bingeReadIntervalRef.current);
          bingeReadIntervalRef.current = null;
       }
    };
  }, [chapterData, advancedSettings.bingeRead, advancedSettings.viewerMode, advancedSettings.bingeReadSpeed, totalPages, updateAdvancedSetting, bingeReadIntervalRef, onBingeEnd]);

  // 툴바 토글
  const handleContentClick = (e) => {
    // 툴바 자동 숨김 기능으로 변경되었으므로, 콘텐츠 클릭은 아무 동작도 하지 않습니다.
    return;
  };

  // 북마크 토글 (실제 데이터 저장)
  const toggleBookmark = () => {
    if (!chapterData) return;
    const key = chapterData.title;
    setBookmarks(prev => {
      const newBookmarks = { ...prev };
      if (prev[key]) {
        delete newBookmarks[key];
      } else {
        if (advancedSettings.viewerMode === 'scroll') {
          newBookmarks[key] = { type: 'scroll', position: window.scrollY || document.documentElement.scrollTop };
        } else {
          newBookmarks[key] = { type: 'page', page: currentPage };
        }
      }
      return newBookmarks;
    });
  };

  return (
    <>
      {/* 헤더 */}
      <header className={`viewer-header ${!isToolbarVisible ? 'hidden' : ''}`}>
        <div className="header-inner">
          <IoHomeOutline onClick={onToList} className="header-icon header-col-1" />
            <div className="header-col-2">
              <span className="header-title-wrapper">
                <span className={`header-title ${isMarquee ? 'marquee' : ''}`}>
                  {chapterData.title}
                </span>
              </span>
            </div>
          <div className="header-col-3">
            <button onClick={() => { setReportTargetId(chapterData._id); setIsReportOpen(true); }} className="footer-btn">신고</button>
            <IoList className="header-icon" onClick={() => { setIsChapterListOpen(true); setIsSettingsOpen(false); }} />
            {isBookmarked ? (
              <IoBookmark onClick={toggleBookmark} className="header-icon bookmarked" />
            ) : (
              <IoBookmarkOutline onClick={toggleBookmark} className="header-icon" />
            )}
            <IoSettingsSharp onClick={toggleSettings} className="header-icon settings-gear" />
          </div>
        </div>
      </header>

      {/* 콘텐츠 영역 */}
      <main 
        ref={contentRef}
        className={`content-area ${advancedSettings.illustration === 'hide' ? 'illustration-hidden' : ''}`} 
        style={contentStyle} 
        onClick={handleContentClick}
      >
        {/* ▼▼▼ [수정된 부분: 1페이지는 일러스트 전용] ▼▼▼ */}
        {advancedSettings.illustration === 'show' && novelCoverImageUrl && (
          <div className="top-illustration" 
               // 일러스트가 켜져있고, 현재 0페이지(첫 페이지)일 때만 일러스트를 표시합니다.
               style={{ display: advancedSettings.viewerMode === 'page' && currentPage === 0 ? 'block' : 'none' }}>
            <img src={novelCoverImageUrl} alt="소설 대표 일러스트" />
          </div>
        )}
        
        {advancedSettings.viewerMode === 'page' ? (
          // 일러스트가 켜져있고, 현재 0페이지이면 글을 렌더링하지 않습니다.
          <div className="page-content" dangerouslySetInnerHTML={{ __html: pages[currentPage] && (advancedSettings.illustration === 'show' && novelCoverImageUrl && currentPage === 0) ? '' : pages[currentPage] || '' }} />
        ) : (
          <div className="scroll-content" dangerouslySetInnerHTML={{ __html: chapterData.content || '' }} />
        )}
      </main>

      {/* 푸터 */}
      <footer className={`viewer-footer ${!isToolbarVisible ? 'hidden' : ''}`}>
        <div className="footer-inner">
          <button className="footer-btn" onClick={onPrev}><IoChevronBack /> 이전화</button>
          <button className="footer-btn"><IoTimerOutline /> 최근기록</button>
          <button className="footer-btn"><IoThumbsUpOutline /> 추천</button>
          <button className="footer-btn" onClick={() => setIsCommentPopup(true)}><IoChatbubbleOutline /> 댓글</button>
          <span className="footer-status-display">
            {advancedSettings.viewerMode === 'page' ? `${currentPage + 1} / ${totalPages}` : `${scrollPercent}%`}
          </span>
          <button className="footer-btn" onClick={onNext}>다음화 <IoChevronForward /></button>
        </div>
      </footer>

      {/* 팝업 및 모달 */}
      {isCommentPopup && chapterData && (
        <>
          <div className="comment-popup-backdrop" onClick={() => setIsCommentPopup(false)}></div>
          <div className="comment-popup">
            <button className="close-popup-btn" onClick={() => setIsCommentPopup(false)}>✕</button>
            <CommentBox novelId={chapterData.novelId} chapterId={chapterData._id} />
          </div>
        </>
      )}
      {isReportOpen && (
        <ReportModal isOpen={isReportOpen} onClose={() => setIsReportOpen(false)} targetType='chapter' targetId={reportTargetId} />
      )}

      {/* 페이지 화살표 */}
      {advancedSettings.viewerMode === 'page' && !isToolbarVisible && (
        <>
          <div 
            className="page-arrow left-arrow" 
            onClick={handlePrevPage} 
          >
            <IoChevronBack />
          </div>
          <div 
            className="page-arrow right-arrow" 
            onClick={handleNextPage} 
          >
            <IoChevronForward />
          </div>
        </>
      )}

      {/* ▼▼▼ [스크롤 모드 전용 화살표 - 신규 추가] ▼▼▼ */}
      {advancedSettings.viewerMode === 'scroll' && advancedSettings.eyeTracking === 'on' && (
        <>
          <div 
            className="scroll-arrow up-arrow" 
          >
            <IoChevronUp />
          </div>
          <div 
            className="scroll-arrow down-arrow" 
          >
            <IoChevronDown />
          </div>
        </>
      )}

      {/* 목차 패널 */}
      {isChapterListOpen && (
        <aside className="chapter-list-panel">
          <div className="chapter-list-header">
            <h3>목차</h3>
            <button className="panel-close-btn" onClick={() => setIsChapterListOpen(false)}><IoCloseSharp /></button>
          </div>
          <ul className="chapter-list-content">
            {allChapters.map((chapter) => (
              <li 
                key={chapter._id}
                className={`chapter-list-item ${chapter.title === chapterData.title ? 'active' : ''}`}
                onClick={() => { onSelectChapter(chapter._id); setIsChapterListOpen(false); }}
              >
                {chapter.title}
              </li>
            ))}
          </ul>
        </aside>
      )}

      {/* 측정용 div */}
      <div ref={measureRef} className="measure-container" style={{ ...contentStyle, padding: '0 40px' }} />
    </>
  );
}

export default ViewerContent;