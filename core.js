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
 const lines=String(text).replace(/\r/g,'').replace(/\u00a0/g,' ').split('\n').map(x=>x.trim());
 const out={}; const specs={calories:/^\W*calor[iIl1]es\b/i,protein:/^\W*prote[iIl1]n\b/i,carbs:/^\W*(?:total\s+)?carbohydrat(?:e|es)\b/i,fat:/^\W*total\s+fat\b/i,fiber:/^\W*(?:dietary\s+)?fib(?:er|re)\b/i};
 for(const [k,re] of Object.entries(specs))for(let i=0;i<lines.length;i++){const line=lines[i];if(!re.test(line))continue;let tail=line.replace(re,'').trim();if(!tail||/^[:|]+$/.test(tail))tail=lines[i+1]||'';const m=tail.match(k==='calories'?/^[:|\s]*([0-9][0-9,]*(?:\.\d+)?)(?![\d.]|\s*%)/:/^[:|\s]*(\d+(?:\.\d+)?)\s*[gG9]\b/);if(m){const n=Number(m[1].replace(/,/g,''));if(Number.isFinite(n)&&n>=0){out[k]=n;break;}}}
 for(let i=0;i<lines.length;i++){const m=lines[i].match(/^\W*serving\s+size\s*[:|]?\s*(.*)/i);if(m){const v=m[1].trim()||lines[i+1]||'';if(v&&!/calories|amount per|daily value/i.test(v)){out.serving=v;const g=v.match(/\b(\d+(?:\.\d+)?)\s*g\b/i);if(g)out.grams=Number(g[1]);}break;}}
 return out;
}
function photoType(text){const fields=parseLabel(text),count=['calories','protein','carbs','fat','fiber'].filter(k=>k in fields).length;return /nutrition\s*facts|%\s*daily\s*value|amount\s+per\s+serving/i.test(text)||count>=2?'nutrition':count===1||/serving\s+size|total\s+fat|daily\s+value/i.test(text)?'uncertain':'product';}
function productGuess(text){const lines=String(text).split(/\r?\n/).map(x=>x.trim().replace(/^[^a-z0-9]+|[^a-z0-9)]+$/gi,'')).filter(x=>x.length>=3&&/[a-z]{3}/i.test(x)&&!/(nutrition|daily value|ingredients|serving|calories|protein\s*\d|total fat|distributed by|manufactured by|net\s*(wt|weight)|www\.|\d+\s*(oz|lb|g)\b|keep refrigerated|best before)/i.test(x));const explicit=String(text).match(/^\s*brand\s*:\s*(.+)$/im);const usable=lines.filter(x=>!/^brand\s*:/i.test(x));const first=usable[0]||'';const likelyBrand=usable.length>=2&&first.length<=30&&first===first.toUpperCase()&&/[A-Z]/.test(first)&&usable[1]!==usable[1].toUpperCase();const brand=explicit?.[1]?.trim()||(likelyBrand?first:'');return {name:(likelyBrand?usable.slice(1,3):usable.slice(0,2)).join(' ').slice(0,120),brand};}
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
const api={photoType,productGuess,barcodeKey,productFromLookup,macroKeys,factors,percentGoals,goalSplit,nutrients,uid,dateKey,num,round,fresh,normalize,totals,parseLabel,suggestions};if(typeof module!=='undefined')module.exports=api;else root.MacroCore=api;
})(globalThis);
