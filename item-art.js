// Original 36 × 32 illustrations. Paths are shared where items have the same shape.
const artwork = {
  whip: ['M5 26 10 20 13 22 8 29Z','M10 21 Q6 11 15 6 Q24 1 30 8 Q35 18 25 21 Q18 23 16 17 L19 15 Q23 21 28 15 Q32 10 26 7 Q19 4 14 11 Q11 15 13 20Z'],
  blade: ['M5 27 12 20 16 23 8 30Z','M10 17 14 16 16 18 29 3 33 3 32 8 19 21 21 24 17 26Z','M18 19 28 7 30 6 21 18Z'],
  fang: ['M4 27 12 19 17 23 8 30Z','M11 16 16 17 Q21 5 33 3 Q29 9 29 15 Q22 20 19 23 L15 25Z','M17 20 Q23 10 29 7 Q25 13 22 17Z'],
  defender: ['M5 25 13 19 17 22 9 29Z','M8 15 16 13 29 4 31 7 24 19 23 24 17 26 14 22 8 21Z','M14 17 26 9 20 19 18 21Z'],
  axe: ['M4 28 24 8 27 10 8 30Z','M16 6 28 3 33 9 29 15 25 14 26 10 17 13 12 9Z','M18 7 27 5 30 8 23 8Z'],
  mace: ['M5 27 22 10 25 13 9 30Z','M16 9 21 4 24 6 28 3 33 8 30 12 31 15 27 18 23 16Z','M23 8 28 6 30 8 26 12Z'],
  spear: ['M5 27 23 10 26 12 9 30Z','M20 11 22 5 32 3 31 11 25 16Z','M24 9 30 5 27 11Z'],
  staff: ['M5 27 24 7 27 10 9 30Z','M20 6 25 2 31 3 34 8 31 14 25 15 21 11Z','M25 7 28 4 31 8 28 12Z'],
  trident: ['M5 27 23 10 26 12 9 30Z','M19 8 21 5 24 8 26 6 25 3 28 1 31 5 29 9 31 11 33 8 35 10 31 15 26 15Z','M24 11 27 7 30 11 28 13Z'],
  bow: ['M6 23 27 5 29 7 8 25Z','M5 23 Q16 28 24 19 Q31 11 27 4 L31 5 Q36 15 27 23 Q17 32 6 27Z','M14 26 Q25 23 29 13 Q32 21 22 26Z'],
  crossbow: ['M6 26 23 9 28 12 10 30Z','M6 14 18 9 30 5 33 8 29 10 29 20 32 23 29 25 24 21 24 13 9 18Z','M14 13 26 9 24 12 16 15Z'],
  blowpipe: ['M4 24 27 7 31 9 8 28Z','M9 21 24 9 28 11 31 7 34 10 28 16 26 15 12 26Z','M13 22 24 13 25 14 15 23Z'],
  helm: ['M7 15 Q7 4 17 3 Q28 3 30 14 L30 26 24 28 20 23 15 23 12 28 6 24Z','M9 14 13 8 22 7 27 13 24 16 20 16 20 21 16 21 16 16 10 17Z','M12 11 18 7 22 8 17 12Z'],
  hood: ['M5 25 9 13 13 5 19 2 26 8 31 23 26 29 10 29Z','M10 24 13 12 18 6 24 12 28 24 23 27 15 27Z','M13 20 Q15 11 21 12 L25 22 20 24 15 23Z'],
  shield: ['M6 7 18 3 30 7 29 17 Q26 24 18 29 Q10 24 7 17Z','M9 9 18 6 27 9 26 17 18 25 10 17Z','M18 10 22 15 18 20 14 15Z'],
  body: ['M10 4 15 4 18 8 21 4 26 4 33 10 29 17 26 15 26 28 10 28 10 15 7 17 3 10Z','M8 8 14 6 18 11 22 6 28 8 26 13 24 14 24 25 12 25 12 14 9 13Z','M13 15 23 15 22 20 14 20Z'],
  legs: ['M8 5 28 5 29 15 26 29 19 28 18 15 17 28 9 29 7 15Z','M10 8 26 8 26 14 24 25 21 25 19 12 17 12 14 25 11 25 10 13Z','M12 9 23 9 23 11 12 11Z'],
  cape: ['M12 4 25 4 24 9 29 28 22 26 16 29 7 26 12 9Z','M15 7 22 7 21 11 25 25 20 23 15 26 10 24 15 10Z','M18 12 21 20 16 22Z'],
  gloves: ['M7 8 10 7 12 12 13 5 17 5 18 11 21 5 24 6 23 13 26 9 29 11 26 21 23 25 23 29 12 29 12 24 7 18Z','M10 14 14 16 17 9 19 15 23 12 23 19 20 24 15 24 12 20Z','M15 25 20 25 20 27 15 27Z'],
  boots: ['M6 8 15 8 14 19 19 22 18 28 4 28 3 23Z M20 5 29 5 28 17 33 21 32 26 21 27 18 22Z','M8 11 12 11 11 20 16 23 6 25Z M22 8 26 8 25 18 30 22 21 23Z','M7 12 12 12 12 14 7 14Z M21 10 26 10 26 12 21 12Z'],
  amulet: ['M9 6 Q18 1 27 6 Q30 11 21 21 L23 25 18 30 13 25 15 21 Q6 11 9 6Z','M11 8 Q18 4 25 8 Q26 12 18 20 Q10 12 11 8Z','M18 21 21 25 18 28 15 25Z'],
  ring: ['M8 19 Q8 11 14 10 L14 7 18 4 23 7 23 11 Q29 14 28 21 Q26 29 18 29 Q10 29 8 19Z','M12 19 Q12 14 18 14 Q24 14 24 19 Q24 25 18 25 Q12 25 12 19Z','M16 8 18 6 21 8 20 12 17 12Z'],
  book: ['M6 6 16 6 19 9 24 6 31 7 31 25 23 25 18 28 14 25 5 25Z','M8 9 14 9 17 12 17 24 14 22 8 22Z M20 12 25 9 28 9 28 22 24 22 20 24Z','M10 12 15 14 15 16 10 14Z M22 14 27 12 27 14 22 16Z'],
  potion: ['M14 5 22 5 22 12 27 17 28 25 24 29 12 29 8 25 9 17 14 12Z','M10 19 15 19 20 21 26 18 26 25 23 27 13 27 10 25Z','M16 8 18 8 18 13 13 18 11 18Z'],
  flask: ['M14 5 21 5 22 12 Q29 16 28 24 Q27 29 19 29 Q10 29 8 24 Q7 18 14 12Z','M10 20 Q17 23 26 19 Q28 26 21 27 Q12 28 10 24Z','M16 8 18 8 18 13 14 17 12 17Z'],
  shark: ['M3 16 Q9 11 14 11 L19 4 22 12 Q28 13 33 7 L32 17 34 24 26 19 Q23 24 14 23 L10 27 9 22Z','M6 16 Q12 13 19 14 Q24 14 28 16 Q20 22 11 21Z','M10 16 12 16 12 18 10 18Z'],
  fish: ['M5 15 Q11 7 22 11 L31 5 29 15 32 24 22 20 Q11 25 5 19Z','M8 16 Q13 10 22 14 L25 16 Q15 22 8 18Z','M11 15 13 15 13 17 11 17Z'],
  pouch: ['M10 5 26 5 23 11 Q30 15 29 24 Q27 29 18 29 Q9 29 7 24 Q6 17 13 11Z','M13 13 23 13 Q28 18 26 24 Q23 27 17 27 Q11 27 9 23 Q9 17 13 13Z','M14 10 23 10 23 13 14 13Z'],
  ammo: ['M5 26 22 9 22 5 33 3 31 13 27 13 9 30Z','M7 21 10 20 14 23 12 27 7 29 5 27Z','M25 7 30 5 28 10 25 10Z'],
  pick: ['M6 27 24 8 27 10 9 30Z','M12 6 Q23 1 29 7 Q35 12 33 21 L29 17 Q27 10 21 9 L13 10 8 12Z','M17 7 Q23 4 28 8 L25 8Z'],
  exit: ['M7 28 7 12 Q7 3 18 3 Q29 3 29 12 L29 28Z','M11 25 11 13 Q11 7 18 7 Q25 7 25 13 L25 25Z','M14 17 20 17 20 13 25 19 20 24 20 21 14 21Z'],
  food: ['M6 21 10 11 21 7 30 12 31 22 23 27 11 27Z','M9 20 12 13 21 10 27 13 28 20 22 24 12 24Z','M13 14 21 11 24 14 19 17 13 18Z']
};

