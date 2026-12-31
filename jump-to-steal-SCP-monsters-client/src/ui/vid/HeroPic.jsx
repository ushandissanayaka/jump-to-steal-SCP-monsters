// A 3D picture of a hero (see game/util/heroArt.js): the hero's own model rendered into an image.
// Until it is ready, a soft spinning placeholder; dark: a black silhouette (a hero not found yet).

import { useEffect, useState } from 'react';
import { heroPic, onHeroPic, heroPicId } from '../../game/util/heroArt.js';
import { ROSTER, characterFor } from '../../game/entities/Heroes.js';
import './heropop.css';

// the picture key of the hero an egg kind gives
export function keyOfTier(tier) {
  const { stage, spec } = characterFor(tier);
  return `char:${stage}:${Math.max(0, ROSTER[stage].indexOf(spec))}`;
}

export function HeroPic({ k, view = 'full', size = 120, dark = false, className = '' }) {
  const [, bump] = useState(0);
  const url = heroPic(k, view);
  useEffect(() => {
    if (url) return undefined;
    const id = heroPicId(k, view);
    return onHeroPic((done) => { if (done === id) bump((n) => n + 1); });
  }, [url, k, view]);
  return (
    <span className={`hp${dark ? ' dark' : ''} ${className}`} style={{ width: size, height: size }}>
      {url ? <img src={url} alt="" draggable={false} /> : <i className="hp-wait" />}
    </span>
  );
}
