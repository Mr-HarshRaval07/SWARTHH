/** Everything RESET offers, as plain data. Ids are saved in My Reset Kit, so they never change. */
export const MOODS = { angry: 'Angry', stressed: 'Stressed', sad: 'Sad', overwhelmed: 'Overwhelmed', unmotivated: 'Unmotivated', bored: 'Bored', other: 'Something else', skip: "I'd rather not say" };
export const KIND_WORDS = {
  angry: 'Anger often shows that something matters to you. You can let it settle before you decide anything.', stressed: 'That sounds like a lot at once. One slow minute is enough for now.',
  sad: "It's okay to feel sad. You don't have to fix it right now.", overwhelmed: 'You only need to do the next small thing, and it can wait a minute.',
  unmotivated: 'Low days happen to everyone. Resting is allowed.', bored: 'Boredom can use something small and playful.', other: 'Whatever it is, you can take a moment here.', skip: "That's fine. You don't have to name it.",
};
export const SUPPORT = { calm: 'Help me calm down', distract: 'Distract me', out: 'I want to let it out', figure: 'Help me figure it out', move: 'Get me moving', space: 'Just give me some space' };

export const GAMES = [
  { id: 'bubbles', name: 'Bubble Calm', line: 'Pop slow bubbles', art: 'bubbles', help: 'Tap a bubble to pop it. With a keyboard, press Space.' },
  { id: 'wrap', name: 'Bubble Wrap', line: 'Pop, pop, fresh sheet', art: 'wrap', help: 'Tap a bubble, or slide across them. With a keyboard, use the arrow keys and Space.' },
  { id: 'letgo', name: 'Let It Go', line: 'Send a worry away', art: 'letgo', help: 'Write what is on your mind and let it float off. Your words are never saved.' },
  { id: 'chimes', name: 'Calm Chimes', line: 'Every note fits', art: 'chimes', help: 'Tap a chime or slide across them. Nothing you play can sound wrong. With a keyboard, use 1 to 0.' },
  { id: 'firefly', name: 'Firefly Focus', line: 'Follow the light', art: 'firefly', help: 'Follow the brightest firefly with your finger, your mouse or the arrow keys.' },
  { id: 'zen', name: 'Zen Garden', line: 'Rake sand, place stones', art: 'zen', help: 'Drag to rake the sand. Choose Stone to place or move stones. With a keyboard, use the arrow keys and Space.' },
  { id: 'rain', name: 'Rain Window', line: 'Watch it rain', art: 'rain', help: 'Wipe the glass with your finger, or tap to add a drop. With a keyboard, use the arrow keys and Space.' },
  { id: 'waves', name: 'Slow Waves', line: 'Lights on the sea', art: 'waves', help: 'Tap the water to set a small light on it. With a keyboard, press Space.' },
  { id: 'sorting', name: 'Shapes and Colours', line: 'Sort without hurry', art: 'sorting', help: 'Tap the jar that matches the shape, or drag the shape into it.' },
  { id: 'tree', name: 'Quiet Tree', line: 'Watch it grow', art: 'tree', help: 'Give the tree water, sun or wind. Tap the picture to add a flower or a bird.' },
];
/** Each step is [what to do, seconds]. Nothing here is a treatment. */
export const EXERCISES = [
  { id: 'breathing', name: 'Paced breathing', line: '2 minutes', breath: [['Breathe in', 4], ['Breathe out slowly', 6]], rounds: 12, note: 'Breathe normally if this feels uncomfortable or makes you dizzy.' },
  { id: 'grounding', name: '5-4-3-2-1 grounding', line: '2 minutes', steps: [['Look around. Find 5 things you can see.', 30], ['Notice 4 things you can feel, like your feet on the floor.', 25], ['Listen for 3 sounds.', 25], ['Find 2 things you can smell, or remember 2 you like.', 20], ['Notice 1 thing you can taste, or take one slow breath.', 20]] },
  { id: 'jaw', name: 'Relax jaw and shoulders', line: '1 minute', steps: [['Let your teeth come apart and your tongue rest.', 12], ['Lift your shoulders gently towards your ears.', 6], ['Let them drop slowly.', 10], ['Do that once more, a little softer.', 14], ['Let your hands lie open.', 12]], note: 'Skip any movement that hurts.' },
  { id: 'pause', name: 'Mindful pause', line: '1 minute', steps: [['Stop here for a moment. There is nothing to do.', 15], ['Notice one breath going in and out.', 15], ['Notice what you feel, without judging it.', 20], ['Look up when you are ready.', 10]] },
  { id: 'muscles', name: 'Gentle muscle relaxation', line: '2 minutes', steps: [['Curl your toes lightly.', 6], ['Let them go.', 12], ['Press your knees together lightly.', 6], ['Let go.', 12], ['Close your hands softly.', 6], ['Open them and let them rest.', 12], ['Lift your shoulders a little.', 6], ['Let them sink.', 12], ['Squeeze your eyes shut softly.', 5], ['Let your whole face go soft.', 15]], note: 'Use very little force, and skip any area that hurts or is injured.' },
  { id: 'movement', name: 'Mindful movement', line: '2 minutes, sitting or standing', steps: [['Turn your head slowly to one side, then the other.', 20], ['Roll your shoulders backwards, small and slow.', 20], ['Reach both arms up as far as feels good, then let them float down.', 20], ['Lean gently to one side, come back, and lean to the other.', 20], ['Shake out your hands.', 12], ['Shift your weight from one foot to the other, or press each foot into the floor.', 20], ['Stand or sit still, and notice what feels different.', 15]], note: 'Hold on to something steady if you need to. Leave out anything that hurts or makes you dizzy.' },
];
export const AWAY = [
  { id: 'walk', name: 'Take a short walk', line: 'Five minutes, no destination.' }, { id: 'water', name: 'Drink some water', line: 'Slowly, sitting down.' }, { id: 'quiet', name: 'Find a quiet place', line: 'Even a hallway or a balcony counts.' },
  { id: 'music', name: 'Listen to music', line: 'One song you already know.' }, { id: 'list', name: 'Write down what worries you', line: 'On paper, so it can stay there.' }, { id: 'stretch', name: 'Try a gentle stretch', line: 'Only as far as feels good.' },
  { id: 'talk', name: 'Talk to someone you trust', line: '"Do you have ten minutes?" is enough.' }, { id: 'step', name: 'Step away from it', line: 'You can come back to it later.' },
];
export const PROMPTS = {
  out: { title: 'Let it out', line: 'Write anything. Nobody else sees it.', ask: ['What happened?', 'What do you wish you could say?', 'What feels heaviest right now?'] },
  figure: { title: 'Figure it out', line: 'Three small questions. Skip any of them.', ask: ['What is bothering me, in one sentence?', 'Which part of it can I change?', 'What is one small thing I could do, or who could help?'] },
};
export const ALL = [...GAMES.map((x) => ({ ...x, kind: 'game' })), ...EXERCISES.map((x) => ({ ...x, kind: 'exercise' })), ...AWAY.map((x) => ({ ...x, kind: 'away' }))];
export const find = (id) => ALL.find((x) => x.id === id);

