import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const games = JSON.parse(await readFile('data/catalog.json', 'utf8'));
const allowed = ['id','title','platform','year','genre','region','format','status','condition','description','color','marketValue','marketMin','marketMax','valuationDate','photos','coverPhoto'];
assert(Array.isArray(games)); const ids = new Set();
for (const game of games) {
  assert.deepEqual(Object.keys(game).sort(), [...allowed].sort(), 'Only public fields may be published');
  assert(!ids.has(game.id), 'Duplicate id'); ids.add(game.id);
  for (const field of allowed.filter(k => !['year','marketValue','marketMin','marketMax','valuationDate','photos','coverPhoto'].includes(k))) assert(typeof game[field] === 'string' && game[field].length > 0, field);
  assert(Number.isInteger(game.year) && game.year >= 1970 && game.year <= 2100);
  assert(/^#[0-9a-f]{6}$/i.test(game.color));
  for (const field of ['marketValue','marketMin','marketMax']) assert(typeof game[field] === 'number' && Number.isFinite(game[field]) && game[field] >= 0, field);
  assert(Array.isArray(game.photos),'photo gallery');
  const order=['front','back','inside','discPrinted','discBack','extras','accessory'];
  const ranks=game.photos.map(p=>order.indexOf(p.kind));
  assert(ranks.every((rank,i)=>rank>=0 && (i===0 || rank>=ranks[i-1])), 'Explicit preferred gallery order');
  assert(new Set(game.photos.map(p=>p.src)).size===game.photos.length,'Unique gallery photos');
  const fronts=game.photos.filter(p=>p.kind==='front');
  assert(game.coverPhoto===null || typeof game.coverPhoto==='string','Explicit cover or null');
  if(fronts.length)assert(game.coverPhoto===fronts[0].src && game.photos[0].src===game.coverPhoto,'Closed front must be explicit cover and first gallery photo');
  else assert(game.coverPhoto===null,'Never substitute an interior or disc for the missing front');
  for (const photo of game.photos) {
    assert(Object.keys(photo).sort().join(',') === 'kind,label,src', 'Photo fields');
    assert(typeof photo.label === 'string' && photo.label.length > 0, 'Photo label');
    const bytes = await readFile(photo.src); assert(bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP', 'Real WebP asset');
    assert(typeof photo.src === 'string' && /^images\/[a-z0-9-]+\.webp$/.test(photo.src), 'Photo must be a local WebP asset');
  }
  assert(game.marketMin <= game.marketValue && game.marketValue <= game.marketMax, 'Market value must be within valuation range');
  assert(/^\d{4}-\d{2}-\d{2}$/.test(game.valuationDate) && !Number.isNaN(Date.parse(game.valuationDate)), 'valuationDate must be a real ISO date');
  assert(['En colección','Lista de deseos'].includes(game.status));
}
const history = JSON.parse(await readFile('data/value-history.json', 'utf8'));
assert(Array.isArray(history), 'History is an array');
for (const entry of history) {
  assert.deepEqual(Object.keys(entry).sort(), ['date','note','total'], 'History contains only public fields');
  assert(typeof entry.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(entry.date) && !Number.isNaN(Date.parse(entry.date)), 'History date');
  assert(typeof entry.total === 'number' && Number.isFinite(entry.total) && entry.total >= 0, 'History total');
  assert(typeof entry.note === 'string' && entry.note.length > 0, 'History note');
}
const js = await readFile('app.js', 'utf8');
assert(!js.includes('innerHTML'), 'Render catalogue text safely');
assert(!/purchasePrice|seller|receipt|github_pat_|ghp_/.test(js));
const html = await readFile('index.html','utf8');
for (const asset of ['styles.css','app.js','data/catalog.json']) await readFile(asset);
assert(html.includes('lang="es"') && html.includes('name="viewport"'));
console.log(`OK: ${games.length} public records; unique IDs, strict field allowlist, local assets and safe text rendering.`);

assert.equal(games.length,151); assert.equal(games.reduce((n,g)=>n+g.marketValue,0),1822);
assert.equal(games.reduce((n,g)=>n+g.photos.length,0),465);
for (const game of games.slice(10,100)) {
 const sealed=['rgv-0045','rgv-0046','rgv-0047'].includes(game.id);
 assert.deepEqual(game.photos.map(p=>p.kind),sealed?['front','back']:['front','back','inside'],'Gallery must match available original photographs');
}
assert.equal(games.filter(g=>g.title.includes('Puyo Puyo! 15th Anniversary')).length,1,'No duplicate Puyo Puyo');
assert.equal(games.find(g=>g.id==='rgv-0040').photos.length,3);

const codeInBox=games.find(g=>g.id==='rgv-0054');
assert(codeInBox.format.includes('sin cartucho') && codeInBox.marketValue===2);
assert.equal(games.slice(90,100).reduce((n,g)=>n+g.photos.length,0),30);

const valuations=JSON.parse(await readFile('data/valuations-lot07.json','utf8'));
assert.equal(valuations.items.length,10);
assert.equal(valuations.items.reduce((n,v)=>n+v.estimatedValue,0),129);
for(const v of valuations.items){
 const game=games.find(g=>g.id===v.itemId);
 assert(game && game.marketValue===v.estimatedValue && game.marketMin===v.rangeMin && game.marketMax===v.rangeMax);
 assert(['baja','media','alta'].includes(v.confidence) && v.provisional===true && v.digitalBonusValue===0);
 assert.equal(v.valuationDate,game.valuationDate);
 assert(v.sources.length && v.sources.every(x=>x.url.startsWith('https://')));
}

const lot08=JSON.parse(await readFile("data/valuations-lot08.json","utf8"));
assert.equal(lot08.items.length,10);assert.equal(lot08.total,106);assert.equal(lot08.items.reduce((s,v)=>s+v.estimatedValue,0),106);
for(const v of lot08.items){const g=games.find(g=>g.id===v.itemId);assert(g && g.marketValue===v.estimatedValue && g.marketMin===v.rangeMin && g.marketMax===v.rangeMax && g.valuationDate===v.valuationDate);assert(v.provisional && v.digitalBonusValue===0 && ["baja","media","alta"].includes(v.confidence));assert(v.sources.length && v.sources.every(s=>s.url.startsWith("https://")));}

const lot09=JSON.parse(await readFile("data/valuations-lot09.json","utf8"));
assert.equal(lot09.items.length,10);assert.equal(lot09.total,60);assert.equal(lot09.collectionTotal,913);
for(const v of lot09.items){const g=games.find(g=>g.id===v.itemId);assert(g && g.marketValue===v.estimatedValue && g.marketMin===v.rangeMin && g.marketMax===v.rangeMax && g.valuationDate===v.valuationDate);assert(v.rangeMin<=v.estimatedValue && v.estimatedValue<=v.rangeMax);assert(v.provisional && v.digitalBonusValue===0 && ["baja","media","alta"].includes(v.confidence));assert(v.sources.length && v.sources.every(s=>s.url.startsWith("https://")));}
assert.equal(lot09.items.reduce((s,v)=>s+v.estimatedValue,0),60);

const lot10=JSON.parse(await readFile("data/valuations-lot10.json","utf8")); assert.equal(lot10.items.length,10); assert.equal(lot10.items.reduce((s,v)=>s+v.estimatedValue,0),lot10.total); for(const v of lot10.items){const g=games.find(g=>g.id===v.itemId);assert(g && g.marketValue===v.estimatedValue && g.marketMin===v.rangeMin && g.marketMax===v.rangeMax && v.sources.length);}

const lot11=JSON.parse(await readFile("data/valuations-lot11.json","utf8")); assert.equal(lot11.items.length,10);assert.equal(lot11.items.reduce((s,v)=>s+v.estimatedValue,0),lot11.total);for(const v of lot11.items){const g=games.find(g=>g.id===v.itemId);assert(g && g.marketValue===v.estimatedValue && g.marketMin===v.rangeMin && g.marketMax===v.rangeMax && v.sources.length);}

const lot12=JSON.parse(await readFile("data/valuations-lot12.json","utf8")); assert.equal(lot12.items.length,10); assert.equal(lot12.items.reduce((s,v)=>s+v.estimatedValue,0),lot12.total); for(const v of lot12.items){const g=games.find(g=>g.id===v.itemId);assert(g && g.marketValue===v.estimatedValue && v.sources.length);} assert.equal(games.slice(110,120).reduce((s,g)=>s+g.photos.length,0),32); assert.match(games.find(g=>g.id==="rgv-0116").description,/incompleto/i);
const mappings=JSON.parse(await readFile('data/market-mappings.json','utf8'));const reviews=JSON.parse(await readFile('data/market-reviews.json','utf8')).reviews;assert.equal(new Set(mappings.map(x=>x.id)).size,mappings.length);for(const m of mappings){assert(games.some(g=>g.id===m.id && g.title===m.title));assert(m.factor>0&&m.factor<=1&&m.reason);}
for(const [i,r] of reviews.entries()){assert(Number.isFinite(r.total)&&r.total===Object.values(r.members).reduce((a,b)=>a+b,0));assert(r.verified>0);for(const [id,p] of Object.entries(r.prices)){assert(mappings.some(m=>m.id===id));assert(p.url.startsWith('https://gamepricefeed.com/game/'));assert(['good','high'].includes(p.confidence)&&p.sales>=5&&p.value>0);}if(i===0){assert.equal(r.marketChange,null);assert.equal(r.acquisitions,null);}else{const old=reviews[i-1].members;const market=Object.keys(r.members).filter(k=>Object.hasOwn(old,k)).reduce((s,k)=>s+r.members[k]-old[k],0);const inventory=Object.keys(r.members).filter(k=>!Object.hasOwn(old,k)).reduce((s,k)=>s+r.members[k],0)-Object.keys(old).filter(k=>!Object.hasOwn(r.members,k)).reduce((s,k)=>s+old[k],0);assert.equal(r.marketChange,market);assert.equal(r.acquisitions,inventory);}}

const lot13=JSON.parse(await readFile("data/valuations-lot13.json","utf8"));assert.equal(lot13.items.length,10);assert.equal(lot13.items.reduce((s,v)=>s+v.estimatedValue,0),118);assert.equal(games.slice(120,130).reduce((s,g)=>s+g.photos.length,0),27);for(const v of lot13.items)assert.equal(games.find(g=>g.id===v.itemId).marketValue,v.estimatedValue);

const lot14=JSON.parse(await readFile("data/valuations-lot14.json","utf8"));assert.equal(lot14.items.length,10);assert.equal(lot14.items.reduce((s,v)=>s+v.estimatedValue,0),207);assert.equal(games.slice(130,140).reduce((s,g)=>s+g.photos.length,0),30);for(const v of lot14.items)assert.equal(games.find(g=>g.id===v.itemId).marketValue,v.estimatedValue);assert.equal(games.filter(g=>g.title==="Derby Stallion 96"&&g.platform==="Super Famicom").length,2);
