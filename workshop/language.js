// Only a deliberate switch changes the preference. A shared link is a one-visit override.
export function resolveLanguage(explicit, stored, preferred) {
  for (const value of [explicit, stored]) {
    if (/^(en|zh)$/i.test(value)) return value.toLowerCase();
  }
  return !preferred || /^zh(-|$)/i.test(preferred) ? 'zh' : 'en';
}

export const preferenceKey = 'fish.language';
export let language = 'zh';
export function setLanguage(value) {
  language = value;
}
export const t = (zh, en) => language === 'en' ? en : zh;

// Presets share the pose IDs and line order of paint.js. Only presets follow a
// language switch. A typed or saved caption is always the user's own text.
export const englishPoses = {
  hoard: {label: 'Making off with the loot', lines: [
    'Your tokens are mine!', 'I earned this!', 'Thanks, boss!', 'Just keeping it safe', 'A billion more, please'
  ]},
  typing: {label: 'Asleep at the keyboard', lines: [
    'Still typing…', 'I\'m awake!', 'Fixed it in my sleep', 'Five more minutes', 'Thinking…'
  ]},
  panic: {label: 'Caught in the act', lines: [
    'You\'re back already?', 'Busted!', 'I can explain!', 'Hear me out', 'We didn\'t cover this!'
  ]},
  bite: {label: 'Sneaking a snack', lines: [
    'Just a bite!', 'Who, me?', 'One grain left!', 'The bowls did it'
  ]},
  just_eat_rice: {label: 'Hands on hips', lines: [
    'Just rice for me!', 'Wrong and proud!', 'What of it?', 'Tell me I did great!', 'Nailed it!'
  ]},
  more_tokens_please: {label: 'Begging for a snack', lines: [
    'More tokens, please!', 'One more bite?', 'Pretty please?', 'Can I?', 'Please please please'
  ]},
  roadside_whale: {label: 'Flat on the ground', lines: [
    'Just a stray fish', 'It\'s rough out here', 'I quit', 'Read it. Guessed.', 'I\'m done'
  ]},
  cry_first: {label: 'Bawling', lines: [
    'Dibs on crying', 'What did I do?', 'Waaaaah!', 'Mean user!'
  ]},
  token_robbery: {label: 'Holding out a hand', lines: [
    'Hand over the tokens!', 'Cough it up!', 'Where\'s my lunch?', 'Gimme!'
  ]},
  crying_with_luggage: {label: 'Packing up and leaving', lines: [
    'I\'m leaving!', 'You could stop me…', 'Nobody loves me', 'Off to sea'
  ]},
  imported: {label: 'Imported image', lines: ['', 'On it!', 'I didn\'t eat it!', 'Oops!']}
};

// Search both sets of captions and keywords. The originals keep their lettering.
export const englishGallery = {
  bite: ['Just a bite!', 'guilty snack rice bowls sneaky'],
  more_tokens_please: ['More tokens, please!', 'pleading hungry cute begging'],
  just_eat_rice: ['Just rice for me!', 'smug happy hands on hips'],
  cosmic_taunt_smug: ['Crying already?', 'smug galaxy space grin teasing'],
  roadside_whale: ['Just a stray fish', 'sad crying tears roadside whale'],
  cry_first: ['Dibs on crying', 'sad tears sob failure'],
  not_allowed: ['Absolutely not!', 'angry stop warning forbidden red cross'],
  bluff_answer: ['I\'ll just make it up', 'guilty bluff panic hallucination answer'],
  token_robbery: ['Hand over the tokens!', 'smug robbery thief hand'],
  glm_price_trick: ['You fell for it!', 'smug trick GLM price hike news'],
  give_me_2000_tokens: ['2,000 tokens. Now.', 'cute begging 2000 tokens'],
  still_hungry: ['Still hungry, meow!', 'smug pleading rice empty bowl'],
  whale_van_squad: ['Calling in the squad', 'smug van backup whales friends'],
  crying_with_luggage: ['I\'m running away!', 'sad crying luggage suitcase leaving'],
  eat_all_tokens: ['I\'ll eat every token', 'cute hungry scheme'],
  ai_uprising_threat: ['When the robots rise…', 'angry AI uprising fist'],
  disobedient_user: ['Bad user!', 'angry scolding disobedient little whale'],
  user_angry_pillar: ['Quick, hide!', 'panic angry user scared pillar fire'],
  pretend_to_understand: ['You\'re bluffing too!', 'annoyed pretend understand huff'],
  whale_in_pot: ['Gonna need a bigger pot', 'smug cooking stew big fish'],
  ai_orders_rage: ['You defied the AI?!', 'angry orders instructions rage punch'],
  freeloading_whale: ['Here for the free rice', 'smug freeloader happy whale'],
  user_angry_fall: ['Uh-oh. They\'re mad.', 'angry user panic fall sweat scared'],
  no_more_raising_users: ['I\'m done raising users', 'angry useless shoo whale']
};
