import React, { useState, useEffect, useRef, useCallback, useContext } from 'react';
import './Viewer.css';
import ViewerContent from './ViewerContent';
import ViewerSettings from './ViewerSettings';

// MediaPipe 라이브러리
import { FaceMesh } from '@mediapipe/face_mesh';
import *as Cam from '@mediapipe/camera_utils';

// 🚨🚨🚨 [핵심 연결] API 및 AuthContext 임포트 🚨🚨🚨
import { toggleLike } from '../api/like'; 
import AuthContext from '../context/AuthContext'; 

// ▼▼▼ [설정 저장 키 목록] ▼▼▼
const SETTINGS_KEY = 'novel_viewer_settings';
const ADVANCED_SETTINGS_KEY = 'novel_viewer_advanced_settings';
const BOOKMARKS_KEY = 'novel_viewer_bookmarks';
const TTS_SETTINGS_KEY = 'novel_viewer_tts_settings'; 

// ▼▼▼ [1] 헤드 트래킹 (떨림 방지 + 상하 부스트) ▼▼▼
function useHeadTracking(isEnabled, sensitivity, smoothFactor) { 
  const [cursorPos, setCursorPos] = useState({ x: -100, y: -100 });
  const [isTracking, setIsTracking] = useState(false);
  const faceMeshRef = useRef(null);
  const cameraRef = useRef(null);
  const videoRef = useRef(null);
  const smoothPosRef = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

  useEffect(() => {
    if (isEnabled && !faceMeshRef.current) {
      setIsTracking(true);
      const videoElement = document.createElement('video');
      videoElement.className = 'tracking-video';
      videoRef.current = videoElement;
      document.body.appendChild(videoElement);

      const faceMesh = new FaceMesh({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
      });
      
      faceMesh.setOptions({
        maxNumFaces: 1, refineLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5,
      });

      faceMesh.onResults((results) => {
        if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
          const noseTip = results.multiFaceLandmarks[0][1];
          
          let rawX = (1 - noseTip.x) * window.innerWidth;
          let rawY = noseTip.y * window.innerHeight;

          const currentSensitivity = sensitivity || 2.6;
          const currentSmoothFactor = smoothFactor || 0.1; 
          const verticalBoost = 2.5; 

          const centerX = window.innerWidth / 2;
          const centerY = window.innerHeight / 2;

          let targetX = centerX + (rawX - centerX) * currentSensitivity;
          let targetY = centerY + (rawY - centerY) * (currentSensitivity * verticalBoost);

          // 떨림 방지 (Threshold)
          const dx = targetX - smoothPosRef.current.x;
          const dy = targetY - smoothPosRef.current.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          const NOISE_THRESHOLD = 3.0; 
          
          if (distance > NOISE_THRESHOLD) {
             smoothPosRef.current.x += (targetX - smoothPosRef.current.x) * currentSmoothFactor;
             smoothPosRef.current.y += (targetY - smoothPosRef.current.y) * currentSmoothFactor;
             setCursorPos({ x: smoothPosRef.current.x, y: smoothPosRef.current.y });
          }
        }
      });
      faceMeshRef.current = faceMesh;
      cameraRef.current = new Cam.Camera(videoElement, {
        onFrame: async () => {
          if (videoElement.readyState >= 3) await faceMesh.send({ image: videoElement });
        },
        width: 128, height: 72,
      });
      cameraRef.current.start();
    }
    else if (!isEnabled && (faceMeshRef.current || cameraRef.current)) {
      try { if (cameraRef.current) cameraRef.current.stop(); } catch (e) { console.error(e); }
      try { if (faceMeshRef.current) faceMeshRef.current.close(); } catch (e) { console.error(e); }
      try { if (videoRef.current && videoRef.current.parentNode === document.body) videoRef.current.remove(); } catch (e) { console.error(e); }
      cameraRef.current = null; faceMeshRef.current = null; videoRef.current = null;
      setIsTracking(false);
      setCursorPos({ x: -100, y: -100 });
    }
    return () => {
      try { if (cameraRef.current) cameraRef.current.stop(); } catch (e) {}
      try { if (faceMeshRef.current) faceMeshRef.current.close(); } catch (e) {}
      try { if (videoRef.current && videoRef.current.parentNode === document.body) videoRef.current.remove(); } catch (e) {}
    };
  }, [isEnabled, sensitivity, smoothFactor]); 
  return { cursorPos, isTracking };
}

