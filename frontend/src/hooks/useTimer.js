import { useState, useEffect, useRef } from 'react';

export default function useTimer(initialSeconds = 180, onExpire) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const timerIdRef = useRef(null);

  useEffect(() => {
    if (isRunning && seconds > 0) {
      timerIdRef.current = setTimeout(() => setSeconds(seconds - 1), 1000);
    } else if (seconds === 0) {
      setIsRunning(false);
      if (onExpire) onExpire();
    }
    return () => clearTimeout(timerIdRef.current);
  }, [seconds, isRunning, onExpire]);

  const start = () => {
    setSeconds(initialSeconds);
    setIsRunning(true);
  };

  const stop = () => {
    setIsRunning(false);
    clearTimeout(timerIdRef.current);
  };

  const reset = () => {
    stop();
    setSeconds(initialSeconds);
  };

  return { seconds, isRunning, start, stop, reset };
}
