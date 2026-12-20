import{a as e,i as t,o as n}from"./index-CuufarIo.js";import{n as r,t as i}from"./Panel-Deg1PEj6.js";import{a,c as o,n as s,r as c,s as l}from"./Controls-DpVmCZjC.js";var u=n(e(),1),d=t();function f(){let[e,t]=u.useState(`false`),[n,f]=u.useState(`true`),[p,m]=u.useState(`100`),[h,g]=u.useState(`2`),[_,v]=u.useState(`false`),[y,b]=u.useState(`all`),[x,S]=u.useState(`true`),[C,w]=u.useState(`always`),[T,E]=u.useState(`lf`),[D,O]=u.useState(`false`),[k,A]=u.useState(`dist
node_modules
coverage
*.min.js
pnpm-lock.yaml`),j=e=>e===`true`,M=u.useMemo(()=>{let t={semi:j(e),singleQuote:j(n),printWidth:Math.max(40,Math.min(200,Number(p)||100)),tabWidth:Math.max(1,Math.min(8,Number(h)||2)),useTabs:j(_),trailingComma:y,bracketSpacing:j(x),arrowParens:C,endOfLine:T,jsxSingleQuote:j(D)};return JSON.stringify(t,null,2)},[e,n,p,h,_,y,x,C,T,D]),N=k.split(`
`).map(e=>e.trim()).filter(Boolean).join(`
`);return d.jsxs(r,{title:`Prettier 配置生成`,description:`把「分号、单引号、打印宽度」这些争论变成一份 JSON，输出 .prettierrc 与 .prettierignore`,children:[d.jsxs(i,{title:`风格选项`,children:[d.jsxs(`div`,{className:`grid2`,children:[d.jsx(s,{label:`分号`,hint:`semi`,children:d.jsx(l,{value:e,onChange:e=>t(e),options:[{value:`true`,label:`保留分号 (true)`},{value:`false`,label:`去掉分号 (false)`}]})}),d.jsx(s,{label:`字符串引号`,hint:`singleQuote`,children:d.jsx(l,{value:n,onChange:e=>f(e),options:[{value:`true`,label:`单引号 (true)`},{value:`false`,label:`双引号 (false)`}]})})]}),d.jsxs(`div`,{className:`grid2`,children:[d.jsx(s,{label:`打印宽度`,hint:`超过就折行，80–120 之间比较常见`,children:d.jsx(c,{value:p,onChange:m,type:`number`,min:40,max:200})}),d.jsx(s,{label:`缩进宽度`,children:d.jsx(c,{value:h,onChange:g,type:`number`,min:1,max:8})})]}),d.jsxs(`div`,{className:`grid2`,children:[d.jsx(s,{label:`用 Tab 缩进`,hint:`useTabs`,children:d.jsx(l,{value:_,onChange:e=>v(e),options:[{value:`false`,label:`空格 (false)`},{value:`true`,label:`Tab (true)`}]})}),d.jsx(s,{label:`尾随逗号`,hint:`trailingComma，ES5 更保守`,children:d.jsx(l,{value:y,onChange:e=>b(e),options:[{value:`all`,label:`全部 (all)`},{value:`es5`,label:`仅 ES5 (es5)`},{value:`none`,label:`不要 (none)`}]})})]}),d.jsxs(`div`,{className:`grid2`,children:[d.jsx(s,{label:`对象括号空格`,hint:`bracketSpacing：{ a: 1 }`,children:d.jsx(l,{value:x,onChange:e=>S(e),options:[{value:`true`,label:`{ a: 1 }`},{value:`false`,label:`{a: 1}`}]})}),d.jsx(s,{label:`箭头函数参数括号`,hint:`arrowParens`,children:d.jsx(l,{value:C,onChange:e=>w(e),options:[{value:`always`,label:`(x) => x`},{value:`avoid`,label:`x => x`}]})})]}),d.jsxs(`div`,{className:`grid2`,children:[d.jsx(s,{label:`JSX 属性引号`,children:d.jsx(l,{value:D,onChange:e=>O(e),options:[{value:`false`,label:`双引号 (false)`},{value:`true`,label:`单引号 (true)`}]})}),d.jsx(s,{label:`换行符`,hint:`团队跨平台时统一 lf，别留 auto`,children:d.jsx(l,{value:T,onChange:E,options:[{value:`lf`,label:`lf（Unix / 推荐）`},{value:`crlf`,label:`crlf（Windows）`},{value:`auto`,label:`auto（随文件）`}]})})]})]}),d.jsx(i,{title:`.prettierrc`,children:d.jsx(a,{value:M,rows:13})}),d.jsxs(i,{title:`.prettierignore`,children:[d.jsx(s,{label:`忽略路径`,hint:`一行一个，支持 glob`,children:d.jsx(o,{value:k,onChange:A,rows:6})}),d.jsx(a,{value:N,rows:6})]}),d.jsx(i,{title:`命令`,children:d.jsx(a,{value:`# 安装（选一个）
npm i -D prettier
# pnpm add -D prettier
# yarn add -D prettier

# 格式化全部文件
npx prettier --write .

# 只检查不改动（放在 CI 里）
npx prettier --check .

# 只格式化暂存文件（配合 lint-staged）
npx prettier --write $(git diff --name-only --cached --diff-filter=ACMR)

# 与 ESLint 共存时，把「风格类规则」交给 Prettier
npm i -D eslint-config-prettier`,rows:14})}),d.jsx(i,{title:`容易踩的坑`,children:d.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,lineHeight:1.9,fontSize:13},children:[d.jsx(`li`,{children:"Prettier 与 ESLint 的风格规则会互相打架：用 `eslint-config-prettier` 关掉 ESLint 的格式类规则。"}),d.jsx(`li`,{children:"`endOfLine: auto` 会让 Windows 上产生的 CRLF 文件在 Linux CI 里报 `--check` 失败，统一 `lf` 更省事。"}),d.jsx(`li`,{children:"`printWidth` 不是硬限制：长字符串、长 import 该超还是会超，别指望它压到 80。"}),d.jsx(`li`,{children:`Prettier 格式化 Markdown 会重排表格与列表缩进，仓库里已有大量文档时先在单独提交里跑一次。`}),d.jsx(`li`,{children:`编辑器插件要在项目根目录找到配置文件才生效，嵌套子项目记得也在子目录放一份。`})]})})]})}export{f as default};