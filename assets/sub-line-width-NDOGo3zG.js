import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=e=>{let t=e.trim().match(/(\d{1,3}):(\d{2}):(\d{2})[,.](\d{1,3})/);return t?t[1]*3600+t[2]*60+ +t[3]+ +t[4]/10**t[4].length:0},i=(e,t=`,`)=>{(!Number.isFinite(e)||e<0)&&(e=0);let n=Math.floor(e/3600),r=Math.floor(e%3600/60),i=Math.floor(e%60),a=Math.round((e-Math.floor(e))*1e3);return String(n).padStart(2,`0`)+`:`+String(r).padStart(2,`0`)+`:`+String(i).padStart(2,`0`)+t+String(a).padStart(3,`0`)},a=e=>{let t=e.replace(/\r/g,``).replace(/^WEBVTT[^\n]*\n?/,``).split(/\n\s*\n/).filter(e=>e.trim()),n=[],i=0;for(let e of t){let t=e.split(`
`).filter(e=>e.trim()!==``);if(!t.length)continue;let a=t.findIndex(e=>e.includes(`-->`));if(a<0)continue;let o=t[a].split(`-->`);o.length<2||(i++,n.push({index:i,start:r(o[0]),end:r(o[1].trim().split(/\s/)[0]),text:t.slice(a+1).join(`
`)}))}return n},o=e=>e.map((e,t)=>t+1+`
`+i(e.start)+` --> `+i(e.end)+`
`+e.text).join(`

`),s=[{key:`n`,label:`每行最大字数`,def:`16`}],c=(e,t)=>{let n=a(e);if(!n.length)return`未识别到字幕内容`;let r=Number(t.n)||16;return o(n.map(e=>{let t=e.text.replace(/\s+/g,` `).trim(),n=[];for(let e=0;e<t.length;e+=r)n.push(t.slice(e,e+r));return{...e,text:n.join(`
`)}}))};function l(){return n.jsx(e,{description:`按指定字数重排字幕换行，让每行长度更整齐。`,placeholder:`粘贴 SRT 字幕内容…`,fields:s,transform:c})}export{l as default};