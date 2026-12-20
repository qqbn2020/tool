import{a as e,i as t,o as n,t as r}from"./index-BCnN38sH.js";import{n as i,t as a}from"./Panel-BgqiNNLD.js";import{a as o,n as s,s as c,t as l}from"./Controls-bwlptMVe.js";import{t as u}from"./clipboard-CKY9DLfy.js";var d=n(e(),1),f=t(),p={node:[`node_modules`,`npm-debug.log*`,`yarn-error.log*`,`pnpm-debug.log*`,`.pnpm-store`,`.npm`,`.yarn/cache`,`coverage`],php:[`vendor`,`.phpunit.result.cache`,`storage/logs/*.log`,`storage/framework/cache/data`,`bootstrap/cache/*.php`],python:[`__pycache__`,`*.py[cod]`,`.venv`,`venv`,`.pytest_cache`,`.mypy_cache`,`.ruff_cache`,`*.egg-info`],go:[`bin`,`tmp`,`*.test`,`*.out`],java:[`target`,`.gradle`,`build`,`*.class`,`*.jar`,`!gradle/wrapper/gradle-wrapper.jar`]};function m(){let e=r(),[t,n]=d.useState(`node`),[m,h]=d.useState(`yes`),[g,_]=d.useState(`yes`),[v,y]=d.useState(`yes`),[b,x]=d.useState(`yes`),[S,C]=d.useState(`yes`),[w,T]=d.useState(`yes`),[E,D]=d.useState(`yes`),O=d.useMemo(()=>{let e=[];return m===`yes`&&e.push(`# 版本控制与 CI
.git
.gitignore
.gitattributes
.github
.gitlab-ci.yml
.husky`),e.push([`# 依赖与缓存（`+t+`）`,...p[t]].join(`
`)),E===`yes`&&e.push(`# 构建产物（镜像内重新构建）
dist
build
out
.next
.nuxt
.output
public/build`),w===`yes`&&e.push(`# 测试与覆盖率
test
tests
__tests__
__mocks__
*.spec.*
*.test.*
cypress
playwright-report`),v===`yes`&&e.push(`# 文档与素材
README.md
CHANGELOG.md
LICENSE
docs
*.md
!README.docker.md
.vscode/extensions.json`),g===`yes`&&e.push(`# 编辑器与系统文件
.idea
.vscode
*.swp
.DS_Store
Thumbs.db
*.iml`),S===`yes`&&e.push(`# 环境与密钥（绝不能进镜像）
.env
.env.*
!.env.example
*.pem
*.key
*.p12
id_rsa*
.npmrc
.docker`),b===`yes`&&e.push(`# Docker 自身
Dockerfile*
docker-compose*.yml
compose*.yaml
.dockerignore`),e.push(`# 临时文件
tmp
temp
*.log
!.gitkeep`),e.join(`

`)+`
`},[t,m,g,v,b,S,w,E]),k=d.useMemo(()=>O.split(`
`).filter(e=>e.trim()&&!e.startsWith(`#`)).length,[O]);return f.jsxs(i,{title:`.dockerignore 生成`,description:`勾选要排除的目录，减小构建上下文体积，并挡住 .env、私钥这类不该进镜像的文件`,children:[f.jsxs(a,{title:`项目类型`,children:[f.jsxs(`div`,{className:`grid2`,children:[f.jsx(s,{label:`技术栈`,children:f.jsx(c,{value:t,onChange:n,options:[{value:`node`,label:`Node / 前端`},{value:`php`,label:`PHP / Laravel`},{value:`python`,label:`Python`},{value:`go`,label:`Go`},{value:`java`,label:`Java / Gradle`}]})}),f.jsx(s,{label:`包含哪些块`,children:f.jsxs(`div`,{className:`faint`,style:{fontSize:12,lineHeight:1.7},children:[`当前已选 `,k,` 条规则`]})})]}),f.jsxs(`div`,{className:`grid2`,children:[f.jsx(s,{label:`版本控制 (.git)`,children:f.jsx(c,{value:m,onChange:h,options:[{value:`yes`,label:`排除`},{value:`no`,label:`保留`}]})}),f.jsx(s,{label:`构建产物 (dist)`,children:f.jsx(c,{value:E,onChange:D,options:[{value:`yes`,label:`排除`},{value:`no`,label:`保留`}]})})]}),f.jsxs(`div`,{className:`grid2`,children:[f.jsx(s,{label:`测试目录`,children:f.jsx(c,{value:w,onChange:T,options:[{value:`yes`,label:`排除`},{value:`no`,label:`保留`}]})}),f.jsx(s,{label:`文档与 Markdown`,children:f.jsx(c,{value:v,onChange:y,options:[{value:`yes`,label:`排除`},{value:`no`,label:`保留`}]})})]}),f.jsxs(`div`,{className:`grid2`,children:[f.jsx(s,{label:`编辑器配置`,children:f.jsx(c,{value:g,onChange:_,options:[{value:`yes`,label:`排除`},{value:`no`,label:`保留`}]})}),f.jsx(s,{label:`环境变量与密钥`,children:f.jsx(c,{value:S,onChange:C,options:[{value:`yes`,label:`排除（推荐）`},{value:`no`,label:`保留`}]})})]}),f.jsx(s,{label:`Docker 相关文件`,children:f.jsx(c,{value:b,onChange:x,options:[{value:`yes`,label:`排除`},{value:`no`,label:`保留`}]})})]}),f.jsxs(a,{title:`.dockerignore`,action:f.jsxs(`span`,{className:`chip`,children:[k,` 条规则`]}),children:[f.jsx(o,{value:O,rows:30}),f.jsx(`div`,{className:`row`,style:{marginTop:8},children:f.jsx(l,{onClick:async()=>{let t=await u(O);e(t?`已复制`:`复制失败`,t?`success`:`error`)},children:`复制`})})]}),f.jsx(a,{title:`说明`,children:f.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,lineHeight:1.9,fontSize:13},children:[f.jsx(`li`,{children:"构建上下文会先整体打包发给 Docker daemon，`node_modules` 动辄几百 MB，忽略后构建明显变快。"}),f.jsx(`li`,{children:"`.env`、`*.pem`、`.npmrc` 这类文件务必忽略，否则 `COPY . .` 会把密钥固化进镜像层，删文件也删不掉。"}),f.jsx(`li`,{children:"以 `!` 开头的规则是例外，例如 `!.env.example` 用于保留示例文件，但要求父目录未被整体排除。"}),f.jsx(`li`,{children:"Dockerfile 里用 `COPY package.json` 先装依赖的写法，需要保证 `package.json` 没被忽略。"})]})})]})}export{m as default};