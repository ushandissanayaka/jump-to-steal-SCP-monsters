// Work beside the game: the pictures for the menus are drawn one by one while you play, and each holds up
// a frame. Such a frame says nothing about how fast this device draws the game, so QualityManager leaves
// it out (or every start would look like a weak device, and take the graphics down for nothing).
let until = 0;
export const sideWork = () => { until = performance.now() + 50; };   // (call it when the piece of work is done)
export const sideBusy = () => performance.now() < until;
