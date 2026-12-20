import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'

const SLUG = /^[a-z0-9]([-a-z0-9]*[a-z0-9])?$/

export default function K8sYamlTool() {
  const [name, setName] = useState('toolhub-web')
  const [namespace, setNamespace] = useState('default')
  const [image, setImage] = useState('ghcr.io/qqbn2020/toolhub:1.0.0')
  const [replicas, setReplicas] = useState('2')
  const [port, setPort] = useState('80')
  const [serviceType, setServiceType] = useState('ClusterIP')
  const [domain, setDomain] = useState('tools.example.com')
  const [cpuReq, setCpuReq] = useState('100m')
  const [cpuLim, setCpuLim] = useState('500m')
  const [memReq, setMemReq] = useState('128Mi')
  const [memLim, setMemLim] = useState('512Mi')
  const [env, setEnv] = useState('NODE_ENV=production\nTZ=Asia/Shanghai')
  const [withIngress, setWithIngress] = useState('yes')
  const [withProbe, setWithProbe] = useState('yes')

  const output = useMemo(() => {
    const app = name.trim()
    if (!SLUG.test(app)) return '应用名必须是小写字母、数字与中划线，且不能以中划线开头结尾'
    const ns = namespace.trim() || 'default'
    const containerPort = Number(port) || 80
    const rp = Math.max(1, Math.min(50, Number(replicas) || 1))
    const envLines = env
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const index = line.indexOf('=')
        if (index <= 0) return `            - name: ${line}\n              value: ""`
        return `            - name: ${line.slice(0, index).trim()}\n              value: ${JSON.stringify(line.slice(index + 1).trim())}`
      })
      .join('\n')

    const probes = withProbe === 'yes'
      ? `          readinessProbe:
            httpGet:
              path: /
              port: ${containerPort}
            initialDelaySeconds: 5
            periodSeconds: 10
          livenessProbe:
            httpGet:
              path: /
              port: ${containerPort}
            initialDelaySeconds: 20
            periodSeconds: 20
`
      : ''

    const deployment = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: ${app}
  namespace: ${ns}
  labels:
    app: ${app}
spec:
  replicas: ${rp}
  revisionHistoryLimit: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: ${app}
  template:
    metadata:
      labels:
        app: ${app}
    spec:
      containers:
        - name: ${app}
          image: ${image.trim()}
          imagePullPolicy: IfNotPresent
          ports:
            - containerPort: ${containerPort}
          resources:
            requests:
              cpu: ${cpuReq.trim()}
              memory: ${memReq.trim()}
            limits:
              cpu: ${cpuLim.trim()}
              memory: ${memLim.trim()}
${envLines ? `          env:\n${envLines}\n` : ''}${probes}`

    const service = `apiVersion: v1
kind: Service
metadata:
  name: ${app}
  namespace: ${ns}
spec:
  type: ${serviceType}
  selector:
    app: ${app}
  ports:
    - name: http
      port: ${containerPort}
      targetPort: ${containerPort}
      protocol: TCP
`

    const ingress = withIngress === 'yes'
      ? `---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: ${app}
  namespace: ${ns}
  annotations:
    nginx.ingress.kubernetes.io/proxy-body-size: 20m
spec:
  ingressClassName: nginx
  rules:
    - host: ${domain.trim() || 'example.com'}
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: ${app}
                port:
                  number: ${containerPort}
  tls:
    - hosts:
        - ${domain.trim() || 'example.com'}
      secretName: ${app}-tls
`
      : ''

    return `${deployment}---
${service}${ingress ? `---\n${ingress}` : ''}`
  }, [name, namespace, image, replicas, port, serviceType, domain, cpuReq, cpuLim, memReq, memLim, env, withIngress, withProbe])

  const commands = `# 首次部署（先建命名空间，若已存在会报 AlreadyExists，可忽略）
kubectl create namespace ${namespace.trim() || 'default'} --dry-run=client -o yaml | kubectl apply -f -

kubectl apply -f deploy.yaml
kubectl rollout status deployment/${name.trim() || 'app'} -n ${namespace.trim() || 'default'} --timeout=120s
kubectl get pods -n ${namespace.trim() || 'default'} -l app=${name.trim() || 'app'} -o wide

# 回滚到上一版本
kubectl rollout undo deployment/${name.trim() || 'app'} -n ${namespace.trim() || 'default'}

# 排查
kubectl describe pod -n ${namespace.trim() || 'default'} -l app=${name.trim() || 'app'}
kubectl logs -n ${namespace.trim() || 'default'} -l app=${name.trim() || 'app'} --tail=100 -f`

  return (
    <ToolLayout
      title="Kubernetes 清单生成"
      description="填应用名和镜像，直接产出 Deployment + Service + Ingress，含滚动更新、健康检查与资源限制"
    >
      <Panel title="基本信息">
        <div className="grid2">
          <Field label="应用名" hint="小写字母 / 数字 / 中划线，同时用作 Deployment 与 Service 名">
            <Input value={name} onChange={setName} placeholder="toolhub-web" />
          </Field>
          <Field label="命名空间">
            <Input value={namespace} onChange={setNamespace} placeholder="default" />
          </Field>
        </div>
        <Field label="镜像" hint="建议固定 tag 或 digest，不要用 latest">
          <Input value={image} onChange={setImage} placeholder="ghcr.io/org/app:1.0.0" />
        </Field>
        <div className="grid2">
          <Field label="副本数">
            <Input value={replicas} onChange={setReplicas} type="number" min={1} max={50} />
          </Field>
          <Field label="容器端口">
            <Input value={port} onChange={setPort} type="number" />
          </Field>
        </div>
      </Panel>

      <Panel title="资源与探针">
        <div className="grid2">
          <Field label="CPU requests">
            <Input value={cpuReq} onChange={setCpuReq} placeholder="100m" />
          </Field>
          <Field label="CPU limits">
            <Input value={cpuLim} onChange={setCpuLim} placeholder="500m" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="内存 requests">
            <Input value={memReq} onChange={setMemReq} placeholder="128Mi" />
          </Field>
          <Field label="内存 limits">
            <Input value={memLim} onChange={setMemLim} placeholder="512Mi" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="健康检查" hint="HTTP GET / 的 readiness + liveness 探针">
            <Select
              value={withProbe}
              onChange={setWithProbe}
              options={[
                { value: 'yes', label: '生成探针（推荐）' },
                { value: 'no', label: '不要探针' },
              ]}
            />
          </Field>
          <Field label="环境变量" hint="一行一个 KEY=VALUE">
            <TextBox value={env} onChange={setEnv} rows={3} />
          </Field>
        </div>
      </Panel>

      <Panel title="对外访问">
        <div className="grid2">
          <Field label="Service 类型">
            <Select
              value={serviceType}
              onChange={setServiceType}
              options={[
                { value: 'ClusterIP', label: 'ClusterIP（仅集群内）' },
                { value: 'NodePort', label: 'NodePort（节点端口）' },
                { value: 'LoadBalancer', label: 'LoadBalancer（云负载均衡）' },
              ]}
            />
          </Field>
          <Field label="Ingress">
            <Select
              value={withIngress}
              onChange={setWithIngress}
              options={[
                { value: 'yes', label: '生成 Ingress + TLS' },
                { value: 'no', label: '不需要' },
              ]}
            />
          </Field>
        </div>
        {withIngress === 'yes' && (
          <Field label="域名" hint="需要 DNS 已解析到 Ingress 控制器，证书 secret 需自行创建（或交给 cert-manager）">
            <Input value={domain} onChange={setDomain} placeholder="tools.example.com" />
          </Field>
        )}
      </Panel>

      <Panel title="YAML">
        <ResultBox value={output} rows={20} />
      </Panel>

      <Panel title="kubectl 命令">
        <ResultBox value={commands} rows={9} />
      </Panel>

      <Panel title="部署提醒">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>`limits.memory` 被超过时容器会被 OOMKilled；`requests` 决定调度，宁可先小后调，别一上来写 4Gi。</li>
          <li>`maxUnavailable: 0` + `maxSurge: 1` 是零中断滚动更新的常用组合，代价是需要多一份临时资源。</li>
          <li>探针的 `initialDelaySeconds` 要大于应用最慢启动时间，否则会陷入「启动中被杀」的循环。</li>
          <li>TLS secret 缺失时 Ingress 不会报错但证书不生效，用 `kubectl describe ingress` 看 Events。</li>
          <li>改完镜像 tag 后 `kubectl apply` 会自动触发滚动更新；只改 ConfigMap 不会，需要 `rollout restart`。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
