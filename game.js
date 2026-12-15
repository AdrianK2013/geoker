'use strict';
/* =========================================================
   GEOKER — a geography roguelike
   Cards are real countries. Hands are built from real borders.
   ========================================================= */

// ===================== data =====================
const CARDS = {};
ATLAS.forEach((c, i) => { CARDS[c.id] = c; c.fi = i; });
const flagPos = c => `background-position:-${(c.fi % 16) * 2.4}em -${Math.floor(c.fi / 16) * 1.8}em;background-size:38.4em 30.6em`;
const CONT = {
  'Europe': { ab: 'EUR', col: 'var(--eu)' },
  'Africa': { ab: 'AFR', col: 'var(--af)' },
  'Asia': { ab: 'ASIA', col: 'var(--as)' },
  'N. America': { ab: 'N.AM', col: 'var(--na)' },
  'S. America': { ab: 'S.AM', col: 'var(--sa)' },
  'Oceania': { ab: 'OCE', col: 'var(--oc)' },
};
const CONT_KEYS = Object.keys(CONT);
const ccOf = c => (c.id === 'ATA' ? 'var(--an)' : CONT[c.cont[0]].col);
const TRANSCONT = new Set(['RUS', 'TUR', 'KAZ', 'EGY', 'AZE', 'GEO']);
const SOVEREIGN = ATLAS.filter(c => !c.terr).map(c => c.id);
const TERRS = ATLAS.filter(c => c.terr && c.id !== 'ATA').map(c => c.id);
const isAmericas = c => c.cont.includes('N. America') || c.cont.includes('S. America');

const DECKS = {
  europe: { name: 'Europe', desc: 'Packed with borders. Best first run.', diff: 'Easy', col: 'var(--eu)', f: c => c.cont.includes('Europe') },
  africa: { name: 'Africa', desc: 'Huge chains across 54 countries.', diff: 'Medium', col: 'var(--af)', f: c => c.cont.includes('Africa') },
  asia: { name: 'Asia', desc: 'Giants, microstates and islands.', diff: 'Medium', col: 'var(--as)', f: c => c.cont.includes('Asia') },
  americas: { name: 'The Americas', desc: 'Small deck, long corridors, many islands.', diff: 'Hard', col: 'var(--na)', f: isAmericas },
  world: { name: 'Whole World', desc: 'All 197 countries. +2 hand size.', diff: 'Expert', col: 'var(--sa)', f: () => true },
  islands: { name: 'Islands', desc: 'Every island nation. Starts with Island Hopper.', diff: 'Wild', col: 'var(--oc)', f: c => c.isl },
};
// each deck needs a different ante (reached in any deck) to unlock
const DECK_NEED = { europe: 0, africa: 2, asia: 3, americas: 4, world: 5, islands: 6 };
for (const k in DECKS) if (DECK_NEED[k]) DECKS[k].unlock = `Reach ante ${DECK_NEED[k]} in any deck`;
const bestAnte = () => Math.max(0, ...Object.values(store.get('best', {})));
const deckUnlocked = k => bestAnte() >= (DECK_NEED[k] || 0);
const deckIds = key => SOVEREIGN.filter(id => DECKS[key].f(CARDS[id]));

const HANDS = [
  { k: 'pangaea', name: 'Pangaea', c: 100, m: 8, lc: 40, lm: 4, desc: '5 countries linked by borders, crossing continents' },
  { k: 'grand', name: 'Grand Corridor', c: 60, m: 6, lc: 35, lm: 3, desc: '5 countries all linked by shared borders' },
  { k: 'tour', name: 'World Tour', c: 40, m: 5, lc: 35, lm: 3, desc: '5 countries from 5 different continents' },
  { k: 'long', name: 'Long Corridor', c: 45, m: 4, lc: 30, lm: 3, desc: '4 countries linked by shared borders' },
  { k: 'continental', name: 'Continental', c: 35, m: 4, lc: 15, lm: 2, desc: '5 countries from the same continent' },
  { k: 'archi', name: 'Archipelago', c: 35, m: 4, lc: 25, lm: 2, desc: '4 or more island countries' },
  { k: 'corridor', name: 'Corridor', c: 30, m: 3, lc: 20, lm: 2, desc: '3 countries linked by shared borders' },
  { k: 'double', name: 'Double Border', c: 20, m: 2, lc: 20, lm: 1, desc: 'Two separate pairs of neighbours' },
  { k: 'neigh', name: 'Neighbours', c: 10, m: 2, lc: 15, lm: 1, desc: '2 countries that share a border' },
  { k: 'solo', name: 'Solo', c: 5, m: 1, lc: 10, lm: 1, desc: 'Your single best country' },
];
const HAND = {};
HANDS.forEach(h => (HAND[h.k] = h));

// ---------- treaties ----------
const inC = (c, k) => c.cont.includes(k);
const TREATIES = [
  { id: 'schengen', name: 'Schengen Area', icon: '🛂', price: 5, text: '+3 Mult for each scored European country', fact: '29 countries with no passport checks between them.', card: c => inC(c, 'Europe') ? [['m', 3]] : [], need: d => d.filter(id => inC(CARDS[id], 'Europe')).length >= 3 },
  { id: 'au', name: 'African Union', icon: '🌍', price: 5, text: '+20 Chips for each scored African country', fact: 'All 55 member states, the whole continent.', card: c => inC(c, 'Africa') ? [['c', 20]] : [], need: d => d.filter(id => inC(CARDS[id], 'Africa')).length >= 3 },
  { id: 'silk', name: 'Silk Road', icon: '🐫', price: 5, text: '+3 Mult for each scored Asian country', fact: 'Trade routes that ran 6,400 km from China to the Mediterranean.', card: c => inC(c, 'Asia') ? [['m', 3]] : [], need: d => d.filter(id => inC(CARDS[id], 'Asia')).length >= 3 },
  { id: 'asean', name: 'ASEAN', icon: '🌏', price: 6, rare: 1, text: '×1.5 Mult for each scored Southeast Asian country', fact: 'Timor-Leste became the 11th member in 2025.', card: c => c.sub === 'South-Eastern Asia' ? [['x', 1.5]] : [], need: d => d.some(id => CARDS[id].sub === 'South-Eastern Asia') },
  { id: 'mercosur', name: 'Mercosur', icon: '🧉', price: 5, text: '+4 Mult for each scored South American country', fact: 'South America’s common market, founded 1991.', card: c => inC(c, 'S. America') ? [['m', 4]] : [], need: d => d.some(id => inC(CARDS[id], 'S. America')) },
  { id: 'panam', name: 'Pan-American Highway', icon: '🛣️', price: 5, text: '+15 Chips and +1 Mult for each scored country in the Americas', fact: '30,000 km of road from Alaska to Argentina, with one gap: the Darién.', card: c => isAmericas(c) ? [['c', 15], ['m', 1]] : [], need: d => d.some(id => isAmericas(CARDS[id])) },
  { id: 'pacific', name: 'Pacific Forum', icon: '🌺', price: 5, text: '+30 Chips for each scored Oceania country', fact: 'Island nations scattered across a third of the planet.', card: c => inC(c, 'Oceania') ? [['c', 30]] : [], need: d => d.filter(id => inC(CARDS[id], 'Oceania')).length >= 3 },
  { id: 'hopper', name: 'Island Hopper', icon: '⛵', price: 7, rare: 1, text: 'Island countries count as bordering every other island', fact: 'Islands can now build corridors across open ocean.' },
  { id: 'landlock', name: 'Landlocked League', icon: '🏔️', price: 6, text: '×3 Mult if every scored country is landlocked', fact: 'Around 44 countries have no coastline. Bolivia lost its coast in 1884.', hand: x => x.sc.length && x.sc.every(c => c.land) ? [['x', 3]] : [] },
  { id: 'micro', name: 'Microstate Club', icon: '🏰', price: 5, text: '+40 Chips for each scored country under 1 million people', fact: 'Vatican City has fewer than 1,000 residents.', card: c => c.pop < 1 ? [['c', 40]] : [] },
  { id: 'equator', name: 'Equator Line', icon: '☀️', price: 6, text: '×2 Mult if a scored country lies on the Equator', fact: '13 countries sit on the Equator. Kiribati is the only one in all four hemispheres.', hand: x => x.sc.some(c => c.eq) ? [['x', 2]] : [], need: d => d.some(id => CARDS[id].eq) },
  { id: 'super', name: 'Superpower Summit', icon: '🏛️', price: 6, text: '+10 Mult for each scored country with 100M+ people', fact: 'Fewer than 20 countries have more than 100 million people.', card: c => c.pop >= 100 ? [['m', 10]] : [], need: d => d.some(id => CARDS[id].pop >= 100) },
  { id: 'longway', name: 'The Long Way Round', icon: '🧭', price: 6, text: '+4 Mult per country in your biggest connected group', fact: 'You can drive from Portugal to Singapore without a ferry.', hand: x => x.comp > 1 ? [['m', 4 * x.comp]] : [] },
  { id: 'cross', name: 'Crossroads', icon: '✳️', price: 7, rare: 1, text: '×2 Mult if one scored country borders 3+ other scored countries', fact: 'China and Russia both border 14 countries.', hand: x => x.hub >= 3 ? [['x', 2]] : [] },
  { id: 'enclave', name: 'Enclave', icon: '⭕', price: 5, text: '×3 Mult if you score Lesotho, San Marino or Vatican City', fact: 'These three countries are completely surrounded by a single other country.', hand: x => x.sc.some(c => c.encl) ? [['x', 3]] : [], need: d => d.some(id => CARDS[id].encl) },
  { id: 'trans', name: 'Two Continents', icon: '🌉', price: 6, rare: 1, text: '×2 Mult for each scored transcontinental country', fact: 'Russia, Turkey, Kazakhstan, Egypt, Azerbaijan and Georgia. Istanbul sits on two continents at once.', card: c => TRANSCONT.has(c.id) ? [['x', 2]] : [], need: d => d.some(id => TRANSCONT.has(id)) },
  { id: 'diplomat', name: 'Diplomat', icon: '🤝', price: 6, text: '+1 Hand every round', fact: 'Vienna is home to one of the four main UN offices.' },
  { id: 'smuggler', name: 'Smuggler', icon: '🎒', price: 4, text: '+1 Discard every round', fact: 'Andorra’s mountain passes were famous smuggling routes.' },
  { id: 'carto', name: 'Cartographer', icon: '🗺️', price: 6, rare: 1, text: '+1 hand size', fact: 'Mercator’s 1569 map still shapes how we picture the world.' },
  { id: 'allit', name: 'Alliteration', icon: '🔤', price: 5, text: '+12 Mult if all scored countries start with the same letter (2+)', fact: 'More country names start with S than with any other letter.', hand: x => x.sc.length >= 2 && x.sc.every(c => norm(c.name)[0] === norm(x.sc[0].name)[0]) ? [['m', 12]] : [] },
  { id: 'watch', name: 'Neighbourhood Watch', icon: '🏘️', price: 5, text: '+2 Mult for every border shared between scored countries', fact: 'Germany has 9 neighbours, the most in Europe after Russia.', hand: x => x.edges ? [['m', 2 * x.edges]] : [] },
  { id: 'bigland', name: 'Big Country Energy', icon: '🐘', price: 6, text: '+1 Chip per 25,000 km² of scored land', fact: 'Russia alone covers 11% of Earth’s land.', card: c => { const v = Math.floor(c.area / 25000); return v ? [['c', v]] : []; } },
  { id: 'popular', name: 'Popular Neighbour', icon: '📣', price: 5, text: '+6 Mult for each scored country with 7+ neighbours', fact: 'Tanzania, Zambia and DR Congo each have 8 or 9 neighbours.', card: c => c.nb.filter(n => !CARDS[n].terr).length >= 7 ? [['m', 6]] : [] },
  { id: 'capital', name: 'Capital Gains', icon: '💰', price: 5, text: 'Earn $2 for each scored country whose capital shares its first letter', fact: 'Brazil → Brasília, Tunisia → Tunis, Kuwait → Kuwait City.', card: c => c.cap && norm(c.cap)[0] === norm(c.name)[0] ? [['$', 2]] : [] },
  { id: 'lonely', name: 'Lonely Planet', icon: '🛰️', price: 4, text: 'Solo hands get +25 Mult', fact: 'Tristan da Cunha is about 2,800 km from South Africa, the nearest mainland.', hand: x => x.k === 'solo' ? [['m', 25]] : [] },
  { id: 'flyer', name: 'Frequent Flyer', icon: '✈️', price: 5, text: '+1 Mult for every 3 different countries played this run', fact: 'Collect stamps, get stronger.', now: () => `+${Math.floor(run.seen.length / 3)} Mult`, hand: x => { const v = Math.floor(run.seen.length / 3); return v ? [['m', v]] : []; } },
  { id: 'coast', name: 'Coastline', icon: '🌊', price: 4, text: '+15 Chips for each scored coastal mainland country', fact: 'Canada has the longest coastline on Earth: over 200,000 km.', card: c => !c.land && !c.isl ? [['c', 15]] : [] },
  { id: 'tourist', name: 'Tourist Trap', icon: '🏝️', price: 5, text: 'Earn $1 for each scored island country', fact: 'The Maldives get more tourists each year than they have residents.', card: c => c.isl ? [['$', 1]] : [] },
  { id: 'boom', name: 'Population Boom', icon: '👥', price: 6, text: '+1 Chip per 5 million people scored', fact: 'India and China together hold over a third of humanity.', card: c => { const v = Math.floor(c.pop / 5); return v ? [['c', v]] : []; } },
  { id: 'overseas', name: 'Overseas Empire', icon: '⚓', price: 6, rare: 1, text: 'Overseas cards give ×2 Mult instead of +4 Mult', fact: 'France has the most time zones of any country: 12, thanks to overseas land.' },
  { id: 'landlocked2', name: 'Double Landlocked', icon: '🔒', price: 6, rare: 1, text: '+30 Mult if you score a country that borders only landlocked countries', fact: 'Only Liechtenstein and Uzbekistan qualify.', hand: x => x.sc.some(c => c.land && c.nb.length && c.nb.every(n => CARDS[n].land)) ? [['m', 30]] : [], need: d => d.includes('LIE') || d.includes('UZB') },
  { id: 'network', name: 'Trade Network', icon: '🕸️', price: 6, text: 'Gains +1 Mult every time you play a Corridor or better', fact: 'The longer you keep it, the stronger it gets.', now: () => `+${run.ts.network || 0} Mult`, hand: () => run.ts.network ? [['m', run.ts.network]] : [] },
  { id: 'empire', name: 'Age of Expansion', icon: '🧭', price: 7, rare: 1, text: '×1 Mult, plus ×0.25 for every Visa bought this run', fact: 'Every new country makes the empire hungrier.', now: () => `×${(1 + 0.25 * (run.visas || 0)).toFixed(2)} Mult`, hand: () => run.visas ? [['x', 1 + 0.25 * run.visas]] : [] },
  { id: 'pilgrim', name: 'Pilgrimage', icon: '🥾', price: 5, text: '+30 Chips for every crisis survived this run', fact: 'The Camino de Santiago runs about 800 km across northern Spain.', now: () => `+${30 * (run.crises || 0)} Chips`, hand: () => run.crises ? [['c', 30 * run.crises]] : [] },
];
const TR = {};
TREATIES.forEach(t => { TR[t.id] = t; t.tier = t.rare ? 'rare' : t.price >= 6 ? 'uncommon' : 'common'; });
const TIER = { common: { w: 1, col: '#4f6df5', lab: 'Common' }, uncommon: { w: 0.55, col: '#1fa463', lab: 'Uncommon' }, rare: { w: 0.22, col: '#e2456f', lab: 'Rare' } };

// ---------- vouchers: permanent run upgrades, one offered per shop ----------
const VOUCHERS = [
  { id: 'v_hand', name: 'Overtime', icon: '⏱️', price: 10, text: '+1 Hand every round' },
  { id: 'v_disc', name: 'Second Look', icon: '🔁', price: 8, text: '+1 Discard every round' },
  { id: 'v_size', name: 'Bigger Suitcase', icon: '🧳', price: 10, text: '+1 hand size' },
  { id: 'v_slot', name: 'Sixth Seat', icon: '🪑', price: 12, text: '+1 Treaty slot' },
  { id: 'v_post', name: 'Postcard Wallet', icon: '👝', price: 8, text: '+1 Postcard slot' },
  { id: 'v_interest', name: 'Sovereign Fund', icon: '🏦', price: 8, text: 'Interest cap raised from $5 to $10' },
  { id: 'v_visa', name: 'Open Borders', icon: '🛃', price: 8, text: 'Visas cost $1 less and 4 are offered' },
  { id: 'v_reroll', name: 'Travel Agent', icon: '🧾', price: 8, text: 'Rerolls start at $2' },
  { id: 'v_survey', name: 'Royal Society', icon: '🔬', price: 10, text: 'Surveys level hands up twice' },
];
const VO = {}; VOUCHERS.forEach(v => (VO[v.id] = v));
const hasV = id => run && run.vouchers && run.vouchers.includes(id);
const maxTreaties = () => 5 + (hasV('v_slot') ? 1 : 0);
const maxPosts = () => 2 + (hasV('v_post') ? 1 : 0);

// ---------- skip tags ----------
const TAGS = [
  { id: 'cash', name: 'Windfall', icon: '💵', text: 'Gain $8 right now' },
  { id: 'post', name: 'Mail Call', icon: '✉️', text: 'A free Postcard' },
  { id: 'visa', name: 'Stowaway', icon: '🛳️', text: 'A free country joins your deck' },
  { id: 'discount', name: 'Duty Free', icon: '🏷️', text: 'Everything in the next shop costs $2 less' },
  { id: 'treaty', name: 'Summit', icon: '🤝', text: 'A free common Treaty, if you have a slot' },
  { id: 'double', name: 'Bonus Leg', icon: '✈️', text: 'Your next round pays double reward' },
];

