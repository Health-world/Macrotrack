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
function parseLabel(text){const lines=text.split(/\r?\n/).map(x=>x.trim());const out={};const patterns={calories:/^\s*calories\s*[:\s]*([\d,]+(?:\.\d+)?)/i,protein:/^\s*protein\s*[:\s]*([\d.]+)\s*g\b/i,carbs:/^\s*total\s+carbohydrat(?:e|es)\s*[:\s]*([\d.]+)\s*g\b/i,fat:/^\s*total\s+fat\s*[:\s]*([\d.]+)\s*g\b/i,fiber:/^\s*(?:dietary\s+)?fib(?:er|re)\s*[:\s]*([\d.]+)\s*g\b/i};for(const [k,re] of Object.entries(patterns)){for(const line of lines){const m=line.match(re);if(m){out[k]=Number(m[1].replace(/,/g,''));break;}}}for(const line of lines){const m=line.match(/^serving\s+size\s*[:\s]*(.+)/i);if(m){out.serving=m[1];const g=m[1].match(/\b(\d+(?:\.\d+)?)\s*g\b/i);if(g)out.grams=Number(g[1]);break;}}return out;}
function suggestions(foods,t,g){const left=Object.fromEntries(nutrients.map(k=>[k,g[k]-t[k]]));const candidates=foods.filter(f=>f.calories>0).flatMap(f=>[.5,1,1.5,2].map(servings=>({f,servings}))).filter(({f,servings})=>f.calories*servings<=left.calories+0.001&&['protein','carbs','fat'].every(k=>f[k]*servings<=Math.max(0,left[k])+0.001));const score=({f,servings})=>['protein','carbs','fat','fiber'].reduce((s,k)=>s+Math.min(Math.max(0,left[k]),f[k]*servings)/Math.max(1,g[k])*(k==='protein'?2:1),0);return candidates.sort((a,b)=>score(b)-score(a)).filter((x,i,a)=>a.findIndex(y=>y.f.id===x.f.id)===i).slice(0,3);}
const macroKeys=['protein','carbs','fat'];
const factors={protein:4,carbs:4,fat:9};
function percentGoals(calories,split,fiber){if(!Number.isFinite(calories)||calories<=0||!Number.isFinite(fiber)||fiber<=0||!macroKeys.every(k=>Number.isFinite(split[k])&&split[k]>0&&split[k]<100)||Math.abs(macroKeys.reduce((a,k)=>a+split[k],0)-100)>1e-7)throw Error('Enter positive targets and percentages totaling 100%.');return {calories,fiber,...Object.fromEntries(macroKeys.map(k=>[k,calories*split[k]/100/factors[k]])),mode:'percent',split:{...split}};}
function goalSplit(g){if(g.mode==='percent'&&g.split){try{percentGoals(g.calories,g.split,g.fiber);return g.split;}catch{}}const total=macroKeys.reduce((a,k)=>a+g[k]*factors[k],0);const protein=round(g.protein*4/total*100),carbs=round(g.carbs*4/total*100);return {protein,carbs,fat:round(100-protein-carbs)};}
const api={macroKeys,factors,percentGoals,goalSplit,nutrients,uid,dateKey,num,round,fresh,normalize,totals,parseLabel,suggestions};if(typeof module!=='undefined')module.exports=api;else root.MacroCore=api;
})(globalThis);
