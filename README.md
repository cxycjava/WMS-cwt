# WMS 仓库管理系统

一个适合小公司使用的仓库管理系统，支持多用户、权限管理、条码扫描入库等功能。

## 功能特点

- ✅ 用户认证与权限管理（支持老板、管理员、员工三种内置角色）
- ✅ 自定义角色和权限配置
- ✅ 商品管理（支持SKU、条形码、价格等信息）
- ✅ 仓库管理
- ✅ 库存查询和管理
- ✅ 条形码扫描入库（支持扫描枪）
- ✅ 入库/出库管理
- ✅ 库存预警功能
- ✅ 响应式Web界面
- ✅ 本地SQLite数据库（无需外部数据库服务器）

## 技术栈

- **前端**: Next.js 16, React 19, Tailwind CSS 4
- **后端**: Next.js API Routes
- **数据库**: SQLite + Drizzle ORM
- **认证**: JWT + bcrypt

## 安装与运行

### 1. 安装依赖

```bash
pnpm install
```

### 2. 初始化数据库

首次运行前需要初始化数据库表和默认数据：

```bash
# 方式1: 通过API初始化（推荐）
curl -X POST http://localhost:5000/api/db/setup
curl -X POST http://localhost:5000/api/init

# 方式2: 直接访问 http://localhost:5000/api/db/setup 和 http://localhost:5000/api/init
```

### 3. 启动开发服务器

```bash
pnpm dev
```

系统将在 http://localhost:5000 启动。

### 4. 登录系统

使用以下默认账号登录：

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 老板 | boss | admin123 |
| 管理员 | admin | admin123 |
| 员工 | employee | admin123**

首次登录后请立即修改密码！

## 使用说明

### 条码扫描入库

1. 进入"条码入库"页面
2. 选择要入库的仓库
3. 使用扫描枪扫描商品条形码（或手动输入）
4. 点击"查询"确认商品信息
5. 输入入库数量
6. 点击"确认入库"完成入库

### 商品管理

1. 进入"商品管理"页面
2. 点击"新建商品"创建商品
3. 填写商品信息（SKU、名称、条形码等）
4. 保存商品信息

### 仓库管理

1. 进入"仓库管理"页面
2. 点击"新建仓库"创建仓库
3. 填写仓库信息（名称、代码、地址等）
4. 保存仓库信息

### 库存查询

1. 进入"库存查询"页面
2. 输入关键词搜索商品（SKU、名称、条形码）
3. 查看各仓库的库存信息
4. 库存不足的商品会以红色显示

## 权限系统

系统支持三种内置角色和自定义角色：

### 内置角色

- **老板**: 拥有所有权限
- **管理员**: 拥有仓库、商品、入库、出库、库存、报表等管理权限（不含用户和角色管理）
- **员工**: 拥有查看权限和条码入库权限

### 权限模块

- warehouse: 仓库管理
- product: 商品管理
- inbound: 入库管理
- outbound: 出库管理
- inventory: 库存管理
- user: 用户管理
- role: 角色管理
- report: 报表查看

## 数据库

系统使用SQLite数据库，数据库文件存储在 `data/wms.db`。

首次使用时需要调用 `/api/init` 接口初始化数据库表和默认数据。

## API接口

### 认证相关

- `POST /api/auth/login` - 用户登录
- `POST /api/auth/logout` - 用户登出
- `GET /api/auth/me` - 获取当前用户信息

### 商品管理

- `GET /api/products` - 获取商品列表
- `POST /api/products` - 创建商品

### 仓库管理

- `GET /api/warehouses` - 获取仓库列表
- `POST /api/warehouses` - 创建仓库

### 库存管理

- `GET /api/inventory` - 获取库存列表

### 入库管理

- `POST /api/inbound/scan` - 条码扫描入库

### 数据库初始化

- `POST /api/db/setup` - 设置数据库表
- `POST /api/init` - 初始化默认数据

## 项目结构

```
src/
├── app/
│   ├── api/              # API路由
│   │   ├── auth/         # 认证API
│   │   ├── products/     # 商品API
│   │   ├── warehouses/   # 仓库API
│   │   ├── inventory/    # 库存API
│   │   ├── inbound/      # 入库API
│   │   └── init/         # 数据库初始化API
│   ├── dashboard/        # 仪表盘页面
│   ├── products/         # 商品管理页面
│   ├── warehouses/       # 仓库管理页面
│   ├── inventory/        # 库存查询页面
│   └── inbound/scan/     # 条码入库页面
├── lib/
│   ├── db/               # 数据库相关
│   │   ├── schema.ts     # 数据库模型
│   │   └── init.ts       # 数据库初始化
│   ├── auth.ts           # 认证工具
│   └── permissions.ts    # 权限管理
└── ...
```

## 开发说明

### 添加新权限

1. 在 `src/lib/db/init.ts` 的 `permissionsList` 数组中添加新权限
2. 在 `src/lib/permissions.ts` 中实现权限检查逻辑

### 自定义角色

系统支持自定义角色，可以通过数据库直接操作 `roles` 和 `role_permissions` 表，或通过API实现角色管理界面。

### 扫描枪支持

条码扫描入库功能支持任何标准的USB/蓝牙扫描枪。扫描枪会将条形码作为键盘输入，因此只需在条形码输入框中使用扫描枪即可。

## 安全建议

1. 生产环境请修改 `JWT_SECRET` 环境变量
2. 修改默认管理员密码
3. 启用HTTPS
4. 定期备份数据库文件

## 许可证

MIT License

## 作者

WMS Team
