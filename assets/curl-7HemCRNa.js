import{a as e,i as t,o as n,t as r}from"./index-DQT476uB.js";import{n as i,t as a}from"./Panel-DtCLliBc.js";import{a as o,c as s,o as c,t as l}from"./Controls-CiMrGCSx.js";import{t as u}from"./clipboard-CKY9DLfy.js";var d=n(e(),1),f={options:`_options_169pe_1`,error:`_error_169pe_8`},p=t(),m=new Set([`-X`,`--request`,`-H`,`--header`,`-d`,`--data`,`--data-raw`,`--data-binary`,`--data-ascii`,`--data-urlencode`,`-u`,`--user`,`-F`,`--form`,`-b`,`--cookie`,`-A`,`--user-agent`,`-e`,`--referer`,`--url`,`-o`,`--output`,`-T`,`--upload-file`]),h=`curl 'https://api.example.com/v1/orders?page=1' \\
  -H 'accept: application/json' \\
  -H 'content-type: application/json' \\
  -H 'authorization: Bearer eyJhbGciOiJIUzI1NiJ9.demo.token' \\
  --data-raw '{"status":"paid","limit":20}'`;function g(e){let t=e.replace(/\\\r?\n/g,` `).trim(),n=[],r=``,i=null;for(let e=0;e<t.length;e++){let a=t[e];i?a===i?i=null:a===`\\`&&e+1<t.length?(e++,r+=t[e]):r+=a:a===`"`||a===`'`?i=a:/\s/.test(a)?r&&=(n.push(r),``):r+=a}return r&&n.push(r),n}function _(e){let t=g(e.replace(/^\s*curl\s+/i,``)),n={},r={},i=[],a=``,o=``,s=``,c=!1;for(let e=0;e<t.length;e++){let l=t[e];if(!l.startsWith(`-`)){o||=l;continue}if(!m.has(l)){(l===`-I`||l===`--head`)&&(a||=`HEAD`),(l===`-G`||l===`--get`)&&(c=!0);continue}let u=t[++e]??``;switch(l){case`-X`:case`--request`:a=u.toUpperCase();break;case`-H`:case`--header`:{let e=u.indexOf(`:`);e>0&&(n[u.slice(0,e).trim()]=u.slice(e+1).trim());break}case`-d`:case`--data`:case`--data-raw`:case`--data-binary`:case`--data-ascii`:case`--data-urlencode`:i.push(u);break;case`-u`:case`--user`:s=u;break;case`-F`:case`--form`:{let e=u.indexOf(`=`);e>0&&(r[u.slice(0,e).trim()]=u.slice(e+1).trim());break}case`-b`:case`--cookie`:n.cookie=u;break;case`-A`:case`--user-agent`:n[`user-agent`]=u;break;case`-e`:case`--referer`:n.referer=u;break;case`--url`:o=u}}let l=i.join(`&`),u=a||(l||Object.keys(r).length>0?`POST`:`GET`);return s&&(n.authorization=`Basic ${typeof btoa==`function`?btoa(s):``}`),{method:c&&u===`POST`?`GET`:u,url:o,headers:n,body:c?``:l,form:r,user:s}}var v=e=>JSON.stringify(e),y=e=>`'${e.replace(/\\/g,`\\\\`).replace(/'/g,`\\'`)}'`,b=e=>JSON.stringify(e);function x(e){if(!e.trim().startsWith(`{`)&&!e.trim().startsWith(`[`))return!1;try{return JSON.parse(e),!0}catch{return!1}}function S(e){let t=Object.entries(e.headers).map(([e,t])=>`    ${v(e)}: ${v(t)},`).join(`
`),n=e.body&&x(e.body)?JSON.stringify(JSON.parse(e.body),null,2):``,r=e.body?n?`  body: JSON.stringify(${n.replace(/\n/g,`
  `)}),`:`  body: ${v(e.body)},`:``;return`const res = await fetch(${v(e.url)}, {
  method: ${v(e.method)},
${t?`  headers: {
${t}
  },
`:``}${r}
});

if (!res.ok) throw new Error('HTTP ' + res.status);
const data = await res.json();
console.log(data);`}function C(e){let t=Object.entries(e.headers).map(([e,t])=>`    ${v(e)}: ${v(t)},`).join(`
`),n=e.body?x(e.body)?`  data: ${JSON.stringify(JSON.parse(e.body),null,2).replace(/\n/g,`
  `)},
`:`  data: ${v(e.body)},
`:``;return`import axios from 'axios';

const { data } = await axios.request({
  url: ${v(e.url)},
  method: ${v(e.method.toLowerCase())},
${t?`  headers: {
${t}
  },
`:``}${n}});

console.log(data);`}function w(e){let t=Object.entries(e.headers).map(([e,t])=>`    ${y(`${e}: ${t}`)},`).join(`
`),n=e.body?`    CURLOPT_POSTFIELDS => ${y(e.body)},`:``;return`<?php

$ch = curl_init();
curl_setopt_array($ch, [
    CURLOPT_URL => ${y(e.url)},
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CUSTOMREQUEST => ${y(e.method)},
${t?`    CURLOPT_HTTPHEADER => [
${t}
    ],
`:``}${n?`${n}
`:``}]);

$response = curl_exec($ch);
if ($response === false) {
    throw new RuntimeException(curl_error($ch));
}
curl_close($ch);

echo $response;`}function T(e){let t=Object.entries(e.headers).map(([e,t])=>`    ${b(e)}: ${b(t)},`).join(`
`),n=e.body&&x(e.body),r=e.body?n?`, json=payload`:`, data=${b(e.body)}`:``;return`import requests

headers = {
${t}
}
${n?`payload = ${JSON.stringify(JSON.parse(e.body),null,2).replace(/\n/g,`
`)}
`:``}
resp = requests.${e.method.toLowerCase()}(${b(e.url)}, headers=headers${r}, timeout=15)
resp.raise_for_status()
print(resp.text)`}function E(e,t){if(!e.trim())return{output:``,error:``};let n=_(e);if(!n.url)return{output:``,error:`没解析到 URL，请检查 curl 命令`};if(Object.keys(n.form).length>0)return{output:``,error:`暂不支持 multipart 表单（-F），请改用 --data 传 JSON 或表单字符串`};switch(t){case`axios`:return{output:C(n),error:``};case`php`:return{output:w(n),error:``};case`python`:return{output:T(n),error:``};default:return{output:S(n),error:``}}}function D(){let[e,t]=d.useState(h),[n,m]=d.useState(`fetch`),g=r(),_=d.useMemo(()=>E(e,n),[e,n]);return p.jsxs(i,{title:`curl 转代码`,description:`从浏览器 Network 面板复制为 cURL，粘贴到这里直接生成各语言可运行的请求代码`,children:[p.jsxs(a,{title:`curl 命令`,action:p.jsxs(`div`,{className:`row`,children:[p.jsx(l,{variant:`ghost`,onClick:()=>t(h),children:`填入示例`}),p.jsx(l,{variant:`ghost`,onClick:()=>t(``),children:`清空`})]}),children:[p.jsx(s,{value:e,onChange:t,rows:9,placeholder:`curl 'https://api.example.com' -H 'accept: application/json'`}),p.jsx(`div`,{className:f.options,children:p.jsx(c,{value:n,onChange:m,options:[{value:`fetch`,label:`fetch`},{value:`axios`,label:`axios`},{value:`php`,label:`PHP cURL`},{value:`python`,label:`Python`}]})}),_.error&&p.jsxs(`div`,{className:f.error,children:[`✗ `,_.error]})]}),p.jsx(a,{title:`生成的代码`,action:p.jsx(l,{disabled:!_.output,onClick:async()=>{await u(_.output)?g(`已复制代码`,`success`):g(`复制失败`,`error`)},children:`复制`}),children:p.jsx(o,{value:_.output,rows:16,placeholder:`生成的请求代码会显示在这里…`})})]})}export{D as default};