// ---------- postcards: single-use items ----------
const POSTCARDS = [
  { id: 'scout', name: 'Scout', icon: '🔭', price: 3, text: 'Selects the best possible hand from the cards you hold.' },
  { id: 'airlift', name: 'Airlift', icon: '🚁', price: 4, text: 'Swap your whole hand for fresh cards. Costs no discard.' },
  { id: 'stamp', name: 'Extra Stamps', icon: '📮', price: 3, text: '+2 discards this round.' },
  { id: 'bridge', name: 'Bridge', icon: '🌉', price: 5, text: 'Select exactly 2 countries first. They count as bordering for the rest of the round.' },
  { id: 'bounty', name: 'Bounty', icon: '💼', price: 3, text: 'Your next hand this round earns $1 per scored country.' },
  { id: 'survey', name: 'Field Survey', icon: '📐', price: 5, text: 'The next hand type you play this round levels up permanently.' },
];
const PC = {};
POSTCARDS.forEach(p => (PC[p.id] = p));

// ---------- achievements ----------
const ACH = [
  { id: 'first', name: 'First Stamp', icon: '🛂', desc: 'Play your first hand.' },
  { id: 'neigh', name: 'Good Fences', icon: '🏡', desc: 'Play a Neighbours hand or better.' },
  { id: 'corridor5', name: 'Grand Tourist', icon: '🚂', desc: 'Play a Grand Corridor.' },
  { id: 'pangaea', name: 'Pangaea', icon: '🌍', desc: 'Play a Pangaea: a 5-country chain that crosses continents.' },
  { id: 'tour', name: 'Around the World', icon: '🎈', desc: 'Play a World Tour: 5 continents in one hand.' },
  { id: 'big', name: 'Five Figures', icon: '💥', desc: 'Score 10,000 or more in a single hand.' },
  { id: 'huge', name: 'Tectonic', icon: '🌋', desc: 'Score 50,000 or more in a single hand.' },
  { id: 'micro', name: 'Small Wonders', icon: '🏰', desc: 'Score a hand containing a country under 100,000 people.' },
  { id: 'overseas', name: 'Far Flung', icon: '⚓', desc: 'Play an overseas territory.' },
  { id: 'ata', name: 'South Pole', icon: '🐧', desc: 'Play Antarctica.' },
  { id: 'clutch', name: 'Last Flight Out', icon: '🛫', desc: 'Clear a round with your final hand.' },
  { id: 'fog', name: 'Dead Reckoning', icon: '🧭', desc: 'Beat Fog of War.' },
  { id: 'blind', name: 'From Memory', icon: '🧠', desc: 'Clear a round with map & border hints turned off.' },
  { id: 'rich', name: 'Sovereign Wealth', icon: '💰', desc: 'Hold $30 at once.' },
  { id: 'ante5', name: 'Seasoned Traveller', icon: '🎒', desc: 'Reach ante 5.' },
  { id: 'win', name: 'World Conquered', icon: '🏆', desc: 'Beat all 8 antes.' },
  { id: 'pass50', name: 'Well Travelled', icon: '📖', desc: 'Stamp 50 countries in your passport.' },
  { id: 'pass150', name: 'Globetrotter', icon: '🌐', desc: 'Stamp 150 countries in your passport.' },
];
function award(id) {
  const got = store.get('ach', []);
  if (got.includes(id)) return;
  got.push(id); store.set('ach', got);
  const a = ACH.find(x => x.id === id);
  setTimeout(() => toast(`${a.icon} Achievement: ${a.name}`), 400);
  sfx.cash();
}
function checkHandAch(res, ids) {
  award('first');
  if (res.ev.k !== 'solo') award('neigh');
  if (res.ev.k === 'grand') award('corridor5');
  if (res.ev.k === 'pangaea') award('pangaea');
  if (res.ev.k === 'tour') award('tour');
  if (res.total >= 10000) award('big');
  if (res.total >= 50000) award('huge');
  if (res.scoring.some(id => CARDS[id].pop < 0.1)) award('micro');
  if (ids.some(id => CARDS[id].terr && id !== 'ATA')) award('overseas');
  if (ids.includes('ATA')) award('ata');
  const n = store.get('passport', []).length;
  if (n >= 50) award('pass50'); if (n >= 150) award('pass150');
}

// ---------- crises ----------
const BOSSES = [
  { id: 'rising', name: 'Rising Seas', icon: '🌊', desc: 'Island countries are debuffed.', deb: c => c.isl },
  { id: 'fog', name: 'Fog of War', icon: '🌫️', desc: 'Names, flags and the map are hidden. You only see shapes.' },
  { id: 'closed', name: 'Closed Borders', icon: '🚧', desc: 'Neighbours and Double Border hands score ×1 Mult.' },
  { id: 'freeze', name: 'Visa Freeze', icon: '🧊', desc: 'No discards this round.' },
  { id: 'wall', name: 'The Wall', icon: '🧱', desc: 'You must play exactly 5 countries every hand.' },
  { id: 'sanctions', name: 'Sanctions', icon: '⛔', desc: 'Countries with 100M+ people are debuffed.', deb: c => c.pop >= 100 },
  { id: 'drift', name: 'Continental Drift', icon: '🌀', desc: 'One continent is debuffed. It shifts after every hand.', deb: c => round && round.drift && c.cont.includes(round.drift) },
  { id: 'brain', name: 'Brain Drain', icon: '🧳', desc: '−2 hand size.' },
  { id: 'tariffs', name: 'Tariffs', icon: '📦', desc: 'Every hand you play costs $1.' },
  { id: 'landslide', name: 'Landslide', icon: '⛰️', desc: 'Landlocked countries are debuffed.', deb: c => c.land },
];
const BOSS = {};
BOSSES.forEach(b => (BOSS[b.id] = b));
const ANTE_BASE = [300, 700, 1500, 3000, 5500, 9500, 15000, 24000];
const BLINDS = [
  { name: 'Customs Check', lab: 'Small blind', mul: 1, reward: 3 },
  { name: 'Border Crossing', lab: 'Big blind', mul: 1.5, reward: 4 },
  { name: 'Crisis', lab: 'Crisis', mul: 2, reward: 5 },
];

// ---------- logo: three country cards in a fanned poker hand ----------
function logoSVG() {
  const C = [['AUS', '#9a5cf0', -20, -25, 7], ['BRA', '#1fa463', 20, 25, 7], ['ITA', '#4f6df5', 0, 0, 0]];
  // corner index like a playing card: rank letter + a diamond pip, mirrored in the opposite corner
  const idx = (col, ch) => `<text x="-15.5" y="-21" text-anchor="middle" font-family="Outfit,Inter,system-ui,sans-serif" font-weight="800" font-size="11.5" fill="${col}">${ch}</text><path d="M-15.5 -18.6l3.1 3.9-3.1 3.9-3.1-3.9z" fill="${col}"/>`;
  const card = ([id, col, rot, dx, dy]) => `<g transform="translate(${60 + dx} ${52 + dy}) rotate(${rot} 0 34)">
    <rect x="-23" y="-34" width="46" height="66" rx="7" fill="#11263c" opacity=".18" transform="translate(0 3)"/>
    <rect x="-23" y="-34" width="46" height="66" rx="7" fill="#fff" stroke="#11263c" stroke-width="3"/>
    ${idx(col, CARDS[id].name[0])}<g transform="rotate(180 0 -1)">${idx(col, CARDS[id].name[0])}</g>
    <g transform="translate(-10.5 -15) scale(.27)"><path d="${CARDS[id].path}" fill="${col}" fill-rule="evenodd"/></g></g>`;
  return `<svg viewBox="0 0 120 104" aria-hidden="true">${C.map(card).join('')}</svg>`;
}

