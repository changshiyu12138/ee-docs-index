# eeidx-sync Worker

GitHub OAuth 授权码流程与 GitHub API 代理。Token 只保存在 HttpOnly Cookie 中，前端 JavaScript 无法读取。

## 1. 配置 GitHub OAuth App

- Homepage URL：`https://changshiyu12138.github.io/ee-docs-index/`
- Authorization callback URL：`https://eeidx-sync.<你的 Cloudflare 子域>.workers.dev/auth/callback`
- 生成 Client Secret

## 2. 本地开发

```powershell
Copy-Item .dev.vars.example .dev.vars
# 编辑 .dev.vars，填入 GITHUB_CLIENT_SECRET
npm install
npm test
npm run dev
```

本地测试时，可将 `wrangler.toml` 的 `APP_ORIGIN` 临时改为 `http://127.0.0.1:8765`，并在 GitHub OAuth App 中增加对应的回调地址。

## 3. 部署

最省事的方式是在网站根目录**双击 `deploy-oauth.cmd`**，或运行：

```powershell
powershell -ExecutionPolicy Bypass -File worker/setup.ps1
```

脚本会依次完成 Cloudflare 登录检查、安全输入 Client Secret、保存 Worker Secret、部署 Worker，并自动把 Worker 地址写入 `assets/sync-config.js`。

也可以手动执行：

```powershell
npx wrangler login
npx wrangler secret put GITHUB_CLIENT_SECRET
npm run deploy
```

部署成功后，Wrangler 会输出 Worker 地址。将该地址写入网站仓库的 `assets/sync-config.js`：

```js
window.EEIDX_SYNC_CONFIG = {
  workerUrl: 'https://eeidx-sync.<你的 Cloudflare 子域>.workers.dev'
};
```

然后重新构建并推送网站。

## 中英对照阅读路由

- `GET /api/pdf?id=SLYT799`：白名单 PDF 代理，仅支持 `src/bilingual-config.js` 中的 5 篇文档。
- `GET /api/pdf?id=...&url=...`：按需 PDF 代理，仅允许 TI、ADI、ST、NXP、Renesas、Microchip、Infineon、onsemi、Wolfspeed、ROHM、MPS、Nexperia 的 HTTPS PDF。
- `POST /api/translate`：旧版免费翻译聚合接口，当前逐页网页阅读器不使用它。
- 当前阅读器仅使用用户在浏览器中配置的 OpenAI 兼容大模型，API Key 不经过 Worker。

## 常见问题

### 部署时提示 requires a workers.dev subdomain

说明 Cloudflare 账号还没有设置 Workers 子域名。到 Cloudflare 后台的 **Workers & Pages → Overview** 页面设置一个 `workers.dev` 子域名，然后重新运行部署脚本。也可以使用 Cloudflare API：

```text
PUT /accounts/{account_id}/workers/subdomain
{"subdomain":"your-subdomain"}
```

本次部署已为账号设置子域名 `eeidx-sync`，Worker 地址为：

```text
https://eeidx-sync.eeidx-sync.workers.dev
```

对应 GitHub OAuth 回调地址：

```text
https://eeidx-sync.eeidx-sync.workers.dev/auth/callback
```

## 安全说明

- `GITHUB_CLIENT_SECRET` 只保存在 Cloudflare Worker Secret 中。
- GitHub Access Token 只存放在 `__Host-eeidx_gh_token` HttpOnly Cookie 中。
- OAuth `state` 用于防止 CSRF。
- Worker 只允许网站源 `APP_ORIGIN` 跨域携带 Cookie 调用。
