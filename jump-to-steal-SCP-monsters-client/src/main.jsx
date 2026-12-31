import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { bloxity } from './bloxity/bloxity.js';
import './index.css';
import { startFit } from './ui/fit.js';
import { startPopFit } from './ui/popfit.js';

// Boxity: init once on boot and subscribe before anything else (see docs.bloxity.io "handshake").
bloxity.init();
startFit();     // everything sized to the screen (and again when it turns round)
startPopFit();  // every popup window fitted to the screen (phones too)

createRoot(document.getElementById('root')).render(<App />);
