import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=e=>{let t=e.trim().match(/(\d{1,3}):(\d{2}):(\d{2})[,.](\d{1,3})/);return t?t[1]*3600+t[2]*60+ +t[3]+ +t[4]/10**t[4].length:0},i=(e,t=`,`)=>{(!Number.isFinite(e)||e<0)&&(e=0);let n=Math.floor(e/3600),r=Math.floor(e%3600/60),i=Math.floor(e%60),a=Math.round((e-Math.floor(e))*1e3);return String(n).padStart(2,`0`)+`:`+String(r).padStart(2,`0`)+`:`+String(i).padStart(2,`0`)+t+String(a).padStart(3,`0`)},a=e=>{let t=e.replace(/\r/g,``).replace(/^WEBVTT[^\n]*\n?/,``).split(/\n\s*\n/).filter(e=>e.trim()),n=[],i=0;for(let e of t){let t=e.split(`
`).filter(e=>e.trim()!==``);if(!t.length)continue;let a=t.findIndex(e=>e.includes(`-->`));if(a<0)continue;let o=t[a].split(`-->`);o.length<2||(i++,n.push({index:i,start:r(o[0]),end:r(o[1].trim().split(/\s/)[0]),text:t.slice(a+1).join(`
`)}))}return n},o=e=>e.map((e,t)=>t+1+`
`+i(e.start)+` --> `+i(e.end)+`
`+e.text).join(`

`),s=e=>`WEBVTT

`+e.map((e,t)=>t+1+`
`+i(e.start,`.`)+` --> `+i(e.end,`.`)+`
`+e.text).join(`

`),c=[{key:`dir`,label:`转换方向`,def:`s2v`,options:[{value:`s2v`,label:`SRT → VTT`},{value:`v2s`,label:`VTT → SRT`}]}],l=(e,t)=>{let n=a(e);return n.length?t.dir===`s2v`?s(n):o(n):`未识别到字幕内容`};function u(){return n.jsx(e,{description:`在 SRT 与 WebVTT 字幕格式之间互相转换，自动处理时间轴格式。`,placeholder:`粘贴 SRT 或 VTT 字幕内容…`,fields:c,transform:l})}export{u as default};