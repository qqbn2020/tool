import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>{let n=e.split(/[\s,;=()]+/).filter(e=>/^[a-zA-Z_$][\w$]*$/.test(e)),r=n.filter(e=>/^[A-Z]/.test(e)&&!/^[A-Z_]+$/.test(e)&&e.length>1&&e===e.toUpperCase()),i={camelCase:n.filter(e=>/^[a-z][a-zA-Z0-9]*$/.test(e)).length,snake_case:n.filter(e=>/^[a-z][a-z0-9_]*$/.test(e)&&e.includes(`_`)).length,PascalCase:n.filter(e=>/^[A-Z][a-zA-Z0-9]*$/.test(e)).length};return`识别标识符: ${n.length}
camelCase: ${i.camelCase}
snake_case: ${i.snake_case}
PascalCase: ${i.PascalCase}

可疑全大写变量: ${r.slice(0,20).join(`, `)||`无`}`};function a(){return n.jsx(e,{description:`检查变量名是否符合常见命名规范。`,fields:r,transform:i})}export{a as default};