const shapes = [
  [/whip|tentacle/, 'whip'], [/fang|keris/, 'fang'], [/defender/, 'defender'],
  [/halberd|spear|hasta|lance/, 'spear'], [/axe|scythe/, 'axe'], [/mace|hammer|bludgeon/, 'mace'],
  [/trident/, 'trident'], [/staff|sceptre|wand|shadow|eye of ayak/, 'staff'],
  [/crossbow/, 'crossbow'], [/blowpipe/, 'blowpipe'], [/bow|faerdhinen/, 'bow'],
  [/hood|coif|mask/, 'hood'], [/helm|faceguard|hat/, 'helm'],
  [/shield|buckler|ward/, 'shield'], [/book|tome/, 'book'],
  [/platebody|chestplate|robe top|hide body|torso|leather body/, 'body'],
  [/chaps|platelegs|legplates|tassets|skirt|robe bottom|crystal legs/, 'legs'],
  [/boots|treads/, 'boots'], [/gloves|bracelet|vambraces|gauntlets/, 'gloves'],
  [/amulet|necklace/, 'amulet'], [/ring/, 'ring'], [/cape|cloak|assembler|accumulator|attractor|quiver/, 'cape'],
  [/pickaxe/, 'pick'], [/teleport/, 'exit'], [/shark/, 'shark'], [/karambwan/, 'fish'], [/^food$/, 'food'],
  [/brew|super combat|ranging potion/, 'flask'], [/potion|restore|stamina|super attack|super strength/, 'potion'],
  [/runes|pouch/, 'pouch'], [/bolts?|arrows?|darts?|ammo/, 'ammo'],
  [/sword|scimitar|godsword|rapier|emberlight|arclight|claws|macuahuitl/, 'blade']
];

