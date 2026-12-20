import { useEffect, useState } from 'react';

// Counts up to a number. Jumps straight to it if the user prefers reduced motion.
export default function CountUp({ target }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (target === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(target);
      return;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const progress = Math.min((now - start) / 700, 1);
      setShown(Math.round(target * Math.max(progress, 0)));
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return <strong>{shown}</strong>;
}
