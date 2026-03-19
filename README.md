# Claude Relay Service

一个完整的 Claude API 中转服务，包含管理后台和 API 代理。

## 功能特性

- 用户管理 (Admin / 普通用户)
- API Key 管理
- 多模型提供商支持 (Anthropic, OpenAI, OpenRouter, Zhipu 等)
- 使用统计和计费
- OpenAI 和 Anthropic API 兼容
- Docker 一键部署

## 项目结构

```
.
├── backend/          # 管理后台 API 服务
├── frontend/         # Next.js 管理界面
├── relay/            # API 中转核心服务
├── docker/           # Docker 配置
└── docker-compose.yml
```

## 快速开始

### 1. 环境要求

- Docker & Docker Compose
- Git

### 2. 克隆项目

```bash
git clone <your-repo-url>
cd openApi
```

### 3. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入你的 API Key：

```env
ANTHROPIC_API_KEY=your-anthropic-api-key
JWT_SECRET=your-production-secret-key
CORS_ORIGIN=http://your-domain.com
```

### 4. 启动服务

```bash
docker-compose up -d
```

### 5. 初始化数据库

容器启动后会自动执行数据库迁移。

## 服务访问

| 服务 | 地址 | 说明 |
|------|------|------|
| 管理后台 | http://localhost:3002 | 用户管理、API Key 等 |
| API 代理 | http://localhost:3000 | 中转服务 |
| 管理 API | http://localhost:3001 | 后端 API |

## 默认账号

- 邮箱: `admin@example.com`
- 密码: `admin123`

**首次登录后请立即修改密码！**

## API 使用

### Anthropic 格式

```bash
curl http://localhost:3000/v1/messages \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-api-key" \
  -H "anthropic-version: 2023-06-01" \
  -d '{
    "model": "claude-sonnet-4-5-20250514",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

### OpenAI 兼容格式

```bash
curl http://localhost:3000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-api-key" \
  -d '{
    "model": "claude-sonnet-4-5-20250514",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## 使用 Nginx 部署 (可选)

如需使用域名和 HTTPS：

```bash
# 创建 SSL 证书目录
mkdir -p docker/ssl

# 放入证书文件
# your-cert.crt
# your-cert.key

# 使用 SSL 配置启动
docker-compose --profile with-ssl up -d
```

## 本地开发

### 安装依赖

```bash
# 后端
cd backend && npm install

# 前端
cd ../frontend && npm install

# 中转服务
cd ../relay && npm install
```

### 启动服务

```bash
# 1. 启动数据库 (使用 Docker)
docker-compose up -d postgres redis

# 2. 后端
cd backend
npx prisma migrate dev
npm run dev

# 3. 前端 (新终端)
cd frontend
npm run dev

# 4. 中转服务 (新终端)
cd relay
npm run dev
```

## 技术栈

- **前端**: Next.js 14, Ant Design, TypeScript
- **后端**: Express, Prisma, PostgreSQL
- **中转**: Express, Redis
- **部署**: Docker, Docker Compose, Nginx

## License

MIT