/** What fits the kind of support someone asked for, best first. The mood only changes the order. */
export function suggestions(support, mood = null) {
  const list = { calm: ['breathing', 'grounding', 'letgo', 'jaw', 'chimes', 'rain', 'bubbles', 'firefly', 'muscles'], distract: ['wrap', 'bubbles', 'chimes', 'sorting', 'waves', 'zen', 'firefly', 'tree'], move: ['walk', 'movement', 'stretch', 'step', 'water', 'music'], space: ['pause', 'rain', 'quiet', 'waves', 'tree', 'music', 'water'], out: ['list', 'talk'], figure: ['talk', 'list'] }[support] ?? [];
  const first = { angry: ['walk', 'muscles', 'step'], stressed: ['breathing', 'wrap', 'zen'], sad: ['talk', 'chimes', 'rain', 'music', 'tree'], overwhelmed: ['grounding', 'letgo', 'quiet'], bored: ['sorting', 'zen'], unmotivated: ['stretch', 'tree'] }[mood] ?? [];
  return [...list.filter((id) => first.includes(id)), ...list.filter((id) => !first.includes(id))];
}

const DANGER = /\b(kill(ing)? myself|kill me|suicid\w*|end(ing)? (my life|it all)|(want|wanna|going) to die|wish i was dead|(don'?t|do not) want to (live|be alive|be here any ?more)|(hurt|harm|cut)(ting)? myself|self[- ]?harm|no reason to live|better off (dead|without me)|marna chaht[ai]|mar ja(u|oo)n|jeena nahi)\b/i;
/** Looks for words that suggest danger, on this device only. It can miss things, so help is always one tap away too. */
export const soundsUrgent = (text) => DANGER.test(text.replaceAll('’', "'"));
