import{a as e,i as t,o as n}from"./index-DQT476uB.js";import{n as r,t as i}from"./Panel-DtCLliBc.js";import{a,c as o,n as s,r as c,s as l}from"./Controls-CiMrGCSx.js";var u=n(e(),1),d=t(),f={html:``,text:``,error:``};function p(e){return e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`)}function m(){let[e,t]=u.useState(`ToolHub`),[n,m]=u.useState(`你的订单已发货`),[h,g]=u.useState(`订单号 TH20261220 已于今天上午从武汉仓发出，预计 1-2 天送达。
如有疑问可直接回复这封邮件。`),[_,v]=u.useState(`查看物流`),[y,b]=u.useState(`https://example.com/orders/TH20261220`),[x,S]=u.useState(`#2563eb`),[C,w]=u.useState(`这是一封系统通知邮件，请勿直接回复。`),[T,E]=u.useState(`600`),[D,O]=u.useState(`card`),k=u.useMemo(()=>{let t=Math.max(320,Math.min(720,Number(T)||600));if(!n.trim())return{...f,error:`标题不能为空`};let r=h.split(`
`).map(e=>e.trim()).filter(Boolean);if(r.length===0)return{...f,error:`正文不能为空`};let i=r.map(e=>`            <p style="margin:0 0 14px;font-size:15px;line-height:1.75;color:#374151;">${p(e)}</p>`).join(`
`),a=_.trim()&&y.trim()?`            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 8px;">
              <tr>
                <td align="center" bgcolor="${x}" style="border-radius:6px;">
                  <a href="${p(y.trim())}" target="_blank" style="display:inline-block;padding:12px 26px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:6px;">${p(_.trim())}</a>
                </td>
              </tr>
            </table>
            <p style="margin:0;font-size:12px;line-height:1.6;color:#9ca3af;">按钮无法点击时，复制链接到浏览器打开：<br /><a href="${p(y.trim())}" style="color:${x};text-decoration:none;word-break:break-all;">${p(y.trim())}</a></p>`:``,o=D===`card`?`      <tr>
        <td style="padding:0 32px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;border-radius:10px;border:1px solid #e5e7eb;">
            <tr>
              <td style="padding:28px 28px 8px;">
                <div style="width:44px;height:4px;background:${x};border-radius:2px;margin-bottom:20px;"></div>
                <h1 style="margin:0 0 18px;font-size:20px;line-height:1.4;color:#111827;">${p(n)}</h1>
${i}
${a}
              </td>
            </tr>
          </table>
        </td>
      </tr>`:`      <tr>
        <td style="padding:0 8px;">
          <h1 style="margin:0 0 18px;font-size:20px;line-height:1.4;color:#111827;">${p(n)}</h1>
${i}
${a}
        </td>
      </tr>`;return{html:`<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="zh-CN">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>${p(n)}</title>
</head>
<body style="margin:0;padding:0;background:#f3f4f6;">
  <!-- 外层表格负责背景色：Outlook 不支持 body 背景，必须靠 table 撑 -->
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f3f4f6;">
    <tr>
      <td align="center" style="padding:28px 12px;">
        <table role="presentation" width="${t}" cellpadding="0" cellspacing="0" border="0" style="width:${t}px;max-width:100%;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;">
          <tr>
            <td style="padding:0 8px 18px;font-size:15px;font-weight:700;color:${x};letter-spacing:0.3px;">${p(e)}</td>
          </tr>
${o}
          <tr>
            <td style="padding:22px 8px 0;font-size:12px;line-height:1.7;color:#9ca3af;">
              ${p(C)}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,text:[`${e} — ${n}`,``,...r,..._.trim()&&y.trim()?[``,`${_.trim()}：${y.trim()}`]:[],``,`--`,C].join(`
`),error:``}},[e,n,h,_,y,x,C,T,D]);return d.jsxs(r,{title:`HTML 邮件模板生成`,description:`邮件客户端只认 table 布局和内联样式：这里生成的 HTML 在 Outlook、Gmail、QQ 邮箱里都不会走形`,children:[d.jsxs(i,{title:`内容`,children:[d.jsxs(`div`,{className:`grid2`,children:[d.jsx(s,{label:`品牌 / 发件人`,children:d.jsx(c,{value:e,onChange:t,placeholder:`ToolHub`})}),d.jsx(s,{label:`标题`,children:d.jsx(c,{value:n,onChange:m,placeholder:`你的订单已发货`})})]}),d.jsx(s,{label:`正文`,hint:`一行一段，空行会被忽略`,children:d.jsx(o,{value:h,onChange:g,rows:5})}),d.jsxs(`div`,{className:`grid2`,children:[d.jsx(s,{label:`按钮文字`,hint:`留空则不显示按钮`,children:d.jsx(c,{value:_,onChange:v,placeholder:`查看物流`})}),d.jsx(s,{label:`按钮链接`,children:d.jsx(c,{value:y,onChange:b,placeholder:`https://…`})})]}),d.jsxs(`div`,{className:`grid2`,children:[d.jsx(s,{label:`主色`,children:d.jsx(c,{value:x,onChange:S,placeholder:`#2563eb`})}),d.jsx(s,{label:`邮件宽度 (px)`,hint:`600 是主流邮件客户端的舒适宽度`,children:d.jsx(c,{value:T,onChange:E,type:`number`})})]}),d.jsxs(`div`,{className:`grid2`,children:[d.jsx(s,{label:`布局`,children:d.jsx(l,{value:D,onChange:e=>O(e),options:[{value:`card`,label:`卡片（白底圆角）`},{value:`plain`,label:`极简（无卡片）`}]})}),d.jsx(s,{label:`页脚说明`,children:d.jsx(c,{value:C,onChange:w,placeholder:`这是一封系统通知邮件`})})]})]}),k.error?d.jsx(i,{title:`提示`,children:d.jsx(`div`,{style:{color:`var(--danger)`,fontSize:13},children:k.error})}):d.jsxs(d.Fragment,{children:[d.jsx(i,{title:`效果预览`,action:d.jsxs(`span`,{className:`chip`,children:[T,`px`]}),children:d.jsx(`div`,{style:{border:`1px solid var(--border)`,borderRadius:`var(--radius-md)`,overflow:`hidden`,background:`#f3f4f6`,maxHeight:460,overflowY:`auto`},children:d.jsx(`iframe`,{title:`邮件预览`,srcDoc:k.html,style:{width:`100%`,height:420,border:`none`,background:`#f3f4f6`},sandbox:``})})}),d.jsx(i,{title:`HTML`,children:d.jsx(a,{value:k.html,rows:12})}),d.jsx(i,{title:`纯文本版（必须一起发）`,children:d.jsx(a,{value:k.text,rows:7})}),d.jsx(i,{title:`避坑清单`,children:d.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,lineHeight:1.9,fontSize:13},children:[d.jsx(`li`,{children:"只能用 table 布局与内联样式：Gmail 会删 `<style>`，Outlook 用 Word 渲染引擎，flex / grid 一律失效。"}),d.jsx(`li`,{children:"图片要给绝对地址并写 `width` 属性，同时配 `alt`——默认屏蔽图片的客户端里，alt 就是文案。"}),d.jsx(`li`,{children:'宽度用 `width="600"` 属性 + `style="width:600px;max-width:100%"`，只写 CSS 的 Outlook 会撑满。'}),d.jsx(`li`,{children:"按钮用「td 加底色 + a 内 padding」，不要用 HTML 的 button 标签或 `background-image`。"}),d.jsx(`li`,{children:`纯文本版一定要发：只发 HTML 的邮件更容易被判垃圾邮件，且部分客户端默认只看纯文本。`})]})})]})]})}export{m as default};