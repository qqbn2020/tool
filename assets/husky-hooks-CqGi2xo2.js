import{a as e,i as t,o as n,t as r}from"./index-Dl6Z6xiH.js";import{n as i,t as a}from"./Panel-6Vd2TskK.js";import{a as o,c as s,n as c,s as l,t as u}from"./Controls-Ddlp3qzv.js";import{t as d}from"./clipboard-CKY9DLfy.js";var f=n(e(),1),p=t(),m=`{
  "*.{js,jsx,ts,tsx,vue}": ["eslint --fix", "prettier --write"],
  "*.{css,scss,md,json,yml,yaml}": ["prettier --write"]
}`,h=`export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'header-max-length': [2, 'always', 72],
    'subject-case': [0],
    'type-enum': [
      2,
      'always',
      ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'],
    ],
  },
}`;function g(){let e=r(),[t,n]=f.useState(`lint-staged`),[g,_]=f.useState(`yes`),[v,y]=f.useState(`yes`),[b,x]=f.useState(`test`),[S,C]=f.useState(``),w=f.useMemo(()=>{let e=[];e.push(`# 1. 安装依赖
npm i -D husky lint-staged @commitlint/cli @commitlint/config-conventional

# 2. 初始化 husky（会写入 .husky/ 并给 package.json 加 prepare 脚本）
npx husky init

# 3. 给钩子脚本加执行权限（macOS / Linux）
chmod +x .husky/*`),e.push(`# 4. package.json 需要包含
"scripts": {
  "prepare": "husky"
}`);let n=[`#!/usr/bin/env sh`];if(t===`lint-staged`&&n.push(`npx lint-staged`),t===`eslint`&&n.push(`npx eslint . --max-warnings=0`),g===`yes`&&n.push(`npx tsc --noEmit`),S.trim()&&n.push(S.trim()),e.push(`# .husky/pre-commit
${n.join(`
`)}`),t===`lint-staged`&&e.push(`# .lintstagedrc.json
${m}`),v===`yes`&&(e.push(`# .husky/commit-msg
#!/usr/bin/env sh
npx --no -- commitlint --edit "$1"`),e.push(`# commitlint.config.js
${h}`)),b!==`none`){let t=b===`test`?`npm test`:b===`build`?`npm run build`:`npm run lint`;e.push(`# .husky/pre-push
#!/usr/bin/env sh
${t}`)}return e.join(`

`)},[t,g,v,b,S]);return p.jsxs(i,{title:`Git Hooks 配置生成`,description:`生成 husky 提交钩子：提交前跑 lint-staged 与类型检查，提交信息按 Conventional Commits 校验`,children:[p.jsxs(a,{title:`钩子选项`,children:[p.jsxs(`div`,{className:`grid2`,children:[p.jsx(c,{label:`pre-commit 检查方式`,children:p.jsx(l,{value:t,onChange:n,options:[{value:`lint-staged`,label:`lint-staged（只查改动的文件）`},{value:`eslint`,label:`全量 eslint`},{value:`none`,label:`不做 lint`}]})}),p.jsx(c,{label:`pre-commit 类型检查`,children:p.jsx(l,{value:g,onChange:_,options:[{value:`yes`,label:`tsc --noEmit`},{value:`no`,label:`不检查`}]})})]}),p.jsxs(`div`,{className:`grid2`,children:[p.jsx(c,{label:`commit-msg 校验`,children:p.jsx(l,{value:v,onChange:y,options:[{value:`yes`,label:`启用 commitlint`},{value:`no`,label:`不启用`}]})}),p.jsx(c,{label:`pre-push 检查`,children:p.jsx(l,{value:b,onChange:x,options:[{value:`test`,label:`npm test`},{value:`build`,label:`npm run build`},{value:`lint`,label:`npm run lint`},{value:`none`,label:`不检查`}]})})]}),p.jsx(c,{label:`追加命令（可选）`,hint:`写进 pre-commit 末尾，一行一条`,children:p.jsx(s,{value:S,onChange:C,rows:3,placeholder:`npx stylelint '**/*.css'`})})]}),p.jsxs(a,{title:`配置与命令`,children:[p.jsx(o,{value:w,rows:26}),p.jsx(`div`,{className:`row`,style:{marginTop:8},children:p.jsx(u,{onClick:async()=>{let t=await d(w);e(t?`已复制全部配置`:`复制失败`,t?`success`:`error`)},children:`复制全部`})})]}),p.jsx(a,{title:`说明`,children:p.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,lineHeight:1.9,fontSize:13},children:[p.jsx(`li`,{children:`husky v9 起钩子脚本不再需要 husky.sh 的 source 头部，直接写命令即可。`}),p.jsx(`li`,{children:"钩子脚本没有执行权限时会静默跳过，`chmod +x .husky/*` 别漏；Windows 上靠 git 的 core.fileMode 处理。"}),p.jsx(`li`,{children:"`lint-staged` 只处理暂存区文件，配合 `eslint --fix` 能自动修掉大部分格式问题，比全量检查快一个数量级。"}),p.jsx(`li`,{children:"想临时跳过钩子用 `git commit --no-verify`，但别养成习惯，CI 里仍应跑同样的检查。"})]})})]})}export{g as default};