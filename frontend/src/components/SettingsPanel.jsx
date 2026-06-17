// src/components/SettingsPanel.jsx
import React, { useState } from 'react';
import { IoSettingsSharp } from 'react-icons/io5';
import ColorPicker from './ColorPicker';
import './Viewer.css';

function SettingsPanel({
  settings,
  advancedSettings,
  updateSetting,
  updateAdvancedSetting,
  activeTab,
  setActiveTab,
  expandedSettings,
  setExpandedSettings,
  pickerState,
  setPickerState,
  settingsPanelRef,
  handleTTS,
  isTTSPlaying,
  toggleEyeTracking,
  isEyeTrackingOn,
}) {
  const [originalColor, setOriginalColor] = useState('#000000');

  // 기어 클릭 → 피커 열기
  const handleGearClick = (target) => {
    let currentHex;
    if (target === 'background') {
      currentHex = settings.customBackgroundColor;
    } else { // text
      currentHex = settings.customTextColor || settings.textColor;
      // 글자색상 기본 버튼 클릭 후 최신 값 적용
      if (settings.textColor !== settings.customTextColor) {
        updateSetting('customTextColor', settings.textColor);
      }
    }

    setOriginalColor(currentHex);

    const panel = settingsPanelRef.current;
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    const pickerWidth = 300;
    const gap = 12;

    setPickerState({
      visible: true,
      target,
      top: rect.top + window.scrollY,
      left: rect.left - pickerWidth - gap + window.scrollX,
      currentColor: currentHex,
    });
    setExpandedSettings({ fontSize: false, lineHeight: false });
  };


  // 실시간 색상 변경
  const handleTempChange = (hex) => {
    if (pickerState.target === 'text') {
      updateSetting('textColor', hex);
    } else if (pickerState.target === 'background') {
      updateSetting('customBackgroundColor', hex);
    }
  };

  // 적용
  const handleApply = (hex) => {
    if (pickerState.target === 'background') {
      updateSetting('theme', 'custom');
      updateSetting('customBackgroundColor', hex);
    } else {
      updateSetting('customTextColor', hex);
    }
    setPickerState({ ...pickerState, visible: false });
  };

  // 취소
  const handleCancel = () => {
    if (pickerState.target === 'text') {
      updateSetting('textColor', originalColor);
    } else if (pickerState.target === 'background') {
      updateSetting('customBackgroundColor', originalColor);
      const themeMap = {
        '#ffffff': 'white',
        '#f5f5f5': 'lightgray',
        '#f1e8d5': 'sepia',
        '#e8f5e9': 'lightgreen',
      };
      updateSetting('theme', themeMap[originalColor] || 'custom');
    }
    setPickerState({ ...pickerState, visible: false });
  };

  const toggleAdvancedUI = (target) => {
    setExpandedSettings(prev => ({ ...prev, [target]: !prev[target] }));
    setPickerState({ ...pickerState, visible: false });
  };

  // 고급 조절 UI
  const renderAdvancedControls = (target) => {
    if (!expandedSettings[target]) return null;

    const config = {
      fontSize: { min: 10, max: 30, step: 1, unit: 'px' },
      lineHeight: { min: 1.0, max: 3.0, step: 0.1, unit: '', format: v => `${(v * 100).toFixed(0)}%` }
    };
    const { min, max, step, unit, format } = config[target];
    const rawValue = parseFloat(settings[target]);
    const value = target === 'lineHeight' ? rawValue : rawValue;
    const displayValue = format ? format(value) : `${value}${unit}`;

    const handleUpdate = (newVal) => {
      const n = parseFloat(newVal);
      if (isNaN(n)) return;
      const clamped = Math.max(min, Math.min(max, n));
      updateSetting(target, target === 'lineHeight' ? clamped : Math.round(clamped));
    };

    return (
      <div className="advanced-controls-inline" style={{ marginTop: '8px' }}>
        <div className="adv-controls novelpia-style" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button className="adv-btn" onClick={() => handleUpdate(value - step)}>Down</button>
          <input
            type="text"
            value={displayValue}
            onChange={(e) => {
              const val = e.target.value.replace(/[^\d.]/g, '');
              if (val === '') return;
              const num = parseFloat(val);
              if (!isNaN(num)) {
                if (target === 'lineHeight') handleUpdate(num / 100);
                else handleUpdate(num);
              }
            }}
            onBlur={(e) => {
              const val = e.target.value.replace(/[^\d.]/g, '');
              if (val === '') handleUpdate(value);
            }}
            style={{
              width: '50px',
              textAlign: 'center',
              padding: '4px',
              border: '1px solid #ccc',
              borderRadius: '4px',
              fontSize: '14px'
            }}
          />
          <button className="adv-btn" onClick={() => handleUpdate(value + step)}>Up</button>
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => handleUpdate(e.target.value)}
          style={{ flex: 1, marginLeft: '12px' }}
        />
      </div>
    );
  };

  return (
    <>
      <aside className="settings-panel" ref={settingsPanelRef}>
        <div className="tabs">
          <button className={`tab ${activeTab === 'general' ? 'active' : ''}`} onClick={() => setActiveTab('general')}>일반설정</button>
          <button className={`tab ${activeTab === 'advanced' ? 'active' : ''}`} onClick={() => setActiveTab('advanced')}>고급설정</button>
        </div>

        <div className="settings-content">
          {activeTab === 'general' && (
            <>
              {/* 폰트 */}
              <div className="setting-group">
                <label>폰트</label>
                <div className="button-group wide">
                  {['kopub', 'noto', 'gowun', 'yeonsung', 'jua'].map(f => (
                    <button
                      key={f}
                      className={`font-btn-${f} ${settings.font === f ? 'active' : ''}`}
                      onClick={() => updateSetting('font', f)}
                    >
                      {f === 'kopub' ? '기본' : f === 'noto' ? '고딕' : f === 'gowun' ? '명조' : f === 'yeonsung' ? '연성' : '주아'}
                    </button>
                  ))}
                </div>
              </div>

              {/* 배경색상 */}
              <div className="setting-group">
                <label>배경색상</label>
                <div className="color-picker">
                  <div className={`color-dot white ${settings.theme === 'white' ? 'active' : ''}`} onClick={() => updateSetting('theme', 'white')}></div>
                  <div className={`color-dot lightgray ${settings.theme === 'lightgray' ? 'active' : ''}`} onClick={() => updateSetting('theme', 'lightgray')}></div>
                  <div className={`color-dot sepia ${settings.theme === 'sepia' ? 'active' : ''}`} onClick={() => updateSetting('theme', 'sepia')}></div>
                  <div className={`color-dot lightgreen ${settings.theme === 'lightgreen' ? 'active' : ''}`} onClick={() => updateSetting('theme', 'lightgreen')}></div>
                  <button
                    className="settings-btn custom-color"
                    onClick={() => handleGearClick('background')}
                    style={{ backgroundColor: settings.customBackgroundColor }}
                  >
                    <IoSettingsSharp />
                  </button>
                </div>
              </div>

              {/* 글자색상 */}
              <div className="setting-group">
                <label>글자색상</label>
                <div className="color-picker">
                  <div className={`color-dot black ${settings.textColor === '#000000' ? 'active' : ''}`} onClick={() => updateSetting('textColor', '#000000')}></div>
                  <div className={`color-dot darkGray ${settings.textColor === '#333333' ? 'active' : ''}`} onClick={() => updateSetting('textColor', '#333333')}></div>
                  <div className={`color-dot darkBrown ${settings.textColor === '#5d4037' ? 'active' : ''}`} onClick={() => updateSetting('textColor', '#5d4037')}></div>
                  <div className={`color-dot darkGreen ${settings.textColor === '#3a4a3a' ? 'active' : ''}`} onClick={() => updateSetting('textColor', '#3a4a3a')}></div>
                  <button
                    className="settings-btn custom-color"
                    onClick={() => handleGearClick('text')}
                    style={{ backgroundColor: settings.customTextColor }}
                  >
                    <IoSettingsSharp />
                  </button>
                </div>
              </div>

              {/* 글자크기 */}
              <div className="setting-group">
                <label>글자크기</label>
                <div className="button-group wide">
                  {[16, 18, 20, 22].map(size => (
                    <button key={size} onClick={() => updateSetting('fontSize', size)} className={settings.fontSize === size ? 'active' : ''}>가</button>
                  ))}
                  <button className={`settings-btn settings-btn-large ${expandedSettings.fontSize ? 'active' : ''}`} onClick={() => toggleAdvancedUI('fontSize')}><IoSettingsSharp /></button>
                </div>
                {renderAdvancedControls('fontSize')}
              </div>

              {/* 줄간격 */}
              <div className="setting-group">
                <label>줄간격(%)</label>
                <div className="button-group wide">
                  {[1.3, 1.6, 2.0, 2.5].map(lh => (
                    <button key={lh} onClick={() => updateSetting('lineHeight', lh)} className={settings.lineHeight === lh ? 'active' : ''}>{Math.round(lh * 100)}</button>
                  ))}
                  <button className={`settings-btn settings-btn-large ${expandedSettings.lineHeight ? 'active' : ''}`} onClick={() => toggleAdvancedUI('lineHeight')}><IoSettingsSharp /></button>
                </div>
                {renderAdvancedControls('lineHeight')}
              </div>

              {/* 글자두께 */}
              <div className="setting-group">
                <label>글자두께</label>
                <div className="button-group wide">
                  {['400', '500', '600', '700', '800'].map((w, i) => (
                    <button key={w} className={`font-weight-btn fw-step-${i + 1} ${settings.fontWeight === w ? 'active' : ''}`} onClick={() => updateSetting('fontWeight', w)}>벨</button>
                  ))}
                </div>
              </div>

              {/* 다크모드 */}
              <div className="setting-group">
                <label>다크모드</label>
                <div className="button-group wide">
                  <button className={!settings.isDarkMode ? 'active' : ''} onClick={() => updateSetting('isDarkMode', false)}>미사용</button>
                  <button className={settings.isDarkMode ? 'active' : ''} onClick={() => updateSetting('isDarkMode', true)}>사용</button>
                </div>
              </div>
            </>
          )}

          {/* 고급설정 */}
          {activeTab === 'advanced' && (
            <>
              <div className="setting-group">
                <label>일러스트</label>
                <div className="button-group text-options">
                  <button className={advancedSettings.illustration === 'hide' ? 'active' : ''} onClick={() => { updateAdvancedSetting('illustration', 'hide'); updateSetting('coverImageEnabled', false); }}>감추기</button>
                  <button className={advancedSettings.illustration === 'show' ? 'active' : ''} onClick={() => { updateAdvancedSetting('illustration', 'show'); updateSetting('coverImageEnabled', true); }}>보이기</button>
                </div>
              </div>

              <div className="setting-group">
                <label>배경 이미지</label>
                <div className="button-group text-options">
                  <button className={settings.backgroundImageEnabled ? 'active' : ''} onClick={() => updateSetting('backgroundImageEnabled', !settings.backgroundImageEnabled)}>
                    {settings.backgroundImageEnabled ? '켜짐' : '꺼짐'}
                  </button>
                </div>
              </div>

              <div className="setting-group">
                <label>BGM</label>
                <div className="button-group text-options">
                  <button className={!settings.bgmEnabled ? 'active' : ''} onClick={() => updateSetting('bgmEnabled', false)}>끔</button>
                  <button className={settings.bgmEnabled ? 'active' : ''} onClick={() => updateSetting('bgmEnabled', true)}>켬</button>
                </div>
              </div>

              <div className="setting-group">
                <label>뷰어방식</label>
                <div className="button-group text-options">
                  <button className={advancedSettings.viewerMode === 'scroll' ? 'active' : ''} onClick={() => updateAdvancedSetting('viewerMode', 'scroll')}>스크롤</button>
                  <button className={advancedSettings.viewerMode === 'page' ? 'active' : ''} onClick={() => updateAdvancedSetting('viewerMode', 'page')}>페이지</button>
                </div>
              </div>

              <div className="setting-group">
                <label>페이지 효과 (자동 스크롤)</label>
                <div className="button-group text-options">
                  <button className={advancedSettings.pageEffect === 'off' ? 'active' : ''} onClick={() => updateAdvancedSetting('pageEffect', 'off')}>끔</button>
                  <button className={advancedSettings.pageEffect === 'on' ? 'active' : ''} onClick={() => updateAdvancedSetting('pageEffect', 'on')}>켬</button>
                </div>
                {advancedSettings.pageEffect === 'on' && (
                  <div className="auto-scroll-speed">
                    <label style={{ marginTop: '8px', display: 'block' }}>스크롤 속도</label>
                    <div className="button-group text-options">
                      <button className={advancedSettings.scrollSpeed === 'slow' ? 'active' : ''} onClick={() => updateAdvancedSetting('scrollSpeed', 'slow')}>느림</button>
                      <button className={advancedSettings.scrollSpeed === 'normal' ? 'active' : ''} onClick={() => updateAdvancedSetting('scrollSpeed', 'normal')}>보통</button>
                      <button className={advancedSettings.scrollSpeed === 'fast' ? 'active' : ''} onClick={() => updateAdvancedSetting('scrollSpeed', 'fast')}>빠름</button>
                    </div>
                  </div>
                )}
              </div>

              <div className="setting-group">
                <label>정주행 기능</label>
                <div className="button-group text-options">
                  <button className={advancedSettings.bingeRead === 'on' ? 'active' : ''} onClick={() => updateAdvancedSetting('bingeRead', 'on')}>사용</button>
                  <button className={advancedSettings.bingeRead === 'off' ? 'active' : ''} onClick={() => updateAdvancedSetting('bingeRead', 'off')}>미사용</button>
                </div>
              </div>

              <div className="setting-group">
                <label>네비/북마크</label>
                <div className="button-group text-options">
                  <button className={advancedSettings.navBookmark === 'on' ? 'active' : ''} onClick={() => updateAdvancedSetting('navBookmark', 'on')}>사용</button>
                  <button className={advancedSettings.navBookmark === 'off' ? 'active' : ''} onClick={() => updateAdvancedSetting('navBookmark', 'off')}>미사용</button>
                </div>
              </div>

              <div className="setting-group">
                <label>TTS (읽어주기)</label>
                <div className="button-group text-options">
                  <button className={isTTSPlaying ? 'active' : ''} onClick={handleTTS}>
                    {isTTSPlaying ? '중지' : '재생'}
                  </button>
                </div>
              </div>

              <div className="setting-group">
                <label>아이트래킹</label>
                <div className="button-group text-options">
                  <button className={isEyeTrackingOn ? 'active' : ''} onClick={toggleEyeTracking}>
                    {isEyeTrackingOn ? '끄기' : '켜기'}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </aside>

      {/* 분리된 컬러 피커 */}
      <ColorPicker
        visible={pickerState.visible}
        target={pickerState.target}
        top={pickerState.top}
        left={pickerState.left}
        originalColor={originalColor}
        currentColor={pickerState.currentColor}
        onTempChange={handleTempChange}
        onApply={handleApply}
        onCancel={handleCancel}
      />
    </>
  );
}

export default SettingsPanel;