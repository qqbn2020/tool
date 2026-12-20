import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`n`,label:`每章字数`,def:`2000`}],i=(e,t)=>{let n=Number(t.n)||2e3,r=[];for(let t=0;t<e.length;t+=n)r.push(e.slice(t,t+n));return r.map((e,t)=>`===== 第 ${t+1} 章 =====
${e}`).join(`

`)};function a(){return n.jsx(e,{description:`按字数把长文切成多个章节。`,fields:r,transform:i})}export{a as default};