'use strict';
/* Everything a designer may want to change: moves, numbers, dialogue, titles. No logic lives here.
   Frame values are at 60 per second. st = start-up, ac = active, rc = recovery.
   hit / blk = who can act first when the first active frame connects. */
globalThis.FF = {
  NORMALS: {
    P: { key: 'P', dmg: 40, st: 5, ac: 3, rc: 9, hit: 4, blk: -1, reach: 84, lo: 90, hi: 160, lvl: 'mid', push: 5, stop: 5 },
    K: { key: 'K', dmg: 70, st: 9, ac: 4, rc: 15, hit: 2, blk: -4, reach: 104, lo: 60, hi: 140, lvl: 'mid', push: 7, stop: 7 },
    sweep: { key: 'sweep', dmg: 60, st: 10, ac: 4, rc: 20, hit: 0, blk: -12, reach: 104, lo: 0, hi: 34, lvl: 'low', push: 5, stop: 7, kd: 1 },
    air: { key: 'air', dmg: 60, st: 7, ac: 6, rc: 99, hit: 6, blk: 1, reach: 74, lo: -30, hi: 110, lvl: 'high', push: 5, stop: 6 },
    grab: { key: 'grab', dmg: 110, st: 7, ac: 2, rc: 24, reach: 62, lvl: 'grab' },
  },
  CHAINS: ['PP', 'PPP', 'PPK', 'PK', 'PKK', 'KK'],

  FIGHTERS: {
    prem: {
      name: 'Prem Pahadi', side: 'bolly', style: 'Keeps distance', diff: 'Medium', speed: .95,
      about: 'Sings on mountains in a thin shirt.',
      moves: {
        fP: { name: 'Gulaab Express', key: 'fP', dmg: 70, st: 14, ac: 1, rc: 22, blk: -2, proj: 'rose', lvl: 'mid', push: 7, stop: 6 },
        fK: { name: 'Scarf Lapet', key: 'fK', dmg: 90, st: 18, ac: 4, rc: 20, hit: 3, blk: -8, reach: 300, lo: 70, hi: 150, lvl: 'mid', push: 0, stop: 8, pull: 1 },
        dP: { name: 'Saans Lo', key: 'dP', dmg: 0, st: 6, ac: 20, rc: 14, deflect: 1 },
        S: { name: 'Pachaas Violin', key: 'S', dmg: 260, st: 8, ac: 40, rc: 40, blk: -20, reach: 620, lo: 0, hi: 230, lvl: 'mid', push: 12, stop: 10, sup: 1 },
      },
      passive: ['Background Music', '3 seconds without being hit makes the next rose 30% faster'],
      throwName: 'SCARF WALTZ', throwLine: 'Chakkar aa raha hai!',
      setup: 'Thoda background music...',
      entry: 'Thand? Mujhe toh sirf mohabbat lagti hai.', win: 'Yeh haar nahi, tumhara sad song hai.', lose: 'Violin wale... tum log bhaag kyun gaye?',
    },
    seeti: {
      name: 'Inspector Seeti', side: 'bolly', style: 'Rushes in', diff: 'Easy', speed: 1.15,
      about: 'Always arrives. Never on time.',
      moves: {
        fP: { name: 'Seeti Maar', key: 'fP', dmg: 80, st: 11, ac: 4, rc: 18, hit: 2, blk: -6, reach: 165, lo: 80, hi: 190, lvl: 'mid', push: 15, stop: 7 },
        fK: { name: 'Raid!', key: 'fK', dmg: 80, st: 14, ac: 8, rc: 22, blk: -10, reach: 70, lo: 0, hi: 170, lvl: 'mid', push: 10, stop: 9, kd: 1, dash: 30 },
        dP: { name: 'Haath Upar', key: 'dP', dmg: 100, st: 9, ac: 3, rc: 26, reach: 76, lo: 0, hi: 150, lvl: 'unblock', push: 6, stop: 9, kd: 1, ground: 1 },
        S: { name: 'Late Police', key: 'S', dmg: 250, st: 8, ac: 30, rc: 45, blk: -20, reach: 620, lo: 0, hi: 230, lvl: 'mid', push: 12, stop: 10, sup: 1 },
      },
      passive: ['Overtime', 'Walks 10% faster in the last 15 seconds'],
      throwName: 'CHALAAN!', throwLine: 'Helmet pehna tha, madam!',
      setup: 'Team bas paanch minute mein...',
      entry: 'Main time pe hoon. Ghadi galat hai.', win: 'Case closed. File kho gayi.', lose: 'Backup! ...Haan, kal aa jaana.',
    },
    seenu: {
      name: 'Slowmo Seenu', side: 'tolly', style: 'Slow and heavy', diff: 'Easy', speed: .85,
      about: 'His walk is longer than the fight.',
      moves: {
        fP: { name: 'Thigh Thunder', key: 'fP', dmg: 100, st: 16, ac: 5, rc: 20, blk: -7, reach: 330, lo: 0, hi: 26, lvl: 'mid', push: 9, stop: 9, kd: 1 },
        fK: { name: 'Slowmo Walk', key: 'fK', dmg: 80, st: 18, ac: 10, rc: 17, blk: -5, reach: 84, lo: 0, hi: 170, lvl: 'mid', push: 12, stop: 8, kd: 1, armor: 1, dash: 6, walk: 1 },
        dP: { name: 'Collar Fan', key: 'dP', dmg: 60, st: 10, ac: 6, rc: 20, hit: 2, blk: -6, reach: 150, lo: 60, hi: 340, lvl: 'mid', push: 11, stop: 6 },
        S: { name: 'Sumo Rain', key: 'S', dmg: 280, st: 12, ac: 40, rc: 45, blk: -22, reach: 620, lo: 0, hi: 230, lvl: 'mid', push: 12, stop: 10, sup: 1 },
      },
      passive: ['Mass Entry', 'The first hit of each round cannot stop him'],
      throwName: 'AUTOGRAPH', throwLine: 'Pen permanent hai kya?!',
      setup: 'Fan. Collar. Ippudu jeep-lu.',
      entry: 'Nenu vachchaanu. Fan on cheyyi.', win: 'Physics ki kuda naa meeda respect undi.', lose: 'Idi slow motion lo chuste nene gelichaanu.',
    },
    kobbari: {
      name: 'Kobbari King', side: 'tolly', style: 'Sets traps', diff: 'Hard', speed: 1,
      about: 'Quiet man. Very loud flashback.',
      moves: {
        fP: { name: 'Kobbari Bomb', key: 'fP', dmg: 70, st: 15, ac: 1, rc: 20, blk: -3, proj: 'coco', lvl: 'mid', push: 7, stop: 6 },
        fK: { name: 'Rope Swing', key: 'fK', dmg: 90, st: 14, ac: 6, rc: 21, blk: -9, reach: 92, lo: 0, hi: 200, lvl: 'high', push: 9, stop: 8, kd: 1, dash: 17, swing: 1 },
        dP: { name: 'Plant Cheyyi', key: 'dP', dmg: 80, st: 22, ac: 1, rc: 16, blk: -4, trap: 1, lvl: 'mid', push: 7, stop: 7 },
        S: { name: 'Flashback', key: 'S', dmg: 260, st: 10, ac: 40, rc: 42, blk: -20, reach: 620, lo: 0, hi: 230, lvl: 'mid', push: 12, stop: 10, sup: 1 },
      },
      passive: ['Coconut Water', 'Heals 40 once, when he first drops below 200'],
      throwName: 'TENDER COCONUT', throwLine: 'Arre, main nariyal nahi hoon!',
      setup: 'Aa roju... varsham...',
      entry: 'Naa gatham adagaku. Chaala budget avuthundi.', win: 'Kobbari neellu taagu. Taggipothundi.', lose: 'Flashback... inka ayipoledu...',
    },
    sher: {
      name: 'Sher Seth', side: 'bolly', style: 'Controls space', diff: 'Medium', speed: .9,
      about: 'Film don. Never removes the sunglasses.',
      moves: {
        fP: { name: 'Locket Ghumao', key: 'fP', dmg: 90, st: 12, ac: 4, rc: 19, hit: 2, blk: -6, reach: 190, lo: 70, hi: 180, lvl: 'mid', push: 7, stop: 7 },
        fK: { name: 'Dahaad', key: 'fK', dmg: 80, st: 13, ac: 5, rc: 20, hit: 0, blk: -3, reach: 220, lo: 0, hi: 220, lvl: 'mid', push: 26, stop: 8 },
        // daze: the long stun works only as the first hit, so it can never loop.
        dP: { name: 'Chashma Flash', key: 'dP', dmg: 40, st: 14, ac: 3, rc: 14, hit: 24, blk: -9, reach: 130, lo: 60, hi: 200, lvl: 'mid', push: 0, stop: 7, daze: 1 },
        S: { name: 'Singhasan', key: 'S', dmg: 260, st: 10, ac: 40, rc: 42, blk: -20, reach: 620, lo: 0, hi: 230, lvl: 'mid', push: 12, stop: 10, sup: 1 },
      },
      passive: ['Entry Music', 'Starts every round with 10 extra Taali'],
      throwName: 'HAATH MILAO', throwLine: 'Seth, angoothi chubh rahi hai!',
      setup: 'Kursi lao. Badi wali.',
      entry: 'Arbon, kharbon!', win: 'Hisaab barabar. Bill bhej dena.', lose: 'Chashma... koi mera chashma uthao...',
    },
    cape: {
      name: 'Cape Kumar', side: 'bolly', style: 'Glides and tricks', diff: 'Medium', speed: 1.02,
      about: 'His cape is a stolen hotel curtain.',
      moves: {
        fP: { name: 'Cape Jhatka', key: 'fP', dmg: 80, st: 11, ac: 4, rc: 18, hit: 2, blk: -5, reach: 170, lo: 40, hi: 180, lvl: 'mid', push: 9, stop: 7 },
        fK: { name: 'Udaan', key: 'fK', dmg: 85, st: 15, ac: 8, rc: 22, blk: -9, reach: 80, lo: 0, hi: 190, lvl: 'high', push: 9, stop: 8, kd: 1, dash: 15, swing: 1 },
        dP: { name: 'Parda Gira', key: 'dP', dmg: 60, st: 8, ac: 8, rc: 19, hit: 0, blk: -8, reach: 88, lo: 0, hi: 190, lvl: 'mid', push: 16, stop: 7, deflect: 1 },
        S: { name: 'Aandhi Express', key: 'S', dmg: 260, st: 10, ac: 40, rc: 42, blk: -20, reach: 620, lo: 0, hi: 230, lvl: 'mid', push: 12, stop: 10, sup: 1 },
      },
      passive: ['Hawa Mein', 'Hold jump to glide down slowly'],
      throwName: 'PARDA PACK', throwLine: 'Light kisne band ki?!',
      setup: 'Hawa aayi... shaamat laayi!',
      entry: 'Cape meri udti hai, haddi teri mudti hai!', win: 'Cape ko press karwa dena.', lose: 'Cape phans gayi thi... warna!',
    },
  },
  ORDER: ['sher', 'prem', 'seeti', 'seenu', 'kobbari', 'cape'],

  // Daily twists. The numbers change the fight in sim.js; big only changes the drawing.
  TWISTS: {
    full: { name: 'Full Taali', text: 'Both start every round with a full super.', full: 1 },
    moon: { name: 'Chaand Par Shooting', text: 'Low gravity. Everyone jumps high.', grav: .6 },
    drama: { name: 'Overacting', text: 'The villain has extra health, but only taunts and fires supers.', drama: 50, hp: [1, 1.4] },
    xl: { name: 'Don XL', text: 'The villain is huge, with 12% more health.', hp: [1, 1.12], big: 1.25 },
    fast: { name: 'Fast Forward', text: 'Everyone moves 50% faster.', speed: 1.5 },
    glass: { name: 'Kaanch Ke Hero', text: 'Everyone has half health.', hp: [.5, .5] },
  },
  // Said about the loser in a revenge message.
  ROASTS: {
    prem: 'Gaana shuru hone se pehle hi khatam.', seeti: 'Police phir late aayi.', sher: 'Arbon, kharbon... aur ek haar.',
    seenu: 'Slow motion mein bhi haar gaya.', kobbari: 'Nariyal wala ghar gaya.', cape: 'Cape udi, saath mein izzat bhi.',
  },

  SNACKS: {
    P: { id: 'samosa', name: 'Samosa', text: '80-health shield' },
    K: { id: 'cola', name: 'Cola', text: '+25 Taali now' },
    B: { id: 'popcorn', name: 'Popcorn', text: 'First hit +60' },
  },

  STAGES: { set: 'Set No. 420', talkies: 'Sapna Talkies' },

  LEVELS: {
    easy: { react: [30, 40], block: .25, special: .1, combo: .35, rate: .45 },
    normal: { react: [20, 28], block: .5, special: .3, combo: .7, rate: .7 },
    hard: { react: [14, 20], block: .7, special: .42, combo: .95, rate: .9 },
  },

  DIRECTOR: {
    round: ['Roll camera! Roll sound! Roll chapati!', 'Ek hi take mein karna. Doosre ka budget nahi hai.'],
    first: ['Arre, asli mein maar diya!'],
    combo: ['Editor, isko teen angle se dikhao!', 'Super! Lekin continuity gayi.'],
    whiff: ['Hawa ko kyun maar rahe ho? Uska dialogue nahi hai.'],
    idle: ['Yeh fight hai ya art film?'],
    grab: ['Romance nahi, fight scene hai!'],
    taunt: ['Overacting ke paise alag se nahi milenge.'],
    cut: ['CUT! Makeup! Hero ki izzat pe powder lagao!'],
    ready: ['Producer ko mat batana, crane bula li hai.'],
    low: ['Emotional music! Jaldi!'],
    time: ['Shift khatam. Light wale ghar gaye.'],
    perfect: ['Doosre actor ko script mili thi?'],
    comeback: ['Isko kehte hain second half!'],
    spot: ['Chai aa rahi hai! Koi hilna mat!'],
    jam: ['Projector phir atak gaya!'],
  },
  STAMPS: ['GRAVITY NOT FOUND', 'STUNT BY COUSIN', 'EMOTIONS: 18+', 'LOGIC REMOVED', 'SPONSORED BY DHOOL'],
  HITS: { bolly: ['DHISHOOM!', 'DHADAAM!', 'PHATAAK!'], tolly: ['DHAM!', 'DABEL!', 'DHADAAM!'] },

  TITLES: [
    ['Khatarnak', 'Aakhri', 'Garam', 'Double', 'Toofani', 'Zakhmi'],
    ['Nariyal', 'Seeti', 'Scarf', 'Collar', 'Samosa', 'Violin'],
    ['Ka Badla', 'Returns', 'Part 7', 'Unlimited', 'Before Interval', 'In Bangkok'],
  ],
  REVIEWS: {
    loss: 'Hero ne achha kiya. Doosre wale ne.',
    perfect: 'Villain ne sirf attendance lagayi.',
    comeback: 'Interval mein ja rahe the, achha hua ruk gaye.',
    time: 'Teen ghante ki film, do minute ki kahani.',
    easy: 'Popcorn khatam hone se pehle film khatam.',
    close: 'Seat ka kinara toot gaya.',
  },
  // A joke score. hp = winner's health at the end of the final round.
  crore: (r) => 50 + Math.floor(r.hp / 10) + 5 * r.combo + (r.perfect ? 40 : 0) + (r.comeback ? 60 : 0),
};