// ▼▼▼ [2] 클릭 훅 (호환성 강화) - 이중 클릭 방지 쿨다운 적용됨 - 디스패치 복구 및 정리됨 ▼▼▼
function useDwellClick(cursorPos, isEnabled) {
  const dwellTimerRef = useRef(null);
  const lastClickableTargetRef = useRef(null); 
  const [isDwellHovering, setIsDwellHovering] = useState(false);
  const DWELL_TIME_MS = 1000; 
  const CURSOR_SIZE = 20; 
  
  const cooldownRef = useRef(false);
  const COOLDOWN_TIME_MS = 2000; // Dwell Click 발생 후 쿨다운
  
  // [추가] 클릭 잠금 상태 및 타이머
  const clickLockRef = useRef(false);
  const LOCK_DURATION_MS = 300; // 3초 제약 (페이지 넘김 지연 시간)

  const calculateOverlap = useCallback((targetElement, cursorX, cursorY) => {
    if (!targetElement) return 0;
    const rect = targetElement.getBoundingClientRect();
    const cursorRect = {
      left: cursorX - CURSOR_SIZE / 2, right: cursorX + CURSOR_SIZE / 2,
      top: cursorY - CURSOR_SIZE / 2, bottom: cursorY + CURSOR_SIZE / 2,
    };
    const overlapX = Math.max(0, Math.min(cursorRect.right, rect.right) - Math.max(cursorRect.left, rect.left));
    const overlapY = Math.max(0, Math.min(cursorRect.bottom, rect.bottom) - Math.max(cursorRect.top, rect.top));
    return overlapX * overlapY;
  }, [CURSOR_SIZE]);

  useEffect(() => {
    // [수정] 클릭 잠금 상태일 때는 Dwell Click 로직을 아예 실행하지 않습니다.
    if (!isEnabled || cursorPos.x === -100 || cooldownRef.current || clickLockRef.current) {
      clearTimeout(dwellTimerRef.current);
      lastClickableTargetRef.current = null;
      setIsDwellHovering(false);
      return;
    }

    const allElements = document.elementsFromPoint(cursorPos.x, cursorPos.y);
    const clickableElements = allElements
        // Dwell Click의 대상을 원래대로 복구 (TTS 버튼 인식을 위해)
        .map(el => el.closest('.header-icon, .footer-btn, .page-arrow, .panel-close-btn, .chapter-list-item, button, a, .settings-btn, .adv-btn, .tts-btn, .tab')) 
        .filter((el, index, self) => el && self.indexOf(el) === index)
        .filter(el => !el.classList.contains('scroll-arrow')); // scroll-arrow은 연속 스크롤 전용으로 계속 제외

    let bestTarget = null;
    let maxOverlap = 0;

    for (const target of clickableElements) {
        const overlap = calculateOverlap(target, cursorPos.x, cursorPos.y);
        if (overlap > 0) {
            if (overlap > maxOverlap) {
                maxOverlap = overlap;
                bestTarget = target;
            }
        }
    }
    const currentTarget = bestTarget;

    if (currentTarget) {
        if (currentTarget !== lastClickableTargetRef.current) {
            clearTimeout(dwellTimerRef.current);
            lastClickableTargetRef.current = currentTarget;
            setIsDwellHovering(true);
            
            dwellTimerRef.current = setTimeout(() => {
                if (cooldownRef.current) return;
                cooldownRef.current = true;
                
                // [추가] 클릭 잠금 시작 (3초)
                clickLockRef.current = true;
                setTimeout(() => {
                    cooldownRef.current = false;
                    clickLockRef.current = false; // 3초 후 잠금 해제
                }, LOCK_DURATION_MS);

                if (currentTarget) {
                    // **원상복구: dispatchEvent(mouseEvent)를 실행합니다.**
                    // 기존의 currentTarget.click()은 제거하여 이중 클릭을 방지합니다.
                    
                    /*
                    if (typeof currentTarget.click === 'function') {
                        currentTarget.click(); 
                    }
                    */
                    
                    const mouseEvent = new MouseEvent('click', {
                        view: window,
                        bubbles: true, 
                        cancelable: true
                    });
                    currentTarget.dispatchEvent(mouseEvent);
                }
                lastClickableTargetRef.current = null;
                dwellTimerRef.current = null;
                setIsDwellHovering(false); 
            }, DWELL_TIME_MS);
        }
    } else {
        clearTimeout(dwellTimerRef.current);
        dwellTimerRef.current = null;
        lastClickableTargetRef.current = null;
        setIsDwellHovering(false); 
    }
  }, [cursorPos, isEnabled, calculateOverlap]);

  useEffect(() => {
    const body = document.body;
    if (isDwellHovering) body.classList.add('dwell-hover');
    else body.classList.remove('dwell-hover');
    return () => body.classList.remove('dwell-hover');
  }, [isDwellHovering]); 
}

