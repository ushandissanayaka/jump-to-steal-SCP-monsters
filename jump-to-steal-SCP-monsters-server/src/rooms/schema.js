// Colyseus state schema: the players in a server (where they are, their plot, the egg they carry)
// and the day / night clock everyone shares.

import { Schema, MapSchema, defineTypes } from '@colyseus/schema';

export class PlayerState extends Schema {
  constructor() {
    super();
    this.userId = '';
    this.name = '';
    this.plot = -1;       // the plot they own (0..PLOT_COUNT-1)
    this.x = 0;
    this.y = 0;
    this.z = 0;
    this.ry = 0;          // facing
    this.anim = 'idle';
    this.carrying = '';   // the egg kind they carry ('' for none)
    this.speed = 0;
    this.cash = 0;
    this.avatar = '';     // their Boxity look: the equipped ids as JSON (ids only, never URLs)
    this.trail = '';      // the trail they wear
    this.pfp = '';        // their profile picture (a Bloxity picture address only)
    this.plotInfo = '';   // what is in their plot, as JSON: frame level, treadmill, characters, eggs
  }
}
defineTypes(PlayerState, {
  userId: 'string',
  name: 'string',
  plot: 'int8',
  x: 'number',
  y: 'number',
  z: 'number',
  ry: 'number',
  anim: 'string',
  carrying: 'string',
  speed: 'number',
  cash: 'number',
  avatar: 'string',
  trail: 'string',
  pfp: 'string',
  plotInfo: 'string',
});

export class StartingPlaceState extends Schema {
  constructor() {
    super();
    this.players = new MapSchema();
    this.cycleStart = Date.now(); // the day / night clock starts here (clients sync to it)
  }
}
defineTypes(StartingPlaceState, {
  players: { map: PlayerState },
  cycleStart: 'number',
});
