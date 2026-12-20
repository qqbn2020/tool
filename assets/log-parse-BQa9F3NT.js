import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>{let n=e.match(/\b\d{1,3}(\.\d{1,3}){3}\b/g)||[],r=e.match(/\b[1-5]\d{2}\b/g)||[],i=e.match(/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/g)||[];return`IP 地址 (${n.length}):
${[...new Set(n)].slice(0,30).join(`
`)}

状态码 (${r.length}):
${Object.entries(r.reduce((e,t)=>(e[t]=(e[t]||0)+1,e),{})).map(([e,t])=>`${e}: ${t}`).join(`
`)}

时间戳: ${i.length} 个`};function a(){return n.jsx(e,{description:`从日志中提取 IP、时间、状态码等信息。`,fields:r,transform:i})}export{a as default};