// ===================== utils =====================
const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
const fmt = n => Math.round(n).toLocaleString('en-US');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function hashStr(s) { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return h >>> 0; }
function rnd() { let t = (run.rs = (run.rs + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pick = arr => arr[Math.floor(rnd() * arr.length)];
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function combos(arr, k) { const out = []; const rec = (s, acc) => { if (acc.length === k) { out.push(acc.slice()); return; } for (let i = s; i < arr.length; i++) { acc.push(arr[i]); rec(i + 1, acc); acc.pop(); } }; rec(0, []); return out; }
const popFmt = p => p * 1e6 < 15 ? 'uninhabited' : p >= 1 ? (p >= 100 ? fmt(p) : p.toFixed(p < 10 ? 1 : 0)) + ' million' : fmt(p * 1e6);
const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const store = {
  get(k, d) { try { const v = localStorage.getItem('atlasrun.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('atlasrun.' + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem('atlasrun.' + k); } catch (e) {} },
};
const settings = Object.assign({ sound: true, hints: true, speed: 1 }, store.get('settings', {}));
const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- sound ----------
let actx = null;
function beep(freq = 440, dur = 0.08, type = 'triangle', vol = 0.06) {
  if (!settings.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
  } catch (e) {}
}
const sfx = {
  sel: () => beep(660, 0.05), unsel: () => beep(440, 0.05),
  chip: n => beep(500 + n * 40, 0.07, 'square', 0.03),
  mult: () => beep(880, 0.09, 'sawtooth', 0.035),
  x: () => { beep(990, 0.12, 'sawtooth', 0.045); setTimeout(() => beep(1320, 0.12, 'sawtooth', 0.035), 70); },
  cash: () => { beep(1046, 0.08); setTimeout(() => beep(1318, 0.1), 80); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.16, 'triangle', 0.07), i * 110)),
  lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'sine', 0.07), i * 160)),
  deal: i => setTimeout(() => beep(300 + i * 30, 0.03, 'triangle', 0.025), i * 45),
};

// ===================== state =====================
let run = null, round = null, busy = false, sortMode = 'region';
let mode = 'title', scoring = null, hotId = null, hoverId = null, titleDeck = 'europe';
const has = id => run && run.treaties.includes(id);
const bossId = () => (round && round.blind === 2 ? run.bosses[run.ante - 1] : null);
const handSize = () => 8 + (run.deck === 'world' ? 2 : 0) + (has('carto') ? 1 : 0) + (hasV('v_size') ? 1 : 0) - (bossId() === 'brain' ? 2 : 0);
const target = (ante, blind) => Math.round((ante <= 8 ? ANTE_BASE[ante - 1] : ANTE_BASE[7] * Math.pow(1.6, ante - 8)) * BLINDS[blind].mul);
const cardChips = id => { const p = CARDS[id].pop; return p < 1 ? 2 : p < 5 ? 4 : p < 15 ? 6 : p < 50 ? 8 : p < 100 ? 10 : p < 300 ? 12 : 15; };
function debuffed(id) { const b = bossId(); return !!(b && BOSS[b].deb && BOSS[b].deb(CARDS[id])); }
const fogged = () => bossId() === 'fog';
const showHints = () => settings.hints && !fogged();

// ===================== geography rules =====================
function adj(a, b) {
  if (a === b) return false;
  const A = CARDS[a], B = CARDS[b];
  if (A.nb.includes(b)) return true;
  if (has('hopper') && A.isl && B.isl) return true;
  if (round && round.bridges && round.bridges.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return true;
  return false;
}
function connected(ids) {
  if (ids.length < 2) return ids.length === 1;
  const seen = new Set([ids[0]]), q = [ids[0]];
  while (q.length) { const a = q.shift(); for (const b of ids) if (!seen.has(b) && adj(a, b)) { seen.add(b); q.push(b); } }
  return seen.size === ids.length;
}
const commonCont = ids => CONT_KEYS.filter(k => ids.every(id => CARDS[id].cont.includes(k)));
function worldTour(ids) {
  const used = new Set();
  const rec = i => { if (i === ids.length) return true; for (const k of CARDS[ids[i]].cont) { if (!used.has(k)) { used.add(k); if (rec(i + 1)) return true; used.delete(k); } } return false; };
  return rec(0);
}
function evaluate(ids) {
  const n = ids.length;
  if (!n) return null;
  const chipsOf = a => a.reduce((s, id) => s + cardChips(id), 0);
  const best = list => list.slice().sort((a, b) => chipsOf(b) - chipsOf(a))[0];
  if (n === 5 && connected(ids)) return { k: commonCont(ids).length ? 'grand' : 'pangaea', sc: ids.slice() };
  if (n === 5 && worldTour(ids)) return { k: 'tour', sc: ids.slice() };
  if (n >= 4) { const c4 = combos(ids, 4).filter(connected); if (c4.length) return { k: 'long', sc: best(c4) }; }
  if (n === 5 && commonCont(ids).length) return { k: 'continental', sc: ids.slice() };
  const isl = ids.filter(id => CARDS[id].isl);
  if (isl.length >= 4) return { k: 'archi', sc: isl };
  if (n >= 3) { const c3 = combos(ids, 3).filter(connected); if (c3.length) return { k: 'corridor', sc: best(c3) }; }
  const edges = combos(ids, 2).filter(([a, b]) => adj(a, b));
  if (n >= 4) {
    const pairs = [];
    for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) { const s = new Set([...edges[i], ...edges[j]]); if (s.size === 4) pairs.push([...edges[i], ...edges[j]]); }
    if (pairs.length) return { k: 'double', sc: best(pairs) };
  }
  if (edges.length) return { k: 'neigh', sc: best(edges) };
  return { k: 'solo', sc: [best(ids.map(id => [id]))[0]] };
}
function handBase(k) { const H = HAND[k], l = (run && run.levels[k]) || 1; return { chips: H.c + H.lc * (l - 1), mult: H.m + H.lm * (l - 1), lvl: l }; }
function computeScore(ids) {
  const ev = evaluate(ids);
  const base = handBase(ev.k);
  let chips = base.chips, mult = base.mult, money = 0;
  const steps = [];
  if (bossId() === 'closed' && (ev.k === 'neigh' || ev.k === 'double')) { mult = 1; steps.push({ t: 'boss', txt: 'Closed Borders: ×1 Mult' }); }
  const scoring = ev.sc.filter(id => !debuffed(id));
  const apply = (kind, v, src, id) => {
    if (kind === 'c') chips += v; else if (kind === 'm') mult += v; else if (kind === 'x') mult *= v; else if (kind === '$') money += v;
    steps.push({ t: 'fx', kind, v, src, id, chips, mult });
  };
  for (const id of ids) {
    if (!scoring.includes(id)) continue;
    const c = CARDS[id];
    apply('c', cardChips(id), 'card', id);
    if (id === 'ATA') apply('x', 2, 'card', id);
    else if (c.terr) { if (has('overseas')) apply('x', 2, 'card', id); else apply('m', 4, 'card', id); }
    for (const tid of run.treaties) { const t = TR[tid]; if (t.card) for (const [k, v] of t.card(c)) apply(k, v, tid, id); }
  }
  const sc = scoring.map(id => CARDS[id]);
  let edges = 0, hub = 0;
  for (const a of scoring) { let d = 0; for (const b of scoring) if (adj(a, b)) d++; hub = Math.max(hub, d); edges += d; }
  edges /= 2;
  let comp = 0;
  { const left = new Set(scoring); while (left.size) { const s = [...left][0]; const q = [s]; left.delete(s); let size = 1; while (q.length) { const a = q.shift(); for (const b of [...left]) if (adj(a, b)) { left.delete(b); q.push(b); size++; } } comp = Math.max(comp, size); } }
  const ctx = { k: ev.k, sc, edges, hub, comp };
  for (const tid of run.treaties) { const t = TR[tid]; if (t.hand) for (const [k, v] of t.hand(ctx)) apply(k, v, tid, null); }
  if (round && round.bounty && scoring.length) apply('$', scoring.length, 'post', null);
  return { ev, base, steps, chips, mult, total: Math.floor(chips * mult), money, scoring };
}

// ===================== layout: scale the board to fit any window =====================
const G = $('#game'), MAP = $('#map'), FX = $('#fx'), FXB = $('#fxb'), FXT = $('#fxt');
let S = 1, GW = 1200, GH = 720, NARROW = false;
function fit() {
  const vw = window.innerWidth, vh = window.innerHeight;
  NARROW = vw / vh < 1.3;
  const mw = NARROW ? 470 : 1120, mh = NARROW ? 900 : 700;
  S = Math.min(vw / mw, vh / mh, NARROW ? 1.3 : 1.4);
  GW = vw / S; GH = vh / S;
  G.style.width = GW + 'px'; G.style.height = GH + 'px';
  G.style.transform = `scale(${S})`; G.style.setProperty('--s', S);
  G.classList.toggle('narrow', NARROW);
  G.style.setProperty('--cw', (NARROW ? (GW >= 760 ? 112 : 100) : (GH >= 780 ? 128 : 120)) + 'px');
  FX.setAttribute('viewBox', `0 0 ${GW} ${GH}`);
  layoutHand();
  frame(false);
}
window.addEventListener('resize', () => { fit(); hideTip(); });

// ===================== the map =====================
const MP = {};
(function buildMap() {
  let land = '';
  for (const d of WORLD.land) land += `<path d="${d}"/>`;
  $('#mL').innerHTML = land;
  let cs = '';
  for (const [id, v] of Object.entries(WORLD.c)) cs += `<path data-id="${id}" d="${v.d}" style="--cc:${ccOf(CARDS[id])}"/>`;
  const g = $('#mC'); g.innerHTML = cs;
  g.querySelectorAll('path').forEach(p => (MP[p.dataset.id] = p));
  g.addEventListener('click', e => { const id = e.target.dataset && e.target.dataset.id; if (id && mode === 'run' && round && round.hand.includes(id)) toggleSel(id); });
  g.addEventListener('mouseover', e => { const id = e.target.dataset && e.target.dataset.id; if (id && mode === 'run' && round && round.hand.includes(id)) setHover(id, 'map'); });
  g.addEventListener('mouseout', e => { if (e.target.dataset && e.target.dataset.id) setHover(null, 'map'); });
})();
let V = { k: 0.6, ux: WORLD.w / 2, uy: WORLD.h / 2, rx: 600, ry: 360 }, vAnim = 0;
const toScreen = (ux, uy) => [(ux - V.ux) * V.k + V.rx, (uy - V.uy) * V.k + V.ry];
function applyView() {
  const x0 = V.ux - V.rx / V.k, y0 = V.uy - V.ry / V.k;
  MAP.setAttribute('viewBox', `${x0} ${y0} ${GW / V.k} ${GH / V.k}`);
  renderFx();
}
function regionOf(node) { return { x: node.offsetLeft, y: node.offsetTop, w: node.offsetWidth, h: node.offsetHeight }; }
function bboxOf(ids) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, any = false;
  for (const id of ids) { const m = WORLD.c[id]; if (!m) continue; any = true; x0 = Math.min(x0, m.b[0]); y0 = Math.min(y0, m.b[1]); x1 = Math.max(x1, m.b[2]); y1 = Math.max(y1, m.b[3]); }
  return any ? [x0, y0, x1, y1] : null;
}
function viewFor(box, reg, pad = 1.3, minW = 120) {
  const [x0, y0, x1, y1] = box;
  const bw = Math.max(x1 - x0, minW) * pad, bh = Math.max(y1 - y0, minW * 0.55) * pad;
  return { k: Math.min(reg.w / bw, reg.h / bh, 9), ux: (x0 + x1) / 2, uy: (y0 + y1) / 2, rx: reg.x + reg.w / 2, ry: reg.y + reg.h / 2 };
}
function goView(T, dur = 600) {
  cancelAnimationFrame(vAnim);
  if (!dur || reduced()) { V = { ...T }; applyView(); return; }
  const F = { ...V }, t0 = performance.now();
  const step = now => {
    let t = Math.min(1, (now - t0) / dur);
    t = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    V = { k: Math.exp(Math.log(F.k) + (Math.log(T.k) - Math.log(F.k)) * t), ux: F.ux + (T.ux - F.ux) * t, uy: F.uy + (T.uy - F.uy) * t, rx: F.rx + (T.rx - F.rx) * t, ry: F.ry + (T.ry - F.ry) * t };
    applyView();
    if (t < 1) vAnim = requestAnimationFrame(step);
  };
  vAnim = requestAnimationFrame(step);
}
// decide what the map should show right now
function frame(animate = true) {
  let box = null, reg = null;
  if (mode === 'title') {
    const p = $('#tpanel');
    if (NARROW) reg = { x: 10, y: 10, w: GW - 20, h: Math.max(160, GH - p.offsetHeight - 70) };
    else { const left = p.offsetLeft + p.offsetWidth - 40; reg = { x: left, y: 20, w: Math.max(300, GW - left - 10), h: GH - 40 }; }
    box = [40, 30, WORLD.w - 40, WORLD.h - 60];
    goView(viewFor(box, reg, 1.02, 400), animate ? 700 : 0);
    paintMap();
    return;
  }
  reg = regionOf($('#stage'));
  if (reg.h < 80) reg = { x: reg.x, y: Math.max(0, reg.y - 60), w: reg.w, h: reg.h + 120 };
  if (scoring) box = bboxOf(scoring);
  else if (round && showHints()) box = bboxOf(round.hand);
  if (!box && run) box = bboxOf(run.deckIds);
  if (!box) box = [0, 0, WORLD.w, WORLD.h];
  goView(viewFor(box, reg), animate ? 650 : 0);
  paintMap();
}
function paintMap() {
  const deck = run && mode === 'run' ? new Set(run.deckIds) : null;
  const hand = round ? new Set(round.hand) : new Set(), sel = round ? new Set(round.sel) : new Set();
  const hints = mode === 'run' && round && showHints();
  const front = [];
  for (const id in MP) {
    let c = '';
    if (mode === 'title') c = DECKS[titleDeck].f(CARDS[id]) && !CARDS[id].terr ? 'ton' : 'tt';
    else if (scoring && scoring.includes(id)) c = id === hotId ? 'sel hot' : 'sel';
    else if (!scoring && hints && sel.has(id)) c = 'sel';
    else if (!scoring && hints && hand.has(id)) c = 'hand' + (debuffed(id) ? ' deb' : '') + (id === hoverId ? ' hov' : '');
    else if (deck && deck.has(id)) c = 'deck';
    if (MP[id]._c !== c) { MP[id].setAttribute('class', c); MP[id]._c = c; }
    if (c.startsWith('sel') || c.startsWith('hand')) front.push(id);
  }
  const g = $('#mC');
  front.sort((a, b) => (MP[a]._c.startsWith('sel') ? 1 : 0) - (MP[b]._c.startsWith('sel') ? 1 : 0)).forEach(id => g.appendChild(MP[id]));
  renderFx();
}
// screen-space overlay: links, tiny-country markers, labels
function renderFx() {
  let s = '';
  const hints = mode === 'run' && round && showHints();
  const hand = round && hints && !scoring ? round.hand : [];
  const sel = scoring || (hints && round ? round.sel : []);
  // links between bordering selected / scoring countries
  if (sel.length > 1) {
    for (const [a, b] of combos(sel, 2)) {
      if (!adj(a, b) || !WORLD.c[a] || !WORLD.c[b]) continue;
      const [x1, y1] = toScreen(WORLD.c[a].x, WORLD.c[a].y), [x2, y2] = toScreen(WORLD.c[b].x, WORLD.c[b].y);
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff" stroke-width="7" stroke-linecap="round"/><line class="lnk" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#11263c" stroke-width="3.5" stroke-linecap="round"/>`;
    }
  }
  // markers for tiny places
  const marks = new Set();
  if (mode === 'title') { for (const id of Object.keys(WORLD.c)) if (WORLD.c[id].t) marks.add(id); }
  else { hand.forEach(id => marks.add(id)); sel.forEach(id => marks.add(id)); }
  for (const id of marks) {
    const m = WORLD.c[id]; if (!m) continue;
    const big = !m.t;
    const [x, y] = toScreen(m.x, m.y);
    if (x < -20 || y < -20 || x > GW + 20 || y > GH + 20) continue;
    const isSel = sel.includes(id), inTitle = mode === 'title';
    if (big && !isSel) continue;
    const col = ccOf(CARDS[id]);
    if (inTitle) { const on = DECKS[titleDeck].f(CARDS[id]) && !CARDS[id].terr; s += `<circle cx="${x}" cy="${y}" r="3.2" fill="${on ? col : '#fff'}" stroke="${on ? '#fff' : col}" stroke-width="1.5"/>`; continue; }
    if (big) { s += `<circle cx="${x}" cy="${y}" r="5" fill="#fff" stroke="#11263c" stroke-width="2.5"/>`; continue; }
    s += `<circle class="fxd" data-id="${id}" cx="${x}" cy="${y}" r="${isSel ? 7 : 6}" fill="${isSel ? col : '#fff'}" stroke="${isSel ? '#11263c' : col}" stroke-width="${isSel ? 2.2 : 3}"/>`;
  }
  // labels (greedy, no overlaps)
  if (mode === 'run') {
    const want = [];
    if (hoverId && hints && !scoring) want.push([hoverId, 3]);
    sel.forEach(id => want.push([id, 2]));
    hand.forEach(id => want.push([id, 1]));
    const seen = new Set(), boxes = [];
    const pv = $('#pv'), st = $('#stage');
    if (pv.innerHTML) boxes.push([st.offsetLeft + pv.offsetLeft - pv.offsetWidth / 2, st.offsetTop + pv.offsetTop, st.offsetLeft + pv.offsetLeft + pv.offsetWidth / 2, st.offsetTop + pv.offsetTop + pv.offsetHeight + 4]);
    for (const [id, pr] of want.sort((a, b) => b[1] - a[1])) {
      if (seen.has(id) || !WORLD.c[id]) continue; seen.add(id);
      const name = (fogged() && !scoring) ? '' : CARDS[id].name; if (!name) continue;
      const [x, y0] = toScreen(WORLD.c[id].x, WORLD.c[id].y);
      const base = y0 - (WORLD.c[id].t || sel.includes(id) ? 11 : -4);
      const w = name.length * (pr > 1 ? 7.8 : 6.9) + 6, h = 15;
      const hit = bx => boxes.some(b => !(bx[2] < b[0] || bx[0] > b[2] || bx[3] < b[1] || bx[1] > b[3]));
      let placed = null;
      const offs = [[0, 0], [0, -15], [0, 17], [w / 2 + 12, 4], [-w / 2 - 12, 4], [0, -30], [0, 32], [w / 2 + 12, -14], [-w / 2 - 12, -14]];
      for (const [dx, dy] of offs) {
        const cx = x + dx, y = base + dy, bx = [cx - w / 2, y - h + 3, cx + w / 2, y + 3];
        if (!hit(bx)) { placed = [cx, y, bx]; break; }
      }
      if (!placed) continue;
      boxes.push(placed[2]);
      s += `<text class="fxl${pr > 1 ? ' b' : ''}" x="${placed[0]}" y="${placed[1]}" text-anchor="middle">${esc(name)}</text>`;
    }
  }
  FXB.innerHTML = s;
}
FX.addEventListener('click', e => { const id = e.target.dataset && e.target.dataset.id; if (id && round && round.hand.includes(id)) toggleSel(id); });
function ripple(id) {
  const m = WORLD.c[id]; if (!m) return;
  const [x, y] = toScreen(m.x, m.y);
  const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 22); c.setAttribute('class', 'rip');
  FXT.appendChild(c); setTimeout(() => c.remove(), 800);
}

// ===================== cards =====================
const GLYPH = {
  land: '<svg viewBox="0 0 16 16"><title>Landlocked</title><path d="M1 14 6 5l3 5 2-3 4 7z"/></svg>',
  isl: '<svg viewBox="0 0 16 16"><title>Island</title><path d="M3 11a5 3.4 0 0 1 10 0z"/><path d="M1 14c2-1.6 3.4-1.6 5 0s3 1.6 4.6 0 3.4-1.6 4.4 0" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  eq: '<svg viewBox="0 0 16 16"><title>On the Equator</title><circle cx="8" cy="8" r="6" fill="none" stroke="#2b4257" stroke-width="1.8"/><path d="M1.5 8h13" stroke="#2b4257" stroke-width="1.8"/></svg>',
  encl: '<svg viewBox="0 0 16 16"><title>Enclave</title><circle cx="8" cy="8" r="6.5" fill="none" stroke="#2b4257" stroke-width="1.6"/><circle cx="8" cy="8" r="2.6"/></svg>',
};
function cardEl(id, o = {}) {
  const c = CARDS[id];
  const fog = !o.noFog && fogged();
  const e = el('div', 'card' + (o.small ? ' small' : '') + (id === 'ATA' ? ' legend' : '') + (fog ? ' fog' : '') + (!o.noDebuff && round && debuffed(id) ? ' deb' : ''));
  e.style.setProperty('--cc', fog ? 'var(--ink2)' : ccOf(c));
  e.dataset.id = id;
  const conts = id === 'ATA' ? 'ALL' : c.cont.map(k => CONT[k].ab).join(' · ');
  const gl = fog ? '' : (c.land ? GLYPH.land : '') + (c.isl ? GLYPH.isl : '') + (c.eq ? GLYPH.eq : '') + (c.encl ? GLYPH.encl : '');
  const name = fog ? 'Unknown' : c.name;
  const longest = Math.max(...name.split(/[\s-]/).map(w => w.length));
  const tagR = fog ? '' : c.terr ? `<span class="rib">${id === 'ATA' ? 'Legend' : 'Overseas'}</span>` : `<span class="ab">${conts}</span>`;
  e.innerHTML = `<div class="face"><div class="top"><span class="flag" style="${fog ? '' : flagPos(c)}"></span>${tagR}</div>
    <div class="nm"${longest >= 13 ? ' style="font-size:1.08em"' : longest >= 11 ? ' style="font-size:1.17em"' : ''}>${esc(name)}</div>
    <div class="med"><svg viewBox="0 0 100 100"><path d="${c.path || 'M50 40a10 10 0 1 0 .1 0Z'}"/></svg></div>
    <div class="bot"><span class="pill">+${cardChips(id)}</span><span class="gl">${gl}</span></div></div>
    <span class="dbl">DEBUFFED</span><span class="ck"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7"/></svg></span>
    <span class="lk"><svg viewBox="0 0 16 16"><path d="M6.5 9.5l3-3M5 7.5 3.8 8.7a2.6 2.6 0 0 0 3.6 3.6L8.6 11M11 8.5l1.2-1.2a2.6 2.6 0 0 0-3.6-3.6L7.4 5"/></svg><b></b></span>`;
  const face = e.firstElementChild;
  e.addEventListener('mousemove', ev => {
    if (reduced()) return;
    const r = e.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
    face.style.transform = `perspective(700px) rotateY(${((x - .5) * 16).toFixed(1)}deg) rotateX(${((.5 - y) * 14).toFixed(1)}deg)`;
    face.style.setProperty('--mx', (x * 100).toFixed(0) + '%'); face.style.setProperty('--my', (y * 100).toFixed(0) + '%');
  });
  e.addEventListener('mouseleave', () => { face.style.transform = ''; });
  e.addEventListener('mouseenter', () => { tipCard(id, e, fog); if (mode === 'run' && round && round.hand.includes(id) && !scoring) setHover(id, 'card'); });
  e.addEventListener('mouseleave', () => { hideTip(); if (hoverId === id) setHover(null, 'card'); });
  return e;
}
const handNodes = {};
function sortedHand() {
  // in Fog of War every sort falls back to chips, so the order can't leak names or regions
  const key = id => { const c = CARDS[id]; return fogged() ? String(1e4 - cardChips(id)).padStart(5, '0') + id.split('').reverse().join('') : sortMode === 'pop' ? -c.pop : sortMode === 'az' ? c.name : c.cont[0] + '|' + c.sub + '|' + c.name; };
  return round.hand.slice().sort((a, b) => { const A = key(a), B = key(b); return A < B ? -1 : A > B ? 1 : 0; });
}
// rebuild the hand row (only when its contents change)
function renderHand(deal = []) {
  const h = $('#hand'); h.innerHTML = '';
  for (const k in handNodes) delete handNodes[k];
  if (!round) return;
  sortedHand().forEach((id, i) => {
    const e = cardEl(id);
    e.tabIndex = 0;
    e.onclick = () => toggleSel(id);
    e.onkeydown = ev => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); toggleSel(id); } };
    if (deal.includes(id)) { e.classList.add('deal'); e.style.animationDelay = (deal.indexOf(id) * 55) + 'ms'; }
    handNodes[id] = e; h.appendChild(e);
  });
  layoutHand();
  updateSel();
}
// fit any number of cards into the row: overlap them when space runs out
function layoutHand() {
  const h = $('#hand'), cards = [...h.children];
  const n = cards.length; if (!n) return;
  const maxCw = parseFloat(G.style.getPropertyValue('--cw')) || 120, minCw = NARROW ? 80 : 96;
  const avail = h.clientWidth - 16, gap = NARROW ? 8 : 12;
  let cw = Math.max(minCw, Math.min(maxCw, Math.floor((avail - (n - 1) * gap) / n)));
  // on small screens, two tidy rows beat a squashed fan
  const two = NARROW && n > 5 && n * cw + (n - 1) * gap > avail;
  h.classList.toggle('two', two);
  if (two) { const per = Math.ceil(n / 2); cw = Math.min(maxCw, Math.floor((avail - (per - 1) * gap) / per)); }
  h.style.setProperty('--cw', cw + 'px');
  let ml = gap;
  if (!two && n * cw + (n - 1) * gap > avail) ml = (avail - cw) / (n - 1) - cw;
  const per = Math.ceil(n / 2);
  const fan = !two && !cards[0].classList.contains('played') && n > 2;
  cards.forEach((c, i) => {
    c.style.marginLeft = (two ? i % per : i) ? ml + 'px' : '0'; c.style.setProperty('--z', i + 1);
    const t = fan ? i / (n - 1) - 0.5 : 0;
    c.style.setProperty('--frot', (t * (NARROW ? 6 : 9)).toFixed(2) + 'deg'); c.style.setProperty('--fdy', (t * t * (NARROW ? 26 : 44)).toFixed(1) + 'px');
  });
}
// selection state changes only update classes
function updateSel() {
  if (!round) return;
  const hints = showHints();
  for (const id in handNodes) {
    const e = handNodes[id];
    const isSel = round.sel.includes(id);
    e.classList.toggle('sel', isSel);
    const n = hints && round.sel.length ? round.sel.filter(s => s !== id && adj(id, s)).length : 0;
    e.classList.toggle('linked', n > 0);
    e.querySelector('.lk b').textContent = n;
  }
  updatePreview();
  paintMap();
}
function toggleSel(id) {
  if (busy || !round || mode !== 'run') return;
  const i = round.sel.indexOf(id);
  if (i >= 0) { round.sel.splice(i, 1); sfx.unsel(); }
  else { if (round.sel.length >= 5) return toast('You can play up to 5 countries'); round.sel.push(id); sfx.sel(); }
  updateSel();
}
function setHover(id, src) {
  if (hoverId === id) return;
  if (hoverId && handNodes[hoverId]) handNodes[hoverId].classList.remove('peek');
  hoverId = id;
  if (id && src === 'map' && handNodes[id]) handNodes[id].classList.add('peek');
  paintMap();
}

// ===================== HUD =====================
function bump(node) { node.classList.remove('bump'); void node.offsetWidth; node.classList.add('bump'); }
function countTo(node, from, to, dur = 600) {
  if (reduced()) { node.textContent = fmt(to); return; }
  const t0 = performance.now();
  const f = now => { const t = Math.min(1, (now - t0) / dur); node.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - t, 3))); if (t < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function renderStats() {
  if (!run) return;
  const b = round ? round.blind : run.blind;
  const bid = b === 2 ? run.bosses[run.ante - 1] : null;
  const bl = $('#blind');
  bl.className = 'panel' + (b === 1 ? ' big' : b === 2 ? ' boss' : '');
  $('#bLab').textContent = `Ante ${run.ante} · ${BLINDS[b].lab}`;
  $('#bRew').textContent = `Reward $${BLINDS[b].reward}`;
  $('#bName').textContent = bid ? `${BOSS[bid].icon} ${BOSS[bid].name}` : BLINDS[b].name;
  $('#bDesc').textContent = bid ? BOSS[bid].desc + (bid === 'drift' && round && round.drift ? ` Now: ${round.drift}.` : '') : run.rival ? `⚔️ Rival: ${rivalText(run.rival)} · best hand ${fmt(run.rival.best)}` : 'Reach the target to cash out.';
  const tg = round ? round.target : target(run.ante, b);
  $('#bTarget').textContent = fmt(tg);
  $('#rScore').textContent = fmt(round ? round.score : 0);
  $('#rOf').textContent = '/ ' + fmt(tg);
  const pct = round ? Math.min(100, (round.score / round.target) * 100) : 0;
  $('#rBar').style.width = pct + '%';
  $('#rProg').classList.toggle('done', pct >= 100);
  $('#cHands').textContent = round ? round.hands : '–';
  $('#cDisc').textContent = round ? round.discards : '–';
  $('#cMoney').textContent = '$' + run.money;
  $('#cAnte').textContent = run.ante > 8 ? `${run.ante} ∞` : `${run.ante} / 8`;
  $('#dLeft').textContent = round ? round.discards : 0;
  mpTick();
  const left = round ? Math.max(0, round.target - round.score) : 0;
  $('#rNeed').textContent = !round ? '' : left ? `${fmt(left)} to go` : 'Target reached';
  $('#rNeed').classList.toggle('ok', !!round && !left);
  const pips = (n, max) => Array.from({ length: Math.min(10, Math.max(n, max)) }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
  $('#pH').innerHTML = round ? pips(round.hands, round.h0 || round.hands) : '';
  $('#pD').innerHTML = round ? pips(round.discards, round.d0 || round.discards) : '';
  $('#pA').innerHTML = Array.from({ length: 8 }, (_, i) => `<i class="${i + 1 < run.ante ? 'on' : i + 1 === run.ante ? 'now' : ''}"></i>`).join('');
}
function postEl(id) {
  const p = PC[id];
  const e = el('div', 'post');
  e.innerHTML = `<span class="pi">${p.icon}</span><span class="pn">${p.name}</span>`;
  e.addEventListener('mouseenter', () => showTip(`<h4><span class="seal" style="width:26px;height:26px;font-size:14px">${p.icon}</span>${p.name}</h4>${p.text}<div class="fact">Single use. Click it during a round to play it.</div>`, e));
  e.addEventListener('mouseleave', hideTip);
  return e;
}
function renderPosts() {
  const w = $('#posts'); w.innerHTML = '';
  if (!run) return;
  run.posts = run.posts || [];
  run.posts.forEach((id, i) => { const e = postEl(id); e.classList.add('held'); e.onclick = () => usePost(i); w.appendChild(e); });
  for (let i = run.posts.length; i < maxPosts(); i++) w.appendChild(el('div', 'post slotp', '<span class="pi">✉️</span>'));
}
function usePost(i) {
  const id = run.posts[i];
  if (!round || busy || mode !== 'run') return toast('Postcards are used during a round');
  if (id === 'scout') {
    let best = null;
    for (let k = 1; k <= 5; k++) for (const c of combos(round.hand, k)) { if (bossId() === 'wall' && k !== 5) continue; const r = computeScore(c); if (!best || r.total > best.t) best = { c, t: r.total }; }
    round.sel = best.c; updateSel(); toast(`🔭 Scout: ${HAND[evaluate(best.c).k].name} for about ${fmt(best.t)}`);
  } else if (id === 'airlift') {
    round.draw.push(...shuffle(round.hand)); round.hand = []; round.sel = [];
    const dealt = drawUp(); renderHand(dealt); frame(true); toast('🚁 Airlift: fresh hand');
  } else if (id === 'stamp') { round.discards += 2; toast('📮 +2 discards'); }
  else if (id === 'bridge') {
    if (round.sel.length !== 2) return toast('🌉 Bridge: select exactly 2 countries first');
    if (adj(round.sel[0], round.sel[1])) return toast('Those two already border each other');
    round.bridges.push(round.sel.slice()); updateSel(); frame(true); toast(`🌉 ${CARDS[round.sel[0]].name} and ${CARDS[round.sel[1]].name} now border each other`);
  } else if (id === 'bounty') { round.bounty = true; toast('💼 Bounty: your next hand pays $1 per scored country'); }
  else if (id === 'survey') { round.survey = true; toast('📐 Field Survey: the next hand type you play levels up'); }
  run.posts.splice(i, 1);
  beep(700, 0.1);
  save(); renderPosts(); renderStats();
}
function renderTreaties() {
  const w = $('#treaties'); w.innerHTML = '';
  if (!run) return;
  run.treaties.forEach(tid => w.appendChild(treatyEl(tid)));
  for (let i = run.treaties.length; i < maxTreaties(); i++) w.appendChild(el('div', 'slot', i === run.treaties.length && run.treaties.length === 0 ? 'Treaty slots' : ''));
  w.style.setProperty('--n', maxTreaties());
}
function treatyEl(tid) {
  const t = TR[tid];
  const e = el('div', 'treaty t-' + t.tier);
  e.dataset.t = tid;
  e.innerHTML = `<div class="th"><span class="seal">${t.icon}</span><span class="tn">${t.name}</span></div><div class="te">${t.text}</div>${t.now && run ? `<div class="now">Now: ${t.now()}</div>` : ''}`;
  e.addEventListener('mouseenter', () => tipTreaty(tid, e));
  e.addEventListener('mouseleave', hideTip);
  return e;
}
function updatePreview() {
  const pv = $('#pv');
  if (!round || mode !== 'run') { pv.innerHTML = ''; return; }
  const n = round.sel.length;
  $('#bPlay').disabled = !n || busy || (bossId() === 'wall' && n !== Math.min(5, round.hand.length));
  $('#bDisc').disabled = !n || busy || round.discards <= 0;
  if (busy) return;
  $('#bPlay').textContent = n && showHints() ? 'Play ' + HAND[evaluate(round.sel).k].name : 'Play hand';
  const hn = $('#hName'), lv = $('#hLvl');
  const coach = store.get('coach', 0) < 3 && showHints();
  if (!n) {
    hn.textContent = 'Pick countries'; lv.hidden = true; $('#hChips').textContent = 0; $('#hMult').textContent = 0;
    pv.innerHTML = bossId() ? `<b>${BOSS[bossId()].icon} ${BOSS[bossId()].name}</b><span>${BOSS[bossId()].desc}</span>` : coach ? `<b>👋 Start here</b><span>Click any country card, then look for cards with a 🔗 badge: they border it</span>` : `<b>Pick up to 5 countries</b><span>Countries that share a border score more</span>`;
    return;
  }
  if (!showHints()) {
    hn.textContent = '???'; lv.hidden = true; $('#hChips').textContent = '?'; $('#hMult').textContent = '?';
    pv.innerHTML = `<b>${n} selected</b><span>${fogged() ? 'Fog of War: trust your geography' : 'Hints are off: trust your geography'}</span>`;
    return;
  }
  const ev = evaluate(round.sel), b = handBase(ev.k);
  hn.textContent = HAND[ev.k].name; lv.hidden = false; lv.textContent = 'lvl ' + b.lvl;
  $('#hChips').textContent = b.chips; $('#hMult').textContent = b.mult;
  const linked = round.hand.some(id => !round.sel.includes(id) && round.sel.some(s => adj(id, s)));
  if (coach && ev.k === 'solo') pv.innerHTML = `<b>Solo · ${b.chips} × ${b.mult}</b><span>${linked ? 'A 🔗 card touches this one: add it for a Neighbours hand' : 'Nothing here borders it. Try another, or discard'}</span>`;
  else if (coach && ev.k === 'neigh') pv.innerHTML = `<b>Neighbours! ${b.chips} × ${b.mult}</b><span>${linked ? 'Add one more 🔗 card for a Corridor (worth a lot more)' : 'Press Play hand, or Enter'}</span>`;
  else pv.innerHTML = `<b>${HAND[ev.k].name}</b><span>${HAND[ev.k].desc}</span>`;
}
function renderAll() { renderStats(); renderTreaties(); renderPosts(); renderHand(); }

// ===================== tooltips =====================
const TIP = $('#tip');
let tipTimer = 0;
function placeTip(node) {
  const g = G.getBoundingClientRect(), r = node.getBoundingClientRect();
  const x = (r.left - g.left) / S + r.width / S / 2, top = (r.top - g.top) / S, bot = (r.bottom - g.top) / S;
  const tw = TIP.offsetWidth, th = TIP.offsetHeight;
  const minL = (!NARROW && node.closest && node.closest('#hand')) ? $('#stage').offsetLeft : 10;
  let left = Math.max(minL, Math.min(GW - tw - 10, x - tw / 2));
  let y = top - th - 14;
  if (y < 10) y = Math.min(GH - th - 10, bot + 12);
  TIP.style.left = left + 'px'; TIP.style.top = y + 'px';
}
const canHover = window.matchMedia ? matchMedia('(hover: hover)').matches : true;
function showTip(html, node, cc) {
  if (!canHover) return;
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => { TIP.innerHTML = html; TIP.style.setProperty('--cc', cc || 'var(--eu)'); placeTip(node); TIP.classList.add('on'); }, 140);
}
function hideTip() { clearTimeout(tipTimer); TIP.classList.remove('on'); }
function tipCard(id, node, fog) {
  if (busy) return;
  const c = CARDS[id];
  if (fog) return showTip(`<h4>Unknown country</h4>Fog of War hides names, flags and the map. Its shape and ${cardChips(id)} chips are all you get.`, node);
  const tags = [];
  c.cont.forEach(k => tags.push(`<i class="c">${id === 'ATA' ? 'Every continent' : k}</i>`));
  if (c.land) tags.push('<i>Landlocked</i>'); if (c.isl) tags.push('<i>Island</i>'); if (c.eq) tags.push('<i>On the Equator</i>');
  if (c.encl) tags.push('<i>Enclave</i>'); if (TRANSCONT.has(id)) tags.push('<i>Transcontinental</i>');
  let extra = '';
  if (c.terr) extra = `<div class="fact">${id === 'ATA' ? 'Legendary: counts as every continent and gives ×2 Mult.' : `${id === 'ESH' ? 'Disputed territory, largely administered by Morocco' : 'Administered by ' + c.terr}. Counts as ${c.cont.join(' and ')}, and gives +4 Mult.`}</div>`;
  if (round && round.hand.includes(id) && showHints()) {
    const touching = round.hand.filter(o => adj(id, o)).map(o => CARDS[o].name);
    extra += `<div class="fact"><b>Borders in your hand:</b> ${touching.length ? esc(touching.join(', ')) : 'none'}</div>`;
  }
  if (round && debuffed(id)) extra += `<div class="fact" style="color:#c0123c"><b>Debuffed</b> by ${BOSS[bossId()].name}: scores nothing this round.</div>`;
  showTip(`<h4><span class="flag" style="display:inline-block;font-size:9px;width:2.4em;height:1.8em;border-radius:.3em;background:url(flags.png) no-repeat;${flagPos(c)}"></span>${esc(c.name)}</h4>
    <div class="kv"><span>Capital</span><span>${esc(c.cap || '—')}</span><span>People</span><span>${popFmt(c.pop)}</span><span>Area</span><span>${fmt(c.area)} km²</span><span>Borders</span><span>${c.nb.length ? c.nb.length + ' countr' + (c.nb.length === 1 ? 'y' : 'ies') : 'none (no land borders)'}</span></div>
    <div class="tg">${tags.join('')}</div>${extra}`, node, ccOf(c));
}
function tipTreaty(tid, node) {
  const t = TR[tid];
  showTip(`<h4><span class="seal" style="width:26px;height:26px;font-size:14px">${t.icon}</span>${t.name}</h4>${t.text}${t.now && run ? `<br><b style="color:var(--good)">Now: ${t.now()}</b>` : ''}<div class="fact">${t.fact}</div><div class="fact" style="color:${TIER[t.tier].col}"><b>${TIER[t.tier].lab} treaty</b> · sells for $${Math.floor(t.price / 2)}</div>`, node);
}

// ===================== run lifecycle =====================
function newRun(deck, seedStr, daily, rival) {
  const seed = seedStr || Math.random().toString(36).slice(2, 8).toUpperCase();
  run = { v: 2, deck, deckIds: deckIds(deck), seed, daily: !!daily, rs: hashStr(seed), ante: 1, blind: 0, money: 4, treaties: [], levels: {}, played: {}, seen: [], bosses: [], best: { score: 0, k: null, ids: [] }, hands: 0, endless: false, ts: {}, visas: 0, crises: 0, posts: [], vouchers: [], tags: [], skips: 0, rival: null };
  if (deck === 'islands') run.treaties.push('hopper');
  if (rival) run.rival = rival;
  const bpool = shuffle(BOSSES.map(b => b.id));
  for (let i = 0; i < 30; i++) run.bosses.push(bpool[i % bpool.length]);
  round = null;
  enterRun();
  save();
  showBlindIntro();
}
function enterRun() {
  mode = 'run';
  run.posts = run.posts || []; run.vouchers = run.vouchers || []; run.tags = run.tags || []; run.skips = run.skips || 0; run.ts = run.ts || {};
  G.classList.remove('m-title');
  G.classList.add('enter'); setTimeout(() => G.classList.remove('enter'), 1100);
  hideOv('#ovTitle');
  renderStats(); renderTreaties(); renderPosts();
  requestAnimationFrame(() => frame(true));
}
function save(extra) { if (run) store.set('save', Object.assign({ run, round }, extra || {})); }
function startRound() {
  const b = run.blind;
  round = { blind: b, target: target(run.ante, b), score: 0, hands: 4 + (has('diplomat') ? 1 : 0) + (hasV('v_hand') ? 1 : 0), discards: (b === 2 && run.bosses[run.ante - 1] === 'freeze') ? 0 : 3 + (has('smuggler') ? 1 : 0) + (hasV('v_disc') ? 1 : 0), draw: [], hand: [], sel: [], drift: null, bridges: [], bounty: false, survey: false };
  round.h0 = round.hands; round.d0 = round.discards;
  round.draw = shuffle(run.deckIds);
  if (bossId() === 'drift') pickDrift();
  const dealt = drawUp();
  hideAllOv();
  save();
  renderStats(); renderTreaties(); renderPosts(); renderHand(dealt); dealt.forEach((_, i) => sfx.deal(i));
  frame(true);
}
function pickDrift() { const present = CONT_KEYS.filter(k => run.deckIds.some(id => CARDS[id].cont.includes(k))); round.drift = pick(present); }
function drawUp() { const out = []; while (round.hand.length < handSize() && round.draw.length) { const id = round.draw.shift(); round.hand.push(id); out.push(id); } return out; }
const D = ms => sleep(ms / settings.speed);

async function playHand() {
  if (busy || !round || !round.sel.length || round.hands <= 0) return;
  if (bossId() === 'wall' && round.sel.length !== Math.min(5, round.hand.length)) return toast('The Wall: you must play exactly 5 countries.');
  busy = true; hideTip(); setHover(null);
  const ids = round.sel.slice();
  round.hand = round.hand.filter(id => !ids.includes(id));
  round.sel = [];
  round.hands--;
  if (bossId() === 'tariffs') run.money = Math.max(0, run.money - 1);
  run.ts = run.ts || {};
  if (has('network') && ['corridor', 'long', 'grand', 'pangaea'].includes(evaluate(ids).k)) run.ts.network = (run.ts.network || 0) + 1;
  const res = computeScore(ids);
  for (const id of ids) if (!run.seen.includes(id)) run.seen.push(id);
  const pass = new Set(store.get('passport', [])); ids.forEach(id => pass.add(id)); store.set('passport', [...pass]);
  run.played[res.ev.k] = (run.played[res.ev.k] || 0) + 1;
  run.hands++;
  if (round.survey) { round.survey = false; run.levels[res.ev.k] = (run.levels[res.ev.k] || 1) + 1; setTimeout(() => toast(`📐 Field Survey: ${HAND[res.ev.k].name} is now level ${run.levels[res.ev.k]}`), 600); }
  round.bounty = false;
  checkHandAch(res, ids);
  if (store.get('coach', 0) < 3) store.set('coach', store.get('coach', 0) + 1);
  $('#bPlay').disabled = true; $('#bDisc').disabled = true;
  renderStats();
  await animateScore(ids, res);
  const before = round.score;
  round.score += res.total;
  run.money += res.money;
  if (res.total > run.best.score) run.best = { score: res.total, k: res.ev.k, ids };
  renderStats(); renderTreaties();
  $('#rScore').textContent = fmt(before);
  if (!reduced()) {
    const t = $('#total'), a = t.getBoundingClientRect(), b = $('#rScore').getBoundingClientRect();
    t.classList.add('fly');
    t.style.transform = `translate(calc(-50% + ${((b.left + b.width / 2) - (a.left + a.width / 2)) / S}px), calc(-50% + ${((b.top + b.height / 2) - (a.top + a.height / 2)) / S}px)) scale(.2)`;
    t.style.opacity = 0;
    await D(430);
    const sp = $('#score'); sp.classList.remove('hit'); void sp.offsetWidth; sp.classList.add('hit'); beep(1200, 0.06, 'triangle', 0.05);
  }
  countTo($('#rScore'), before, round.score, 700 / settings.speed);
  await D(800);
  // clear the played cards
  document.querySelectorAll('#hand .card').forEach(c => c.classList.add('exit'));
  { const t = $('#total'); t.classList.remove('on', 'win', 'fly'); t.style.transform = ''; t.style.opacity = ''; }
  await D(380);
  scoring = null; hotId = null; FXT.innerHTML = '';
  busy = false;
  if (round.score >= round.target) { if (round.hands === 0) award('clutch'); if (!settings.hints) award('blind'); if (bossId() === 'fog') award('fog'); return winRound(); }
  if (round.hands <= 0) return loseRun();
  if (bossId() === 'drift') { pickDrift(); toast(`Continental Drift: ${round.drift} is now debuffed`); }
  const dealt = drawUp();
  if (!round.hand.length) { toast('Out of cards'); return loseRun(); }
  save();
  renderStats(); renderHand(dealt); dealt.forEach((_, i) => sfx.deal(i));
  frame(true);
}
async function animateScore(ids, res) {
  // 1. everything else leaves the table, the played countries take the stage
  document.querySelectorAll('#hand .card').forEach(c => { if (!ids.includes(c.dataset.id)) c.classList.add('out'); });
  await D(200);
  const h = $('#hand'); h.innerHTML = '';
  const nodes = {};
  for (const id of ids) { const e = cardEl(id, { noFog: true }); e.classList.add('played', 'deal'); if (!res.scoring.includes(id)) e.classList.add('dim'); h.appendChild(e); nodes[id] = e; }
  layoutHand();
  scoring = ids.slice();
  frame(true);
  $('#hName').textContent = HAND[res.ev.k].name; $('#hLvl').hidden = false; $('#hLvl').textContent = 'lvl ' + res.base.lvl;
  $('#hChips').textContent = res.base.chips; $('#hMult').textContent = res.base.mult;
  $('#pv').innerHTML = `<b>${HAND[res.ev.k].name}</b><span>${fogged() ? 'The fog lifts…' : HAND[res.ev.k].desc}</span>`;
  await D(720);
  // 2. score each step
  let n = 0;
  for (const s of res.steps) {
    if (s.t === 'boss') { toast(s.txt); $('#hMult').textContent = 1; await D(320); continue; }
    const node = s.id ? nodes[s.id] : null;
    const tn = s.src !== 'card' ? document.querySelector(`#treaties .treaty[data-t="${s.src}"]`) : null;
    if (tn) { tn.classList.remove('fire'); void tn.offsetWidth; tn.classList.add('fire'); }
    if (node && s.src === 'card' && s.kind === 'c') {
      node.classList.remove('pop', 'deal'); void node.offsetWidth; node.classList.add('pop');
      hotId = s.id; paintMap(); ripple(s.id);
    }
    const txt = s.kind === 'c' ? `+${fmt(s.v)}` : s.kind === 'm' ? `+${fmt(s.v)} Mult` : s.kind === 'x' ? `×${s.v} Mult` : `+$${s.v}`;
    floatAt(tn || node || $('#stage'), txt, s.kind === 'c' ? 'c' : s.kind === 'm' ? 'm' : s.kind === 'x' ? 'x' : 'mo');
    $('#hChips').textContent = fmt(s.chips); $('#hMult').textContent = Number.isInteger(s.mult) ? fmt(s.mult) : s.mult.toFixed(1);
    if (s.kind === 'c') { bump($('#hChips')); sfx.chip(n++); } else if (s.kind === 'm') { bump($('#hMult')); sfx.mult(); } else if (s.kind === 'x') { bump($('#hMult')); sfx.x(); shake(); } else sfx.cash();
    await D(s.src === 'card' && s.kind === 'c' ? 330 : 400);
  }
  hotId = null; paintMap();
  // 3. the total
  const t = $('#total');
  t.classList.remove('fly'); t.style.transform = ''; t.style.opacity = '';
  countTo(t, 0, res.total, 420 / settings.speed);
  const wins = round.score + res.total >= round.target;
  t.classList.toggle('win', wins);
  t.classList.add('on');
  if (res.total >= 1000) shake(res.total >= 10000 ? 2 : 1);
  if (wins) burst(GW / 2, GH / 2, 40);
  beep(300 + Math.min(900, Math.log10(res.total + 1) * 180), 0.22, 'triangle', 0.07);
  await D(500);
}
function shake(k = 1) { if (reduced()) return; G.classList.remove('shake', 'shake2'); void G.offsetWidth; G.classList.add(k > 1 ? 'shake2' : 'shake'); }
const CF = document.createElement('canvas'); CF.id = 'cf'; G.appendChild(CF);
let parts = [], cfAnim = 0;
function burst(x, y, n = 60) {
  if (reduced()) return;
  const cols = ['#4f6df5', '#f08a1c', '#e2456f', '#1fa463', '#0aa5a0', '#9a5cf0', '#ffc83d'];
  for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * 14, vy: -Math.random() * 12 - 3, r: 4 + Math.random() * 5, c: cols[i % cols.length], a: Math.random() * 6, s: (Math.random() - .5) * .3, l: 90 + Math.random() * 40 });
  if (!cfAnim) cfTick();
}
function confetti() { for (let i = 0; i < 5; i++) setTimeout(() => burst(GW * (0.2 + Math.random() * 0.6), GH * 0.3, 50), i * 180); }
function cfTick() {
  CF.width = GW; CF.height = GH; CF.style.width = GW + 'px'; CF.style.height = GH + 'px';
  const ctx = CF.getContext('2d');
  const step = () => {
    ctx.clearRect(0, 0, GW, GH);
    parts = parts.filter(p => p.l-- > 0 && p.y < GH + 20);
    for (const p of parts) { p.vy += .35; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.a += p.s; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.globalAlpha = Math.min(1, p.l / 30); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 3, p.r, p.r * .66); ctx.restore(); }
    if (parts.length) cfAnim = requestAnimationFrame(step); else { cfAnim = 0; ctx.clearRect(0, 0, GW, GH); }
  };
  cfAnim = requestAnimationFrame(step);
}
function floatAt(node, txt, cls) {
  const f = el('div', 'fl ' + cls, txt);
  if (node.id === 'stage') { f.style.top = '50%'; }
  node.appendChild(f); setTimeout(() => f.remove(), 1100);
}
function discard() {
  if (busy || !round || !round.sel.length || round.discards <= 0) return;
  const gone = round.sel.slice();
  round.hand = round.hand.filter(id => !gone.includes(id));
  round.sel = [];
  round.discards--;
  const dealt = drawUp();
  beep(300, 0.07);
  if (!round.hand.length) { toast('Out of cards'); return loseRun(); }
  save();
  renderStats(); renderHand(dealt); dealt.forEach((_, i) => sfx.deal(i));
  frame(true);
}
function winRound() {
  sfx.win();
  const B = BLINDS[round.blind];
  const left = round.hands;
  const interest = Math.min(hasV('v_interest') ? 10 : 5, Math.floor(run.money / 5));
  const dbl = (run.tags || []).includes('double');
  if (dbl) run.tags = run.tags.filter(t => t !== 'double');
  const lines = [[`${B.lab} cleared${dbl ? ' · Bonus Leg ×2' : ''}`, B.reward * (dbl ? 2 : 1)], [`Hands left (${left})`, left], [`Interest ($1 per $5 held, max $${hasV('v_interest') ? 10 : 5})`, interest]];
  const total = lines.reduce((s, l) => s + l[1], 0);
  run.money += total;
  confetti();
  const wasBoss = round.blind === 2;
  if (wasBoss) { run.ante++; run.blind = 0; run.crises = (run.crises || 0) + 1; } else run.blind++;
  if (run.ante >= 5) award('ante5');
  if (run.money >= 30) award('rich');
  round = null;
  renderHand();
  const won = wasBoss && run.ante === 9 && !run.endless;
  if (won) { recordEnd(true); if (run.mp) mpFinish('won'); }
  genShop();
  save({ inShop: true });
  showCashout(lines, total, won);
}
function loseRun() {
  sfx.lose();
  recordEnd(false);
  const r = run;
  if (r.mp) mpFinish('out');
  store.del('save');
  const bid = bossId();
  window._share = shareText(r, false);
  const v = r.rival ? rivalVerdict(r) : null;
  showGen(`<h2>${v ? (v.win ? '⚔️ Challenge won!' : 'The map wins this time') : 'The map wins this time'}</h2>
    <div class="sub">You fell at <b>Ante ${r.ante} · ${bid ? BOSS[bid].name : BLINDS[round.blind].name}</b>, scoring ${fmt(round.score)} of ${fmt(round.target)}.${v ? ' ' + v.txt : ''}${r.mp && ROOM.on && ROOM.players.some(p => p.status === 'playing') ? ' Other players are still going. Final standings appear when everyone has finished.' : ''}</div>
    ${runSummary(r)}
    <div class="btns" style="margin-top:18px">
      <button class="btn gold" id="gAgain">New ${DECKS[r.deck].name} run</button>
      <button class="btn white" id="gChal">⚔️ Challenge a friend</button>
      <button class="btn white" id="gCopy">Copy result</button>
      <button class="btn ghost" id="gMenu">Main menu</button>
    </div>`, false);
  if (v && v.win) confetti();
  $('#gAgain').onclick = () => newRun(r.deck);
  $('#gChal').onclick = () => copyChallenge(r);
  $('#gCopy').onclick = copyShare;
  $('#gMenu').onclick = showTitle;
  round = null;
}
function recordEnd(won) {
  if (run.endless) { const b = store.get('best', {}); b[run.deck] = Math.max(b[run.deck] || 0, 9); store.set('best', b); return; }
  run.won = won;
  store.set('last', { seed: run.seed, deck: run.deck, ante: run.ante, best: run.best, won });
  store.set('runs', (store.get('runs', 0) || 0) + 1);
  if (won) { store.set('wins', (store.get('wins', 0) || 0) + 1); award('win'); }
  const best = store.get('best', {});
  best[run.deck] = Math.max(best[run.deck] || 0, won ? 9 : run.ante);
  store.set('best', best);
  if (run.daily) { const d = store.get('daily', {}); d[run.seed] = { ante: won ? 9 : run.ante, best: run.best.score }; store.set('daily', d); }
}
function runSummary(r) {
  const most = Object.entries(r.played).sort((a, b) => b[1] - a[1])[0];
  const bestH = r.best.k ? `${HAND[r.best.k].name}: ${r.best.ids.map(id => esc(CARDS[id].name)).join(', ')}` : '—';
  return `<div class="stats4">
    <div><span class="lbl">Deck</span><b>${DECKS[r.deck].name}</b></div>
    <div><span class="lbl">Best hand</span><b style="color:var(--money)">${fmt(r.best.score)}</b></div>
    <div><span class="lbl">Countries played</span><b style="color:var(--chips)">${r.seen.length}</b></div>
    <div><span class="lbl">Favourite hand</span><b style="color:var(--mult)">${most ? HAND[most[0]].name : '—'}</b></div>
  </div>
  <div class="sub" style="margin:0">Best hand: ${bestH}<br>Seed <b>${esc(r.seed)}</b>${r.daily ? ' (Daily Expedition)' : ''}</div>`;
}
function shareText(r, won) {
  return `🌍 Geoker${r.daily ? ' Daily ' + r.seed.replace('DAILY-', '') : ''} · ${DECKS[r.deck].name}\n${won ? '🏆 Conquered all 8 antes' : `Reached Ante ${r.ante}/8`}\nBest hand: ${fmt(r.best.score)}${r.best.k ? ' (' + HAND[r.best.k].name + ')' : ''}\nTreaties: ${r.treaties.map(t => TR[t].icon).join('') || '—'}\nSeed ${r.seed}`;
}
// ---------- challenge codes: same seed, beat my result ----------
const DECK_CODE = { europe: 'EU', africa: 'AF', asia: 'AS', americas: 'AM', world: 'WO', islands: 'IS' };
const seedToCode = s => (s.startsWith('DAILY-') ? 'D' + s.slice(6).replace(/-/g, '') : s.replace(/[^A-Za-z0-9]/g, '').toUpperCase());
const codeToSeed = c => (/^D\d{8}$/.test(c) ? `DAILY-${c.slice(1, 5)}-${c.slice(5, 7)}-${c.slice(7)}` : c);
const challengeCode = r => `${seedToCode(r.seed)}-${DECK_CODE[r.deck]}-${r.won ? 9 : Math.min(r.ante, 99)}-${r.best.score}`;
function parseCode(txt) {
  const m = /^([A-Z0-9]{3,16})-([A-Z]{2})-(\d{1,2})-(\d{1,12})$/.exec(String(txt || '').trim().toUpperCase().replace(/\s+/g, ''));
  if (!m) return null;
  const deck = Object.keys(DECK_CODE).find(k => DECK_CODE[k] === m[2]);
  if (!deck) return null;
  return { seed: codeToSeed(m[1]), deck, ante: +m[3], best: +m[4] };
}
function copyChallenge(r) {
  const code = challengeCode(r);
  showGen(`<h2>Challenge code</h2><div class="sub">Send this code to a friend. They enter it from the main menu and play your exact run: same cards, same shops, same crises.</div>
    <div class="codebox" id="ccBox">${code}</div>
    <div class="sub" style="margin:10px 0 0">You ${r.won ? 'beat all 8 antes' : 'reached ante ' + r.ante} on ${DECKS[r.deck].name} with a best hand of ${fmt(r.best.score)}.</div>
    <div class="btns" style="margin-top:14px"><button class="btn gold" id="ccCopy">Copy code</button><button class="btn white" id="ccOk">Done</button></div>`);
  $('#ccCopy').onclick = () => { try { navigator.clipboard.writeText(code).then(() => toast('Code copied'), () => toast('Select the code and copy it')); } catch (e) { toast('Select the code and copy it'); } };
  $('#ccOk').onclick = closeGen;
}
function enterCode() {
  showGen(`<h2>Enter a challenge code</h2><div class="sub">Got a code from a friend? Type or paste it here.</div>
    <input class="linkbox" id="ecIn" placeholder="e.g. 7K2M9P-EU-6-12400" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40">
    <div class="ecErr" id="ecErr"></div>
    <div class="btns" style="margin-top:14px"><button class="btn gold" id="ecGo">Play this challenge</button><button class="btn white" id="ecNo">Cancel</button></div>`);
  const go = () => { const ch = parseCode($('#ecIn').value); if (!ch) { $('#ecErr').textContent = 'That code doesn’t look right. Check it and try again.'; return; } if (!deckUnlocked(ch.deck)) { $('#ecErr').textContent = `That run uses the ${DECKS[ch.deck].name} deck, which you haven’t unlocked yet.`; return; } closeGen(); showChallengeIntro(ch); };
  $('#ecGo').onclick = go; $('#ecNo').onclick = closeGen;
  $('#ecIn').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(); };
  setTimeout(() => $('#ecIn').focus(), 50);
}
function rivalText(r) { return r.ante >= 9 ? 'beat all 8 antes' : `reached ante ${r.ante}`; }
function rivalVerdict(r) {
  const mine = r.won ? 9 : r.ante, rv = r.rival;
  if (mine > rv.ante || (mine === rv.ante && r.best.score > rv.best)) return { win: true, txt: `You beat the challenge! They ${rivalText(rv)} with a best hand of ${fmt(rv.best)}.` };
  if (mine === rv.ante && r.best.score === rv.best) return { win: false, txt: `A dead heat: same ante, same best hand.` };
  return { win: false, txt: `Not this time. They ${rivalText(rv)} with a best hand of ${fmt(rv.best)}.` };
}
function showChallengeIntro(ch) {
  const saved = store.get('save', null);
  showGen(`<h2>You’ve been challenged</h2>
    <div class="sub">A friend ${rivalText(ch)} on the <b>${DECKS[ch.deck].name}</b> deck with a best hand of <b>${fmt(ch.best)}</b>. You get the exact same cards, shops and crises (seed ${esc(ch.seed)}). Go further, or match their ante with a bigger hand, to win.${saved ? ' <b>Starting will replace your saved run.</b>' : ''}</div>
    <div class="btns"><button class="btn gold" id="chGo">Accept challenge</button><button class="btn white" id="chNo">Not now</button></div>`, false);
  $('#chGo').onclick = () => { closeGen(); store.del('save'); newRun(ch.deck, ch.seed, false, { ante: ch.ante, best: ch.best }); if (!store.get('seenHow', false)) showHow(); };
  $('#chNo').onclick = closeGen;
}
function copyShare() { try { navigator.clipboard.writeText(window._share || '').then(() => toast('Result copied'), () => toast('Copying is blocked here')); } catch (e) { toast('Copying is blocked here'); } }

