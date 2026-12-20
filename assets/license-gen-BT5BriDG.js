import{a as e,i as t,o as n}from"./index-CQwwT3MO.js";import{n as r,t as i}from"./Panel-BcwpMtVG.js";import{a,n as o,r as s,s as c}from"./Controls-C8UpyiYa.js";var l=n(e(),1),u=t(),d={MIT:{name:`MIT`,summary:`最宽松的许可之一：可商用、可闭源修改，只需保留版权声明与许可声明。`,use:`库、脚手架、开源工具的事实默认选择，GitHub 上占比最高。`,warning:`协议正文不授予专利许可，也不提供任何担保；专利敏感项目可考虑 Apache-2.0。`,body:(e,t)=>`MIT License

Copyright (c) ${e} ${t}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`},"BSD-2":{name:`BSD 2-Clause`,summary:`与 MIT 接近，条款更短，同样要求保留版权与免责声明。`,use:`希望文本更精简、又不想用 MIT 的项目（Go 生态里常见）。`,warning:`同样不含专利授权条款。`,body:(e,t)=>`BSD 2-Clause License

Copyright (c) ${e}, ${t}
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.`},"BSD-3":{name:`BSD 3-Clause`,summary:`在 BSD-2 基础上多加一条：不得用原作者或贡献者名义为衍生产品背书。`,use:`希望禁止「蹭作者名气做宣传」的项目（不少老牌框架用它）。`,warning:`条款 3 常被误删，删掉后就退化成 BSD-2 了。`,body:(e,t)=>`BSD 3-Clause License

Copyright (c) ${e}, ${t}
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors
   may be used to endorse or promote products derived from this software
   without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.`},ISC:{name:`ISC`,summary:`功能等价于 MIT，但正文更短，用词更直接（OpenBSD、npm 生态大量使用）。`,use:`喜欢极简条款、又需要 MIT 级宽松度的项目。`,warning:`国内项目里较少见，部分企业法务审核时会多问一句。`,body:(e,t)=>`ISC License

Copyright (c) ${e} ${t}

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.`},"0BSD":{name:`0BSD`,summary:`比 MIT 还宽：连保留版权声明都不要求，可当作「公共领域等价物」。`,use:`希望别人拿去做任何事都不需要署名的小工具、代码片段。`,warning:`放弃署名权后很难证明作者身份，商业项目里也少见，谨慎用于有商业价值的作品。`,body:(e,t)=>`BSD Zero Clause License

Copyright (c) ${e} ${t}

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.`},UNLICENSE:{name:`The Unlicense`,summary:`明确声明放弃著作权，把作品投入公共领域，任何人可为任何目的使用。`,use:`示例代码、脚本片段、希望零门槛复用的作品。`,warning:`部分国家（含中国）法律下「放弃著作权」的效力存在争议，企业项目仍偏向 MIT。`,body:(e,t)=>`This is free and unencumbered software released into the public domain.

Anyone is free to copy, modify, publish, use, compile, sell, or distribute this
software, either in source code form or as a compiled binary, for any purpose,
commercial or non-commercial, and by any means.

In jurisdictions that recognize copyright laws, the author or authors of this
software dedicate any and all copyright interest in the software to the public
domain. We make this dedication for the benefit of the public at large and to
the detriment of our heirs and successors. We intend this dedication to be an
overt act of relinquishment in perpetuity of all present and future rights to
this software under copyright law.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN
ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

For more information, please refer to <https://unlicense.org>

Released by ${t}, ${e}.`}};function f(){let[e,t]=l.useState(`MIT`),[n,f]=l.useState(`2026`),[p,m]=l.useState(`Your Name`),h=d[e],g=l.useMemo(()=>h.body(n.trim()||`2026`,p.trim()||`Your Name`),[h,n,p]),_=`"license": "${e===`UNLICENSE`?`Unlicense`:e}",`;return u.jsxs(r,{title:`开源许可证生成`,description:`填年份与作者即可得到完整 LICENSE 正文，避免只写「本项目采用 MIT 协议」却忘了贴正文`,children:[u.jsxs(i,{title:`选择许可`,children:[u.jsx(o,{label:`许可证`,children:u.jsx(c,{value:e,onChange:e=>t(e),grow:!0,options:Object.keys(d).map(e=>({value:e,label:d[e].name}))})}),u.jsxs(`div`,{className:`grid2`,children:[u.jsx(o,{label:`年份`,children:u.jsx(s,{value:n,onChange:f,placeholder:`2026`})}),u.jsx(o,{label:`版权所有者`,hint:`个人姓名、公司名或组织名`,children:u.jsx(s,{value:p,onChange:m,placeholder:`Your Name`})})]})]}),u.jsx(i,{title:`LICENSE 正文`,children:u.jsx(a,{value:g,rows:20})}),u.jsx(i,{title:`package.json 字段`,children:u.jsx(a,{value:_,rows:2})}),u.jsx(i,{title:`这份协议意味着什么`,children:u.jsx(`table`,{className:`data-table`,children:u.jsxs(`tbody`,{children:[u.jsxs(`tr`,{children:[u.jsx(`td`,{style:{width:90},children:`要点`}),u.jsx(`td`,{children:h.summary})]}),u.jsxs(`tr`,{children:[u.jsx(`td`,{children:`适用场景`}),u.jsx(`td`,{children:h.use})]}),u.jsxs(`tr`,{children:[u.jsx(`td`,{children:`注意`}),u.jsx(`td`,{children:h.warning})]})]})})}),u.jsxs(i,{title:`常见许可速览`,children:[u.jsxs(`table`,{className:`data-table`,children:[u.jsx(`thead`,{children:u.jsxs(`tr`,{children:[u.jsx(`th`,{children:`许可`}),u.jsx(`th`,{children:`商用`}),u.jsx(`th`,{children:`可闭源`}),u.jsx(`th`,{children:`需署名`}),u.jsx(`th`,{children:`含专利授权`})]})}),u.jsxs(`tbody`,{children:[u.jsxs(`tr`,{children:[u.jsx(`td`,{children:`MIT`}),u.jsx(`td`,{children:`可以`}),u.jsx(`td`,{children:`可以`}),u.jsx(`td`,{children:`需要`}),u.jsx(`td`,{children:`无`})]}),u.jsxs(`tr`,{children:[u.jsx(`td`,{children:`BSD-3`}),u.jsx(`td`,{children:`可以`}),u.jsx(`td`,{children:`可以`}),u.jsx(`td`,{children:`需要`}),u.jsx(`td`,{children:`无`})]}),u.jsxs(`tr`,{children:[u.jsx(`td`,{children:`Apache-2.0`}),u.jsx(`td`,{children:`可以`}),u.jsx(`td`,{children:`可以`}),u.jsx(`td`,{children:`需要`}),u.jsx(`td`,{children:`有`})]}),u.jsxs(`tr`,{children:[u.jsx(`td`,{children:`MPL-2.0`}),u.jsx(`td`,{children:`可以`}),u.jsx(`td`,{children:`可以（改动文件需开源）`}),u.jsx(`td`,{children:`需要`}),u.jsx(`td`,{children:`有`})]}),u.jsxs(`tr`,{children:[u.jsx(`td`,{children:`LGPL-3.0`}),u.jsx(`td`,{children:`可以`}),u.jsx(`td`,{children:`动态链接可以`}),u.jsx(`td`,{children:`需要`}),u.jsx(`td`,{children:`有`})]}),u.jsxs(`tr`,{children:[u.jsx(`td`,{children:`GPL-3.0`}),u.jsx(`td`,{children:`可以`}),u.jsx(`td`,{children:`不可以`}),u.jsx(`td`,{children:`需要`}),u.jsx(`td`,{children:`有`})]}),u.jsxs(`tr`,{children:[u.jsx(`td`,{children:`AGPL-3.0`}),u.jsx(`td`,{children:`可以`}),u.jsx(`td`,{children:`不可以（含 SaaS）`}),u.jsx(`td`,{children:`需要`}),u.jsx(`td`,{children:`有`})]})]})]}),u.jsx(`div`,{className:`faint`,style:{fontSize:12,marginTop:8,lineHeight:1.8},children:`Apache-2.0、GPL、AGPL、MPL 的正文都很长（十几 KB），本工具不内嵌以免出现删改，直接取官方文本即可（Apache 官网 / GNU 官网）。本页只生成短小的宽松型许可全文。`})]})]})}export{f as default};