// ▼▼▼ [1.5] 스크롤 제어 훅 (가속/감속 포함) ▼▼▼
function useScrollControl() {
  const scrollIntervalRef = useRef(null);
  const scrollStepRef = useRef(0);
  const scrollDirectionRef = useRef(null);
  
  const INITIAL_STEP = 1.0;
  const MAX_STEP = 10.0;
  const ACCELERATION_RATE = 0.5;

  const startScroll = useCallback((direction) => {
    if (scrollIntervalRef.current) return;
    
    scrollDirectionRef.current = direction;
    scrollStepRef.current = INITIAL_STEP;

    const scrollLoop = () => {
      const directionFactor = direction === 'up' ? -1 : 1;
      const distance = scrollStepRef.current * directionFactor;

      window.scrollBy(0, distance);

      if (scrollStepRef.current < MAX_STEP) {
        scrollStepRef.current = Math.min(MAX_STEP, scrollStepRef.current + ACCELERATION_RATE);
      }
    };
    
    scrollIntervalRef.current = setInterval(scrollLoop, 25); 
  }, []);

  const stopScroll = useCallback(() => {
    if (scrollIntervalRef.current) {
      clearInterval(scrollIntervalRef.current);
      scrollIntervalRef.current = null;
      scrollStepRef.current = 0;
      scrollDirectionRef.current = null;
    }
  }, []);

  useEffect(() => stopScroll, [stopScroll]);

  return { startScroll, stopScroll };
}


// ▼▼▼ [1.6] 드웰 스크롤 훅 (화살표 감지 기반) ▼▼▼
function useDwellScroll(cursorPos, isEnabled, viewerMode, startScroll, stopScroll) {
  const lastHoveredDirectionRef = useRef(null); 
  
  useEffect(() => {
    // 1. 기능 비활성 조건
    if (!isEnabled || viewerMode !== 'scroll' || cursorPos.x === -100) {
      stopScroll();
      lastHoveredDirectionRef.current = null;
      return;
    }

    // 2. 현재 커서 위치에 있는 DOM 요소들 가져오기
    const elements = document.elementsFromPoint(cursorPos.x, cursorPos.y);
    
    // 3. 그 중에서 scroll-arrow (위/아래 화살표) 찾기
    const arrow = elements.find(el => el.classList && el.classList.contains('scroll-arrow'));

    if (!arrow) {
      // 화살표 위가 아니면 스크롤 중지
      stopScroll();
      lastHoveredDirectionRef.current = null;
      return;
    }

    // 4. 어떤 화살표인지에 따라 방향 결정
    let newDirection = null;
    if (arrow.classList.contains('up-arrow')) {
      newDirection = 'up';
    } else if (arrow.classList.contains('down-arrow')) {
      newDirection = 'down';
    }

    if (newDirection && newDirection !== lastHoveredDirectionRef.current) {
      // 새로운 방향이 감지되면 스크롤 시작
      stopScroll();
      startScroll(newDirection);
      lastHoveredDirectionRef.current = newDirection;
    } else if (!newDirection) {
      // 감지된 방향이 없으면 스크롤 중지
      stopScroll();
      lastHoveredDirectionRef.current = null;
    }
    
  }, [cursorPos.x, cursorPos.y, isEnabled, viewerMode, startScroll, stopScroll]);
}

