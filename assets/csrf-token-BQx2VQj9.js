import{a as e,i as t,o as n,t as r}from"./index-CbXG_JFM.js";import{n as i,t as a}from"./Panel-BjYxnMol.js";import{a as o,n as s,o as c,r as l,t as u}from"./Controls-CrYw3FbF.js";import{t as d}from"./clipboard-CKY9DLfy.js";var f=n(e(),1),p=t(),m=e=>[...new Uint8Array(e)].map(e=>e.toString(16).padStart(2,`0`)).join(``);function h(){let[e,t]=f.useState(``),[n,h]=f.useState(`32`),[g,_]=f.useState(`_csrf`),[v,y]=f.useState(`csrf_token`),[b,x]=f.useState(`php`),S=r(),C=()=>{let e=Math.max(16,Math.min(64,Number(n)||32)),r=new Uint8Array(e);crypto.getRandomValues(r),t(m(r.buffer))};f.useEffect(()=>{C()},[]);let w={php:`<?php
// 生成（session 里存一份）
$_SESSION['${g}'] = bin2hex(random_bytes(${Number(n)||32}));
?>
<input type="hidden" name="${g}" value="<?= $_SESSION['${g}'] ?>">

// 校验（用 hash_equals 防时序攻击）
if (!hash_equals($_SESSION['${g}'] ?? '', $_POST['${g}'] ?? '')) {
    http_response_code(419);
    exit('CSRF token mismatch');
}`,node:`// express + cookie-parser
const crypto = require('crypto');
app.use((req, res, next) => {
  if (!req.cookies['${v}']) {
    res.cookie('${v}', crypto.randomBytes(${Number(n)||32}).toString('hex'), {
      httpOnly: false, sameSite: 'lax', secure: true,
    });
  }
  next();
});
// 校验：双提交 Cookie，比较 header 与 cookie
const header = req.get('x-csrf-token');
if (!header || header !== req.cookies['${v}']) return res.status(403).end();`,html:`<form method="post" action="/submit">
  <input type="hidden" name="${g}" value="${e}">
  <input type="text" name="title">
  <button type="submit">提交</button>
</form>`}[b];return p.jsxs(i,{title:`CSRF Token 生成`,description:`生成加密安全的随机 token，并给出表单隐藏域、PHP 校验、Node 双提交 Cookie 三套代码骨架。Token 只在浏览器生成，不联网。`,children:[p.jsxs(a,{title:`参数`,children:[p.jsxs(`div`,{className:`grid2`,children:[p.jsx(s,{label:`随机字节数`,children:p.jsx(c,{value:n,onChange:h,options:[{value:`16`,label:`16 字节`},{value:`32`,label:`32 字节`},{value:`48`,label:`48 字节`}]})}),p.jsx(s,{label:`表单字段名`,children:p.jsx(l,{value:g,onChange:_,placeholder:`_csrf`,ariaLabel:`表单字段名`})}),p.jsx(s,{label:`Cookie 名`,children:p.jsx(l,{value:v,onChange:y,placeholder:`csrf_token`,ariaLabel:`Cookie 名`})}),p.jsx(s,{label:`代码版本`,children:p.jsx(c,{value:b,onChange:e=>x(e),options:[{value:`php`,label:`PHP`},{value:`node`,label:`Node`},{value:`html`,label:`HTML`}]})})]}),p.jsxs(`div`,{className:`row`,style:{marginTop:12,gap:10,flexWrap:`wrap`},children:[p.jsx(u,{onClick:C,children:`重新生成`}),p.jsxs(`span`,{className:`chip mono`,children:[e.length,` 个十六进制字符`]})]})]}),p.jsx(a,{title:`Token`,action:p.jsx(u,{onClick:()=>{d(e),S(`已复制`,`success`)},children:`复制`}),children:p.jsx(o,{value:e,rows:3})}),p.jsx(a,{title:`代码片段`,action:p.jsx(u,{variant:`ghost`,onClick:()=>{d(w),S(`已复制代码`,`success`)},children:`复制代码`}),children:p.jsx(o,{value:w,rows:20})}),p.jsx(a,{title:`要点`,children:p.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,lineHeight:1.9},children:[p.jsx(`li`,{children:`Token 必须每次会话（或每次表单）重新生成，且与用户会话绑定，否则攻击者能自己取一个来用。`}),p.jsx(`li`,{children:"比较时用常数时间函数（PHP `hash_equals`、Node `crypto.timingSafeEqual`），普通 `===` 会泄露前缀信息。"}),p.jsx(`li`,{children:`SameSite=Lax/Strict 能挡掉大部分跨站表单提交，是 CSRF 的第一道防线，但老浏览器不支持。`}),p.jsx(`li`,{children:`纯前端 SPA 若用 Bearer Token 而非 Cookie，天然不受 CSRF 影响；一旦用 Cookie 存凭证就必须加防护。`})]})})]})}export{h as default};