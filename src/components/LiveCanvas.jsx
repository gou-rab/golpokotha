import { useEffect, useRef } from 'react';
import { buildTimeline, renderFrame } from '../engine/renderer.js';
import { drawCharacter } from '../engine/characters.js';

// Silent auto-playing cartoon (used on the landing page).
export function LiveStory({ script, width = 960, height = 540, lang = 'en', className = '' }) {
  const ref = useRef();
  useEffect(() => {
    const cv = ref.current, c = cv.getContext('2d');
    const tl = buildTimeline(script);
    let raf, start = performance.now(), visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(cv);
    const loop = now => {
      if (visible) { const t = ((now - start) / 1000) % tl.total; renderFrame(c, cv.width, cv.height, script, tl, t, { watermark: false, lang }); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [script, lang]);
  return <canvas ref={ref} width={width} height={height} className={className} />;
}

// A single animated character (cast parade, studio thumbnails).
export function LiveCharacter({ type, size = 160, action = 'wave', talking = true, colors, className = '', still = false }) {
  const ref = useRef();
  useEffect(() => {
    const cv = ref.current, c = cv.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = size * dpr; cv.height = size * dpr;
    let raf, seed = Math.random() * 10;
    const draw = now => {
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, size, size);
      drawCharacter(c, type, size / 2, size * 0.94, size * 0.8, { t: still ? 1 : now / 1000 + seed, action, talking: still ? false : talking, facing: 1, colors, seed: 1 });
      if (!still) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [type, size, action, talking, colors, still]);
  return <canvas ref={ref} style={{ width: size, height: size }} className={className} />;
}
