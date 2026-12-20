import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>{let n=e.split(/\r?\n/).filter(e=>e.includes(`:`)),r={name:``,org:``,title:``,tel:``,email:``};for(let e of n){let[t,...n]=e.split(/[:：]/),i=t.trim().toLowerCase(),a=n.join(`:`).trim();/name|姓名/.test(i)?r.name=a:/org|公司/.test(i)?r.org=a:/title|职位/.test(i)?r.title=a:/tel|电话|手机/.test(i)?r.tel=a:/mail|邮箱/.test(i)&&(r.email=a)}return`BEGIN:VCARD
VERSION:3.0
FN:${r.name}
ORG:${r.org}
TITLE:${r.title}
TEL:${r.tel}
EMAIL:${r.email}
END:VCARD`};function a(){return n.jsx(e,{description:`按结构化格式整理名片信息并导出 vCard。`,placeholder:`姓名: 张三\\n公司: XX科技\\n职位: 工程师\\n电话: 13800000000\\n邮箱: a@b.com`,fields:r,transform:i})}export{a as default};