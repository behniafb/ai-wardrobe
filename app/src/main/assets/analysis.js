/* Local review and scheduling helpers. No credentials or network access. */
(function(root){'use strict';
const fields=['name','category','color','secondaryColors','material','pattern','style','season','formality','occasions','brand'];
const normalize=v=>String(v??'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function colors(v,main=''){const values=Array.isArray(v)?v:String(v??'').split(/[,;/]/),seen=new Map();for(const x of values)if(typeof x==='string'){const key=normalize(x);if(key&&key!==normalize(main)&&!seen.has(key))seen.set(key,x.trim());}return [...seen.values()].join(', ');}
function metadata(obj,categories){const out={};for(const k of fields){if(k==='secondaryColors')continue;const value=typeof obj?.[k]==='string'?obj[k].trim().slice(0,160):'';out[k]=['unknown','n a','not visible','not identifiable','none'].includes(normalize(value))?'':value;}out.secondaryColors=colors(obj?.secondaryColors,out.color).slice(0,160);if(!categories.includes(out.category))delete out.category;if(!out.name)throw Error('AI did not identify a garment. Review manually or retry.');return out;}
function similarity(a,b){a=normalize(a);b=normalize(b);if(a===b)return 1;if(!a||!b)return 0;const aa=new Set(a.split(' ')),bb=new Set(b.split(' '));return [...aa].filter(x=>bb.has(x)).length/new Set([...aa,...bb]).size;}
function differences(base,next,threshold=.8){return fields.filter(k=>typeof next[k]==='string'&&next[k].trim()).filter(k=>{
 if(['category','color','secondaryColors','pattern','material','brand'].includes(k))return normalize(base[k])!==normalize(next[k]);
 return similarity(base[k],next[k])<threshold;
}).map(key=>({key,before:base[key]||'',after:next[key]}));}
function snapshot(item){return Object.fromEntries([...fields,'images'].map(k=>[k,JSON.parse(JSON.stringify(item[k]??(k==='images'?[]:'')))]));}
function apply(item,proposal,selected,useImage){const before=snapshot(item);for(const key of selected){if(!fields.includes(key)||typeof proposal.next[key]!=='string')throw Error('Invalid review field.');if(JSON.stringify(before[key])!==JSON.stringify(proposal.base[key]))throw Error('This garment was edited after analysis. Reanalyze it before applying this change.');}
 if(useImage&&JSON.stringify(item.images)!==JSON.stringify(proposal.base.images))throw Error('Photos changed after analysis. Reanalyze before replacing the photo.');
 const next=JSON.parse(JSON.stringify(item));for(const key of selected)if(proposal.next[key].trim())next[key]=proposal.next[key];
 if(useImage&&proposal.image){next.originalImages=[...new Set([...(next.originalImages||[]),next.images[0]])];next.images=[proposal.image,...next.images.slice(1)];}return next;}
function retry(error,attempt,now=Date.now()){const status=Number(error.status||0);if(error.retryable===false||![0,408,429,500,502,503,504].includes(status))return null;if(attempt>=3)return null;const delay=Math.max(Number(error.retryAfterMs)||0,15000*2**(attempt-1));return {at:now+delay,pause:delay>300000};}
const api={fields,normalize,colors,metadata,similarity,differences,snapshot,apply,retry};if(typeof module!=='undefined')module.exports=api;else root.WardrobeAnalysis=api;
})(globalThis);