// ===================== shop =====================
function weightedTreaties(n) {
  const pool = TREATIES.filter(t => !run.treaties.includes(t.id) && (!t.need || t.need(run.deckIds)));
  const out = [];
  while (out.length < n && pool.length) {
    const w = pool.map(t => TIER[t.tier].w);
    let r = rnd() * w.reduce((a, b) => a + b, 0), i = 0;
    while ((r -= w[i]) > 0) i++;
    out.push(pool.splice(Math.min(i, pool.length - 1), 1)[0].id);
  }
  return out;
}
function genVisa() {
  const inDeck = new Set(run.deckIds);
  const r = rnd();
  if (r < 0.025 && !inDeck.has('ATA')) return { id: 'ATA', price: 10 };
  if (r < 0.2) { const t = TERRS.filter(id => !inDeck.has(id)); if (t.length) return { id: pick(t), price: 6 }; }
  const outside = SOVEREIGN.filter(id => !inDeck.has(id));
  if (!outside.length) { const t = TERRS.filter(id => !inDeck.has(id)); return t.length ? { id: pick(t), price: 6 } : null; }
  const near = outside.filter(id => CARDS[id].nb.some(n => inDeck.has(n)));
  const hub = outside.filter(id => CARDS[id].nb.length >= 6);
  const r2 = rnd();
  return { id: near.length && r2 < 0.55 ? pick(near) : hub.length && r2 < 0.75 ? pick(hub) : pick(outside), price: 3 };
}
function genShop(keep) {
  const prev = run.shop || {};
  run.shop = {
    treaties: weightedTreaties(2).map(id => ({ id, sold: false })),
    visas: Array.from({ length: hasV('v_visa') ? 4 : 3 }, genVisa).filter(Boolean).filter((v, i, a) => a.findIndex(x => x.id === v.id) === i).map(v => ({ ...v, sold: false })),
    packs: keep && prev.packs ? prev.packs : shuffle(['visa', 'treaty', 'post', 'visa']).slice(0, 2).map((k, i) => ({ k, sold: false, i })),
    voucher: keep && prev.voucher ? prev.voucher : (() => { const left = VOUCHERS.filter(v => !(run.vouchers || []).includes(v.id)); return left.length ? { id: pick(left).id, sold: false } : null; })(),
    survey: keep && prev.survey ? prev.survey : { k: pick(HANDS).k, price: 4, sold: false },
    cede: keep && prev.cede ? prev.cede : { price: 2, sold: false },
    reroll: keep ? prev.reroll + 1 : (hasV('v_reroll') ? 2 : 3),
    posts: shuffle(POSTCARDS.map(p => p.id)).slice(0, 2).map(id => ({ id, sold: false })),
  };
}
function showCashout(lines, total, won) {
  $('#hName').textContent = 'Pick countries'; $('#hLvl').hidden = true; $('#hChips').textContent = 0; $('#hMult').textContent = 0; $('#pv').innerHTML = '';
  const s = $('#shop');
  s.style.width = 'min(520px,100%)';
  if (won) run.won = true;
  const v = won && run.rival ? rivalVerdict(run) : null;
  s.innerHTML = `<h2>${won ? 'You conquered the globe!' : 'Cleared!'}</h2>
    <div class="sub">${won ? 'All 8 antes beaten. Keep going in endless mode, or bank the win.' + (v ? ' ' + v.txt : '') : 'Here’s what you earned.'}</div>
    <div>${lines.map(l => `<div class="cashrow"><span>${l[0]}</span><span>+$${l[1]}</span></div>`).join('')}
    <div class="cashrow" style="border:0;font-size:18px"><span><b>Total</b></span><span>+$${total}</span></div></div>
    <div class="btns" style="margin-top:16px">
      ${won ? `<button class="btn gold" id="bEndless">Endless mode</button><button class="btn white" id="bChal2">⚔️ Challenge a friend</button><button class="btn white" id="bCopy2">Copy result</button><button class="btn ghost" id="bMenu2">Main menu</button>`
            : `<button class="btn gold" id="bToShop">Go to the Embassy →</button>`}
    </div>`;
  if (won) { window._share = shareText(run, true); $('#bEndless').onclick = () => { run.endless = true; save({ inShop: true }); renderShop(); }; $('#bCopy2').onclick = copyShare; $('#bChal2').onclick = () => copyChallenge(run); $('#bMenu2').onclick = () => { store.del('save'); showTitle(); }; }
  else $('#bToShop').onclick = () => { sfx.cash(); renderShop(); };
  showOv('#ovShop');
  renderStats();
}
function addVisa(id) { run.deckIds.push(id); run.visas = (run.visas || 0) + 1; toast(`${CARDS[id].name} joined your deck`); paintMap(); }
function openPack(kind, n) {
  let opts = [];
  if (kind === 'visa') { const seen = new Set(); for (let tries = 0; opts.length < n && tries < 60; tries++) { const v = genVisa(); if (!v || seen.has(v.id)) continue; seen.add(v.id); opts.push(v.id); } }
  else if (kind === 'treaty') opts = weightedTreaties(n);
  else opts = shuffle(POSTCARDS.map(p => p.id)).slice(0, n);
  const title = { visa: 'Visa Pack', treaty: 'Treaty Pack', post: 'Postcard Pack' }[kind];
  showGen(`<h2>${title}</h2><div class="sub">Choose one to keep${kind === 'treaty' && run.treaties.length >= maxTreaties() ? ' · your treaty slots are full, so you can only skip' : ''}.</div><div class="row" id="packRow"></div><div class="btns" style="margin-top:16px"><button class="btn white" id="pkSkip">Skip</button></div>`, false);
  const row = $('#packRow');
  if (!opts.length) row.innerHTML = '<span class="empty">Nothing left to offer. You were refunded.</span>', run.money += { visa: 4, treaty: 6, post: 3 }[kind];
  opts.forEach(id => {
    const w = el('div', 'item');
    const node = kind === 'visa' ? cardEl(id, { small: true, noFog: true, noDebuff: true }) : kind === 'treaty' ? treatyEl(id) : postEl(id);
    w.appendChild(node);
    const b = el('button', 'price', 'Keep');
    if (kind === 'treaty' && run.treaties.length >= maxTreaties()) b.disabled = true;
    if (kind === 'post' && run.posts.length >= maxPosts()) b.disabled = true;
    b.onclick = () => { if (kind === 'visa') addVisa(id); else if (kind === 'treaty') { if (!run.treaties.includes(id)) run.treaties.push(id); } else run.posts.push(id); closeGen(); save({ inShop: true }); renderShop(); renderTreaties(); renderPosts(); };
    w.appendChild(b); row.appendChild(w);
  });
  $('#pkSkip').onclick = () => { closeGen(); renderShop(); };
}
function applyTag(id) {
  run.tags = run.tags || [];
  if (id === 'cash') { run.money += 8; }
  else if (id === 'post') { if (run.posts.length < maxPosts()) run.posts.push(pick(POSTCARDS).id); else run.money += 3; }
  else if (id === 'visa') { const v = genVisa(); if (v) addVisa(v.id); }
  else if (id === 'treaty') { const c = weightedTreaties(6).filter(t => TR[t].tier === 'common')[0]; if (c && run.treaties.length < maxTreaties()) run.treaties.push(c); else run.money += 5; }
  else run.tags.push(id);
}
const disc = () => ((run.tags || []).includes('discount') ? 2 : 0) + (hasV('v_visa') ? 0 : 0);
const priceOf = (base, visa) => Math.max(1, base - disc() - (visa && hasV('v_visa') ? 1 : 0));
function buy(cost) { if (run.money < cost) return false; run.money -= cost; sfx.cash(); return true; }
function renderShop() {
  const sh = run.shop, s = $('#shop');
  if (!sh.packs) genShop(true);
  s.style.width = '';
  const nb = run.blind === 2 ? BOSS[run.bosses[run.ante - 1]] : null;
  s.innerHTML = `<div class="shophead">
      <div><h2>The Embassy</h2><div class="sub" style="margin-bottom:0">Next: <b>Ante ${run.ante} · ${nb ? nb.icon + ' ' + nb.name : BLINDS[run.blind].name}</b> · target ${fmt(target(run.ante, run.blind))}</div></div>
      <div class="wallet"><span class="cash">$${run.money}</span><button class="btn white" id="bReroll">Reroll $${sh.reroll}</button><button class="btn gold" id="bNext">Next round →</button></div></div>
    <div class="shopgrid">
      ${disc() ? '<div class="tagnote">🏷️ Duty Free: everything is $2 off in this shop</div>' : ''}
      <div><h3>Treaties · ${run.treaties.length}/${maxTreaties()} slots used</h3><div class="row" id="shT"></div></div>
      <div><h3>Visas: add a country to your deck</h3><div class="row" id="shV"></div></div>
      <div><h3>Booster packs · open one, keep one</h3><div class="row" id="shK"></div></div>
      <div><h3>Voucher · permanent for this run</h3><div class="row" id="shX"></div></div>
      <div><h3>Services</h3><div class="row" id="shS"></div></div>
      <div><h3>Postcards · single use · ${(run.posts || []).length}/${maxPosts()} held</h3><div class="row" id="shP"></div></div>
      <div class="own"><h3>Your treaties · sell for half price</h3><div class="row" id="shO"></div></div>
    </div>`;
  const tRow = $('#shT');
  sh.treaties.forEach(it => {
    const t = TR[it.id], w = el('div', 'item' + (it.sold ? ' sold' : ''));
    w.appendChild(treatyEl(it.id));
    if (run.treaties.includes(it.id)) it.sold = true, w.classList.add('sold');
    const cost = priceOf(t.price), b = el('button', 'price', '$' + cost);
    b.disabled = run.money < cost || run.treaties.length >= maxTreaties();
    b.onclick = () => { if (run.treaties.includes(it.id) || run.treaties.length >= maxTreaties() || !buy(cost)) return; run.treaties.push(it.id); it.sold = true; hideTip(); save({ inShop: true }); renderShop(); renderTreaties(); };
    w.appendChild(b); tRow.appendChild(w);
  });
  if (!sh.treaties.length) tRow.innerHTML = '<span class="empty">Sold out.</span>';
  const vRow = $('#shV');
  sh.visas.forEach(it => {
    const w = el('div', 'item' + (it.sold ? ' sold' : ''));
    w.appendChild(cardEl(it.id, { small: true, noFog: true, noDebuff: true }));
    const cost = priceOf(it.price, true), b = el('button', 'price', '$' + cost);
    b.disabled = run.money < cost;
    b.onclick = () => { if (!buy(cost)) return; addVisa(it.id); it.sold = true; hideTip(); save({ inShop: true }); renderShop(); };
    w.appendChild(b); vRow.appendChild(w);
  });
  const sRow = $('#shS');
  { const sv = sh.survey, H = HAND[sv.k], lv = (run.levels[sv.k] || 1);
    const w = el('div', 'item' + (sv.sold ? ' sold' : ''));
    w.appendChild(el('div', 'svc survey', `<b>📐 Survey: ${H.name}</b>Level ${lv} → ${lv + (hasV('v_survey') ? 2 : 1)}<br><span style="color:var(--chips);font-weight:700">+${H.lc} Chips</span> · <span style="color:var(--mult);font-weight:700">+${H.lm} Mult</span><br>${H.desc}`));
    const cost = priceOf(sv.price), b = el('button', 'price', '$' + cost); b.disabled = run.money < cost;
    b.onclick = () => { if (!buy(cost)) return; run.levels[sv.k] = lv + (hasV('v_survey') ? 2 : 1); sv.sold = true; save({ inShop: true }); renderShop(); };
    w.appendChild(b); sRow.appendChild(w); }
  { const cd = sh.cede;
    const w = el('div', 'item' + (cd.sold ? ' sold' : ''));
    w.appendChild(el('div', 'svc cede', `<b>✂️ Cede Territory</b>Remove one country from your deck. Thinner decks draw your combos more often.<br><span style="color:var(--muted)">Deck: ${run.deckIds.length} cards</span>`));
    const cost = priceOf(cd.price), b = el('button', 'price', '$' + cost); b.disabled = run.money < cost || run.deckIds.length <= 20;
    b.onclick = () => { if (run.money < cost || run.deckIds.length <= 20) return; showDeck(id => { run.money -= cost; run.deckIds = run.deckIds.filter(x => x !== id); cd.sold = true; toast(`${CARDS[id].name} left your deck`); save({ inShop: true }); renderShop(); paintMap(); }); };
    w.appendChild(b); sRow.appendChild(w); }
  const pRow = $('#shP');
  (sh.posts || []).forEach(it => {
    const p = PC[it.id], w = el('div', 'item' + (it.sold ? ' sold' : ''));
    w.appendChild(postEl(it.id));
    const cost = priceOf(p.price), b = el('button', 'price', '$' + cost);
    b.disabled = run.money < cost || (run.posts || []).length >= maxPosts();
    b.onclick = () => { if (run.posts.length >= maxPosts() || !buy(cost)) return; run.posts.push(it.id); it.sold = true; hideTip(); save({ inShop: true }); renderShop(); renderPosts(); };
    w.appendChild(b); pRow.appendChild(w);
  });
  // packs
  const PACK = { visa: { name: 'Visa Pack', icon: '🛂', price: 4, n: 3, sub: 'Pick 1 of 3 countries' }, treaty: { name: 'Treaty Pack', icon: '📜', price: 6, n: 2, sub: 'Pick 1 of 2 treaties' }, post: { name: 'Postcard Pack', icon: '💌', price: 3, n: 3, sub: 'Pick 1 of 3 postcards' } };
  const kRow = $('#shK');
  sh.packs.forEach(it => {
    const p = PACK[it.k], w = el('div', 'item' + (it.sold ? ' sold' : ''));
    w.appendChild(el('div', 'pack k-' + it.k, `<span class="pi">${p.icon}</span><b>${p.name}</b><span>${p.sub}</span>`));
    const cost = priceOf(p.price), b = el('button', 'price', '$' + cost); b.disabled = run.money < cost;
    b.onclick = () => { if (!buy(cost)) return; it.sold = true; save({ inShop: true }); openPack(it.k, p.n); };
    w.appendChild(b); kRow.appendChild(w);
  });
  const xRow = $('#shX');
  if (sh.voucher) {
    const v = VO[sh.voucher.id], w = el('div', 'item' + (sh.voucher.sold ? ' sold' : ''));
    w.appendChild(el('div', 'voucher', `<span class="pi">${v.icon}</span><b>${v.name}</b><span>${v.text}</span>`));
    const cost = priceOf(v.price), b = el('button', 'price', '$' + cost); b.disabled = run.money < cost;
    b.onclick = () => { if (!buy(cost)) return; run.vouchers.push(v.id); sh.voucher.sold = true; toast(`${v.icon} ${v.name}: ${v.text}`); save({ inShop: true }); renderShop(); renderTreaties(); renderPosts(); };
    w.appendChild(b); xRow.appendChild(w);
  } else xRow.innerHTML = '<span class="empty">You own every voucher.</span>';
  if (run.vouchers.length) xRow.appendChild(el('div', 'ownv', 'Owned: ' + run.vouchers.map(id => `<span title="${VO[id].text}">${VO[id].icon} ${VO[id].name}</span>`).join(' · ')));
  const own = $('#shO');
  if (!run.treaties.length) own.innerHTML = '<span class="empty">None yet. Treaties are how runs get strong.</span>';
  run.treaties.forEach(tid => {
    const t = treatyEl(tid); const sv = Math.floor(TR[tid].price / 2);
    const b = el('button', 'sell', 'Sell $' + sv);
    b.onclick = () => { run.treaties = run.treaties.filter(x => x !== tid); run.money += sv; hideTip(); save({ inShop: true }); renderShop(); renderTreaties(); };
    t.appendChild(b); own.appendChild(t);
  });
  $('#bReroll').disabled = run.money < sh.reroll;
  $('#bReroll').onclick = () => { if (run.money < sh.reroll) return; run.money -= sh.reroll; genShop(true); save({ inShop: true }); renderShop(); };
  $('#bNext').onclick = () => { hideTip(); run.tags = (run.tags || []).filter(t => t !== 'discount'); showBlindIntro(); };
  showOv('#ovShop');
  renderStats(); renderTreaties();
}