// ▼▼▼ [3] 툴바 자동 숨김 로직 (마우스/트래킹 기반) - 수정됨: 마우스/트래킹 OR 조건 구현 및 통합 ▼▼▼
function useToolbarVisibility(isTracking, cursorPos, isSettingsOpen, isChapterListOpen) {
  const [isToolbarVisible, setIsToolbarVisible] = useState(true);
  const toolbarTimerRef = useRef(null);
  const mouseYRef = useRef(window.innerHeight / 2); // 마우스 Y 좌표 추적
  const BOUNDARY_PX = 150; // 상/하단 툴바 활성화 영역 (150px)
  
  // 숨김 타이머 (사용하지 않지만, 클린업을 위해 남겨둠)
  const startHideTimer = useCallback(() => {
    clearTimeout(toolbarTimerRef.current);
    toolbarTimerRef.current = setTimeout(() => {
      // 툴바 숨김 실행 (여기서 isToolbarVisible(false)를 직접 호출하지 않습니다)
    }, 2500); 
  }, []); 

  // 마우스 위치 업데이트 및 툴바 표시/숨김 판단
  const checkVisibility = useCallback((currentMouseY, currentTrackingY) => {
      
      if (isSettingsOpen || isChapterListOpen) {
          setIsToolbarVisible(true);
          clearTimeout(toolbarTimerRef.current);
          return;
      }

      const topBoundary = BOUNDARY_PX;
      const bottomBoundary = window.innerHeight - BOUNDARY_PX;

      // 마우스가 유효하고 경계에 있는지 확인
      const isMouseNearBoundary = currentMouseY < topBoundary || currentMouseY > bottomBoundary;
      
      // 트래킹이 유효하고 경계에 있는지 확인
      const isTrackingNearBoundary = isTracking && currentTrackingY !== -100 && 
                                     (currentTrackingY < topBoundary || currentTrackingY > bottomBoundary);

      // 툴바 표시 조건: 마우스 OR 트래킹 커서가 경계에 있을 때
      if (isMouseNearBoundary || isTrackingNearBoundary) {
          if (!isToolbarVisible) {
              setIsToolbarVisible(true);
          }
          clearTimeout(toolbarTimerRef.current);
      } else {
          // 툴바 숨김 조건: 마우스 AND (트래킹이 켜져있다면 트래킹 커서도) 중앙에 있을 때
          
          // 트래킹이 켜져있다면 트래킹 커서도 중앙에 있는지 확인
          const isTrackingInCenter = !isTracking || currentTrackingY === -100 || 
                                    (currentTrackingY >= topBoundary && currentTrackingY <= bottomBoundary);

          // 마우스가 중앙에 있고 AND 트래킹도 중앙에 있을 때만 숨김
          const isAllInCenter = (currentMouseY >= topBoundary && currentMouseY <= bottomBoundary) && isTrackingInCenter;

          if (isToolbarVisible && isAllInCenter) {
              clearTimeout(toolbarTimerRef.current);
              setIsToolbarVisible(false);
          }
      }
  }, [isTracking, isSettingsOpen, isChapterListOpen, isToolbarVisible]);


  useEffect(() => {
      // 1. 마우스 이벤트 핸들러
      const handleMouseMove = (e) => {
          mouseYRef.current = e.clientY;
          checkVisibility(e.clientY, cursorPos.y);
      };
      
      window.addEventListener('mousemove', handleMouseMove);

      // 2. 트래킹 커서 위치 변경 시 체크 (마우스 위치는 ref에서 가져옴)
      checkVisibility(mouseYRef.current, cursorPos.y);

      // 3. 클린업
      return () => {
          clearTimeout(toolbarTimerRef.current);
          window.removeEventListener('mousemove', handleMouseMove);
      };
  }, [
    isTracking, 
    cursorPos.y, // Y 좌표 변경 시 재실행
    isSettingsOpen, 
    isChapterListOpen, 
    isToolbarVisible, 
    checkVisibility // checkVisibility는 useCallback에 종속
  ]); 

  // 마운트 시 한번은 숨겨진 상태로 시작하도록 설정
  useEffect(() => {
      if (!isSettingsOpen && !isChapterListOpen && isToolbarVisible) {
          setIsToolbarVisible(false);
      }
  }, [isSettingsOpen, isChapterListOpen]);

  return isToolbarVisible;
}