const palettes = [
  [/sara.*brew|masori|sun|gilded/, ['#b58435','#f0ca57','#fff1aa']],
  [/restore|amascut|purging|twisted|tormented|ethereal/, ['#724b9c','#ad7acf','#f0caf4']],
  [/prayer potion|crystal|breaching|rune defender|^rune /, ['#286676','#68bdca','#d8fff9']],
  [/super strength|dragon |dragonfire|blood moon|abyssal|scorching/, ['#913839','#db6861','#ffd0a2']],
  [/super attack|karambwan|avernic|noxious|zulrah|toxic|corrupt/, ['#325d3e','#75a955','#d4f6a3']],
  [/ranging potion|stamina|fire cape|emberlight|burning/, ['#92532c','#e49a53','#ffddd0']]
];
const itemColors = {
  shark:['#465568','#879bac','#dfe9ea'], neitiznot:['#7d817d','#e0ddd1','#fbfbec'],
  bronze:['#724532','#b6784b','#eabe84'], torva:['#464c61','#80899d','#cdd2ea'],
  oathplate:['#55505b','#ab9ba9','#e9d7d9'], mithril:['#3d4e90','#798bd8','#c9d6ff'],
  adamant:['#425d46','#7ba681','#d1e9bd'], iron:['#535158','#93939d','#d7d8e2'],
  steel:['#64676b','#a9b4bf','#eae9e7'], wood:['#624b3c','#a9845d','#ebc89f'],
  bone:['#7c7354','#d4cba0','#fff4d6'], 'blue moon':['#455482','#77a4dc','#daecff']
};
const bySlot = {Head:'helm',Cape:'cape',Neck:'amulet',Ammo:'ammo',Weapon:'blade',Body:'body',Offhand:'shield',Legs:'legs',Hands:'gloves',Feet:'boots',Ring:'ring',Tool:'pick'};

export function itemIllustration(name, slot) {
  if (!name) return null;
  const key = name.toLowerCase();
  const shape = shapes.find(([pattern])=>pattern.test(key))?.[1] ?? bySlot[slot];
  if (!shape) return null;
  const featured = palettes.find(([pattern])=>pattern.test(key))?.[1];
  const material = Object.entries(itemColors).find(([part])=>key.includes(part))?.[1];
  const index = [...key].reduce((sum,c)=>(sum*31+c.charCodeAt(0))>>>0,0)%360;
  return {shape, colors:featured??material??[
    'hsl('+index+' 28% 35%)','hsl('+index+' 40% 65%)','hsl('+index+' 55% 84%)'
  ]};
}

export function paintItem(canvas, illustration) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  canvas.width = 72;
  canvas.height = 64;
  ctx.scale(2,2);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#19161c';
  ctx.lineWidth = 1.65;
  artwork[illustration.shape].forEach((path,index)=>{
    const geometry = new Path2D(path);
    ctx.fillStyle = illustration.colors[index];
    ctx.fill(geometry);
    if (index===0) ctx.stroke(geometry);
  });
  if (['flask','potion'].includes(illustration.shape)) {
    ctx.fillStyle='#a28c6c';
    ctx.fillRect(13,3,10,4);
  }
  return true;
}
