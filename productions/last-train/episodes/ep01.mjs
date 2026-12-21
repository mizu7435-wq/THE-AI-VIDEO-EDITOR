// THE LAST TRAIN — Mission 001: The Quality Inspection
// Each beat is one shot. A beat's length comes from its voiced lines (plus pre/post padding),
// or from `dur` when it has no lines.
//   set     which pixel set to draw (see web/sets.js)
//   state   set state at the start of the beat (lights, doors, who is where…)
//   cam     [x, y, zoom] in set pixels (270×480); zoom 1 = whole set
//   music   section of the score: hook, lofi, groove, tension, creep, silent, rage, drop, outro
//   lines   { who: you|elias|girl|ann, say, emo, look:[x,y,z], punch, shake, label, state, sfx }
//   label   { t: 'TEXT', at: [x,y], word: 'trigger word' } — a tag on the thing being described
// Sound cues are [name, offset seconds] relative to the beat (or to the line, inside a line).

export const title = 'THE LAST TRAIN — Mission 001: The Quality Inspection';

export const voices = {
  // the narrator talks to the viewer in second person, present tense ("you"), like a POV story reel
  nar: {
    engine: 'clone',
    voice: 'Male narrator, early thirties. Deep, calm, low and slightly husky storyteller voice, intimate and suspenseful, unhurried, with a dry hint of humour.',
    ref: "It's two in the morning. The road is empty. And you are the only one who can hear it.",
  },
  // the player character's own voice: normal, gets angry, cracks and swears when scared
  you: { engine: 'custom', speaker: 'ryan' },
  elias: {
    engine: 'clone',
    ref: 'Ah, there you are. Please, sit. I promise the chair does not bite... usually.',
    voice: 'Male voice, late twenties. Smooth, velvety, light baritone with a playful, teasing lilt. Relaxed and charming; always sounds like he is smiling and knows a secret.',
  },
  girl: {
    engine: 'design',
    voice: 'A little girl, about seven years old. Very small, soft, high-pitched child\'s voice, slightly breathy and lisping, innocent and a bit sleepy.',
  },
  ann: {
    engine: 'design',
    voice: 'A recorded subway announcement: calm, flat, neutral adult female voice, slow and monotone, like an old public address system.',
  },
};

const DRY = 'Dry and sarcastic, relaxed, a little tired, talking to himself.';
const NAR = '';

