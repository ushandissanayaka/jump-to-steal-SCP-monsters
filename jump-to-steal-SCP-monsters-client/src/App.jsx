import { useEffect, useRef } from 'react';
import { Game } from './game/Game.js';
import { bloxity } from './bloxity/bloxity.js';
import Hud from './ui/Hud.jsx';
import MobileControls from './ui/MobileControls.jsx';
import LoadingScreen from './ui/LoadingScreen.jsx';
import { uiStore } from './ui/store.js';
import './ui/responsive.css';
import './ui/vid/scppop.css';
import './ui/vid/scphud.css';
import { reloadGame, retryDelayMs } from './net/connection.js';

export default function App() {
  const container = useRef(null);
  const game = useRef(null);

  useEffect(() => {
    const instance = new Game(container.current, uiStore);
    game.current = instance;
    instance.start().catch((err) => {
      console.error(err);
      bloxity.loadingEnd();
      instance.net?.leave(true);   // (a start that failed after joining: the place is given back)
      // (no 3D in this browser: trying again by itself would never help)
      if (err?.no3D) { uiStore.set({ phase: 'failed', no3D: true, error: err.message, retryAt: 0 }); return; }
      // never a dead end: the loading page says so and tries again by itself (waiting longer each time)
      const wait = retryDelayMs();
      uiStore.set({ phase: 'failed', error: err?.message || String(err), retryAt: Date.now() + wait });
      setTimeout(() => reloadGame(), wait);
    });
    return () => instance.dispose();
  }, []);

  return (
    <div className="app">
      <div className="viewport" ref={container} />
      <Hud
        onDrop={() => game.current?.interaction?.dropEggs()}
        onSwing={() => game.current?.interaction?.click()}
        onAction={(type, payload) => game.current?.room?.send(type, payload)}
        onMute={(muted) => bloxity.setMuted(muted)}
      />
      <MobileControls game={game} />
      <LoadingScreen />
    </div>
  );
}
