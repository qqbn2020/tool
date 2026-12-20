import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`min`,label:`最小长度`,def:`8`}],i=(e,t)=>{let n=e,r=Number(t.min),i=[[`长度 ≥ ${r}`,n.length>=r],[`含小写字母`,/[a-z]/.test(n)],[`含大写字母`,/[A-Z]/.test(n)],[`含数字`,/\d/.test(n)],[`含特殊字符`,/[^a-zA-Z0-9]/.test(n)],[`无连续重复`,!/(.)\1{2,}/.test(n)]],a=i.filter(([,e])=>e).length;return i.map(([e,t])=>`${t?`✓`:`✗`} ${e}`).join(`
`)+`

通过 ${a}/${i.length} 项，强度: ${a>=6?`强`:a>=4?`中`:`弱`}`};function a(){return n.jsx(e,{description:`按自定义规则检查密码强度。`,fields:r,transform:i})}export{a as default};