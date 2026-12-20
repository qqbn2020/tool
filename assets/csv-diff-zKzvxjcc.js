import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>{let[n=``,r=``]=e.split(/^===$/m),i=new Set(n.split(/\r?\n/).filter(e=>e.trim())),a=new Set(r.split(/\r?\n/).filter(e=>e.trim())),o=[...i].filter(e=>!a.has(e)),s=[...a].filter(e=>!i.has(e));return`A 独有(删除 ${o.length}):
${o.join(`
`)}

B 独有(新增 ${s.length}):
${s.join(`
`)}`};function a(){return n.jsx(e,{description:`对比两份 CSV 找出增删的行。`,placeholder:`前半为CSV-A，用 === 分隔，后半为CSV-B…`,fields:r,transform:i})}export{a as default};