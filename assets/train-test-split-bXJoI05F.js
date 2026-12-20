import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`ratio`,label:`训练集比例(%)`,def:`80`},{key:`seed`,label:`随机种子`,def:`42`}],i=(e,t)=>{let n=Number(t.seed)||42,r=()=>(n=(n*9301+49297)%233280)/233280,i=[...e.split(/\r?\n/).filter(e=>e.trim())].sort(()=>r()-.5),a=Math.floor(i.length*(Number(t.ratio)||80)/100);return`===== 训练集 (${a}) =====
${i.slice(0,a).join(`
`)}

===== 测试集 (${i.length-a}) =====
${i.slice(a).join(`
`)}`};function a(){return n.jsx(e,{description:`按比例把数据集切分为训练集与测试集。`,fields:r,transform:i})}export{a as default};