import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>{try{let t=new URL(e.trim()),n=[...t.searchParams.entries()].map(([e,t])=>`  ${e} = ${t}`).join(`
`)||`  (无)`;return`协议: ${t.protocol}
主机: ${t.host}
域名: ${t.hostname}
端口: ${t.port||`(默认)`}
路径: ${t.pathname}
查询参数:
${n}
锚点: ${t.hash||`(无)`}`}catch{return`URL 格式不合法`}};function a(){return n.jsx(e,{description:`拆解 URL 的协议、域名、路径、参数等。`,fields:r,transform:i})}export{a as default};