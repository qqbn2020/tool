import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>{let n=(e,t,n)=>{let r=t;for(let t=0;t<e.length;t++)r^=e.charCodeAt(t),r=Math.imul(r,n)>>>0;return r>>>0};return`输入: ${e}

FNV-1a 32: ${n(e,0x811c9dc5,16777619).toString(16)}
FNV-1a 32(alt): ${n(e,0x811c9dc5,16777619).toString(16).toUpperCase()}
DJB2: ${(()=>{let t=5381;for(let n=0;n<e.length;n++)t=t*33+e.charCodeAt(n)>>>0;return t.toString(16)})()}
长度: ${e.length}

注: SHA/MD5 请使用站内的「哈希计算」工具。`};function a(){return n.jsx(e,{description:`对照同一文本在不同哈希算法下的结果。`,fields:r,transform:i})}export{a as default};