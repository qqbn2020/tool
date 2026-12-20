import{t as e}from"./QrTool-D2l7EEU0.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`name`,label:`姓名`,def:``},{key:`org`,label:`公司`,def:``},{key:`tel`,label:`电话`,def:``},{key:`email`,label:`邮箱`,def:``}],i=e=>`BEGIN:VCARD
VERSION:3.0
FN:`+e.name+`
ORG:`+e.org+`
TEL:`+e.tel+`
EMAIL:`+e.email+`
END:VCARD`;function a(){return n.jsx(e,{description:`生成电子名片二维码，扫码可添加联系人。`,fields:r,build:i})}export{a as default};