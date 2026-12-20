import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>{let n=e.split(/\r?\n/),r=n.filter(e=>!e.trim()).length,i=n.filter(e=>/^\s*(\/\/|\/\*|\*|#)/.test(e)).length;return`总行数: ${n.length}
代码行: ${n.length-r-i}
空行: ${r}
注释行: ${i}
字符数: ${e.length}`};function a(){return n.jsx(e,{description:`统计代码的总行数、空行与注释行。`,fields:r,transform:i})}export{a as default};