import React, { useState, useEffect } from 'react';
import { IoClose } from 'react-icons/io5';
import { SketchPicker } from 'react-color';

function ColorPicker({ visible, top, left, currentColor, onApply, onCancel, onTempChange }) {
  const [color, setColor] = useState(currentColor || '#FF0000');

  // Gear 클릭 시 항상 최신 currentColor로 초기화
  useEffect(() => {
    if (visible) {
      setColor(currentColor || '#FF0000');
    }
  }, [visible, currentColor]);

  const handleChange = (updatedColor) => {
    setColor(updatedColor.hex);
    if (onTempChange) onTempChange(updatedColor.hex);
  };

  if (!visible) return null;

  return (
    <div style={{ position: 'absolute', top, left, zIndex: 1000 }}>
      <div style={{
        background: '#fff',
        padding: '16px',
        borderRadius: '12px',
        boxShadow: '0 12px 40px rgba(0,0,0,0.3)',
        width: '280px',
        fontFamily: 'inherit',
        position: 'relative'
      }}>
        <IoClose
          style={{ position: 'absolute', top: 8, right: 8, cursor: 'pointer', color: '#999' }}
          onClick={onCancel}
        />

        <SketchPicker
          color={color}
          onChange={handleChange}
          disableAlpha={true}
          presetColors={[
            '#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff',
            '#ffff00', '#ff00ff', '#00ffff', '#ffa500', '#800080',
            '#ffc0cb', '#a52a2a', '#808080', '#008000'
          ]}
        />

        <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
          <button
            onClick={() => onApply(color)}
            style={{
              flex: 1,
              padding: '10px',
              background: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            적용
          </button>
          <button
            onClick={onCancel}
            style={{
              flex: 1,
              padding: '10px',
              background: '#6c757d',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer'
            }}
          >
            취소
          </button>
        </div>
      </div>
    </div>
  );
}

export default ColorPicker;
