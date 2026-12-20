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
    voice: 'A little girl, about eight years old. Small, soft, high-pitched, slightly breathy child\'s voice. Shy and polite.',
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
  { set: 'tunnel', state: { red: 1, speed: 1 }, cam: [135, 230, 1.25], dur: 1.6, music: 'hook',
    sfx: [['trainRush', 0], ['screech', 0.6]], fx: { shakeAll: 0.6 } },
  { set: 'train', state: { red: 1, flicker: 1, pov: 1, phone: 'nosignal', moving: 0 }, cam: [135, 200, 1.15], music: 'hook', pre: 0.1,
    lines: [
      { who: 'ann', say: 'Please welcome... our next passenger.', emo: 'Very slow, eerie, almost gentle.', look: [135, 200, 1.6] },
      { who: 'you', say: 'No. No, no, no, no. What the fuck is this?!', emo: 'Terrified and panicking, voice cracking and breaking, breathing fast, swearing out of fear.', shake: 1, look: [135, 210, 1.35], punch: 1,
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
        state: { phone: 'bank' }, label: { t: 'BALANCE: 12.40 DH', at: [135, 345] } },
      { who: 'nar', say: 'Your job applications get rejected faster than you can send them.', emo: NAR, look: [80, 205, 2.3], punch: 1,
        label: { t: 'REJECTED ×47', at: [80, 200] }, sfx: [['ding', 1.2], ['ding', 1.7], ['ding', 2.1]] },
      { who: 'nar', say: 'Then... you see this.', emo: NAR, look: [135, 350, 1.6],
        state: { phone: 'ad' }, sfx: [['notif', 2.4]] },
    ] },
  { set: 'phone', state: { phone: 'ad' }, cam: [135, 240, 1], music: 'groove', pre: 0.4, sfx: [['whoosh', 0], ['type', 0.2]],
    lines: [
      { who: 'nar', say: 'Three thousand dirhams. For two hours.', emo: NAR, look: [135, 225, 1.9], punch: 1,
        label: { t: '3,000 DH / SHIFT', at: [135, 222] } },
      { who: 'you', say: "That's twenty-five dirhams a minute.", emo: 'Quick greedy whisper, calculating, excited.', look: [135, 225, 2.3],
        label: { t: '= 25 DH PER MINUTE', at: [135, 238] }, sfx: [['kaching', 0.8]] },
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
  { set: 'office', state: { elias: 'sit', contract: 1 }, cam: [135, 240, 1], music: 'groove',
    lines: [
      { who: 'nar', say: 'That should probably be a red flag.', emo: NAR, look: [135, 210, 1.4] },
      { who: 'nar', say: 'But for three thousand? You can ignore a few.', emo: NAR, state: { contract: 2 }, look: [125, 300, 2.0], punch: 1,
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

  // ───────── SCENE 4 — THE UNEXPECTED STOP ─────────
  { set: 'train', state: { pov: 0, you: 'sit', moving: 1 }, cam: [135, 220, 1.0], music: 'groove', sfx: [['rumble', 0]],
    lines: [
      { who: 'nar', say: 'Everything is going smoothly.', emo: NAR, look: [90, 200, 1.4] },
      { who: 'nar', say: 'Until the train stops.', emo: NAR, state: { moving: 0, flicker: 1 }, sfx: [['brakes', 0], ['flicker', 1.0]], shake: 0.6, look: [135, 220, 1.0] },
    ] },
  { set: 'youCU', state: { face: 'confused' }, cam: [135, 240, 1.05], music: 'tension',
    lines: [
      { who: 'you', say: 'Huh?', emo: 'Confused, startled.' },
    ] },
  { set: 'train', state: { pov: 1, phone: 'nosignal', flicker: 1 }, cam: [135, 360, 1.7], music: 'tension',
    lines: [
      { who: 'you', say: "No signal. That's... weird.", emo: 'Uneasy, quiet.', label: { t: 'SIGNAL: NONE', at: [135, 400] } },
      { who: 'ann', say: 'Next station...', emo: 'Crackling, slow.', look: [135, 60, 1.6], sfx: [['static', 0]] },
      { who: 'ann', say: 'Please welcome... our next passenger.', emo: 'Slow, gentle, eerie.', look: [135, 200, 1.3], sfx: [['static', 0]] },
      { who: 'you', say: "What? Hey. Hey! What passenger? I'm the only one here!", emo: 'Nervous laugh turning into fear, voice cracking.', look: [135, 210, 1.5], punch: 1, shake: 0.4 },
    ] },
  { set: 'train', state: { pov: 1, phone: 'nosignal', doors: 1, ghost: 1 }, cam: [135, 200, 1.6], music: 'creep', dur: 3.2,
    sfx: [['doorOpen', 0], ['wind', 0.4]],
    labels: [{ t: 'STATION NAME: —', at: [135, 150], at_t: 1.0 }] },

  // ───────── SCENE 5 — THE GIRL ─────────
  { set: 'train', state: { pov: 1, phone: 'off', doors: 1, ghost: 1, girl: 'enter' }, cam: [135, 220, 1.35], music: 'creep',
    sfx: [['steps', 0.2]],
    lines: [
      { who: 'nar', say: "It's a little girl.", emo: NAR },
      { who: 'nar', say: 'Old clothes. Wet shoes.', emo: NAR, look: [140, 300, 2.4], punch: 1,
        label: { t: 'SHOES: SOAKED', at: [140, 318] }, sfx: [['drip', 0.4], ['drip', 1.0]] },
      { who: 'nar', say: "And she's holding a paper bag like it's the most precious thing in the world.", emo: NAR, look: [140, 262, 2.4],
        label: { t: 'PAPER BAG: ???', at: [140, 262] } },
    ] },
  { set: 'train', state: { pov: 1, doors: 0, girl: 'walk' }, cam: [175, 240, 1.25], music: 'creep', sfx: [['doorClose', 0], ['steps', 0.5]],
    lines: [
      { who: 'you', say: 'Okay. Schedule mix-up. Totally normal.', emo: 'Whispering to himself, trying to stay calm.' },
      { who: 'you', say: 'Where the hell did she even come from?', emo: 'Whispering, shaky, scared.', look: [218, 225, 1.7] },
    ] },
  { set: 'girlCU', state: { face: 'neutral' }, cam: [135, 240, 1.0], music: 'creep',
    lines: [
      { who: 'girl', say: 'Excuse me, mister?', emo: 'Timid.' },
      { who: 'you', say: 'Y-yeah?', emo: 'Startled, voice cracking.' },
      { who: 'girl', say: 'Is this train going to Central Station?', emo: 'Polite, hopeful.' },
      { who: 'you', say: 'I... think so?', emo: 'Unsure, nervous.' },
      { who: 'girl', say: "Good. I don't want to be late again.", emo: 'Relieved, a small smile, then sad on again.', state: { face: 'smile' } },
    ], post: 1.0, sfx: [['drip', 0.3]] },

  // ───────── SCENE 6 — THE DECISION ─────────
  { set: 'train', state: { pov: 1, girl: 'sit', phone: 'off' }, cam: [135, 220, 1.05], music: 'creep',
    lines: [
      { who: 'nar', say: 'Two options. Ignore her and finish your shift... or ask questions.', emo: NAR, look: [218, 230, 1.5] },
      { who: 'girl', say: 'Mister... do you have the time?', emo: 'Small cough first, then timid.', sfx: [['cough', 0]] },
    ] },
  { set: 'phone', state: { phone: 'clock' }, cam: [135, 240, 1], music: 'tension', sfx: [['whoosh', 0]],
    lines: [
      { who: 'nar', say: 'Eleven-fifty. The exact same time you boarded.', emo: NAR, look: [135, 200, 1.35], punch: 1,
        label: { t: '11:50 PM (AGAIN?)', at: [170, 215] } },
    ] },
  { set: 'girlCU', state: { face: 'sad' }, cam: [135, 240, 1], music: 'creep',
    lines: [
      { who: 'girl', say: 'Oh.', emo: 'Disappointed.' },
      { who: 'girl', say: 'Then... could you tell me when we arrive?', emo: 'Hopeful, small.' },
    ] },
  { set: 'train', state: { pov: 0, girl: 'sit' }, cam: [218, 260, 1.6], music: 'tension',
    lines: [
      { who: 'nar', say: 'Then you notice. Her shoes are dripping.', emo: NAR, look: [218, 268, 2.6], punch: 1, label: { t: 'WATER: DRIPPING', at: [214, 278] } },
      { who: 'nar', say: 'But the floor under her... is completely dry.', emo: NAR, look: [218, 290, 2.8], label: { t: 'FLOOR: DRY', at: [218, 300] } },
      { who: 'you', say: 'Oh, hell no.', emo: 'Scared, breathy, swearing under his breath.', shake: 0.3, look: [180, 260, 1.4] },
      { who: 'nar', say: "You're about to tell her to leave you alone. But then she asks...", emo: NAR, look: [218, 220, 1.8] },
    ] },
  { set: 'girlCU', state: { face: 'sad', push: 1 }, cam: [135, 230, 1.0], music: 'creep',
    lines: [
      { who: 'girl', say: 'Do you think my mummy is still waiting for me?', emo: 'Very quiet and sad, almost whispering.', look: [135, 215, 1.45] },
    ], post: 1.2, sfx: [['heartbeat', 0.5]] },
  { set: 'train', state: { pov: 1, girl: 'sit' }, cam: [200, 230, 1.5], music: 'creep',
    lines: [
      { who: 'nar', say: "And for some reason... you can't ignore that question.", emo: NAR, look: [135, 220, 1.0] },
    ], post: 0.8 },

  // ───────── SCENE 7 — THE END OF THE MISSION ─────────
  { set: 'train', state: { pov: 1, girl: 'gone', doors: 1, moving: 0 }, cam: [135, 220, 1.05], music: 'tension', sfx: [['brakes', 0], ['doorOpen', 0.9]],
    lines: [
      { who: 'nar', say: 'The train stops. The doors open.', emo: NAR, look: [135, 200, 1.2] },
      { who: 'nar', say: "And just like that, you're back where you started.", emo: NAR, look: [218, 240, 1.6], label: { t: 'PASSENGER: GONE', at: [218, 230] } },
    ] },
  { set: 'station', state: { you: 'stand' }, cam: [135, 260, 1.05], music: 'tension',
    lines: [
      { who: 'nar', say: "You check the time. It's still eleven-fifty.", emo: NAR, look: [135, 80, 2.4], punch: 1, label: { t: 'CLOCK: 11:50', at: [135, 82] } },
    ] },
  { set: 'phone', state: { phone: 'calls' }, cam: [135, 240, 1], music: 'tension', sfx: [['buzz', 0.1], ['buzz', 0.9]],
    lines: [
      { who: 'nar', say: 'And seven missed calls. From Elias.', emo: NAR, look: [135, 200, 1.6], label: { t: 'MISSED CALLS: 7', at: [135, 190] } },
    ] },
  { set: 'youCU', state: { face: 'angry' }, cam: [135, 240, 1.0], music: 'rage',
    lines: [
      { who: 'you', say: 'WHAT THE HELL WAS THAT?!', emo: 'Screaming at the top of his lungs, furious and terrified, voice breaking.', shake: 1, punch: 1, look: [135, 230, 1.2] },
      { who: 'you', say: 'I signed up for a quality inspection, not some creepy-ass ghost train!', emo: 'Ranting, angry and shaken, fast.', look: [135, 240, 1.0] },
    ] },
  { set: 'station', state: { you: 'phone' }, cam: [135, 330, 1.5], music: 'rage', sfx: [['dial', 0]],
    lines: [
      { who: 'you', say: "Listen. I don't know what game you're playing, but I am NOT doing this again!", emo: 'Furious on the phone, shouting, out of breath.', shake: 0.3 },
    ] },

  // ───────── SCENE 8 — THE PAYMENT ─────────
  { set: 'office', state: { elias: 'sit', contract: 0 }, cam: [135, 220, 1.45], music: 'groove', pre: 0.2, sfx: [['whoosh', 0]],
    lines: [
      { who: 'elias', say: 'Welcome back.', emo: 'Warm, completely unbothered.' },
      { who: 'you', say: 'Welcome back? Are you insane? There was a kid on that train!', emo: 'Furious, shouting, outraged.', shake: 0.4, look: [135, 240, 1.05] },
      { who: 'elias', say: 'Oh?', emo: 'Genuinely amused, curious.', look: [135, 205, 2.0], punch: 1 },
      { who: 'you', say: "Don't oh me! You said I'd be alone!", emo: 'Angry, pointing, frustrated.' },
    ] },
  { set: 'eliasCU', state: { face: 'open', push: 1 }, cam: [135, 235, 1.05], music: 'tension',
    lines: [
      { who: 'elias', say: 'And... were you not?', emo: 'Soft, knowing, gentle and unsettling.', look: [135, 215, 1.4] },
    ], post: 1.2 },
  { set: 'office', state: { elias: 'sit', envelope: 1 }, cam: [135, 240, 1.0], music: 'groove',
    lines: [
      { who: 'you', say: '...You know what? Forget it. Just pay me.', emo: 'Deflating, exhausted, grumbling.' },
      { who: 'elias', say: 'Of course.', emo: 'Soft laugh, pleased.', sfx: [['paper', 0.4]] },
      { who: 'you', say: "What's this?", emo: 'Suspicious.' , look: [135, 300, 2.0] },
      { who: 'elias', say: 'Your payment.', emo: 'Light.' },
    ] },
  { set: 'phone', state: { phone: 'cash' }, cam: [135, 240, 1], music: 'drop', sfx: [['kaching', 0.2], ['sparkle', 0.4]],
    lines: [
      { who: 'you', say: '...You said three thousand.', emo: 'Stunned, quiet.', look: [135, 230, 1.5], label: { t: '6,000 DH', at: [135, 210] } },
    ] },
  { set: 'eliasCU', state: { face: 'smile', lean: 1 }, cam: [135, 240, 1.0], music: 'groove',
    lines: [
      { who: 'elias', say: 'A small bonus. For completing your first assessment.', emo: 'Smooth, generous.' },
      { who: 'elias', say: "You're surprisingly good at this.", emo: 'Quiet, leaning in, intimate and teasing.', state: { face: 'open' }, look: [135, 220, 1.35], punch: 1 },
      { who: 'you', say: 'Good at what?', emo: 'Confused, wary.' },
      { who: 'elias', say: 'Well... keep performing like this, and you could be rich in no time.', emo: 'Playful, tempting, like a salesman closing a deal.', state: { face: 'smile' }, look: [135, 240, 1.0] },
    ] },
  { set: 'youCU', state: { face: 'greedy' }, cam: [135, 240, 1.0], music: 'groove',
    lines: [
      { who: 'you', say: 'Six thousand. One night.', emo: 'Slow, greedy whisper, eyes widening, tempted.', look: [135, 225, 1.3], sfx: [['kaching', 1.6]] },
      { who: 'you', say: "Maybe this job isn't so bad after all.", emo: 'Talking himself into it, a sly grin.' },
    ] },
  { set: 'eliasCU', state: { face: 'smile' }, cam: [135, 235, 1.1], music: 'tension',
    lines: [
      { who: 'elias', say: 'Shall I book you for tomorrow?', emo: 'Sweet, inviting, smiling.' },
      { who: 'you', say: '...What time?', emo: 'Hesitant, then giving in.' },
      { who: 'elias', say: "Oh, and one more thing. Tomorrow, she'll ask you for something. What you do... is entirely up to you.", emo: 'Playful and mysterious, quieter, as if sharing a secret.', state: { face: 'open' }, look: [135, 215, 1.4] },
    ] },
  { set: 'choice', cam: [135, 240, 1], music: 'outro', pre: 0.3, sfx: [['boom', 0], ['glitch', 0.1]],
    lines: [
      { who: 'elias', say: 'Choose wisely. Or profitably.', emo: 'Light, amused, final.' },
    ], post: 4.5 },
  { set: 'title', state: { end: 1 }, dur: 2.4, music: 'outro' },
];
