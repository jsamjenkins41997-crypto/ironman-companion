const gearKeys = items => new Set(items.map(item=>item.toLowerCase().replace(/’/g,"'")));
const recipes = {
  'Confliction gauntlets':{
    items:[['Tormented bracelet'],['Mokhaiotl cloth']],
    skills:{Crafting:83,Smithing:70},
    supplies:{'Demon tears':10000},
    action:'Combine the bracelet, cloth, and 10,000 demon tears at a bank.',
    wear:'90 Hitpoints to wear'
  },
  'Amulet of rancour':{
    items:[['Amulet of torture'],['Araxyte fang','Etched araxyte fang']],
    skills:{Crafting:86},
    action:'Attach the fang to an amulet of torture at a bank.',
    wear:'90 Hitpoints to wear'
  },
  'Dragon hunter lance':{
    items:[["Hydra's claw"],['Zamorakian hasta']],
    action:'Use Hydra’s claw on the Zamorakian hasta.',
    wear:'78 Attack to wield'
  }
};

export function craftChecklist(name,state){
  const recipe=recipes[name];
  if(!recipe)return null;
  const missing=[];
  const held=gearKeys(state.owned??[]);
  for(const alternatives of recipe.items) {
    if(!alternatives.some(item=>held.has(item.toLowerCase())))missing.push(alternatives.join(' or '));
  }
  for(const [skill,level] of Object.entries(recipe.skills??{})){
    const actual=state.levels?.[skill];
    if(!(actual>=level))missing.push(level+' '+skill+(Number.isFinite(actual)?' ('+actual+' recorded)':' (level untracked)')+' · train or boost');
  }
  for(const [item,quantity] of Object.entries(recipe.supplies??{})){
    const count=state.supplies?.[item];
    if(!(count>=quantity)){
      missing.push(Number.isFinite(count)?(quantity-count).toLocaleString()+' more '+(quantity-count===1?'demon tear':item.toLowerCase()):
        quantity.toLocaleString()+' '+item.toLowerCase()+' · bank count untracked');
    }
  }
  return {missing,action:recipe.action,wear:recipe.wear};
}
