// An icon drawn in real 3D (see game/util/icon3d.js), and a lucky block turning round.

import { useEffect, useRef, useState } from 'react';
import { icon3d, onIcon3d, liveBlock } from '../../game/util/icon3d.js';
import { uiStore } from '../store.js';
import { ART, Art } from './scpArt.jsx';

// (a drawn icon where there is one, see scpArt.jsx: nothing to wait for)
export function Icon3D(p) {
  const { name, size = 64, className = '' } = p;
  return ART[name] ? <span className={`i3 ${className}`} style={{ width: size, height: size }}><Art name={name} /></span> : <Drawn3D {...p} />;
}

function Drawn3D({ name, size = 64, className = '' }) {
  const [, bump] = useState(0);
  const url = icon3d(name);
  useEffect(() => (url ? undefined : onIcon3d((n) => { if (n === name) bump((x) => x + 1); })), [url, name]);
  return (
    <span className={`i3 ${className}`} style={{ width: size, height: size }}>
      {url && <img src={url} alt="" draggable={false} />}
    </span>
  );
}

// (a weak device shows the still picture)
export function Block3D({ id, size = 200 }) {
  const cv = useRef(null);
  const [still, setStill] = useState(() => ['low', 'lite', 'rescue'].includes(document.documentElement.dataset.graphics) || uiStore.get().perf?.tier?.toLowerCase() === 'low');
  useEffect(() => {
    if (still) return undefined;
    const stop = liveBlock(cv.current, id);
    if (!stop) { setStill(true); return undefined; }
    return stop;
  }, [id, still]);
  if (still) return <Icon3D name={`block-${id}`} size={size} />;
  return <canvas ref={cv} className="b3" style={{ width: size, height: size }} aria-hidden="true" />;
}
