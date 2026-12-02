import {num,validateState} from './core.mjs';
// Keep a mistyped cost from discarding both jobs on the next launch.
export function saveableSnapshot(source){
 const state=structuredClone(source);let corrected=0;
 function decimal(row,key){const n=num(row[key]);if(row[key].trim()!==''&&(n===null||(key==='percent'&&n>99)||(key==='packSize'&&n<=0))){row[key]='';corrected++;}}
 function text(row,key){const safe=row[key].replace(/[<>\u0000-\u001f\u007f]/g,'').slice(0,120);if(safe!==row[key]){row[key]=safe;corrected++;}}
 Object.keys(state.settings).forEach(key=>decimal(state.settings,key));
 for(const job of state.jobs){text(job,'title');for(const key of ['price','distance','congestionKm','tripCost','chemTotal'])decimal(job,key);for(const c of job.chemicals){text(c,'name');for(const key of ['packPrice','packSize','used','waterLiters','dose'])decimal(c,key);}for(const e of job.expenses){text(e,'name');decimal(e,'amount');}}
 if(corrected)state.jobs.forEach(job=>job.reviewed=false);
 return {state:validateState(state),corrected};
}