// ===================== overlays =====================
let prevOv = null;
function showOv(id) {
  const cur = document.querySelector('#game .ov.on');
  if (id === '#ovGen') { if (cur && cur.id !== 'ovGen') prevOv = '#' + cur.id; }
  else prevOv = null;
  document.querySelectorAll('#game .ov').forEach(o => o.classList.remove('on'));
  $(id).classList.add('on');
  hideTip();
}
function hideOv(id) { $(id).classList.remove('on'); }
function hideAllOv() { document.querySelectorAll('#game .ov').forEach(o => o.classList.remove('on')); prevOv = null; }
function showGen(html, closable = true) { $('#gen').innerHTML = html; $('#gen').dataset.closable = closable ? '1' : ''; showOv('#ovGen'); }
function closeGen() { $('#ovGen').classList.remove('on'); if (prevOv) { const p = prevOv; prevOv = null; $(p).classList.add('on'); } }
function toast(msg) { const t = el('div', 'toast', esc(msg)); $('#toasts').appendChild(t); setTimeout(() => t.remove(), 2700); }

function showBlindIntro() {
  const b = run.blind, bid = b === 2 ? run.bosses[run.ante - 1] : null;
  round = null; scoring = null;
  renderStats(); renderTreaties(); renderHand(); updatePreview(); $('#pv').innerHTML = '';
  frame(true);
  const tg = target(run.ante, b);
  const legs = BLINDS.map((B, i) => { const id = i === 2 ? run.bosses[run.ante - 1] : null; return `<div class="leg ${i < b ? 'done' : i === b ? 'now' : ''} ${i === 2 ? 'boss' : ''}"><i></i><b>${id ? BOSS[id].name : B.name}</b><span>${fmt(target(run.ante, i))}</span></div>`; }).join('<div class="legline"></div>');
  const hands = 4 + (has('diplomat') ? 1 : 0) + (hasV('v_hand') ? 1 : 0), discs = bid === 'freeze' ? 0 : 3 + (has('smuggler') ? 1 : 0) + (hasV('v_disc') ? 1 : 0);
  $('#ovBlind').innerHTML = `<div class="passwrap"><div class="pass">
    <div class="pm">
      <div class="hdr"><span>${run.daily ? 'Daily Expedition · ' : ''}${DECKS[run.deck].name} deck</span><span>Ante ${run.ante} of 8${run.ante > 8 ? ' · endless' : ''}</span></div>
      <h2>${bid ? BOSS[bid].icon + ' ' + BOSS[bid].name : BLINDS[b].name}</h2>
      <div class="legs">${legs}</div>
      <div class="pgrid">
        <div><span class="lbl">Target</span><b style="color:var(--mult)">${fmt(tg)}</b></div>
        <div><span class="lbl">Reward</span><b style="color:var(--money)">$${BLINDS[b].reward}</b></div>
        <div><span class="lbl">Hands</span><b style="color:var(--chips)">${hands}</b></div>
        <div><span class="lbl">Discards</span><b style="color:var(--mult)">${discs}</b></div>
      </div>
      ${bid ? `<div class="crisis"><b>Crisis:</b> ${BOSS[bid].desc}</div>` : ''}
    </div>
    <div class="ps">
      <div class="seat"><span class="lbl">Leg</span><b>${b + 1} / 3</b></div>
      <div class="barcode"></div>
      <button class="btn gold" id="bStart" style="width:100%">Board →</button>
      ${b < 2 ? `<button class="chipbtn" id="bSkip">Skip for ${TAGS[run.skipTag = run.skipTag ?? Math.floor(rnd() * TAGS.length)].icon} ${TAGS[run.skipTag].name}</button><div class="skipnote">${TAGS[run.skipTag].text}. Skipping also skips the shop.</div>` : ''}
    </div></div></div>`;
  $('#bStart').onclick = () => { run.skipTag = null; startRound(); };
  if (b < 2) {
    $('#bSkip').onclick = () => {
      const tg = TAGS[run.skipTag]; run.skipTag = null; run.skips++;
      applyTag(tg.id); toast(`${tg.icon} ${tg.name}: ${tg.text}`);
      run.blind++; round = null; renderStats(); renderTreaties(); renderPosts();
      showBlindIntro();
    };
  }
  showOv('#ovBlind');
  save();
}

