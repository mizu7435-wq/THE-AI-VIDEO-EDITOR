// THE LAST TRAIN — Mission 002: The Center
// Viewers chose A at the end of Mission 001: press the STOP button so the girl can get off.
// Same beat format as ep01.mjs.
import { voices as v1 } from './ep01.mjs';

export const title = 'THE LAST TRAIN — Mission 002: The Center';

export const meta = {
  mission: 'MISSION 002', name: 'THE CENTER', hudName: 'THE CENTER', hudFrom: 'girlCU',
  wallet: 12.4, pay: 3000, next: 'MISSION 003',
  choice: {
    sub: 'ELIAS IS WAITING FOR AN ANSWER.',
    opts: [
      ['A', 'TELL HIM ABOUT THE GIRL', '#ff8a8a'],
      ['B', 'LIE: "NOTHING HAPPENED"', '#8fd8ff'],
    ],
  },
};

export const voices = {
  ...v1,
  mom: {
    engine: 'design',
    voice: 'A young mother in her early thirties. Soft, warm, gentle voice, a little breathy, tearful with relief, speaking slowly and tenderly, slightly distant and echoing.',
  },
};

const NAR = '';

export const beats = [
  // ───────── COLD OPEN: you pressed it ─────────
  { set: 'girlCU', state: { face: 'sad' }, cam: [135, 240, 1.1], music: 'creep', pre: 0.3,
    lines: [
      { who: 'girl', say: 'Mister... please.', emo: 'Tiny, sobbing, pleading, sniffling.', look: [135, 240, 1.3] },
    ], post: 0.3 },
  { set: 'youCU', state: { face: 'scared' }, cam: [135, 240, 1.05], music: 'tension',
    lines: [
      { who: 'you', say: "Don't. Don't touch anything. Three thousand dollars. Just finish the shift.", tempo: 1.12, fx: 'inner',
        emo: 'Fast, panicked muttering to himself under his breath, trying to talk himself out of it.', shake: 0.3 },
      { who: 'you', say: '...Ugh. Fine. FINE.', emo: 'Annoyed, giving up, groaning out loud.', state: { face: 'angry' }, look: [135, 235, 1.2], punch: 1 },
    ] },
  { set: 'train', state: { pov: 1, phone: 'off', girl: 'sit', moving: 1 }, cam: [174, 150, 3.2], music: 'hook', pre: 0.2,
    lines: [
      { who: 'nar', say: 'You press the button.', emo: NAR, state: { stop: 1 }, sfx: [['ding', 0.75], ['impact', 0.75]], shake: 0.4,
        label: { t: 'STOP REQUESTED', at: [174, 142], word: 'button' } },
      { who: 'ann', say: 'Stop requested. Next station... the Center.', emo: 'Slow, calm, flat, a little warmer than before.', sfx: [['chime', 0]], look: [218, 240, 1.8] },
    ], post: 0.4 },
  { set: 'title', dur: 3.2, music: 'drop', sfx: [['boom', 0], ['glitch', 0.1]] },

  // ───────── SCENE 1 — THE CENTER ─────────
  { set: 'girlCU', state: { face: 'smile' }, cam: [135, 240, 1.0], music: 'outro', pre: 0.3,
    lines: [
      { who: 'girl', say: 'The center? We are going to the center?', emo: 'Gasping softly, surprised, a small child slowly filling with joy.', look: [135, 245, 1.2] },
    ], post: 0.6 },
  { set: 'train', state: { pov: 1, phone: 'off', girl: 'sit', stop: 1, moving: 1 }, cam: [135, 220, 1.05], music: 'outro',
    lines: [
      { who: 'nar', say: 'The train slows down.', emo: NAR, state: { moving: 0 }, sfx: [['brakes', 0]], shake: 0.3 },
      { who: 'nar', say: "And for the first time tonight... the light outside isn't cold.", emo: NAR, state: { center: 1, doors: 1 }, sfx: [['doorOpen', 0]], look: [135, 200, 1.5] },
      { who: 'nar', say: 'It is warm. Golden. Like a summer afternoon... at midnight.', emo: NAR, look: [135, 160, 2.4], punch: 1,
        label: { t: 'STATION: CENTER', at: [135, 132] } },
    ] },
  { set: 'train', state: { pov: 1, phone: 'off', girl: 'sit', center: 1, doors: 1 }, cam: [140, 250, 2.0], music: 'creep',
    lines: [
      { who: 'nar', say: 'And at the end of the platform... a woman is waiting.', emo: NAR, state: { mother: 'wait' }, look: [150, 262, 3.0], punch: 1, sfx: [['sting', 0.2]] },
      { who: 'nar', say: "She's holding an umbrella. It isn't raining.", emo: NAR, look: [155, 245, 3.4], label: { t: 'RAIN: NONE', at: [157, 238] } },
      { who: 'you', say: 'Of course it isn\'t. Why would it be.', emo: 'Dry, sarcastic, tired, muttering.', fx: 'inner', look: [140, 250, 2.0] },
    ] },
  { set: 'train', state: { pov: 0, girl: 'sit', center: 1, doors: 1, mother: 'wait' }, cam: [180, 250, 1.4], music: 'drop', pre: 0.2,
    lines: [
      { who: 'girl', say: 'Mama!', emo: 'A happy child shouting with joy, high and excited.', state: { girl: 'exit' }, sfx: [['pop', 0.1]] },
      { who: 'nar', say: 'She runs. And the water dripping off her... finally hits the floor.', emo: NAR, look: [170, 320, 2.4], punch: 1,
        label: { t: 'WATER: LANDS', at: [150, 324] }, sfx: [['drip', 0.6], ['drip', 1.4], ['drip', 2.0]] },
    ], post: 0.6 },
  { set: 'train', state: { pov: 1, phone: 'off', girl: 'hug', center: 1, doors: 1, mother: 'wait', puddle: 1 }, cam: [146, 262, 3.0], music: 'outro',
    lines: [
      { who: 'mom', say: "There you are, my little one. I've been waiting for you... for so long.", emo: 'Tearful, overwhelmed with relief, very tender, almost whispering.' },
      { who: 'nar', say: 'Then the woman looks up. Straight at you.', emo: NAR, look: [150, 250, 3.8], punch: 1, sfx: [['heartbeat', 0.3]] },
      { who: 'mom', say: 'Thank you... for seeing her.', emo: 'Soft, grateful, a calm sad smile in the voice.', look: [150, 252, 3.6] },
    ], post: 0.5 },

  // ───────── SCENE 2 — THE GIFT ─────────
  { set: 'train', state: { pov: 1, phone: 'off', girl: 'give', center: 1, doors: 1, mother: 'wait', puddle: 1 }, cam: [135, 275, 2.0], music: 'outro', pre: 0.2,
    lines: [
      { who: 'nar', say: 'Then she runs back. Right up to the doors.', emo: NAR, sfx: [['steps', 0]], look: [135, 280, 2.4] },
    ] },
  { set: 'girlCU', state: { face: 'smile', bg: 'center', mother: 1 }, cam: [135, 240, 1.0], music: 'outro', pre: 0.3,
    lines: [
      { who: 'girl', say: 'Mister. This is for you.', emo: 'Shy, sweet, happy little girl, smiling.' },
      { who: 'girl', say: 'His name is Button. He only has one eye... so you have to watch out for him.', emo: 'Very serious and earnest, like explaining an important rule.', look: [135, 300, 1.4] },
      { who: 'girl', say: "He'll keep you safe. I don't need him anymore.", emo: 'Gentle, happy, a little sleepy, at peace.', look: [135, 245, 1.15] },
    ], post: 0.6 },
  { set: 'rabbit', state: { glint: 1 }, cam: [135, 290, 1.0], music: 'drop', pre: 0.3, sfx: [['sparkle', 0.2], ['pop', 0.3]],
    lines: [
      { who: 'nar', say: 'She puts the rabbit in your hands. It is soaking wet... but somehow, it is warm.', emo: NAR, look: [135, 300, 1.35],
        label: { t: 'CHARM ACQUIRED: BUTTON', at: [135, 196] } },
    ], post: 0.8 },
  { set: 'train', state: { pov: 0, girl: 'wave', center: 1, doors: 1, mother: 'wave', puddle: 1 }, cam: [140, 230, 1.6], music: 'outro',
    sfx: [['chime', 0]],
    lines: [
      { who: 'nar', say: 'The doors close. The two of them wave at you...', emo: NAR, state: { doors: 0 }, sfx: [['doorClose', 0.3]] },
      { who: 'nar', say: 'And as the train pulls away, the lights of the Center go out. One by one.', emo: NAR, state: { moving: 1, center: 'leave' }, sfx: [['depart', 0], ['powerdown', 1.8]], look: [135, 160, 1.9] },
    ], post: 0.8 },
  { set: 'youCU', state: { face: 'confused', moving: 1 }, cam: [135, 240, 1.05], music: 'lofi',
    lines: [
      { who: 'you', say: '...Okay. That was actually... kind of nice.', emo: 'Quiet, surprised, a bit moved, almost embarrassed.' },
      { who: 'you', say: 'Wait. How much could I sell a haunted rabbit for?', emo: 'Suddenly greedy and curious, scheming whisper.', state: { face: 'greedy' }, sfx: [['kaching', 1.6]] },
      { who: 'nar', say: 'Something tells you... you really, really should not.', emo: NAR, state: { face: 'scared' }, sfx: [['sting', 0.2]], look: [135, 230, 1.2] },
    ] },

  // ───────── SCENE 3 — PAYDAY ─────────
  { set: 'station', state: { you: 'walk' }, cam: [135, 260, 1.05], music: 'lofi', pre: 0.3, sfx: [['brakes', 0]],
    lines: [
      { who: 'ann', say: 'Last stop. Thank you for riding... the Night Service.', emo: 'Slow, calm, flat.', sfx: [['static', 0]] },
      { who: 'nar', say: 'Four A.M. Your shift is over. And someone is already waiting for you.', emo: NAR, look: [150, 250, 1.4] },
    ] },
  { set: 'eliasCU', state: { face: 'smile', bg: 'station' }, cam: [135, 240, 1.0], music: 'groove', pre: 0.2,
    lines: [
      { who: 'elias', say: 'Ah. You came back. How refreshing.', emo: 'Pleasantly surprised, smooth, teasing.' },
      { who: 'elias', say: 'Three thousand dollars, as promised.', emo: 'Warm, playful, generous.', state: { cash: 1 }, sfx: [['kaching', 0.6]],
        label: { t: '+$3,000', at: [135, 330] }, look: [135, 250, 1.15] },
    ] },
  { set: 'youCU', state: { face: 'greedy', bg: 'station', cash: 1 }, cam: [135, 240, 1.05], music: 'drop',
    lines: [
      { who: 'you', say: 'Three thousand. Dollars. In my hand. I love this job.', emo: 'Overjoyed, giddy, laughing breathlessly.', sfx: [['pop', 0.2], ['pop', 1.6]] },
    ] },
  { set: 'eliasCU', state: { face: 'open', bg: 'station', cash: 1 }, cam: [135, 240, 1.05], music: 'tension', pre: 0.3,
    lines: [
      { who: 'nar', say: "Then his eyes drop to the rabbit sticking out of your pocket. And his smile... slips. Just for a second.", emo: NAR, look: [135, 255, 1.3], sfx: [['heartbeat', 0.4]] },
      { who: 'elias', say: 'Hm. Most inspectors do not come back with one of those.', emo: 'Quiet, curious, a little cold, the playfulness gone for a moment.', look: [135, 245, 1.4], punch: 1 },
      { who: 'elias', say: 'So tell me... did anything unusual happen tonight?', emo: 'Smooth again, smiling, but probing, a hint of threat.', look: [135, 250, 1.6] },
    ], post: 0.6 },
  { set: 'youCU', state: { face: 'scared', bg: 'station', cash: 1 }, cam: [135, 240, 1.05], music: 'creep',
    lines: [
      { who: 'you', say: 'He knows. He definitely knows.', emo: 'Frozen, whispering fast to himself, nervous.', fx: 'inner', tempo: 1.08 },
    ], post: 0.4 },
  { set: 'choice', cam: [135, 240, 1], music: 'outro', pre: 0.3, sfx: [['boom', 0], ['glitch', 0.1]],
    lines: [
      { who: 'nar', say: 'What would you do?', emo: NAR },
    ], post: 5.5 },
  { set: 'title', state: { end: 1 }, dur: 2.4, music: 'outro' },
];
