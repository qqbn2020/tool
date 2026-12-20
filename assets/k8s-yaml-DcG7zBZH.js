import{a as e,i as t,o as n}from"./index-BGRFfFAc.js";import{n as r,t as i}from"./Panel-8iMPykS7.js";import{a,c as o,n as s,r as c,s as l}from"./Controls-C6i4X8GD.js";var u=n(e(),1),d=t(),f=/^[a-z0-9]([-a-z0-9]*[a-z0-9])?$/;function p(){let[e,t]=u.useState(`toolhub-web`),[n,p]=u.useState(`default`),[m,h]=u.useState(`ghcr.io/qqbn2020/toolhub:1.0.0`),[g,_]=u.useState(`2`),[v,y]=u.useState(`80`),[b,x]=u.useState(`ClusterIP`),[S,C]=u.useState(`tools.example.com`),[w,T]=u.useState(`100m`),[E,D]=u.useState(`500m`),[O,k]=u.useState(`128Mi`),[A,j]=u.useState(`512Mi`),[M,N]=u.useState(`NODE_ENV=production
TZ=Asia/Shanghai`),[P,F]=u.useState(`yes`),[I,L]=u.useState(`yes`),R=u.useMemo(()=>{let t=e.trim();if(!f.test(t))return`应用名必须是小写字母、数字与中划线，且不能以中划线开头结尾`;let r=n.trim()||`default`,i=Number(v)||80,a=Math.max(1,Math.min(50,Number(g)||1)),o=M.split(`
`).map(e=>e.trim()).filter(Boolean).map(e=>{let t=e.indexOf(`=`);return t<=0?`            - name: ${e}
              value: ""`:`            - name: ${e.slice(0,t).trim()}
              value: ${JSON.stringify(e.slice(t+1).trim())}`}).join(`
`),s=I===`yes`?`          readinessProbe:
            httpGet:
              path: /
              port: ${i}
            initialDelaySeconds: 5
            periodSeconds: 10
          livenessProbe:
            httpGet:
              path: /
              port: ${i}
            initialDelaySeconds: 20
            periodSeconds: 20
`:``,c=`apiVersion: apps/v1
kind: Deployment
metadata:
  name: ${t}
  namespace: ${r}
  labels:
    app: ${t}
spec:
  replicas: ${a}
  revisionHistoryLimit: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: ${t}
  template:
    metadata:
      labels:
        app: ${t}
    spec:
      containers:
        - name: ${t}
          image: ${m.trim()}
          imagePullPolicy: IfNotPresent
          ports:
            - containerPort: ${i}
          resources:
            requests:
              cpu: ${w.trim()}
              memory: ${O.trim()}
            limits:
              cpu: ${E.trim()}
              memory: ${A.trim()}
${o?`          env:
${o}
`:``}${s}`,l=`apiVersion: v1
kind: Service
metadata:
  name: ${t}
  namespace: ${r}
spec:
  type: ${b}
  selector:
    app: ${t}
  ports:
    - name: http
      port: ${i}
      targetPort: ${i}
      protocol: TCP
`,u=P===`yes`?`---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: ${t}
  namespace: ${r}
  annotations:
    nginx.ingress.kubernetes.io/proxy-body-size: 20m
spec:
  ingressClassName: nginx
  rules:
    - host: ${S.trim()||`example.com`}
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: ${t}
                port:
                  number: ${i}
  tls:
    - hosts:
        - ${S.trim()||`example.com`}
      secretName: ${t}-tls
`:``;return`${c}---
${l}${u?`---
${u}`:``}`},[e,n,m,g,v,b,S,w,E,O,A,M,P,I]),z=`# 首次部署（先建命名空间，若已存在会报 AlreadyExists，可忽略）
kubectl create namespace ${n.trim()||`default`} --dry-run=client -o yaml | kubectl apply -f -

kubectl apply -f deploy.yaml
kubectl rollout status deployment/${e.trim()||`app`} -n ${n.trim()||`default`} --timeout=120s
kubectl get pods -n ${n.trim()||`default`} -l app=${e.trim()||`app`} -o wide

# 回滚到上一版本
kubectl rollout undo deployment/${e.trim()||`app`} -n ${n.trim()||`default`}

# 排查
kubectl describe pod -n ${n.trim()||`default`} -l app=${e.trim()||`app`}
kubectl logs -n ${n.trim()||`default`} -l app=${e.trim()||`app`} --tail=100 -f`;return d.jsxs(r,{title:`Kubernetes 清单生成`,description:`填应用名和镜像，直接产出 Deployment + Service + Ingress，含滚动更新、健康检查与资源限制`,children:[d.jsxs(i,{title:`基本信息`,children:[d.jsxs(`div`,{className:`grid2`,children:[d.jsx(s,{label:`应用名`,hint:`小写字母 / 数字 / 中划线，同时用作 Deployment 与 Service 名`,children:d.jsx(c,{value:e,onChange:t,placeholder:`toolhub-web`})}),d.jsx(s,{label:`命名空间`,children:d.jsx(c,{value:n,onChange:p,placeholder:`default`})})]}),d.jsx(s,{label:`镜像`,hint:`建议固定 tag 或 digest，不要用 latest`,children:d.jsx(c,{value:m,onChange:h,placeholder:`ghcr.io/org/app:1.0.0`})}),d.jsxs(`div`,{className:`grid2`,children:[d.jsx(s,{label:`副本数`,children:d.jsx(c,{value:g,onChange:_,type:`number`,min:1,max:50})}),d.jsx(s,{label:`容器端口`,children:d.jsx(c,{value:v,onChange:y,type:`number`})})]})]}),d.jsxs(i,{title:`资源与探针`,children:[d.jsxs(`div`,{className:`grid2`,children:[d.jsx(s,{label:`CPU requests`,children:d.jsx(c,{value:w,onChange:T,placeholder:`100m`})}),d.jsx(s,{label:`CPU limits`,children:d.jsx(c,{value:E,onChange:D,placeholder:`500m`})})]}),d.jsxs(`div`,{className:`grid2`,children:[d.jsx(s,{label:`内存 requests`,children:d.jsx(c,{value:O,onChange:k,placeholder:`128Mi`})}),d.jsx(s,{label:`内存 limits`,children:d.jsx(c,{value:A,onChange:j,placeholder:`512Mi`})})]}),d.jsxs(`div`,{className:`grid2`,children:[d.jsx(s,{label:`健康检查`,hint:`HTTP GET / 的 readiness + liveness 探针`,children:d.jsx(l,{value:I,onChange:L,options:[{value:`yes`,label:`生成探针（推荐）`},{value:`no`,label:`不要探针`}]})}),d.jsx(s,{label:`环境变量`,hint:`一行一个 KEY=VALUE`,children:d.jsx(o,{value:M,onChange:N,rows:3})})]})]}),d.jsxs(i,{title:`对外访问`,children:[d.jsxs(`div`,{className:`grid2`,children:[d.jsx(s,{label:`Service 类型`,children:d.jsx(l,{value:b,onChange:x,options:[{value:`ClusterIP`,label:`ClusterIP（仅集群内）`},{value:`NodePort`,label:`NodePort（节点端口）`},{value:`LoadBalancer`,label:`LoadBalancer（云负载均衡）`}]})}),d.jsx(s,{label:`Ingress`,children:d.jsx(l,{value:P,onChange:F,options:[{value:`yes`,label:`生成 Ingress + TLS`},{value:`no`,label:`不需要`}]})})]}),P===`yes`&&d.jsx(s,{label:`域名`,hint:`需要 DNS 已解析到 Ingress 控制器，证书 secret 需自行创建（或交给 cert-manager）`,children:d.jsx(c,{value:S,onChange:C,placeholder:`tools.example.com`})})]}),d.jsx(i,{title:`YAML`,children:d.jsx(a,{value:R,rows:20})}),d.jsx(i,{title:`kubectl 命令`,children:d.jsx(a,{value:z,rows:9})}),d.jsx(i,{title:`部署提醒`,children:d.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,lineHeight:1.9,fontSize:13},children:[d.jsx(`li`,{children:"`limits.memory` 被超过时容器会被 OOMKilled；`requests` 决定调度，宁可先小后调，别一上来写 4Gi。"}),d.jsx(`li`,{children:"`maxUnavailable: 0` + `maxSurge: 1` 是零中断滚动更新的常用组合，代价是需要多一份临时资源。"}),d.jsx(`li`,{children:"探针的 `initialDelaySeconds` 要大于应用最慢启动时间，否则会陷入「启动中被杀」的循环。"}),d.jsx(`li`,{children:"TLS secret 缺失时 Ingress 不会报错但证书不生效，用 `kubectl describe ingress` 看 Events。"}),d.jsx(`li`,{children:"改完镜像 tag 后 `kubectl apply` 会自动触发滚动更新；只改 ConfigMap 不会，需要 `rollout restart`。"})]})})]})}export{p as default};