function showTitle() {
  mode = 'title'; run = null; round = null; scoring = null; busy = false;
  G.classList.add('m-title');
  $('#hand').innerHTML = ''; $('#treaties').innerHTML = ''; FXT.innerHTML = '';
  hideAllOv();
  const saved = store.get('save', null);
  const pass = store.get('passport', []);
  const best = store.get('best', {});
  titleDeck = store.get('lastDeck', 'europe');
  if (!DECKS[titleDeck]) titleDeck = 'europe';
  const today = localDate();
  const dailyDeck = ['europe', 'africa', 'asia', 'americas'][Math.round(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8)) / 864e5) % 4];
  const dailyDone = store.get('daily', {})['DAILY-' + today];
  $('#tpanel').innerHTML = `
    <div class="logo">${logoSVG()}<div>Geo<span>ker</span><div class="pron">/ˈdʒiː.oʊ.kɚ/ · <i>noun</i> · a hand of countries that share a border</div></div></div>
    <div class="tag">A geography roguelike. Every card is a real country. Chain shared borders, sign treaties, survive the crises.</div>
    <div class="lbl" style="margin-bottom:8px">Choose your starting deck</div>
    <div class="decks">${Object.entries(DECKS).map(([k, d]) => { const lk = !deckUnlocked(k); return `<button class="deck ${k === titleDeck ? 'on' : ''} ${lk ? 'locked' : ''}" data-k="${k}" style="--dc:${d.col}" ${lk ? 'disabled' : ''}><b><i></i>${d.name}${lk ? ' 🔒' : ''}</b><span>${lk ? d.unlock + ' to unlock.' : d.desc}</span><em>${d.diff} · ${deckIds(k).length} cards${best[k] ? ' · best ' + (best[k] >= 9 ? '🏆' : 'ante ' + best[k]) : ''}</em></button>`; }).join('')}</div>
    <div class="tstats"><span><b>${store.get('runs', 0) || 0}</b> runs</span><span><b>${store.get('wins', 0) || 0}</b> wins</span><span><b>${Math.max(0, ...Object.values(best))}</b> best ante</span><span><b>${store.get('ach', []).length}/${ACH.length}</b> achievements</span></div>
    <div class="tbtns">
      ${saved ? `<button class="btn gold" id="tCont">Continue run · ante ${saved.run.ante}</button>` : ''}
      <button class="btn ${saved ? 'white' : 'gold'}" id="tNew">New run</button>
      <button class="btn white" id="tDaily">Daily Expedition${dailyDone ? ' ✓' : ''}</button>
      <button class="btn white" id="tMP">Multiplayer</button>
      ${store.get('last', null) ? '<button class="btn white" id="tChal" title="Get a code for your last run">⚔️ Challenge a friend</button>' : ''}
    </div>
    <div class="tlinks">
      <button class="chipbtn" id="tHow">How to play</button>
      <button class="chipbtn" id="tPass">Passport · ${pass.length}/${ATLAS.length}</button>
      <button class="chipbtn" id="tAch">Achievements</button>
      <button class="chipbtn" id="tCode">Enter code</button>
      <button class="chipbtn" id="tSet">Settings</button>
    </div>
    <div class="tnote">Today’s expedition: <b>${DECKS[dailyDeck].name}</b>, same seed for everyone${dailyDone ? ` · you reached ${dailyDone.ante >= 9 ? 'the end 🏆' : 'ante ' + dailyDone.ante}` : ''}.</div>`;
  document.querySelectorAll('#tpanel .deck').forEach(d => {
    d.onclick = () => { titleDeck = d.dataset.k; store.set('lastDeck', titleDeck); document.querySelectorAll('#tpanel .deck').forEach(x => x.classList.toggle('on', x === d)); paintMap(); };
  });
  $('#tNew').onclick = () => confirmAbandon(saved, () => { store.del('save'); newRun(titleDeck); if (!store.get('seenHow', false)) showHow(); });
  if (saved) $('#tCont').onclick = () => {
    run = saved.run; round = saved.round; if (run.mp && !(ROOM.on && ROOM.started)) run.mp = false; enterRun();
    if (round) { renderAll(); frame(true); }
    else if (saved.inShop && run.shop) renderShop();
    else showBlindIntro();
  };
  $('#tDaily').onclick = () => confirmAbandon(saved, () => { store.del('save'); newRun(dailyDeck, 'DAILY-' + today, true); });
  $('#tHow').onclick = () => showHow();
  $('#tMP').onclick = () => showMP();
  if ($('#tChal')) $('#tChal').onclick = () => copyChallenge(store.get('last'));
  $('#tPass').onclick = () => showPassport();
  $('#tAch').onclick = () => showAch();
  $('#tCode').onclick = enterCode;
  if (!deckUnlocked(titleDeck)) titleDeck = 'europe';
  $('#tSet').onclick = () => showSettings();
  showOv('#ovTitle');
  requestAnimationFrame(() => frame(false));
}
function confirmAbandon(saved, go) {
  if (!saved) return go();
  showGen(`<h2>Start a new run?</h2><div class="sub">Your saved ${DECKS[saved.run.deck].name} run at ante ${saved.run.ante} will be lost.</div>
    <div class="btns"><button class="btn disc" id="cYes" style="min-width:0">Start new run</button><button class="btn white" id="cNo">Keep my run</button></div>`);
  $('#gen').parentNode.style.placeItems = 'center';
  $('#cYes').onclick = () => { $('#ovGen').classList.remove('on'); prevOv = null; go(); };
  $('#cNo').onclick = closeGen;
}
function handTable() {
  return `<table class="ht">${HANDS.map(h => { const b = handBase(h.k); return `<tr><td>${h.name}${b.lvl > 1 ? ` <span style="color:var(--good);font-size:12px">lvl ${b.lvl}</span>` : ''}</td><td style="color:var(--ink2)">${h.desc}</td><td class="cv">${b.chips}</td><td class="x">×</td><td class="mv">${b.mult}</td>${run ? `<td style="color:var(--muted);white-space:nowrap">played ${run.played[h.k] || 0}</td>` : ''}</tr>`; }).join('')}</table>`;
}
function showHow() {
  store.set('seenHow', true);
  showGen(`<h2>How to play</h2><div class="sub">Easy to start, deep enough for a hundred runs.</div>
    <div class="how">
      <div><b><em>1</em>Pick countries</b>You hold 8 real countries. Select up to 5, then press <b style="display:inline;font-size:inherit">Play hand</b>. They light up on the map.</div>
      <div><b><em>2</em>Borders are combos</b>Countries that <b style="display:inline;font-size:inherit">share a land border</b> make hands. The more you link, the bigger the score.</div>
      <div><b><em>3</em>Chips × Mult</b>Each scored country adds Chips (more people, more chips). Your hand sets the Mult. Score = Chips × Mult.</div>
      <div><b><em>4</em>Beat the target</b>4 hands and 3 discards per round. Three rounds per ante, and the third is a <b style="display:inline;font-size:inherit">crisis</b> that bends the rules.</div>
      <div><b><em>5</em>Sign treaties</b>Spend money at the Embassy on treaties that change scoring. Stacking them is how you survive ante 8.</div>
      <div><b><em>6</em>Fill your passport</b>Every country you play gets stamped. Overseas territories are rare finds.</div>
    </div>
    <h3>At the Embassy</h3>
    <div class="how">
      <div><b>Visas &amp; packs</b>Visas add a country to your deck. Booster packs let you pick one of several countries, treaties or postcards.</div>
      <div><b>Postcards</b>Single-use helpers you click during a round: find your best hand, swap your hand, bridge two countries and more.</div>
      <div><b>Vouchers &amp; skips</b>Vouchers are permanent upgrades for the run. You can skip a small or big blind for a tag reward, but you miss that shop.</div>
    </div>
    <h3>Hands, best to worst</h3>${handTable()}
    <div class="btns" style="margin-top:16px"><button class="btn gold" id="hOk">Got it</button></div>`);
  $('#hOk').onclick = closeGen;
}
function showRunInfo() {
  if (!run) return;
  showGen(`<h2>Hands</h2><div class="sub">Surveys from the Embassy level these up. Overseas cards count as two continents; Antarctica counts as all of them.</div>${handTable()}
    <div class="btns" style="margin-top:16px"><button class="btn gold" id="riOk">Close</button></div>`);
  $('#riOk').onclick = closeGen;
}
function showDeck(onPick) {
  if (!run) return;
  const inDraw = new Set(round ? round.draw : []);
  const groups = {};
  run.deckIds.forEach(id => { const k = CARDS[id].cont[0]; (groups[k] = groups[k] || []).push(id); });
  showGen(`<h2>${onPick ? 'Cede a country' : 'Your deck'}</h2><div class="sub">${onPick ? 'Click the country to remove. This can’t be undone.' : `${run.deckIds.length} countries${round ? ` · ${round.draw.length} still in the draw pile (faded ones are already drawn)` : ''}`}</div>
    <div id="deckGrid"></div><div class="btns" style="margin-top:16px"><button class="btn white" id="dClose">${onPick ? 'Cancel' : 'Close'}</button></div>`);
  const g = $('#deckGrid');
  Object.keys(groups).sort().forEach(k => {
    g.appendChild(el('h3', '', `${k} · ${groups[k].length}`));
    const row = el('div', 'cardgrid');
    groups[k].sort((a, b) => CARDS[a].name.localeCompare(CARDS[b].name)).forEach(id => {
      const c = cardEl(id, { small: true, noFog: true, noDebuff: true });
      if (round && !onPick && !inDraw.has(id)) c.style.opacity = .35;
      if (onPick) c.onclick = () => { closeGen(); onPick(id); }; else c.style.cursor = 'default';
      row.appendChild(c);
    });
    g.appendChild(row);
  });
  $('#dClose').onclick = closeGen;
}
function showPassport() {
  const pass = new Set(store.get('passport', []));
  const groups = {};
  ATLAS.forEach(c => { const k = c.id === 'ATA' ? 'Antarctica' : c.terr ? 'Overseas territories' : c.cont[0]; (groups[k] = groups[k] || []).push(c); });
  const order = [...CONT_KEYS, 'Overseas territories', 'Antarctica'];
  showGen(`<h2>Passport</h2><div class="sub">${pass.size} of ${ATLAS.length} stamped. Play a country in any run to stamp it.</div>
    ${order.filter(k => groups[k]).map(k => `<h3>${k} · ${groups[k].filter(c => pass.has(c.id)).length}/${groups[k].length}</h3>
    <div class="stamps">${groups[k].sort((a, b) => a.name.localeCompare(b.name)).map(c => `<div class="stamp ${pass.has(c.id) ? 'got' : ''}" style="--cc:${ccOf(c)}"><svg viewBox="0 0 100 100"><path d="${c.path}"/></svg>${pass.has(c.id) ? esc(c.name) : '???'}</div>`).join('')}</div>`).join('')}
    <div class="btns" style="margin-top:16px"><button class="btn gold" id="pOk">Close</button></div>`);
  $('#pOk').onclick = closeGen;
}
function showAch() {
  const got = new Set(store.get('ach', []));
  showGen(`<h2>Achievements</h2><div class="sub">${got.size} of ${ACH.length} earned.</div>
    <div class="achgrid">${ACH.map(a => `<div class="ach ${got.has(a.id) ? 'got' : ''}"><span class="seal">${got.has(a.id) ? a.icon : '🔒'}</span><div><b>${a.name}</b><div>${a.desc}</div></div></div>`).join('')}</div>
    <div class="btns" style="margin-top:16px"><button class="btn gold" id="aOk">Close</button></div>`);
  $('#aOk').onclick = closeGen;
}
function showSettings() {
  const row = (k, label, sub) => `<div class="setrow"><div><b>${label}</b><div>${sub}</div></div><button class="tog ${settings[k] ? 'on' : ''}" data-k="${k}" aria-label="${label}"></button></div>`;
  showGen(`<h2>Settings</h2><div class="sub">Saved on this device.</div>
    ${row('sound', 'Sound', 'Little blips and chimes')}
    ${row('hints', 'Map & border hints', 'Show your hand on the map, the hand type and border links while you pick. Turn off to rely on your geography alone.')}
    <div class="setrow"><div><b>Scoring speed</b><div>How fast hands are counted</div></div><div class="seg">${[1, 2, 4].map(s => `<button class="${settings.speed === s ? 'on' : ''}" data-sp="${s}">${s}×</button>`).join('')}</div></div>
    ${run ? `<div class="setrow"><div><b>Abandon run</b><div>Ends this run and returns to the main menu</div></div><button class="btn disc" id="sAb" style="min-width:0;padding:9px 16px;font-size:14px">Abandon</button></div>` : ''}
    <div class="credits">Country data: world-countries by Mohammed Le Doze (ODbL). Map: Natural Earth (public domain). Flags: flag-icons (MIT). Populations are rounded estimates.</div>
    <div class="btns" style="margin-top:16px">${run ? '<button class="btn white" id="sHome">Main menu</button><button class="btn white" id="sHow">How to play</button><button class="btn white" id="sPass">Passport</button><button class="btn white" id="sAch">Achievements</button>' : ''}<button class="btn gold" id="sOk">Close</button></div>`);
  const root = $('#gen');
  root.querySelectorAll('.tog').forEach(t => t.onclick = () => { settings[t.dataset.k] = !settings[t.dataset.k]; store.set('settings', settings); t.classList.toggle('on'); if (round) { updateSel(); frame(true); } });
  root.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { settings.speed = +b.dataset.sp; store.set('settings', settings); root.querySelectorAll('[data-sp]').forEach(x => x.classList.toggle('on', x === b)); });
  if (run) {
    $('#sAb').onclick = () => { recordEnd(false); store.del('save'); showTitle(); };
    $('#sHome').onclick = () => { closeGen(); askHome(); };
    $('#sHow').onclick = showHow;
    $('#sPass').onclick = showPassport;
    $('#sAch').onclick = showAch;
  }
  $('#sOk').onclick = closeGen;
}

