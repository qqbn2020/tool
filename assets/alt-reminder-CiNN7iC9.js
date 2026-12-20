import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>{let n=e.match(/<img\b[^>]*>/gi)||[],r=n.filter(e=>!/\balt\s*=/.test(e));return`检测到 ${n.length} 个 <img> 标签
缺少 alt: ${r.length} 个

${r.length?r.slice(0,20).join(`
`):`全部图片都有 alt 属性 ✓`}

提示: 装饰性图片用 alt="" ，信息性图片用简洁描述。`};function a(){return n.jsx(e,{description:`检查 HTML 中图片是否缺少 alt 属性。`,fields:r,transform:i})}export{a as default};