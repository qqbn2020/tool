import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>{let n=e.trim()||`a=1&b=2&ts=1234567890`,r=n.split(`&`).sort().join(`&`);return`原始参数: ${n}

1. 按 key 字典序排序:
   ${r}

2. 拼接密钥(假设 secret=abc):
   ${r}&key=abc

3. 计算 HMAC-SHA256 后转十六进制即为签名

注意: 不同平台规则不同，请以官方文档为准。`};function a(){return n.jsx(e,{description:`演示常见 API 签名的拼接规则。`,fields:r,transform:i})}export{a as default};