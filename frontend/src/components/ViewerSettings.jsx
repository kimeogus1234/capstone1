import React, { useState, useRef } from 'react';
import { SketchPicker } from 'react-color';
import { IoSettingsSharp, IoPlaySharp, IoPauseSharp, IoStopSharp } from 'react-icons/io5'; 
import './ViewerSettings.css';

function ViewerSettings({ 
  settings, updateSetting, 
  advancedSettings, updateAdvancedSetting, 
  bookmarks, 
  isSpeaking, isPaused,
  handlePlayTTS, handlePauseTTS, handleStopTTS,
  onClose,
  ttsVoice, setTtsVoice,
  ttsSpeed, setTtsSpeed, 
  isLoadingTTS 
}) {
  const [activeTab, setActiveTab] = useState('general');
  const [pickerState, setPickerState] = useState({ visible: false, target: null, top: 0, left: 0 });
  const [expandedSettings, setExpandedSettings] = useState({
    fontSize: false, lineHeight: false, bingeReadSpeed: false, headTrackingSensitivity: false,
  });
  const settingsPanelRef = useRef(null);

  const handleGearClick = (target) => {
    const panel = settingsPanelRef.current;
    if (!panel) return;
    const panelRect = panel.getBoundingClientRect();
    const pickerWidth = 220; const gap = 8;
    if (pickerState.visible && pickerState.target === target) {
      setPickerState({ ...pickerState, visible: false });
    } else {
      setPickerState({ visible: true, target: target, top: panelRect.top, left: panelRect.left - pickerWidth - gap });
      setExpandedSettings({ fontSize: false, lineHeight: false, bingeReadSpeed: false, headTrackingSensitivity: false });
    }
  };

  const handleColorChange = (color) => {
    const newColor = color.hex;
    if (pickerState.target === 'background') {
      updateSetting('theme', 'custom'); updateSetting('customBackgroundColor', newColor);
    } else if (pickerState.target === 'text') {
      updateSetting('textColor', newColor); updateSetting('customTextColor', newColor);
    }
  };

  const toggleAdvancedUI = (target) => {
    setExpandedSettings(prev => ({ ...prev, [target]: !prev[target] }));
    setPickerState({ ...pickerState, visible: false });
  };

  const changeTheme = (themeName) => {
    updateSetting('theme', themeName); setPickerState({ ...pickerState, visible: false });
  };

  const renderAdvancedControls = (target) => {
    if (!expandedSettings[target]) return null;
    let config, value, handleUpdate;
    
    if (target === 'fontSize' || target === 'lineHeight') {
      config = {
        fontSize: { min: 10, max: 30, step: 1, format: (val) => `${val}px` },
        lineHeight: { min: 1.0, max: 3.0, step: 0.1, format: (val) => `${(val * 100).toFixed(0)}%` }
      }[target];
      value = parseFloat(settings[target]);
      handleUpdate = (val) => {
        const numericVal = parseFloat(val);
        if (isNaN(numericVal)) return;
        const clampedVal = Math.max(config.min, Math.min(config.max, numericVal));
        updateSetting(target, clampedVal);
      };
    } else if (target === 'bingeReadSpeed') {
      config = { min: 0.5, max: 3.0, step: 0.1, format: (val) => `${val.toFixed(1)}배` };
      value = parseFloat(advancedSettings.bingeReadSpeed);
      handleUpdate = (val) => {
        const numericVal = parseFloat(val);
        if (isNaN(numericVal)) return;
        const clampedVal = Math.max(config.min, Math.min(config.max, numericVal));
        updateAdvancedSetting('bingeReadSpeed', clampedVal);
      };
    
    } else if (target === 'headTrackingSensitivity') {
      const senseVal = advancedSettings.headTrackingSensitivity;
      const smoothVal = advancedSettings.headTrackingSmoothFactor;

      const updateSense = (val) => {
          const clamped = Math.max(0.5, Math.min(5.0, parseFloat(val.toFixed(1))));
          updateAdvancedSetting('headTrackingSensitivity', clamped);
      };
      const updateSmooth = (val) => {
          const clamped = Math.max(0.05, Math.min(1.0, parseFloat(val.toFixed(2))));
          updateAdvancedSetting('headTrackingSmoothFactor', clamped);
      };

      return (
        <div className="advanced-controls-inline head-tracking-container">
            {/* 1번째 줄: 감도 */}
            <div className="ht-row">
                <span className="ht-label">감도</span>
                <div className="adv-controls novelpia-style"> 
                  <button className="adv-btn" onClick={() => updateSense(senseVal - 0.1)}>▼</button>
                  <div className="adv-display novelpia-display">{senseVal.toFixed(1)}</div>
                  <button className="adv-btn" onClick={() => updateSense(senseVal + 0.1)}>▲</button>
                </div>
            </div>

            {/* 2번째 줄: 반응 속도 */}
            <div className="ht-row">
                <span className="ht-label">반응</span>
                <div className="adv-controls novelpia-style"> 
                  <button className="adv-btn" onClick={() => updateSmooth(smoothVal - 0.05)}>▼</button>
                  <div className="adv-display novelpia-display">{smoothVal.toFixed(2)}</div>
                  <button className="adv-btn" onClick={() => updateSmooth(smoothVal + 0.05)}>▲</button>
                </div>
            </div>
        </div>
      );
    } else { return null; }
    
    const { step, format } = config;
    const decrement = () => handleUpdate(value - step);
    const increment = () => handleUpdate(value + step);
    const displayContent = (target === 'fontSize') ? '가A' : format(value);
    
    return (
      <div className="advanced-controls-inline">
        <div className="adv-controls novelpia-style"> 
          <button className="adv-btn" onClick={decrement}>▼</button>
          <div className="adv-display novelpia-display">{displayContent}</div>
          <button className="adv-btn" onClick={increment}>▲</button>
        </div>
      </div>
    );
  };

  const renderTtsSpeedControl = () => {
    const updateSpeed = (val) => {
      const clamped = Math.max(0.5, Math.min(2.0, parseFloat(val.toFixed(1))));
      setTtsSpeed(clamped);
    };

    return (
      <div className="setting-group" style={{ alignItems: 'center', marginTop: '20px', marginBottom: '15px' }}>
        <label style={{ marginTop: '2px' }}>읽기 속도</label> 
        
        <div className="adv-controls novelpia-style" style={{ flex: 1 }}> 
          <button className="adv-btn" onClick={() => updateSpeed(ttsSpeed - 0.1)}>▼</button>
          <div className="adv-display novelpia-display">
            {ttsSpeed.toFixed(1)}배
          </div>
          <button className="adv-btn" onClick={() => updateSpeed(ttsSpeed + 0.1)}>▲</button>
        </div>
      </div>
    );
  };

  return (
    <aside className="settings-panel" ref={settingsPanelRef}>
      <div className="tabs">
        <button className={`tab ${activeTab === 'general' ? 'active' : ''}`} onClick={() => setActiveTab('general')}>일반설정</button>
        <button className={`tab ${activeTab === 'advanced' ? 'active' : ''}`} onClick={() => setActiveTab('advanced')}>고급설정</button>
        <button className={`tab ${activeTab === 'special' ? 'active' : ''}`} onClick={() => setActiveTab('special')}>특수 설정</button>
      </div>
      
      <div className="settings-content">
        {activeTab === 'general' && (
          <>
            <div className="setting-group">
              <label>폰트</label>
              <div className="button-group wide">
                {['kopub', 'noto', 'gowun', 'yeonsung', 'jua'].map(f => (
                  <button key={f} className={`font-btn-${f} ${settings.font === f ? 'active' : ''}`} onClick={() => updateSetting('font', f)}>
                    {{kopub:'기본', noto:'고딕', gowun:'명조', yeonsung:'연성', jua:'주아'}[f]}
                  </button>
                ))}
              </div>
            </div>
            <div className="setting-group">
              <label>배경색상</label>
              <div className="color-picker">
                {['white', 'lightgray', 'sepia', 'lightgreen'].map(t => (
                  <div key={t} className={`color-dot ${t} ${settings.theme === t ? 'active' : ''}`} onClick={() => changeTheme(t)}></div>
                ))}
                <button className="settings-btn custom-color" onClick={() => handleGearClick('background')} style={{ backgroundColor: settings.customBackgroundColor }}>
                  <IoSettingsSharp />
                </button>
              </div>
            </div>
            <div className="setting-group">
              <label>글자색상</label>
              <div className="color-picker">
                {[
                  {name:'black-text', val:'#000000'}, {name:'darkgray-text', val:'#333333'},
                  {name:'brown-text', val:'#5d4037'}, {name:'darkgreen-text', val:'#3a4a3a'}
                ].map(c => (
                  <div key={c.name} className={`color-dot ${c.name} ${settings.textColor === c.val ? 'active' : ''}`} onClick={() => updateSetting('textColor', c.val)}></div>
                ))}
                <button className="settings-btn custom-color" onClick={() => handleGearClick('text')} style={{ backgroundColor: settings.customTextColor }}>
                  <IoSettingsSharp />
                </button>
              </div>
            </div>
            <div className="setting-group">
              <label>글자크기</label> 
              <div className="button-group wide">
                {[16, 18, 20, 22].map(s => (
                  <button key={s} onClick={() => updateSetting('fontSize', s)} className={`font-size-btn font-size-${s} ${settings.fontSize === s ? 'active' : ''}`}>가</button>
                ))}
                <button className={`settings-btn settings-btn-large ${expandedSettings.fontSize ? 'active' : ''}`} onClick={() => toggleAdvancedUI('fontSize')}>
                  <IoSettingsSharp />
                </button>
              </div>
            </div>
            {renderAdvancedControls('fontSize')} 
            <div className="setting-group">
              <label>줄간격(%)</label>
              <div className="button-group wide">
                {[1.3, 1.6, 2.0, 2.5].map(l => (
                  <button key={l} onClick={() => updateSetting('lineHeight', l)} className={settings.lineHeight === l ? 'active' : ''}>{l*100}</button>
                ))}
                <button className={`settings-btn settings-btn-large ${expandedSettings.lineHeight ? 'active' : ''}`} onClick={() => toggleAdvancedUI('lineHeight')}>
                  <IoSettingsSharp />
                </button>
              </div>
            </div>
            {renderAdvancedControls('lineHeight')}
            <div className="setting-group">
              <label>글자두께</label>
              <div className="button-group wide">
                 {['400','500','600','700','800'].map((w, i) => (
                   <button key={w} className={`font-weight-btn fw-step-${i+1} ${settings.fontWeight === w ? 'active' : ''}`} onClick={() => updateSetting('fontWeight', w)}>벨</button>
                 ))}
              </div>
            </div>
            <div className="setting-group">
              <label>다크모드</label>
              <div className="button-group text-options">
                <button className={!settings.isDarkMode ? 'active' : ''} onClick={() => updateSetting('isDarkMode', false)}>미사용</button>
                <button className={settings.isDarkMode ? 'active' : ''} onClick={() => updateSetting('isDarkMode', true)}>사용</button>
              </div>
            </div>
          </>
        )}
        
        {activeTab === 'advanced' && (
          <>
            <div className="setting-group">
              <label>일러스트</label>
              <div className="button-group text-options">
                <button className={advancedSettings.illustration === 'hide' ? 'active' : ''} onClick={() => updateAdvancedSetting('illustration', 'hide')}>감추기</button>
                <button className={advancedSettings.illustration === 'show' ? 'active' : ''} onClick={() => updateAdvancedSetting('illustration', 'show')}>보이기</button>
              </div>
            </div>
            <div className="setting-group">
              <label>뷰어방식</label>
              <div className="button-group text-options">
                <button className={advancedSettings.viewerMode === 'scroll' ? 'active' : ''} onClick={() => updateAdvancedSetting('viewerMode', 'scroll')}>스크롤 방식</button>
                <button className={advancedSettings.viewerMode === 'page' ? 'active' : ''} onClick={() => updateAdvancedSetting('viewerMode', 'page')}>페이지 방식</button>
              </div>
            </div>
            <div className="setting-group">
              <label>배경화면</label>
              <div className="button-group text-options">
                <button className={advancedSettings.backgroundImage === 'off' ? 'active' : ''} onClick={() => updateAdvancedSetting('backgroundImage', 'off')}>미사용</button>
                <button className={advancedSettings.backgroundImage === 'on' ? 'active' : ''} onClick={() => updateAdvancedSetting('backgroundImage', 'on')}>사용</button>
              </div>
            </div>
            <div className="setting-group">
              <label>페이지 효과</label>
              <div className="button-group text-options">
                <button className={advancedSettings.pageEffect === 'off' ? 'active' : ''} onClick={() => updateAdvancedSetting('pageEffect', 'off')}>미사용</button>
                <button className={advancedSettings.pageEffect === 'on' ? 'active' : ''} onClick={() => updateAdvancedSetting('pageEffect', 'on')}>사용</button>
              </div>
            </div>
            <div className="setting-group">
              <label>정주행 기능</label>
              <div className="button-group with-gear">
                <button className={advancedSettings.bingeRead === 'off' ? 'active' : ''} onClick={() => updateAdvancedSetting('bingeRead', 'off')}>미사용</button>
                <button className={advancedSettings.bingeRead === 'on' ? 'active' : ''} onClick={() => updateAdvancedSetting('bingeRead', 'on')}>사용</button>
                <button className={`settings-btn ${expandedSettings.bingeReadSpeed ? 'active' : ''}`} onClick={() => toggleAdvancedUI('bingeReadSpeed')}>
                  <IoSettingsSharp />
                </button>
              </div>
            </div>
            {renderAdvancedControls('bingeReadSpeed')}
            <div className="setting-group">
              <label>네비/북마크</label>
              <div className="button-group text-options">
                <button className={advancedSettings.navBookmark === 'off' ? 'active' : ''} onClick={() => updateAdvancedSetting('navBookmark', 'off')}>미사용</button>
                <button className={advancedSettings.navBookmark === 'on' ? 'active' : ''} onClick={() => updateAdvancedSetting('navBookmark', 'on')}>사용</button>
              </div>
            </div>
            <div className="setting-group">
              <label>BGM</label>
              <div className="button-group text-options">
                <button className={advancedSettings.bgm === 'off' ? 'active' : ''} onClick={() => updateAdvancedSetting('bgm', 'off')}>미사용</button>
                <button className={advancedSettings.bgm === 'on' ? 'active' : ''} onClick={() => updateAdvancedSetting('bgm', 'on')}>사용</button>
              </div>
            </div>
            {/* ▼▼▼ [책갈피 목록을 고급 설정으로 이동] ▼▼▼ */}
            <div className="setting-group" style={{marginTop: '20px', borderTop: '1px solid #444', paddingTop: '15px'}}>
              <label>책갈피 목록</label>
              <div className="button-group text-options">
                <button onClick={() => alert('저장된 북마크 목록:\n' + Object.keys(bookmarks).join('\n') || '저장된 북마크가 없습니다.')} style={{ flex: 1, height: '42px', fontSize: '14px' }}>
                  현재 저장된 책갈피 보기 ({Object.keys(bookmarks).length}개)
                </button>
              </div>
            </div>
            {/* ▲▲▲ [수정된 부분 끝] ▲▲▲ */}
          </>
        )}

        {activeTab === 'special' && (
          <>
            {/* ▼▼▼ [책갈피 목록 제거] ▼▼▼ */}
            <div className="setting-group special-setting">
              <label>TTS 설정</label>
              <div className="button-group text-options">
                <button className={advancedSettings.tts === 'off' ? 'active' : ''} onClick={() => updateAdvancedSetting('tts', 'off')}>미사용</button>
                <button className={advancedSettings.tts === 'on' ? 'active' : ''} onClick={() => updateAdvancedSetting('tts', 'on')}>사용</button>
              </div>
            </div>

            {advancedSettings.tts === 'on' && (
              <>
                <div className="setting-group" style={{marginTop: '10px', marginBottom: '5px'}}>
                   <label>목소리</label>
                   <div className="button-group wide" style={{flexWrap: 'wrap', gap: '5px'}}>
                      {[
                        { id: 'onyx', label: '남성1(중저음)' },
                        { id: 'echo', label: '남성2(차분)' },
                        { id: 'fable', label: '남성3(활기)' },
                        { id: 'nova', label: '여성1(차분)' },
                        { id: 'shimmer', label: '여성2(맑음)' },
                        { id: 'alloy', label: '중성(다용도)' }
                      ].map(v => (
                        <button 
                          key={v.id} 
                          className={ttsVoice === v.id ? 'active' : ''} 
                          onClick={() => setTtsVoice(v.id)}
                          style={{ 
                            flex: '1 0 30%', 
                            fontSize: '12px', 
                            padding: '0 5px',
                            height: '34px'
                          }}
                        >
                          {v.label}
                        </button>
                      ))}
                   </div>
                </div>

                {renderTtsSpeedControl()}

                <div className="advanced-controls-inline tts-controls">
                  <div className="button-group">
                    <button 
                      className={`tts-btn ${isSpeaking && !isPaused ? 'active' : ''}`} 
                      onClick={handlePlayTTS} 
                      disabled={(isSpeaking && !isPaused) || isLoadingTTS}
                    >
                      {isLoadingTTS ? (
                         <>준비중...</>
                      ) : (
                         <><IoPlaySharp /> {isPaused ? '이어서' : '재생'}</>
                      )}
                    </button>

                    <button className={`tts-btn ${isPaused ? 'active' : ''}`} onClick={handlePauseTTS} disabled={!isSpeaking || isPaused || isLoadingTTS}>
                      <IoPauseSharp /> 일시정지
                    </button>
                    
                    <button className="tts-btn" onClick={handleStopTTS} disabled={!isSpeaking && !isLoadingTTS}>
                      <IoStopSharp /> 정지
                    </button>
                  </div>
                </div>
              </>
            )}

            <div className="setting-group special-setting">
              <label>헤드 트래킹</label>
              <div className="button-group with-gear">
                <button className={advancedSettings.eyeTracking === 'off' ? 'active' : ''} onClick={() => updateAdvancedSetting('eyeTracking', 'off')}>미사용</button>
                <button className={advancedSettings.eyeTracking === 'on' ? 'active' : ''} onClick={() => updateAdvancedSetting('eyeTracking', 'on')}>사용</button>
                <button 
                  className={`settings-btn ${expandedSettings.headTrackingSensitivity ? 'active' : ''}`} 
                  onClick={() => toggleAdvancedUI('headTrackingSensitivity')}
                >
                  <IoSettingsSharp />
                </button>
              </div>
            </div>
            {renderAdvancedControls('headTrackingSensitivity')}
            <div className="setting-group special-setting">
              <label>뷰어 초기화</label>
              <div className="button-group text-options">
                <button 
                  onClick={() => {
                    if (window.confirm('뷰어 설정 및 북마크를 초기화하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
                      localStorage.removeItem('novel_viewer_settings');
                      localStorage.removeItem('novel_viewer_advanced_settings');
                      localStorage.removeItem('novel_viewer_bookmarks');
                      window.location.reload();
                    }
                  }}
                  style={{ flex: 1, height: '42px', backgroundColor: '#c0392b', color: '#ffffff', fontWeight: 'bold' }}
                >
                  설정 및 기록 초기화
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      
      {pickerState.visible && (
        <div style={{ position: 'fixed', top: pickerState.top, left: pickerState.left, zIndex: 21 }}>
          <SketchPicker
            color={pickerState.target === 'background' ? settings.customBackgroundColor : settings.customTextColor} 
            onChangeComplete={handleColorChange}
          />
        </div>
      )}
    </aside>
  );
}

export default ViewerSettings;