// ===================== multiplayer rooms (peer-to-peer, host is the hub) =====================
const ROOM = { on: false, host: false, code: '', id: '', name: '', players: [], started: false, status: 'lobby', deck: 'europe', t: null, shown: false, last: '', closed: false };
// ---------- player-name filter ----------
const NAME_SUB = ['fuck', 'fuk', 'fck', 'shit', 'bitch', 'cunt', 'nigg', 'niga', 'fag', 'whore', 'slut', 'dick', 'penis', 'vagina', 'pussy', 'porn', 'nazi', 'hitler', 'kkk', 'retard', 'pedo', 'boob', 'asshole', 'bastard', 'wank', 'twat', 'jizz', 'dildo', 'horny', 'molest', 'rapist', 'chink', 'spic', 'kike', 'tranny', 'blowjob', 'handjob', 'cock', 'sexy', 'nude', 'naked', 'killyourself', 'suicide'];
const NAME_TOK = ['ass', 'arse', 'cum', 'sex', 'tit', 'tits', 'anal', 'rape', 'hoe', 'kys', 'fu', 'stfu', 'wtf', 'milf', 'thot', 'damn', 'hell', 'piss', 'crap', 'butt', 'poop'];
const NAME_OK = ['hancock', 'peacock', 'cockburn', 'babcock', 'dickens', 'dickson', 'dickinson', 'scunthorpe'];
const nameRx = w => w.split('').map((ch, i, a) => (a[i - 1] === ch ? '' : ch + '+' + (a[i + 1] === ch ? ch + '+' : ''))).join('');
const NAME_SUB_RX = new RegExp(NAME_SUB.map(nameRx).join('|')), NAME_TOK_RX = new RegExp('^(' + NAME_TOK.map(nameRx).join('|') + ')$');
function badName(raw) {
  const s = String(raw || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[0@]/g, m => (m === '0' ? 'o' : 'a')).replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/[5$]/g, 's').replace(/7/g, 't').replace(/8/g, 'b').replace(/ph/g, 'f');
  let letters = s.replace(/[^a-z]/g, '');
  for (const ok of NAME_OK) letters = letters.split(ok).join('_');
  if (NAME_SUB_RX.test(letters)) return true;
  return s.split(/[^a-z]+/).filter(Boolean).some(t => NAME_TOK_RX.test(t)) || NAME_TOK_RX.test(letters);
}
const cleanName = raw => { const v = String(raw == null ? '' : raw).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14); return !v || badName(v) ? 'Player' : v; };
const mpCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join('');
function loadPeer() {
  return new Promise((res, rej) => {
    if (window.Peer || window.__MPMOCK) return res();
    const s = document.createElement('script'); s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
    s.onload = () => res(); s.onerror = () => rej(new Error('load')); document.head.appendChild(s);
  });
}
function mpHost(code, h) {
  if (window.__MPMOCK) {
    const ch = new BroadcastChannel('geoker-' + code);
    ch.onmessage = e => { const m = e.data; if (m.to !== 'host') return; if (m.data.t === 'bye') h.leave(m.from); else h.msg(m.from, m.data); };
    setTimeout(h.ready, 0);
    return { send: (to, d) => ch.postMessage({ to, from: 'host', data: d }), all: d => ch.postMessage({ to: 'all', from: 'host', data: d }), close: () => ch.close() };
  }
  const peer = new Peer('geoker-room-' + code), conns = {};
  peer.on('open', h.ready);
  peer.on('error', e => h.error(e.type === 'unavailable-id' ? 'taken' : e.type));
  peer.on('connection', c => { c.on('open', () => { conns[c.peer] = c; }); c.on('data', d => h.msg(c.peer, d)); c.on('close', () => { delete conns[c.peer]; h.leave(c.peer); }); });
  return { send: (to, d) => conns[to] && conns[to].open && conns[to].send(d), all: d => Object.values(conns).forEach(c => c.open && c.send(d)), close: () => peer.destroy() };
}
function mpClient(code, h) {
  if (window.__MPMOCK) {
    const id = 'c' + Math.random().toString(36).slice(2, 8), ch = new BroadcastChannel('geoker-' + code);
    ch.onmessage = e => { const m = e.data; if (m.from === 'host' && (m.to === id || m.to === 'all')) h.msg(m.data); };
    setTimeout(() => h.ready(id), 0);
    return { send: d => ch.postMessage({ to: 'host', from: id, data: d }), close: () => { ch.postMessage({ to: 'host', from: id, data: { t: 'bye' } }); ch.close(); } };
  }
  const peer = new Peer(); let conn = null;
  peer.on('open', id => { conn = peer.connect('geoker-room-' + code, { reliable: true }); conn.on('open', () => h.ready(id)); conn.on('data', h.msg); conn.on('close', h.closed); });
  peer.on('error', e => h.error(e.type));
  return { send: d => conn && conn.open && conn.send(d), close: () => peer.destroy() };
}
function mpClose() { if (ROOM.t) { try { ROOM.t.close(); } catch (e) {} } Object.assign(ROOM, { on: false, t: null, started: false, players: [], shown: false, last: '', closed: false }); mpRender(); }
function mpFail(type) {
  const was = ROOM.started;
  if (was) { toast('Lost connection to the room'); ROOM.closed = true; mpRender(); return; }
  mpClose();
  showMP(type === 'peer-unavailable' ? 'No room found with that code. Check it with the host.' : type === 'load' || type === 'network' || type === 'server-error' || type === 'socket-error' || type === 'socket-closed' ? 'Couldn’t reach the multiplayer service. Check your connection and try again.' : 'Multiplayer couldn’t start here (' + type + '). It works on the live site.');
}
function mpSync() { if (ROOM.host && ROOM.t) ROOM.t.all({ t: 'room', players: ROOM.players, started: ROOM.started, deck: ROOM.deck }); mpRender(); }
function mpCreate(name, deck) {
  mpClose();
  Object.assign(ROOM, { on: true, host: true, code: mpCode(), id: 'host', name, deck, players: [{ id: 'host', name: cleanName(name), status: 'lobby', ante: 1, blind: 0, best: 0 }], status: 'lobby' });
  ROOM.t = mpHost(ROOM.code, {
    ready: () => showLobby(),
    error: t => (t === 'taken' ? mpCreate(name, deck) : mpFail(t)),
    msg: (from, d) => {
      if (d.t === 'join') {
        if (ROOM.started) return ROOM.t.send(from, { t: 'no', why: 'That game has already started.' });
        if (ROOM.players.length >= 5) return ROOM.t.send(from, { t: 'no', why: 'That room is full (5 players).' });
        if (!ROOM.players.find(p => p.id === from)) ROOM.players.push({ id: from, name: cleanName(d.name), status: 'lobby', ante: 1, blind: 0, best: 0 });
        mpSync();
      } else if (d.t === 'upd' && d.p) {
        const p = ROOM.players.find(p => p.id === from); if (!p) return;
        Object.assign(p, { ante: +d.p.ante || 1, blind: Math.min(2, +d.p.blind || 0), best: +d.p.best || 0, status: ['playing', 'out', 'won'].includes(d.p.status) ? d.p.status : p.status });
        mpSync();
      }
    },
    leave: id => { const p = ROOM.players.find(p => p.id === id); if (!p) return; if (ROOM.started) { if (p.status === 'playing') p.status = 'left'; } else ROOM.players = ROOM.players.filter(x => x !== p); mpSync(); },
  });
}
function mpJoin(name, code) {
  mpClose();
  Object.assign(ROOM, { on: true, host: false, code, name, status: 'lobby' });
  let got = false;
  ROOM.t = mpClient(code, {
    ready: id => { ROOM.id = id; ROOM.t.send({ t: 'join', name }); setTimeout(() => { if (!got && ROOM.on && ROOM.code === code && !ROOM.started) mpFail('peer-unavailable'); }, 8000); },
    msg: d => {
      if (d.t === 'room') { got = true; ROOM.players = (Array.isArray(d.players) ? d.players : []).slice(0, 5).map(p => Object.assign({}, p, { name: cleanName(p.name) })); ROOM.deck = d.deck; if (!ROOM.started && !d.started && d.players.some(p => p.id === ROOM.id)) showLobby(); mpRender(); }
      else if (d.t === 'start') { got = true; mpBegin(d.seed, d.deck); }
      else if (d.t === 'no') { got = true; mpClose(); showMP(d.why); }
    },
    closed: () => { if (!ROOM.on) return; if (!ROOM.started) { mpClose(); return showMP('The host closed the room.'); } toast('The host left. The room is closed.'); ROOM.closed = true; mpRender(); },
    error: t => mpFail(t),
  });
}
function mpBegin(seed, deck) {
  ROOM.started = true; ROOM.status = 'playing'; ROOM.shown = false; ROOM.last = '';
  ROOM.players.forEach(p => { if (p.status === 'lobby') p.status = 'playing'; });
  store.del('save'); hideAllOv();
  newRun(deck, seed); run.mp = true; save();
  mpRender();
}
function mpStart() {
  if (!ROOM.host || ROOM.players.length < 2) return;
  ROOM.players.forEach(p => (p.status = 'playing'));
  const seed = 'MP' + Math.random().toString(36).slice(2, 8).toUpperCase();
  ROOM.t.all({ t: 'start', seed, deck: ROOM.deck });
  mpBegin(seed, ROOM.deck); mpSync();
}
// called whenever the board updates: tell the room where I am
function mpTick() {
  if (!run || !run.mp || !ROOM.on || !ROOM.started) return;
  const p = { ante: run.ante, blind: round ? round.blind : run.blind, best: run.best.score, status: ROOM.status };
  const s = JSON.stringify(p); if (s === ROOM.last) return; ROOM.last = s;
  if (ROOM.host) { Object.assign(ROOM.players.find(x => x.id === 'host'), p); mpSync(); } else if (ROOM.t) ROOM.t.send({ t: 'upd', p });
}
function mpFinish(status) { if (!ROOM.on || !ROOM.started) return; ROOM.status = status; mpTick(); }
const mpRank = () => ROOM.players.slice().sort((a, b) => (b.status === 'won') - (a.status === 'won') || (b.ante * 3 + b.blind) - (a.ante * 3 + a.blind) || b.best - a.best);
const mpWhere = p => p.status === 'won' ? 'Beat all 8 antes' : p.status === 'out' ? `Out at ante ${p.ante}` : p.status === 'left' ? `Left at ante ${p.ante}` : `Ante ${p.ante} · ${BLINDS[p.blind].lab}`;
function mpRender() {
  const box = $('#mp'); if (!box) return;
  G.classList.toggle('mp', ROOM.on && ROOM.started);
  if (ROOM.on && !ROOM.started && ROOM.host && $('#lobby')) showLobby();
  if (!ROOM.on || !ROOM.started) { box.hidden = true; return; }
  box.hidden = false;
  box.innerHTML = `<div class="mph"><span>Room ${esc(ROOM.code)}</span><span>${ROOM.closed ? 'closed' : ROOM.players.filter(p => p.status === 'playing').length + ' playing'}</span></div>` +
    mpRank().map((p, i) => `<div class="mpr ${p.id === ROOM.id ? 'me' : ''} s-${p.status}"><b>${i + 1}</b><span class="nm">${esc(p.name)}${p.id === ROOM.id ? ' (you)' : ''}</span><span class="wh">${mpWhere(p)}</span><span class="bs">${fmt(p.best)}</span></div>`).join('');
  if (ROOM.players.length && ROOM.players.every(p => ['out', 'won', 'left'].includes(p.status)) && !ROOM.shown) { ROOM.shown = true; setTimeout(showMPResults, 900); }
}
function showMP(err) {
  const name = store.get('mpName', '');
  const decks = Object.keys(DECKS).filter(deckUnlocked);
  let deck = decks.includes(titleDeck) ? titleDeck : 'europe';
  showGen(`<h2>Multiplayer</h2><div class="sub">2 to 5 players. Everyone starts with the same deck and the same cards. Whoever gets furthest wins.</div>
    ${err ? `<div class="ecErr" style="margin-bottom:10px">${esc(err)}</div>` : ''}
    <label class="lbl">Your name</label><input class="linkbox plain" id="mpName" maxlength="14" placeholder="Name" value="${esc(badName(name) ? '' : name)}" autocomplete="off">
    <div class="mpcols">
      <div class="mpcol"><h3>Host a room</h3><div class="seg" id="mpDecks">${decks.map(k => `<button data-k="${k}" class="${k === deck ? 'on' : ''}">${DECKS[k].name}</button>`).join('')}</div>
        <button class="btn gold" id="mpCreate" style="margin-top:12px">Create room</button></div>
      <div class="mpcol"><h3>Join a room</h3><input class="linkbox" id="mpCodeIn" maxlength="5" placeholder="CODE" autocomplete="off" autocapitalize="characters" spellcheck="false">
        <button class="btn white" id="mpJoin" style="margin-top:12px">Join</button></div>
    </div>
    <div class="credits">Starting a multiplayer game replaces any saved solo run. Players connect directly to the host, so the host needs to keep the game open.</div>
    <div class="btns" style="margin-top:14px"><button class="btn ghost" id="mpX">Close</button></div>`);
  const nm = () => { const v = $('#mpName').value.trim().slice(0, 14) || 'Player'; store.set('mpName', v); return v; };
  $('#gen').querySelectorAll('input').forEach(i => (i.onkeydown = e => e.stopPropagation()));
  $('#mpDecks').querySelectorAll('button').forEach(b => (b.onclick = () => { deck = b.dataset.k; $('#mpDecks').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); }));
  const go = fn => { if (badName($('#mpName').value)) return showMP('That name isn’t allowed. Please pick a different one.'); const n = nm(); showGen('<h2>Connecting…</h2><div class="sub">Setting up the room.</div>', false); loadPeer().then(() => fn(n), () => mpFail('load')); };
  $('#mpCreate').onclick = () => go(n => mpCreate(n, deck));
  $('#mpJoin').onclick = () => { const c = $('#mpCodeIn').value.trim().toUpperCase(); if (!/^[A-Z]{5}$/.test(c)) return showMP('Room codes are 5 letters.'); go(n => mpJoin(n, c)); };
  $('#mpX').onclick = closeGen;
}
function showLobby() {
  const n = ROOM.players.length;
  showGen(`<div id="lobby"><h2>Room code</h2><div class="codebox">${esc(ROOM.code)}</div>
    <div class="sub" style="margin-top:10px">Share this code. ${DECKS[ROOM.deck].name} deck · ${n} of 5 players.</div>
    ${ROOM.players.map(p => `<div class="mpr lob ${p.id === ROOM.id ? 'me' : ''}"><b>${p.id === 'host' ? '★' : '•'}</b><span class="nm">${esc(p.name)}${p.id === ROOM.id ? ' (you)' : ''}</span><span class="wh">${p.id === 'host' ? 'Host' : 'Joined'}</span></div>`).join('')}
    <div class="btns" style="margin-top:16px">${ROOM.host ? `<button class="btn gold" id="lbGo" ${n < 2 ? 'disabled' : ''}>${n < 2 ? 'Waiting for players…' : 'Start game'}</button>` : '<span class="sub" style="margin:0">Waiting for the host to start…</span>'}<button class="btn ghost" id="lbX">Leave room</button></div></div>`, false);
  if (ROOM.host) $('#lbGo').onclick = mpStart;
  $('#lbX').onclick = () => { mpClose(); closeGen(); };
}
function showMPResults() {
  const r = mpRank(), me = r.findIndex(p => p.id === ROOM.id);
  if (me === 0) confetti();
  showGen(`<h2>${me === 0 ? '🏆 You won the room!' : `${esc(r[0].name)} wins the room`}</h2><div class="sub">Room ${esc(ROOM.code)} · final standings</div>
    ${r.map((p, i) => `<div class="mpr lob ${p.id === ROOM.id ? 'me' : ''}"><b>${['🥇', '🥈', '🥉'][i] || i + 1}</b><span class="nm">${esc(p.name)}${p.id === ROOM.id ? ' (you)' : ''}</span><span class="wh">${mpWhere(p)}</span><span class="bs">best ${fmt(p.best)}</span></div>`).join('')}
    <div class="btns" style="margin-top:16px"><button class="btn gold" id="mrMenu">Main menu</button><button class="btn white" id="mrX">Close</button></div>`, false);
  $('#mrMenu').onclick = () => { mpClose(); store.del('save'); showTitle(); };
  $('#mrX').onclick = closeGen;
}
window.addEventListener('pagehide', () => { if (ROOM.t) { try { ROOM.t.close(); } catch (e) {} } });

