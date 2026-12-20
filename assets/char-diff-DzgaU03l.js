import{t as e}from"./TextTool-tTyv5Dbd.js";import{o as t}from"./lib--CUtwfId.js";import{i as n}from"./index-CbXG_JFM.js";var r=n(),i=[],a=(e,n)=>{let[r=``,i=``]=e.split(/\r?\n/),a=Math.max(r.length,i.length),o=0;for(let e=0;e<a;e++)r[e]===i[e]&&o++;return`文本A长度: ${r.length}
文本B长度: ${i.length}
相同字符: ${o}
相似度: ${t(a?o/a:1,2)}

差异位置:
`+Array.from({length:a},(e,t)=>t).filter(e=>r[e]!==i[e]).slice(0,50).map(e=>`  位置${e}: A=${JSON.stringify(r[e]||``)} B=${JSON.stringify(i[e]||``)}`).join(`
`)};function o(){return r.jsx(e,{description:`逐字符对比两段文本的异同。`,placeholder:`第一行是文本A，第二行是文本B…`,fields:i,transform:a})}export{o as default};