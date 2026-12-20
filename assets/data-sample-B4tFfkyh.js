import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`n`,label:`抽样数量`,def:`10`}],i=(e,t)=>{let n=e.split(/\r?\n/).filter(e=>e.trim()),r=[...n];for(let e=r.length-1;e>0;e--){let t=Math.floor(Math.random()*(e+1));[r[e],r[t]]=[r[t],r[e]]}return r.slice(0,Number(t.n)).join(`
`)+`

[从 ${n.length} 行中抽取 ${Math.min(Number(t.n),n.length)} 行]`};function a(){return n.jsx(e,{description:`从多行数据中随机抽样。`,fields:r,transform:i})}export{a as default};