// ===================== wiring =====================
function askHome() {
  if (mode !== 'run' || busy) return;
  showGen(`<h2>Leave to the main menu?</h2><div class="sub">Your run is saved. You can pick it up again with <b>Continue run</b>.</div>
    <div class="btns"><button class="btn gold" id="hmYes">Go to main menu</button><button class="btn white" id="hmNo">Keep playing</button></div>`);
  $('#hmYes').onclick = () => { if (run) save(round ? {} : { inShop: !!$('#bNext') }); showTitle(); };
  $('#hmNo').onclick = closeGen;
}
$('#brand').onclick = askHome;
$('#brand').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); askHome(); } };
$('#bPlay').onclick = playHand;
$('#bDisc').onclick = discard;
$('#bSort').onclick = () => { sortMode = { region: 'pop', pop: 'az', az: 'region' }[sortMode]; $('#bSort').textContent = 'Sort: ' + { region: 'Region', pop: 'Population', az: 'A–Z' }[sortMode]; renderHand(); };
$('#tHands').onclick = showRunInfo;
$('#tDeck').onclick = () => showDeck();
$('#tMenu').onclick = showSettings;
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#ovGen').classList.contains('on')) { if ($('#gen').dataset.closable) closeGen(); return; }
  if (!round || busy || mode !== 'run' || document.querySelector('#game .ov.on')) return;
  if (e.key === 'Enter') { e.preventDefault(); playHand(); }
  else if (e.key === 'd' || e.key === 'D' || e.key === 'Backspace') { e.preventDefault(); discard(); }
  else if (e.key === 'Escape') { round.sel = []; updateSel(); }
  else if (e.key === 's' || e.key === 'S') $('#bSort').click();
  else if (/^[0-9]$/.test(e.key)) { const ids = sortedHand(); const id = ids[e.key === '0' ? 9 : +e.key - 1]; if (id) toggleSel(id); }
});
window.addEventListener('pagehide', () => { if (run && !round && $('#ovShop').classList.contains('on') && $('#bNext')) save({ inShop: true }); });
$('#brand').innerHTML = logoSVG() + 'Geoker';
{ const l = document.querySelector('link[rel=icon]'); if (l) l.href = 'data:image/svg+xml,' + encodeURIComponent(logoSVG().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); }
fit();
showTitle();

