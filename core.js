/* MacroTrack domain model. Keep this module independent of the UI. */
(function(root){
'use strict';
const nutrients=['calories','protein','carbs','fat','fiber'];
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const dateKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const num=x=>Number.isFinite(Number(x))?Math.max(0,Number(x)):0;
const round=x=>Math.round(x*10)/10;
const fresh=()=>({version:1,goals:{calories:2500,protein:200,carbs:250,fat:78,fiber:30},foods:[],entries:[],workouts:[],supplements:[],weights:[]});
function normalize(s){if(!s||s.version!==1||!['foods','entries','workouts','supplements','weights'].every(k=>Array.isArray(s[k]))||!s.goals||!nutrients.every(k=>Number.isFinite(s.goals[k])&&s.goals[k]>0))throw Error('Unrecognized or invalid backup.');
for(const f of s.foods){if(typeof f.id!=='string'||typeof f.name!=='string'||!nutrients.every(k=>Number.isFinite(f[k])&&f[k]>=0))throw Error('Invalid food record.');}
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d);
for(const key of ['workouts','supplements','weights'])for(const x of s[key])if(!x||typeof x.id!=='string'||!validDate(x.date))throw Error('Invalid health record.');
for(const e of s.entries){if(!validDate(e.date)||!['Breakfast','Lunch','Dinner','Snack','Other'].includes(e.meal)||!e.food||typeof e.food.name!=='string'||!Number.isFinite(e.servings)||e.servings<=0||!nutrients.every(k=>Number.isFinite(e.food[k])&&e.food[k]>=0))throw Error('Invalid diary record.');}return s;}
function totals(entries,date){const t=Object.fromEntries(nutrients.map(k=>[k,0]));for(const e of entries.filter(e=>e.date===date))for(const k of nutrients)t[k]+=num(e.food[k])*num(e.servings);return t;}
function parseLabel(text){
 const lines=String(text).replace(/\r/g,'').replace(/\u00a0/g,' ').split('\n').map(x=>x.trim()).filter(Boolean);
 const out={}, specs={calories:/\bcalor[iIl1]es\b/i,protein:/\bprote[iIl1]n\b/i,carbs:/\b(?:total\s+)?carbohydrat(?:e|es)\b/i,fat:/\btotal\s+fat\b/i,fiber:/\b(?:dietary\s+)?fib(?:er|re)\b/i};
 for(const [k,re] of Object.entries(specs))for(let i=0;i<lines.length;i++){
  const line=lines[i];if(!re.test(line)||/\b(?:from fat|daily diet|general nutrition|per day)\b/i.test(line))continue;
  let tail=line.slice(line.search(re)).replace(re,'').trim();if(!tail||/^[:|\]–—-]+$/.test(tail))tail=lines[i+1]||'';
  const prefix=/^[\s:|\[\]–—-]*/;tail=tail.replace(prefix,'');
  if(k==='calories'){const m=tail.match(/^([0-9OIl][0-9OIl,]*(?:\.[0-9OIl]+)?)(?=\s|\]|\||$)/);if(m&&!/^\s*%/.test(tail.slice(m[0].length))){out[k]=Number(m[1].replace(/,/g,'').replace(/O/g,'0').replace(/[Il]/g,'1'));break;}}
  else {const m=tail.match(/^([0-9OoIl]+(?:\.[0-9OoIl]+)?)\s*[gG](?=\s|[|\]%]|$)/);if(m){out[k]=Number(m[1].replace(/[Oo]/g,'0').replace(/[Il]/g,'1'));break;}
   // A trailing 0 or 9 may be a misread gram unit. Only accept when a daily-value token follows; review is mandatory.
   const a=tail.match(/^(\d+(?:\.\d+)?)[09]\s+\d+\s*%/);if(a){out[k]=Number(a[1]);break;}}
 }
 // Serving sizes may appear before their heading or on a separate line.
 const servings=[];const units=/\b(?:hot\s*dogs?|dogs?|scoops?|cups?|tbsp|tsp|tablespoons?|teaspoons?|pieces?|slices?|bars?|cookies?|crackers?|servings?|oz|ounces?|grams?|g|ml|mL|packets?|containers?|bottles?|cans?|eggs?|links?|patt(?:y|ies)|tortillas?|rolls?|muffins?|sticks?|fillets?|steaks?|wraps?)\b/i;
 for(let i=0;i<lines.length;i++){
  const heading=/\b(?:serving|corving|ser[vw]ing)\s+size\b/i;if(!heading.test(lines[i]))continue;
  const candidates=[lines[i].replace(/^.*?\b(?:serving|corving|ser[vw]ing)\s+size\b\s*[:|]?\s*/i,''),...lines.slice(Math.max(0,i-3),i).reverse(),...lines.slice(i+1,i+4)];
  for(const raw of candidates){const v=raw.trim().replace(/^[|{\s]+/,'');if(!/^\d/.test(v)||/per container|daily value|ingredients|sodium|calories|amount per/i.test(v))continue;
   const g=v.match(/\((\d+(?:\.\d+)?)\s*[gG]\)/)||v.match(/\b(\d+(?:\.\d+)?)\s*[gG]\b/);const suspect=!g&&v.match(/\((\d{1,3})[09]\)/);const mass=g||suspect;let desc=v.replace(/\s*\([^)]*\).*/,'').trim();if(!units.test(desc)&&!g)continue;if(!units.test(desc)&&g)desc=`${g[1]} g`;if(!/^[0-9A-Za-z .\/½¼¾⅓⅔-]+$/.test(desc))continue;servings.push({serving:desc, ...(mass?{grams:Number(mass[1])}:{}),score:(g?5:suspect?3:0)+(units.test(desc)?2:0)});
  }
 }
 servings.sort((a,b)=>b.score-a.score);if(servings.length){const {score,...best}=servings[0];Object.assign(out,best);}
 const brand=String(text).match(/produced\s+for\s*[:|–-]*\s*([A-Za-z][A-Za-z &.'-]{2,40})(?:\n|$)/i);if(brand&&!/ingredients|nutrition|total|sodium/i.test(brand[1]))out.brand=brand[1].trim();
 return out;
}
function labelWarnings(p){const w=[];if(['calories','protein','carbs','fat'].every(k=>Number.isFinite(p[k]))){const e=p.protein*4+p.carbs*4+p.fat*9;if(Math.abs(e-p.calories)>Math.max(15,p.calories*.15))w.push(`Printed calories (${p.calories}) and approximate macro calories (${Math.round(e)}) differ. Check the label; fiber, sugar alcohols and rounding can affect this.`);}if(p.grams>0&&['protein','carbs','fat'].every(k=>Number.isFinite(p[k]))&&p.protein+p.carbs+p.fat>p.grams+2)w.push('Macro weight exceeds serving weight. Check the serving size and grams.');return w;}
function labelScore(p){return ['calories','protein','carbs','fat','fiber','serving','grams'].filter(k=>k in p).length-2*labelWarnings(p).length;}
function mergeLabels(candidates){const ranked=candidates.slice().sort((a,b)=>labelScore(b)-labelScore(a)),out={...ranked[0]},conflicts=[];for(const k of ['calories','protein','carbs','fat','fiber','serving','grams','brand']){const vals=[...new Set(ranked.map(p=>p[k]).filter(v=>v!==undefined&&v!==''))];if(vals.length>1&&k!=='serving'&&k!=='brand')conflicts.push(k);if(!(k in out)&&vals.length===1)out[k]=vals[0];}if(conflicts.includes('calories')&&['protein','carbs','fat'].every(k=>Number.isFinite(out[k])&&!conflicts.includes(k))){const vals=[...new Set(ranked.map(p=>p.calories).filter(Number.isFinite))];const estimate=out.protein*4+out.carbs*4+out.fat*9;const plausible=vals.filter(v=>Math.abs(v-estimate)<=Math.max(15,v*.15));if(plausible.length===1)out.calories=plausible[0];else delete out.calories;}return {out,conflicts};}
function photoType(text){const fields=parseLabel(text),count=['calories','protein','carbs','fat','fiber'].filter(k=>k in fields).length;return /nutrition\s*facts|%\s*daily\s*value|amount\s+per\s+serving/i.test(text)||count>=2?'nutrition':count===1||/serving\s+size|total\s+fat|daily\s+value/i.test(text)?'uncertain':'product';}
function productGuess(text){
 const t=String(text),lines=t.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const explicit=t.match(/^\s*brand\s*:\s*(.+)$/im);const camel=t.match(/\b(?:[A-Z])?([A-Z][a-z]{2,}[A-Z][a-z]{2,})\b/);let brand=explicit?.[1]?.trim()||(camel?camel[1].replace(/([a-z])([A-Z])/g,'$1 $2'):'');
 // Prefer recognizable multiword food phrases over isolated OCR fragments. This is a conservative heuristic, not a product database.
 const clean=t.replace(/\bHOT\s*DOGS?\b/gi,'HOT DOGS');const food=clean.match(/\b(?:HOT DOGS|CHICKEN BREAST|GROUND BEEF|GREEK YOGURT|PROTEIN POWDER|WHEY PROTEIN|CHEDDAR CHEESE|TURKEY BREAST|PORK CHOPS|STRIP STEAK|RIBEYE STEAK|PEANUT BUTTER|COTTAGE CHEESE|OATMEAL|SAUSAGES?|BACON|SALMON|TUNA|YOGURT|CRACKERS|TORTILLAS|BREAD|PASTA|RICE)\b/i);
 if(food){const modifiers=clean.match(/\b(?:CLASSIC|ORIGINAL|SMOKED|LEAN|ANGUS|ORGANIC|VANILLA|CHOCOLATE|STRAWBERRY)\s+(?:BEEF|PORK|CHICKEN|TURKEY|WHEY|PROTEIN)\b/i);let name=food[0];if(modifiers&&!name.toLowerCase().includes(modifiers[0].toLowerCase())&&clean.indexOf(modifiers[0])<clean.indexOf(food[0]))name=modifiers[0]+' '+name;return {name:name.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()),brand};}
 const good=lines.filter(x=>/^[A-Za-z]+(?:[ &'’-]+[A-Za-z]+){1,5}$/.test(x)&&x.split(/\s+/).every(w=>w.length>=3||/^(of|in|to|a|and)$/i.test(w))&&!/nutrition|daily value|ingredients|serving|calories|net weight|keep frozen|best before|ready to eat|fully cooked|brand/i.test(x));
 // Without a recognizable food phrase, avoid filling a random fragment from a noisy scan.
 return {name:good.length===1&&lines.length<=8?good[0]:'',brand};
}
function importFoodText(text){
 const t=String(text).trim();if(!t)throw Error('Paste label text or a food JSON object first.');
 if(t.startsWith('{')||t.startsWith('```')){let x;try{x=JSON.parse(t.replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));}catch{throw Error('Invalid food JSON. Copy the complete object.');}if(!x||Array.isArray(x)||typeof x!=='object')throw Error('Expected a food object.');const out={};for(const k of ['name','brand','serving'])if(typeof x[k]==='string'&&x[k].trim())out[k]=x[k].trim().slice(0,120);for(const k of ['grams',...nutrients])if(x[k]!==null&&x[k]!==undefined&&x[k]!==''){if(typeof x[k]!=='number'||!Number.isFinite(x[k])||x[k]<0)throw Error('Invalid '+k+' value.');out[k]=x[k];}return out;}
 const out=parseLabel(t);const explicit=t.match(/^\s*(?:food name|product name|name)\s*:\s*(.+)$/im);const brand=t.match(/^\s*brand\s*:\s*(.+)$/im);if(explicit)out.name=explicit[1].trim();if(brand)out.brand=brand[1].trim();return out;
}
function barcodeKey(value){const s=String(value??'').trim();return /^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(s)?s.padStart(14,'0'):'';}
function productFromLookup(p,barcode){const n=p.nutriments||{},out={name:p.product_name||p.product_name_en||'',brand:p.brands||'',barcode,source:'database'};const q=Number(p.serving_quantity), unit=String(p.serving_quantity_unit||'').toLowerCase();const desc=String(p.serving_size||'').trim(),g=desc.match(/\b(\d+(?:\.\d+)?)\s*g\b/i);const ml=desc.match(/\b(\d+(?:\.\d+)?)\s*ml\b/i);const mass=g?Number(g[1]):unit==='g'&&q>0?q:0;const amount=mass||(ml?Number(ml[1]):unit==='ml'&&q>0?q:0);const servingBase=!!desc||amount>0;const perServing=p.nutrition_data_per==='serving';const fields={calories:'energy-kcal',protein:'proteins',carbs:'carbohydrates',fat:'fat',fiber:'fiber'};const read=v=>v!==null&&v!==undefined&&String(v).trim()!==''&&Number.isFinite(Number(v))&&Number(v)>=0?Number(v):undefined;
 const useServing=servingBase;out.serving=useServing?(desc||(mass?`${mass} g`:`${amount} ml`)):'100 g / 100 mL (check label)';if(mass)out.grams=mass;
 for(const [k,nk] of Object.entries(fields)){let v;if(useServing){v=read(n[nk+'_serving']);if(v===undefined&&perServing)v=read(n[nk]);if(v===undefined&&amount>0){const base=read(n[nk+'_100g']);if(base!==undefined)v=base*amount/100;}}else{v=read(n[nk+'_100g']);}if(v!==undefined)out[k]=Math.round(v*100)/100;}
 return out;}
function suggestions(foods,t,g){const left=Object.fromEntries(nutrients.map(k=>[k,g[k]-t[k]]));const candidates=foods.filter(f=>f.calories>0).flatMap(f=>[.5,1,1.5,2].map(servings=>({f,servings}))).filter(({f,servings})=>f.calories*servings<=left.calories+0.001&&['protein','carbs','fat'].every(k=>f[k]*servings<=Math.max(0,left[k])+0.001));const score=({f,servings})=>['protein','carbs','fat','fiber'].reduce((s,k)=>s+Math.min(Math.max(0,left[k]),f[k]*servings)/Math.max(1,g[k])*(k==='protein'?2:1),0);return candidates.sort((a,b)=>score(b)-score(a)).filter((x,i,a)=>a.findIndex(y=>y.f.id===x.f.id)===i).slice(0,3);}
const macroKeys=['protein','carbs','fat'];
const factors={protein:4,carbs:4,fat:9};
function percentGoals(calories,split,fiber){if(!Number.isFinite(calories)||calories<=0||!Number.isFinite(fiber)||fiber<=0||!macroKeys.every(k=>Number.isFinite(split[k])&&split[k]>0&&split[k]<100)||Math.abs(macroKeys.reduce((a,k)=>a+split[k],0)-100)>1e-7)throw Error('Enter positive targets and percentages totaling 100%.');return {calories,fiber,...Object.fromEntries(macroKeys.map(k=>[k,calories*split[k]/100/factors[k]])),mode:'percent',split:{...split}};}
function goalSplit(g){if(g.mode==='percent'&&g.split){try{percentGoals(g.calories,g.split,g.fiber);return g.split;}catch{}}const total=macroKeys.reduce((a,k)=>a+g[k]*factors[k],0);const protein=round(g.protein*4/total*100),carbs=round(g.carbs*4/total*100);return {protein,carbs,fat:round(100-protein-carbs)};}
const api={importFoodText,labelWarnings,labelScore,mergeLabels,photoType,productGuess,barcodeKey,productFromLookup,macroKeys,factors,percentGoals,goalSplit,nutrients,uid,dateKey,num,round,fresh,normalize,totals,parseLabel,suggestions};if(typeof module!=='undefined')module.exports=api;else root.MacroCore=api;
})(globalThis);