export const beats = [
  // ───────── COLD OPEN (the hook) ─────────
  { set: 'train', state: { red: 1, flicker: 1, pov: 1, phone: 'nosignal', moving: 0 }, cam: [135, 120, 1.9], music: 'hook', pre: 1.1,
    sfx: [['heartbeat', 0], ['flicker', 0.05], ['buzz', 0.6]],
    lines: [
      { who: 'ann', say: 'Please welcome... our next passenger.', emo: 'Very slow, eerie, almost gentle.', look: [135, 200, 1.45] },
      { who: 'you', say: 'No-no-no-no-no. What the fuck is this?!', tempo: 1.12, fx: 'inner',
        emo: 'Rapid, breathless, panicked muttering under his breath, the no-no-no tumbling out very fast like a mantra, hyperventilating, then the question cracks into a terrified half-shout.',
        shake: 1, look: [135, 210, 1.3], punch: 1,
        state: { doors: 1, girl: 'door' }, sfx: [['doorOpen', 0.6], ['drip', 1.3], ['drip', 1.9]] },
    ] },
  { set: 'black', dur: 0.5, sfx: [['impact', 0]], music: 'silent' },
  { set: 'black', state: { text: 'REWIND' }, music: 'silent', sfx: [['rewind', 0]],
    lines: [
      { who: 'nar', say: 'Okay. Rewind. To understand how you got here, you need to know one thing about yourself.', emo: NAR },
      { who: 'nar', say: 'You really, really like money.', emo: NAR, sfx: [['kaching', 1.0]], state: { text: '$' } },
    ] },
  { set: 'title', dur: 3.2, music: 'drop', sfx: [['boom', 0], ['glitch', 0.1]] },

  // ───────── SCENE 1 — THE ADVERTISEMENT ─────────
  { set: 'room', state: { phone: 'feed', pov: 1 }, cam: [135, 260, 1.05], music: 'lofi', pre: 0.2,
    lines: [
      { who: 'nar', say: "It's one thirty-seven A.M. You're so broke, suspicious opportunities are starting to look... reasonable.", emo: NAR, look: [135, 250, 1.12] },
      { who: 'you', say: 'Yeah. That tracks.', emo: 'Flat, resigned, deadpan mumble.' },
      { who: 'nar', say: 'Rent is due in four days.', emo: NAR, look: [60, 95, 2.4], punch: 1, label: { t: 'RENT DUE: 4 DAYS', at: [55, 92] } },
      { who: 'nar', say: 'Your bank account is basically a historical artifact.', emo: NAR, look: [135, 355, 2.2], punch: 1,
        state: { phone: 'bank' }, label: { t: 'BALANCE: $12.40', at: [135, 345] } },
      { who: 'nar', say: 'Your job applications get rejected faster than you can send them.', emo: NAR, look: [80, 205, 2.3], punch: 1,
        label: { t: 'REJECTED ×47', at: [80, 200] }, sfx: [['ding', 1.2], ['ding', 1.7], ['ding', 2.1]] },
      { who: 'nar', say: 'Then... you see this.', emo: NAR, look: [135, 350, 1.6],
        state: { phone: 'ad' }, sfx: [['notif', 2.4]] },
    ] },
  { set: 'phone', state: { phone: 'ad' }, cam: [135, 240, 1], music: 'groove', pre: 0.4, sfx: [['whoosh', 0], ['type', 0.2]],
    lines: [
      { who: 'nar', say: 'Three thousand dollars. For two hours.', emo: NAR, look: [135, 225, 1.9], punch: 1,
        label: { t: '$3,000 / SHIFT', at: [135, 222] } },
      { who: 'you', say: "That's twenty-five dollars a minute.", emo: 'Quick greedy whisper, calculating, excited.', look: [135, 225, 2.3],
        label: { t: '= $25 PER MINUTE', at: [135, 238] }, sfx: [['kaching', 0.8]] },
      { who: 'nar', say: "It's obviously a scam.", emo: NAR, look: [135, 330, 1.6], label: { t: 'LOCATION: CONFIDENTIAL ?!', at: [135, 330] } },
      { who: 'you', say: "But a scam can't make me any poorer than I already am.", emo: 'Deadpan logic, shrugging.', look: [135, 240, 1] },
      { who: 'nar', say: 'So you call.', emo: NAR, sfx: [['dial', 0.6]] },
    ] },

  // ───────── SCENE 2 — THE INTERVIEW ─────────
  { set: 'office', state: { elias: 'sit', contract: 0 }, cam: [135, 240, 1], music: 'groove', pre: 0.3, sfx: [['whoosh', 0], ['doorCreak', 0.1]],
    lines: [
      { who: 'elias', say: 'Ah. You must be our applicant.', emo: 'Warm, amused, welcoming.', look: [135, 215, 1.7],
        label: { t: 'ELIAS — RECRUITER', at: [135, 175] } },
      { who: 'you', say: "You're the guy paying three thousand for two hours?", emo: 'Blunt, suspicious, straight to the point.', look: [135, 240, 1.05] },
      { who: 'elias', say: 'Straight to business. I like that.', emo: 'Delighted, a soft laugh in the voice.', look: [135, 205, 2.2], punch: 1,
        label: { t: 'SMILE: SUSPICIOUSLY PERFECT', at: [135, 212] } },
    ] },
  { set: 'eliasCU', state: { face: 'smile' }, cam: [135, 240, 1], music: 'groove',
    lines: [
      { who: 'you', say: "So what's the catch?", emo: 'Suspicious, narrowing eyes.' },
      { who: 'elias', say: 'Catch? What a rather unpleasant word.', emo: 'Mock-offended, playful, teasing.', state: { face: 'open' }, look: [135, 230, 1.15] },
    ] },
  { set: 'office', state: { elias: 'sit', contract: 1 }, cam: [135, 260, 1.2], music: 'groove',
    lines: [
      { who: 'elias', say: "Your job is quite simple. You'll board a particular underground train, complete a short quality assessment, and report your experience afterward.", emo: 'Smooth, easy, like describing a holiday.', sfx: [['paper', 0]],
        look: [130, 300, 2.0], label: { t: 'CONTRACT: 14 PAGES', at: [130, 300] } },
      { who: 'you', say: "That's it?", emo: 'Surprised, skeptical.', look: [135, 240, 1.05] },
      { who: 'elias', say: "That's it.", emo: 'Light and cheerful.' },
      { who: 'you', say: 'Then why does it pay so much?', emo: 'Suspicious.' },
    ] },
  { set: 'eliasCU', state: { face: 'smile' }, cam: [135, 240, 1.05], music: 'tension',
    lines: [
      { who: 'elias', say: 'Because nobody seems particularly interested in doing it.', emo: 'Bright and casual, a little too cheerful, smiling.', look: [135, 225, 1.3] },
    ], post: 1.4, sfx: [['tick', 3.2], ['tick', 3.7], ['cricket', 3.4]] },
  { set: 'eliasCU', state: { face: 'open' }, cam: [135, 240, 1.05], music: 'tension',
    lines: [
      { who: 'elias', say: 'Oh, one small formality.', emo: 'Light, offhand, smiling.' },
      { who: 'elias', say: 'Do you suffer from bipolar disorder... or any other mental illness?', emo: 'Pleasant and casual, but slower, watching closely.', look: [135, 225, 1.35] },
    ] },
  { set: 'youCU', state: { face: 'confused' }, cam: [135, 240, 1.05], music: 'tension',
    lines: [
      { who: 'you', say: 'What? No. Obviously not.', emo: 'Thrown off, a little offended, dismissive.' },
    ] },
  { set: 'eliasCU', state: { face: 'smile' }, cam: [135, 240, 1.0], music: 'groove',
    lines: [
      { who: 'elias', say: 'Wonderful. Then you are a perfect match.', emo: 'Delighted, warm, a little too pleased.', look: [135, 230, 1.25], punch: 1 },
    ] },
  { set: 'office', state: { elias: 'sit', contract: 1 }, cam: [130, 300, 2.0], music: 'groove',
    lines: [
      { who: 'nar', say: 'Page nine. Insurance: none.', emo: NAR, look: [130, 305, 2.6], punch: 1, label: { t: 'INSURANCE: NONE', at: [130, 304] }, sfx: [['paper', 0]] },
      { who: 'you', say: "It's a quality check. What am I gonna get, a paper cut?", emo: DRY, look: [135, 240, 1.05] },
      { who: 'nar', say: 'That should probably be a red flag.', emo: NAR, look: [135, 210, 1.4] },
      { who: 'nar', say: "But you're desperate. And for three thousand? You can ignore a few.", emo: NAR, state: { contract: 2 }, look: [125, 300, 2.0], punch: 1,
        label: { t: 'PAGES READ: 0', at: [125, 300] }, sfx: [['scribble', 1.2], ['stamp', 2.4]] },
    ] },

  // ───────── SCENE 3 — THE INSTRUCTIONS ─────────
  { set: 'phone', state: { phone: 'instructions' }, cam: [135, 240, 1], music: 'lofi', sfx: [['whoosh', 0], ['notif', 0.3]],
    lines: [
      { who: 'nar', say: 'The next evening, you get a message. A location. And instructions.', emo: NAR, look: [135, 200, 1.3] },
      { who: 'you', say: "Board at eleven-fifty. Stay until the final announcement. Don't leave early. Easy.", emo: 'Reading quickly and mumbling, bored, then confident on easy.', look: [135, 260, 1.5],
        label: { t: 'DO NOT LEAVE EARLY', at: [135, 300] } },
    ] },
  { set: 'station', state: { you: 'walk' }, cam: [100, 330, 1.7], music: 'groove', sfx: [['whoosh', 0], ['hum', 0]],
    lines: [
      { who: 'nar', say: "There's one train. And you're the only passenger.", emo: NAR, look: [135, 230, 1.15], label: { t: 'PASSENGERS: 1 (ME)', at: [120, 360] } },
      { who: 'you', say: 'Perfect. Fewer people, fewer problems.', emo: 'Pleased with himself, lazy.', look: [175, 250, 1.5] },
    ] },
  { set: 'train', state: { pov: 0, you: 'sit', doors: 1 }, cam: [135, 220, 1.05], music: 'groove', sfx: [['whoosh', 0]],
    lines: [
      { who: 'you', say: 'Air conditioning works.', emo: 'Casual inspector, pretending to be professional.', look: [135, 36, 2.6], punch: 1, label: { t: 'A/C: WORKS', at: [135, 36] } },
      { who: 'you', say: 'Seats are decent.', emo: 'Casual, pleased.', look: [218, 270, 2.3], punch: 1, label: { t: 'SEATS: DECENT', at: [218, 268] }, sfx: [['pat', 0.3]] },
      { who: 'you', say: "Honestly? I'd give it an eight out of ten.", emo: 'Smug, relaxed, cheeky.', look: [135, 220, 1.05], label: { t: 'RATING: 8/10', at: [52, 190] } },
    ] },
  { set: 'train', state: { pov: 0, you: 'sit', doors: 0 }, cam: [135, 220, 1.05], dur: 2.0, music: 'groove',
    sfx: [['chime', 0], ['doorClose', 0.3], ['depart', 1.0]], post: 0 },

  // ───────── SCENE 4 — THE STATION THAT ISN'T ON THE MAP ─────────
  { set: 'train', state: { pov: 0, you: 'sit', moving: 1 }, cam: [135, 220, 1.0], music: 'lofi', sfx: [['rumble', 0]],
    lines: [
      { who: 'nar', say: 'Everything is going smoothly.', emo: NAR, look: [90, 200, 1.4] },
      { who: 'nar', say: 'Until the train starts to slow down.', emo: NAR, state: { moving: 0 }, sfx: [['brakes', 0]], shake: 0.5, look: [135, 220, 1.0] },
    ] },
  { set: 'youCU', state: { face: 'confused' }, cam: [135, 240, 1.05], music: 'tension',
    lines: [
      { who: 'you', say: "Huh? There's no stop here.", emo: 'Confused, frowning, checking.' },
    ] },
  { set: 'train', state: { pov: 1, phone: 'nosignal', flicker: 1 }, cam: [135, 200, 1.2], music: 'tension',
    lines: [
      { who: 'nar', say: 'Then the lights die.', emo: NAR, state: { lights: 'off' }, sfx: [['powerdown', 0]], look: [135, 200, 1.3] },
      { who: 'ann', say: 'Next station...', emo: 'Crackling, slow.', sfx: [['static', 0]] },
      { who: 'nar', say: "The doors open onto a station you've never seen. No name. No people.", emo: NAR, state: { doors: 1, ghost: 1 }, sfx: [['doorOpen', 0], ['wind', 0.5]],
        look: [135, 200, 1.55], label: { t: 'STATION NAME: —', at: [135, 150] } },
      { who: 'nar', say: 'Just one light, flickering at the far end.', emo: NAR, look: [135, 205, 2.4], punch: 1, label: { t: 'SOMEONE THERE?', at: [135, 196] } },
    ] },
  { set: 'train', state: { pov: 1, phone: 'off', lights: 'off', doors: 1, ghost: 1 }, cam: [135, 220, 1.3], music: 'creep', pre: 0.4,
    sfx: [['steps', 0.1], ['steps', 2.6]],
    lines: [
      { who: 'nar', say: 'Then you hear footsteps.', emo: NAR, look: [135, 240, 1.5] },
      { who: 'ann', say: 'Please welcome... our next passenger.', emo: 'Very slow, eerie, almost gentle.', sfx: [['static', 0]], state: { doors: 0, girl: 'shadow' } },
      { who: 'nar', say: 'When you look up... someone is sitting across from you.', emo: NAR, look: [218, 235, 2.0], punch: 1, sfx: [['heartbeat', 0.2], ['doorClose', 0]] },
      { who: 'you', say: "Okay. Okay. That wasn't there a second ago.", emo: 'Barely whispering, shaky, frozen in place.', fx: 'inner' },
    ] },
  { set: 'train', state: { pov: 1, phone: 'off', lights: 'off', girl: 'shadow', moving: 1 }, cam: [175, 235, 1.3], music: 'creep', sfx: [['depart', 0], ['rumble', 0.6]],
    lines: [
      { who: 'nar', say: 'The train starts moving again. And the lights come back on.', emo: NAR, state: { lights: 'on', girl: 'sit' }, sfx: [['flicker', 2.2], ['impact', 2.9]], look: [210, 240, 1.7] },
    ] },

  // ───────── SCENE 5 — THE GIRL ─────────
  { set: 'train', state: { pov: 1, phone: 'off', girl: 'sit', moving: 1 }, cam: [210, 240, 1.7], music: 'creep',
    lines: [
      { who: 'nar', say: "It's a little girl. Seven, maybe eight years old.", emo: NAR, look: [218, 235, 2.2], label: { t: 'AGE: ~7', at: [218, 228] } },
      { who: 'nar', say: 'Soaking wet. Holding a rabbit plushie... with one eye torn out.', emo: NAR, look: [218, 262, 3.0], punch: 1,
        label: { t: 'BUNNY: 1 EYE MISSING', at: [214, 260] }, sfx: [['drip', 0.4], ['drip', 1.1]] },
    ] },
  { set: 'girlCU', state: { face: 'neutral' }, cam: [135, 240, 1.0], music: 'creep', pre: 0.4,
    lines: [
      { who: 'nar', say: "She doesn't say a word. She just... looks at you.", emo: NAR, look: [135, 245, 1.25] },
    ], post: 2.2, sfx: [['heartbeat', 3.2]] },
  { set: 'youCU', state: { face: 'scared' }, cam: [135, 240, 1.05], music: 'creep',
    lines: [
      { who: 'you', say: 'Who the hell is this? Lord have mercy, who the fuck is this?!', tempo: 1.1, fx: 'inner',
        emo: 'Panicked thoughts racing very fast under his breath, hyperventilating, voice shaking, almost crying.', shake: 0.4 },
      { who: 'you', say: '...A-are you lost?', emo: 'Out loud now, small and shaky, forcing politeness, voice cracking.', look: [135, 230, 1.2] },
    ] },
  { set: 'girlCU', state: { face: 'creepy', push: 1 }, cam: [135, 240, 1.0], music: 'creep', pre: 0.6,
    lines: [
      { who: 'girl', say: 'You can see me?', emo: 'Soft, delighted, a slow creepy whisper, smiling.', look: [135, 250, 1.5], sfx: [['sting', 0]] },
    ], post: 1.3 },
  { set: 'train', state: { pov: 0, girl: 'sit', moving: 1 }, cam: [218, 250, 1.6], music: 'tension',
    lines: [
      { who: 'nar', say: "Then you notice. The light is right above her... but she has no shadow.", emo: NAR, look: [218, 285, 2.6], punch: 1, label: { t: 'SHADOW: NONE', at: [218, 290] } },
      { who: 'nar', say: 'And the water dripping from her dress... never reaches the floor.', emo: NAR, look: [218, 280, 3.0], label: { t: 'WATER: NEVER LANDS', at: [218, 296] } },
      { who: 'you', say: 'Oh, hell no.', emo: 'Scared, breathy, swearing under his breath.', fx: 'inner', shake: 0.3, look: [180, 260, 1.4] },
    ] },

  // ───────── SCENE 6 — THE CENTER ─────────
  { set: 'girlCU', state: { face: 'sad' }, cam: [135, 240, 1.0], music: 'creep',
    lines: [
      { who: 'girl', say: 'I want to go to the center.', emo: 'Small, flat, staring.' },
      { who: 'girl', say: "I've been on this train for so long. Every night it stops for me... but it never goes to the center.", emo: 'Sad, quiet, a little shaky.', look: [135, 240, 1.15] },
      { who: 'girl', say: "I don't know where it is anymore. Mister... please. Will you take me there?", emo: 'Starting to sob, breaking voice, sniffling, pleading.', look: [135, 230, 1.35], sfx: [['drip', 0.6]] },
    ], post: 1.0 },
  { set: 'train', state: { pov: 1, girl: 'sit', moving: 1 }, cam: [190, 235, 1.4], music: 'tension',
    lines: [
      { who: 'nar', say: "She's crying now. And somehow... the whole train feels like it's waiting for you.", emo: NAR, look: [218, 235, 1.9] },
      { who: 'nar', say: "This train only stops when a passenger asks. There's a button for that.", emo: NAR, look: [174, 150, 3.0], punch: 1,
        label: { t: 'STOP REQUEST', at: [174, 150] }, sfx: [['ding', 0.4]] },
      { who: 'nar', say: 'Press it, and she gets off at the next station.', emo: NAR, look: [174, 152, 3.4] },
      { who: 'nar', say: "Or don't... and finish your shift.", emo: NAR, look: [135, 220, 1.05] },
    ], post: 0.8 },
  { set: 'choice', cam: [135, 240, 1], music: 'outro', pre: 0.3, sfx: [['boom', 0], ['glitch', 0.1]],
    lines: [
      { who: 'nar', say: 'What would you do?', emo: NAR },
    ], post: 5.5 },
  { set: 'title', state: { end: 1 }, dur: 2.4, music: 'outro' },
];