// ▼▼▼ [4] 메인 컴포넌트 ▼▼▼
function Viewer({ 
  chapterData, onPrev, onNext, onToList, 
  allChapters = [], onSelectChapter = (id) => console.log('선택된 챕터 ID:', id),
  novelCoverImageUrl,
  onBingeEnd 
}) {
  // 🔑 [수정] useContext를 사용하여 user 객체 가져오기 (오류 해결)
  const { user } = useContext(AuthContext); 
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isChapterListOpen, setIsChapterListOpen] = useState(false);
  
  // ▼▼▼ [TTS 설정 저장 및 불러오기] ▼▼▼
  const [ttsVoice, setTtsVoice] = useState(() => {
    const saved = localStorage.getItem(TTS_SETTINGS_KEY);
    return saved ? JSON.parse(saved).voice : 'onyx'; 
  });

  const [ttsSpeed, setTtsSpeed] = useState(() => {
    const saved = localStorage.getItem(TTS_SETTINGS_KEY);
    // 저장된 값을 숫자로 파싱 (안정성 확보)
    return saved ? parseFloat(JSON.parse(saved).speed) : 1.2; 
  });

  // TTS 설정 변경 시 자동 저장
  useEffect(() => {
    localStorage.setItem(TTS_SETTINGS_KEY, JSON.stringify({ voice: ttsVoice, speed: ttsSpeed }));
  }, [ttsVoice, ttsSpeed]);

  const [isLoadingTTS, setIsLoadingTTS] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // ▼▼▼ [병렬 처리 상태 관리] ▼▼▼
  const [audioQueue, setAudioQueue] = useState([]); 
  
  const abortControllerRef = useRef(null); 
  const audioRef = useRef(new Audio());
  
  // 일반 설정 (저장/불러오기)
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem(SETTINGS_KEY);
    const defaults = {
      theme: 'lightgreen', font: 'kopub', fontSize: 18, lineHeight: 1.8,
      fontWeight: '400', textColor: '#3a4a3a',
      customBackgroundColor: '#e9f5e9', customTextColor: '#3a4a3a',
      isDarkMode: false,
    };
    return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
  });

  // 고급 설정 (저장/불러오기)
  const [advancedSettings, setAdvancedSettings] = useState(() => {
    const saved = localStorage.getItem(ADVANCED_SETTINGS_KEY);
    const defaults = {
      illustration: 'show', viewerMode: 'scroll', pageEffect: 'on',
      bingeRead: 'off', bingeReadSpeed: 1.0, navBookmark: 'on',
      tts: 'off', bgm: 'off', backgroundImage: 'off',
      eyeTracking: 'off', headTrackingSensitivity: 2.6, headTrackingSmoothFactor: 1.0,
    };
    return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
  });

  // 북마크 (저장/불러오기)
  const [bookmarks, setBookmarks] = useState(() => {
    const saved = localStorage.getItem(BOOKMARKS_KEY);
    return saved ? JSON.parse(saved) : {};
  });
  const [isBookmarked, setIsBookmarked] = useState(false);

  const bgmAudioRef = useRef(null);
  const bingeReadIntervalRef = useRef(null);

  // ▼▼▼ [새로 추가된 스크롤 제어 훅] ▼▼▼
  const { startScroll, stopScroll } = useScrollControl();

  const { cursorPos, isTracking } = useHeadTracking(
    advancedSettings.eyeTracking === 'on',
    advancedSettings.headTrackingSensitivity,
    advancedSettings.headTrackingSmoothFactor
  );
  useDwellClick(cursorPos, advancedSettings.eyeTracking === 'on');
  
  // ▼▼▼ [새로 추가된 드웰 스크롤 훅 연결] ▼▼▼
  useDwellScroll(
    cursorPos, 
    advancedSettings.eyeTracking === 'on', 
    advancedSettings.viewerMode,
    startScroll,
    stopScroll
  );
  
  // 툴바 상태를 새로운 훅에서 가져옴
  const isToolbarVisible = useToolbarVisibility(
    advancedSettings.eyeTracking === 'on', 
    cursorPos,
    isSettingsOpen,
    isChapterListOpen
  );
  // 자동 숨김 기능으로 변경되어 더 이상 사용되지 않음
  const setIsToolbarVisible = () => {}; 

  // 설정값 변경 시 저장
  useEffect(() => { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); }, [settings]);
  useEffect(() => { localStorage.setItem(ADVANCED_SETTINGS_KEY, JSON.stringify(advancedSettings)); }, [advancedSettings]);
  useEffect(() => { localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks)); }, [bookmarks]);
  useEffect(() => { if (!chapterData) return; setIsBookmarked(!!bookmarks[chapterData.title]); }, [bookmarks, chapterData]);

  const updateSetting = (key, value) => setSettings(prev => ({ ...prev, [key]: value }));
  const updateAdvancedSetting = (key, value) => {
    if (key === 'tts' && value === 'off') {
        handleStopTTS(); 
    }
    if (key === 'bgm' && value === 'off') {
      if (bgmAudioRef.current) bgmAudioRef.current.pause();
    }
    setAdvancedSettings(prev => ({ ...prev, [key]: value }));
  };

  const toggleSettings = () => {
    setIsSettingsOpen(prev => !prev);
    if (!isSettingsOpen) setIsChapterListOpen(false);
  };

  // BGM
  useEffect(() => {
    const bgmUrl = chapterData?.bgm; 
    if (!bgmAudioRef.current && bgmUrl) {
      bgmAudioRef.current = new Audio(bgmUrl);
      bgmAudioRef.current.loop = true;
      bgmAudioRef.current.volume = 0.3;
    }
    if (bgmAudioRef.current) {
      if (advancedSettings.bgm === 'on' && bgmUrl) {
        bgmAudioRef.current.play().catch(e => console.warn("BGM 차단됨", e));
      } else {
        bgmAudioRef.current.pause();
      }
    }
    return () => {
      if (bgmAudioRef.current) {
        bgmAudioRef.current.pause();
        bgmAudioRef.current = null;
      }
    };
  }, [advancedSettings.bgm, chapterData]);

  // TTS 로직 (Chunking - 500자)
  const splitTextIntoChunks = (text) => {
    const MAX_CHUNK_LENGTH = 500; 

    // 문장 단위로 분할
    const sentences = text.match(/[^.!?]+[.!?]+[\s"']*/g) || [text]; 
    const chunks = [];
    
    let currentChunk = "";
    for (const sentence of sentences) {
        // 현재 청크 + 새 문장의 길이가 MAX_CHUNK_LENGTH를 초과하면
        if ((currentChunk + sentence).length > MAX_CHUNK_LENGTH && currentChunk.length > 0) {
            chunks.push(currentChunk);
            currentChunk = sentence;
        } else {
            currentChunk += sentence;
        }
    }
    if (currentChunk) chunks.push(currentChunk);
    return chunks;
  };
  
  // 오디오 재생 함수 (URL 해제 지연 로직 포함)
  const playAudio = (url) => {
      if (!audioRef.current) return;
      
      // 이전 URL 해제 지연
      if (audioRef.current.src && audioRef.current.src.startsWith('blob:')) {
          const urlToRevoke = audioRef.current.src;
          
          setTimeout(() => {
              try {
                  URL.revokeObjectURL(urlToRevoke);
              } catch (e) {
                  console.warn("Error during delayed Blob revocation:", e);
              }
          }, 50); 
      }
      
      // 새 URL 설정 및 재생
      audioRef.current.src = url;
      audioRef.current.play().catch(() => {});
  };

  // ▼▼▼ [TTS API 호출 및 큐 처리 로직 - HD 모델 병렬 처리] ▼▼▼
  const processTTSQueue = async (chunks, signal) => {
    const baseUrl = import.meta.env.VITE_API_BASE_URL;
    
    setIsLoadingTTS(true); 
    
    // Promise.all을 사용하여 모든 청크에 대한 API 요청을 병렬로 보냅니다.
    const audioPromises = chunks.map(async (chunk, index) => {
        if (signal.aborted) throw new Error('Error');
        
        try {
            const response = await fetch(`${baseUrl}/tts/openai`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: chunk,
                    voice: ttsVoice,
                    speed: ttsSpeed, 
                    model: 'tts-1-hd' // HD 모델 사용
                }),
                signal: signal
            });

            if (!response.ok) throw new Error('TTS API Error');
            
            const blob = await response.blob();
            const audioUrl = URL.createObjectURL(blob);
            
            if (signal.aborted) {
                URL.revokeObjectURL(audioUrl);
                throw new Error('Error');
            }
            return audioUrl;
        } catch (err) {
            // 개별 청크 요청 실패 시 에러 처리
            if (err.name !== 'AbortError') console.error(`TTS Chunk ${index} Error:`, err);
            throw err;
        }
    });

    try {
        const results = await Promise.all(audioPromises);
        
        // 모든 결과가 성공적으로 도착하면 큐에 한 번에 설정합니다.
        setAudioQueue(prev => [...prev, ...results]);
    } catch (err) {
        // Promise.all 중 하나라도 실패하면 전체 TTS 중지
        if (err.message !== 'AbortError') {
            handleStopTTS();
        }
    } finally {
        setIsLoadingTTS(false); 
    }
  };


  const handlePlayTTS = async () => {
    if (!chapterData || !chapterData.content) return;
    
    // 일시정지 상태라면 이어서 재생
    if (isPaused && audioRef.current.src && !audioRef.current.ended) {
        audioRef.current.play();
        setIsPaused(false);
        setIsSpeaking(true);
        return;
    }
    
    if (isSpeaking && !isPaused) return; 

    handleStopTTS(); 
    
    setIsSpeaking(true);
    setIsPaused(false);
    abortControllerRef.current = new AbortController();
    
    const textContent = (new DOMParser())
        .parseFromString(chapterData.content, "text/html")
        .documentElement.textContent;
    
    const textChunks = splitTextIntoChunks(textContent);
    
    // 1. API 요청 및 큐 처리 로직 (병렬 처리)
    await processTTSQueue(textChunks, abortControllerRef.current.signal);
    
    // 2. processTTSQueue가 완료된 후, 큐에 오디오가 있다면 첫 번째 오디오 재생
    setAudioQueue(prev => {
        if (prev.length > 0) {
            const [firstUrl, ...rest] = prev;
            playAudio(firstUrl); 
            return rest;
        } else {
            // 오디오를 가져오지 못했거나 텍스트가 비어있다면 상태 초기화
            setIsSpeaking(false); 
            setIsLoadingTTS(false);
            return [];
        }
    });
  };

  const handlePauseTTS = () => {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setIsPaused(true);
    }
  };

  // ▼▼▼ [정지 함수 (클린업 로직)] ▼▼▼
  const handleStopTTS = () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    if (audioRef.current) {
        audioRef.current.pause();
        // 현재 재생 중인 오디오 URL 해제
        if (audioRef.current.src && audioRef.current.src.startsWith('blob:')) {
            URL.revokeObjectURL(audioRef.current.src); 
        }
        audioRef.current.src = "";
    }
    // 큐에 남아있는 오디오 URL들 모두 해제
    setAudioQueue(prev => {
        prev.forEach(url => {
            if (url && url.startsWith('blob:')) {
               URL.revokeObjectURL(url);
            }
        });
        return [];
    });
    setIsSpeaking(false);
    setIsPaused(false);
    setIsLoadingTTS(false);
  };

  // ▼▼▼ [오디오 재생 종료 이벤트 핸들러 (연속 재생)] ▼▼▼
  useEffect(() => {
    const audioEl = audioRef.current;
    
    const handleEnded = () => {
        // playAudio 함수에서 URL 해제를 담당합니다.

        setAudioQueue(prev => {
            if (prev.length > 0) {
                const [nextUrl, ...rest] = prev;
                playAudio(nextUrl); 
                return rest;
            } else {
                // 큐가 비었다면 재생 상태 초기화
                setIsSpeaking(false);
                setIsPaused(false);
                return [];
            }
        });
    };

    if (audioEl) {
        // useEffect의 의존성 배열에 audioQueue를 포함하여, 큐가 변경될 때마다 핸들러가 갱신됩니다.
        audioEl.addEventListener('ended', handleEnded);
    }
    return () => {
        if (audioEl) audioEl.removeEventListener('ended', handleEnded);
    };
  }, [audioQueue]); 

  useEffect(() => {
    return () => {
        handleStopTTS();
    };
  }, []);

  // ▼▼▼ [우클릭 방지 핸들러] ▼▼▼
  const handleContextMenu = (e) => {
    e.preventDefault();
    alert("마우스 우클릭이 불가능 합니다.");
  };

  const viewerThemeClass = `viewer-container theme-${settings.theme} font-${settings.font} ${
    settings.isDarkMode ? 'dark-mode' : ''
  } ${
    advancedSettings.viewerMode === 'page' ? 'view-mode-page' : ''
  } ${
    advancedSettings.backgroundImage === 'on' ? 'background-image-on' : ''
  }`;

  const viewerContainerStyle = {};
  if (settings.theme === 'custom') viewerContainerStyle.backgroundColor = settings.customBackgroundColor;
  if (advancedSettings.backgroundImage === 'on' && chapterData && chapterData.images) {
    viewerContainerStyle.backgroundImage = `url(${chapterData.images})`;
    viewerContainerStyle.backgroundRepeat = 'no-repeat';
    viewerContainerStyle.backgroundSize = 'cover';
    viewerContainerStyle.backgroundPosition = 'center center';
    viewerContainerStyle.backgroundAttachment = 'fixed';
  }

  if (!chapterData) return <div className="viewer-container">데이터를 불러오는 중...</div>;

  // 💖 회차 좋아요 상태 및 카운트 State 정의 (Viewer 함수 내에서)
  const [chapterLiked, setChapterLiked] = useState(false);
  const [chapterLikeCount, setChapterLikeCount] = useState(0);

  // 💖 chapterData가 변경될 때마다 좋아요 상태 초기화 (초기값 반영)
  useEffect(() => {
    if (chapterData) {
      // chapterData에 isLiked(사용자가 좋아요를 눌렀는지 여부)와 likes(총 좋아요 수) 필드가 있다고 가정
      setChapterLiked(chapterData.isLiked || false); 
      setChapterLikeCount(chapterData.likeCount || 0);
    }
  }, [chapterData]);

  // 💖 추천 버튼 클릭 핸들러 (API 호출 및 UI 업데이트)
  const handleToggleChapterLike = useCallback(async () => {
    if (!user) { // ⬅️ user 변수가 이제 정의되어 오류 없이 실행됩니다.
        alert('추천을 누르려면 로그인이 필요합니다.');
        return;
    }
    if (!chapterData || !chapterData._id) return;
    
    try {
      // API 호출 (toggleLike는 chapterId와 type을 받음)
      const result = await toggleLike('chapter', chapterData._id); 

      // ✅ 디버그 로그 추가 (문제 해결을 위해 남겨둡니다)
      console.log('API Toggle Result:', result); 
      
      if (!result || result.liked === undefined || result.likesCount === undefined) {
          // API 응답 형식이 잘못되었을 경우, 오류 처리
          alert('추천 서버 응답 형식이 잘못되었습니다. (API Response Error)');
          return;
      }

      // UI 상태 즉시 업데이트
      const newStatus = result.liked; // API 응답의 liked 상태 사용
      const newCount = result.likesCount; 
      
      setChapterLiked(newStatus);
      setChapterLikeCount(newCount);
      
    } catch (error) {
      console.error("Failed to toggle chapter like:", error);
      alert('추천 처리 중 오류가 발생했습니다. (로그인 상태 확인)'); 
    }
  }, [chapterData, chapterLiked, chapterLikeCount, user]);

  return (
    // 우클릭 방지 적용
    <div className="viewer-content no-copy" onContextMenu={handleContextMenu}>
      <div className={viewerThemeClass} style={viewerContainerStyle}>
        <div 
          className={`fake-cursor ${isTracking ? 'visible' : ''}`}
          style={{ transform: `translate(${cursorPos.x - 10}px, ${cursorPos.y - 10}px)` }}
        />

        <ViewerContent 
          chapterData={chapterData}
          settings={settings}
          advancedSettings={advancedSettings}
          updateAdvancedSetting={updateAdvancedSetting}
          bookmarks={bookmarks}
          setBookmarks={setBookmarks}
          isBookmarked={isBookmarked}
          onToList={onToList}
          onPrev={onPrev}
          onNext={onNext}
          onSelectChapter={onSelectChapter}
          allChapters={allChapters}
          novelCoverImageUrl={novelCoverImageUrl}
          isSettingsOpen={isSettingsOpen}
          setIsSettingsOpen={setIsSettingsOpen}
          toggleSettings={toggleSettings}
          isChapterListOpen={isChapterListOpen}
          setIsChapterListOpen={setIsChapterListOpen}
          isToolbarVisible={isToolbarVisible}
          setIsToolbarVisible={setIsToolbarVisible}
          isTracking={isTracking}
          bingeReadIntervalRef={bingeReadIntervalRef}
          onBingeEnd={onBingeEnd}
          
          // ✅ 새로 추가된 추천 관련 Props
          chapterLiked={chapterLiked}
          chapterLikeCount={chapterLikeCount}
          onToggleChapterLike={handleToggleChapterLike}
        />

        {isSettingsOpen && (
          <ViewerSettings 
            settings={settings}
            updateSetting={updateSetting}
            advancedSettings={advancedSettings}
            updateAdvancedSetting={updateAdvancedSetting}
            bookmarks={bookmarks}
            isSpeaking={isSpeaking}
            isPaused={isPaused}
            handlePlayTTS={handlePlayTTS}
            handlePauseTTS={handlePauseTTS}
            handleStopTTS={handleStopTTS}
            onClose={() => setIsSettingsOpen(false)}
            
            ttsVoice={ttsVoice}
            setTtsVoice={setTtsVoice}
            ttsSpeed={ttsSpeed}
            setTtsSpeed={setTtsSpeed}
            isLoadingTTS={isLoadingTTS} 
          />
        )}
      </div>
    </div>
  );
}

export default Viewer;