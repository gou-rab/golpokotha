// Ready-made stories (classic public-domain fables + one classroom story), in English and Bangla.
const T = (en, bn) => ({ en, bn });

const RAW = [
  {
    id: 'crow', tag: T('Kids · Fable', 'শিশু · উপকথা'), accent: '#2EC4B6',
    title: T('The Clever Thirsty Crow', 'বুদ্ধিমান তৃষ্ণার্ত কাক'),
    moral: T('Where there is a will, there is a way.', 'ইচ্ছা থাকলে উপায় হয়।'),
    cast: [{ id: 'c1', type: 'crow', name: T('Kaku', 'কাকু') }, { id: 'c2', type: 'boy', name: T('Bablu', 'বাবলু') }],
    scenes: [
      { background: 'desert', time: 'day', camera: 'panRight', narration: T('It was a very hot summer day.', 'এক ভীষণ গরমের দুপুর।'),
        characters: [{ id: 'c1', x: 0.45, action: 'walk' }],
        lines: [{ speaker: 'c1', text: T('Oh, I am so thirsty! I need water.', 'উফ, কী তেষ্টা পেয়েছে! একটু জল চাই।') }] },
      { background: 'village', time: 'day', camera: 'zoomIn', narration: T('Kaku flew to a village and found a pot.', 'কাকু উড়ে গিয়ে এক গ্রামে একটা কলসি দেখতে পেল।'),
        characters: [{ id: 'c1', x: 0.4, action: 'jump' }],
        lines: [{ speaker: 'c1', text: T('A pot! But the water is so low. My beak cannot reach it.', 'কলসি! কিন্তু জল তো একদম নিচে। ঠোঁট পৌঁছাচ্ছে না।') }] },
      { background: 'village', time: 'day', camera: 'shake', narration: '',
        characters: [{ id: 'c1', x: 0.35, action: 'idle' }, { id: 'c2', x: 0.7, action: 'wave' }],
        lines: [{ speaker: 'c2', text: T('Hello crow! Why do you look so sad?', 'এই যে কাক! তোমার মন খারাপ কেন?') },
                { speaker: 'c1', text: T('Wait... I have an idea! Pebbles!', 'দাঁড়াও... একটা বুদ্ধি এসেছে! নুড়ি পাথর!') }] },
      { background: 'village', time: 'evening', camera: 'zoomIn', narration: T('One by one, Kaku dropped pebbles into the pot.', 'একটা একটা করে কাকু কলসিতে নুড়ি ফেলল।'),
        characters: [{ id: 'c1', x: 0.45, action: 'jump' }, { id: 'c2', x: 0.75, action: 'idle' }],
        lines: [{ speaker: 'c1', text: T('Look! The water is rising up!', 'দেখো! জল উপরে উঠে আসছে!') },
                { speaker: 'c2', text: T('Wow! You are so clever!', 'বাহ! তুমি তো খুব বুদ্ধিমান!') }] },
    ],
  },
  {
    id: 'lion', tag: T('Kids · Friendship', 'শিশু · বন্ধুত্ব'), accent: '#FF8A3D',
    title: T('The Lion and the Little Mouse', 'সিংহ আর ছোট্ট ইঁদুর'),
    moral: T('No act of kindness is ever too small.', 'ছোট উপকারও কখনো বৃথা যায় না।'),
    cast: [{ id: 'c1', type: 'lion', name: T('Raja Lion', 'সিংহরাজ') }, { id: 'c2', type: 'mouse', name: T('Chiku', 'চিকু') }],
    scenes: [
      { background: 'forest', time: 'day', camera: 'zoomIn', narration: T('In a big forest, a lion was sleeping.', 'এক বড় জঙ্গলে এক সিংহ ঘুমাচ্ছিল।'),
        characters: [{ id: 'c1', x: 0.38, action: 'idle' }, { id: 'c2', x: 0.72, action: 'jump' }],
        lines: [{ speaker: 'c2', text: T('Wheee! What a soft hill to play on!', 'ইয়াহু! কী নরম পাহাড়, খেলতে দারুণ!') },
                { speaker: 'c1', text: T('Who dares to wake me? I will eat you!', 'কে আমার ঘুম ভাঙাল? তোকে খেয়ে ফেলব!') }] },
      { background: 'forest', time: 'day', camera: 'shake', narration: '',
        characters: [{ id: 'c1', x: 0.38, action: 'idle' }, { id: 'c2', x: 0.66, action: 'idle' }],
        lines: [{ speaker: 'c2', text: T('Please let me go! One day I will help you.', 'আমাকে ছেড়ে দাও! একদিন আমি তোমার উপকার করব।') },
                { speaker: 'c1', text: T('Ha ha! A tiny mouse help me? Go on then.', 'হা হা! পুঁচকে ইঁদুর আমার উপকার করবে? যা, পালা।') }] },
      { background: 'forest', time: 'night', camera: 'zoomIn', narration: T('Some days later, the lion was caught in a hunter\'s net.', 'কিছুদিন পর সিংহ শিকারির জালে আটকে পড়ল।'),
        characters: [{ id: 'c1', x: 0.45, action: 'idle' }],
        lines: [{ speaker: 'c1', text: T('Help! Somebody help me!', 'বাঁচাও! কেউ আমাকে বাঁচাও!') }] },
      { background: 'forest', time: 'evening', camera: 'panLeft', narration: T('Chiku heard him and bit through the net.', 'চিকু শুনতে পেয়ে জাল কেটে দিল।'),
        characters: [{ id: 'c1', x: 0.35, action: 'idle' }, { id: 'c2', x: 0.62, action: 'jump' }],
        lines: [{ speaker: 'c2', text: T('You are free, my friend!', 'তুমি মুক্ত, বন্ধু!') },
                { speaker: 'c1', text: T('Thank you, little one. You are a true friend.', 'ধন্যবাদ ছোট্ট বন্ধু। তুমিই আসল বন্ধু।') }] },
    ],
  },
  {
    id: 'race', tag: T('Kids · Classic', 'শিশু · ক্লাসিক'), accent: '#B388FF',
    title: T('The Tortoise and the Rabbit', 'কচ্ছপ আর খরগোশ'),
    moral: T('Slow and steady wins the race.', 'ধীরে চলো, স্থির থাকো, জয় তোমারই।'),
    cast: [{ id: 'c1', type: 'rabbit', name: T('Fluffy', 'তুলতুল') }, { id: 'c2', type: 'tortoise', name: T('Dhiru', 'ধীরু') }, { id: 'c3', type: 'fox', name: T('Judge Fox', 'বিচারক শিয়াল') }],
    scenes: [
      { background: 'garden', time: 'day', camera: 'static', narration: '',
        characters: [{ id: 'c1', x: 0.3, action: 'jump' }, { id: 'c2', x: 0.62, action: 'idle' }],
        lines: [{ speaker: 'c1', text: T('You are so slow, Dhiru! I can beat you any day.', 'তুমি কী ধীর, ধীরু! আমি তোমাকে যেকোনো দিন হারাব।') },
                { speaker: 'c2', text: T('Then let us have a race tomorrow.', 'তাহলে কাল একটা দৌড় হয়ে যাক।') }] },
      { background: 'forest', time: 'day', camera: 'zoomIn', narration: T('The race began. Fluffy ran far ahead.', 'দৌড় শুরু হল। তুলতুল অনেক এগিয়ে গেল।'),
        characters: [{ id: 'c3', x: 0.22, action: 'wave' }, { id: 'c1', x: 0.55, action: 'walk' }, { id: 'c2', x: 0.82, action: 'walk' }],
        lines: [{ speaker: 'c3', text: T('Ready, steady, go!', 'তৈরি... প্রস্তুত... দৌড়!') }] },
      { background: 'river', time: 'evening', camera: 'panRight', narration: T('Fluffy felt so sure that she took a nap.', 'তুলতুল এত নিশ্চিন্ত ছিল যে ঘুমিয়ে পড়ল।'),
        characters: [{ id: 'c1', x: 0.35, action: 'idle' }, { id: 'c2', x: 0.7, action: 'walk' }],
        lines: [{ speaker: 'c2', text: T('Step by step, I will reach the end.', 'এক পা এক পা করে আমি পৌঁছে যাব।') }] },
      { background: 'garden', time: 'evening', camera: 'zoomIn', narration: '',
        characters: [{ id: 'c2', x: 0.4, action: 'jump' }, { id: 'c3', x: 0.65, action: 'wave' }, { id: 'c1', x: 0.86, action: 'walk' }],
        lines: [{ speaker: 'c3', text: T('Dhiru the tortoise wins the race!', 'কচ্ছপ ধীরু দৌড়ে জিতেছে!') },
                { speaker: 'c1', text: T('Oh no! I should not have slept.', 'হায় হায়! ঘুমানো উচিত হয়নি।') }] },
    ],
  },
  {
    id: 'water', tag: T('Teachers · Class', 'শিক্ষক · ক্লাস'), accent: '#FF5D8F',
    title: T('Ria Saves Water', 'রিয়া জল বাঁচায়'),
    moral: T('Every drop counts. Save water every day.', 'প্রতিটি ফোঁটা মূল্যবান। রোজ জল বাঁচাও।'),
    cast: [{ id: 'c1', type: 'teacher', name: T('Mitra Sir', 'মিত্র স্যার') }, { id: 'c2', type: 'girl', name: T('Ria', 'রিয়া') }, { id: 'c3', type: 'boy', name: T('Tublu', 'টুবলু') }],
    scenes: [
      { background: 'school', time: 'day', camera: 'zoomIn', narration: T('At school, Mitra Sir asked a question.', 'স্কুলে মিত্র স্যার একটা প্রশ্ন করলেন।'),
        characters: [{ id: 'c1', x: 0.3, action: 'idle' }, { id: 'c2', x: 0.6, action: 'idle' }, { id: 'c3', x: 0.8, action: 'idle' }],
        lines: [{ speaker: 'c1', text: T('Children, who can tell me why water is precious?', 'বাচ্চারা, কে বলবে জল কেন এত মূল্যবান?') },
                { speaker: 'c2', text: T('Because we cannot live without water, Sir!', 'কারণ জল ছাড়া আমরা বাঁচতে পারি না, স্যার!') }] },
      { background: 'room', time: 'evening', camera: 'panLeft', narration: T('At home, Ria saw a tap running.', 'বাড়িতে রিয়া দেখল কল থেকে জল পড়েই যাচ্ছে।'),
        characters: [{ id: 'c3', x: 0.35, action: 'idle' }, { id: 'c2', x: 0.68, action: 'walk' }],
        lines: [{ speaker: 'c2', text: T('Tublu! Please close the tap while brushing.', 'টুবলু! দাঁত মাজার সময় কলটা বন্ধ রাখো।') },
                { speaker: 'c3', text: T('Oops! Sorry didi, I will remember.', 'ওহ! সরি দিদি, মনে রাখব।') }] },
      { background: 'garden', time: 'day', camera: 'zoomOut', narration: '',
        characters: [{ id: 'c2', x: 0.4, action: 'wave' }, { id: 'c3', x: 0.65, action: 'jump' }],
        lines: [{ speaker: 'c2', text: T('We use the leftover water for our plants!', 'বেঁচে যাওয়া জল আমরা গাছে দিই!') },
                { speaker: 'c3', text: T('Our garden is happy, and so are we!', 'আমাদের বাগানও খুশি, আমরাও খুশি!') }] },
    ],
  },
  {
    id: 'poem', tag: T('Teachers · Recitation', 'শিক্ষক · আবৃত্তি'), accent: '#FFD23F',
    title: T('Poem Day: My Village', 'কবিতা দিবস: আমার গ্রাম'),
    moral: T('When you step forward with courage, your talent shines.', 'সাহস করে এগিয়ে এলে প্রতিভা প্রকাশ পায়।'),
    cast: [{ id: 'c1', type: 'teacher', name: T('Mitra Sir', 'মিত্র স্যার') }, { id: 'c2', type: 'girl', name: T('Ria', 'রিয়া') }],
    scenes: [
      { background: 'school', time: 'day', camera: 'zoomIn', narration: T('It was Poem Day at school.', 'আজ স্কুলে কবিতা দিবস।'),
        characters: [{ id: 'c1', x: 0.33, action: 'idle' }, { id: 'c2', x: 0.66, action: 'idle' }],
        lines: [{ speaker: 'c1', text: T('Ria, can you recite a poem for us today?', 'রিয়া, তুমি কি আজকে একটি কবিতা আবৃত্তি করতে পারবে?') },
                { speaker: 'c2', text: T('Yes, Sir! I will recite my own poem, "My Village".', 'হ্যাঁ স্যার, আমি পারব। আমি আমার নিজের লেখা কবিতা "আমার গ্রাম" শোনাব।') }] },
      { background: 'village', time: 'day', camera: 'zoomIn', narration: '',
        characters: [{ id: 'c2', x: 0.5, action: 'idle' }],
        lines: [{ speaker: 'c2', poem: true, text: T(
          'Sunshine on the fields of green, the river flowing by,\nBoats with sails go drifting past, and birds sing in the sky.\nMother smiles in our mud home, the courtyard full of light,\nOf all the places in the world, my village feels just right.\nEvening falls, the conch shells call, the fireflies glow and play,\nGrandma tells us stories as we gather round to stay.\nWherever in the world I go, my heart stays where it grew,\nMy little village calls me back, the whole year through.',
          'সবুজ মাঠে রোদ পড়েছে, নদী বয়ে যায়,\nপাল তুলে নৌকা চলে, পাখি গান গায়।\nমাটির ঘরে মায়ের হাসি, উঠোন ভরা আলো,\nএই গ্রামটা আমার কাছে সবার চেয়ে ভালো।\nসন্ধ্যা নামে, শাঁখ বাজে, জোনাকি জ্বলে,\nঠাকুমা গল্প বলেন তুলসীতলার কোলে।\nযেখানেই যাই না কেন, মন পড়ে থাকে,\nআমার ছোট্ট গ্রামটা আমায় সদাই ডাকে।') }] },
      { background: 'school', time: 'day', camera: 'zoomOut', narration: '',
        characters: [{ id: 'c1', x: 0.33, action: 'wave' }, { id: 'c2', x: 0.66, action: 'jump' }],
        lines: [{ speaker: 'c1', text: T('Wonderful, Ria! That was beautiful. Well done!', 'অসাধারণ রিয়া! খুব সুন্দর হয়েছে। শাবাশ!') },
                { speaker: 'c2', text: T('Thank you, Sir!', 'ধন্যবাদ স্যার!') }] },
    ],
  },
];

function pick(v, lang) { return v && typeof v === 'object' && 'en' in v ? v[lang] || v.en : v; }

export function templateScript(id, lang = 'en') {
  const t = RAW.find(x => x.id === id) || RAW[0];
  return {
    title: pick(t.title, lang), moral: pick(t.moral, lang), lang,
    cast: t.cast.map(c => ({ ...c, name: pick(c.name, lang) })),
    scenes: t.scenes.map(s => ({ ...s, narration: pick(s.narration, lang), characters: s.characters.map(c => ({ ...c })), lines: s.lines.map(l => ({ speaker: l.speaker, text: pick(l.text, lang), ...(l.poem ? { poem: true } : {}) })) })),
  };
}

export const TEMPLATES = RAW.map(t => ({ id: t.id, title: t.title, tag: t.tag, accent: t.accent, cast: t.cast.map(c => c.type) }));
