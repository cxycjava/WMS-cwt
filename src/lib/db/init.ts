import { db, rawDb, users, roles, permissions, rolePermissions, warehouses, locations, products, inboundOrders, inboundItems, outboundOrders, outboundItems, inventory, inventoryLogs } from './index';
import bcrypt from 'bcryptjs';

// 创建所有表的SQL语句
const createTablesSQL = `
-- 创建用户表
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  custom_role_id INTEGER,
  status TEXT NOT NULL DEFAULT 'active',
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
);

-- 创建角色表
CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
);

-- 创建权限表
CREATE TABLE IF NOT EXISTS permissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  module TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
);

-- 创建角色权限关联表
CREATE TABLE IF NOT EXISTS role_permissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role_id INTEGER NOT NULL,
  permission_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
);

-- 创建仓库表
CREATE TABLE IF NOT EXISTS warehouses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  address TEXT,
  manager_id INTEGER,
  status TEXT NOT NULL DEFAULT 'active',
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (manager_id) REFERENCES users(id)
);

-- 创建库位表
CREATE TABLE IF NOT EXISTS locations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  warehouse_id INTEGER NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE
);

-- 创建商品表
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku TEXT NOT NULL UNIQUE,
  barcode TEXT UNIQUE,
  name TEXT NOT NULL,
  category TEXT,
  unit TEXT NOT NULL,
  price REAL,
  selling_price REAL,
  min_stock INTEGER DEFAULT 0,
  max_stock INTEGER,
  status TEXT NOT NULL DEFAULT 'active',
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
);

-- 创建入库单表
CREATE TABLE IF NOT EXISTS inbound_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no TEXT NOT NULL UNIQUE,
  warehouse_id INTEGER NOT NULL,
  supplier TEXT,
  type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  remark TEXT,
  created_by_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(id),
  FOREIGN KEY (created_by_id) REFERENCES users(id)
);

-- 创建入库明细表
CREATE TABLE IF NOT EXISTS inbound_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inbound_order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  location_id INTEGER,
  quantity INTEGER NOT NULL,
  actual_quantity INTEGER DEFAULT 0,
  remark TEXT,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (inbound_order_id) REFERENCES inbound_orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (location_id) REFERENCES locations(id)
);

-- 创建出库单表
CREATE TABLE IF NOT EXISTS outbound_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no TEXT NOT NULL UNIQUE,
  warehouse_id INTEGER NOT NULL,
  customer TEXT,
  type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  remark TEXT,
  created_by_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(id),
  FOREIGN KEY (created_by_id) REFERENCES users(id)
);

-- 创建出库明细表
CREATE TABLE IF NOT EXISTS outbound_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  outbound_order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  location_id INTEGER,
  quantity INTEGER NOT NULL,
  actual_quantity INTEGER DEFAULT 0,
  remark TEXT,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (outbound_order_id) REFERENCES outbound_orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (location_id) REFERENCES locations(id)
);

-- 创建库存表
CREATE TABLE IF NOT EXISTS inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  warehouse_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  location_id INTEGER,
  quantity INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE SET NULL
);

-- 创建库存变动日志表
CREATE TABLE IF NOT EXISTS inventory_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  warehouse_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  location_id INTEGER,
  type TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  before_quantity INTEGER NOT NULL,
  after_quantity INTEGER NOT NULL,
  reference_no TEXT,
  remark TEXT,
  operator_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (warehouse_id) REFERENCES warehouses(id),
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (location_id) REFERENCES locations(id),
  FOREIGN KEY (operator_id) REFERENCES users(id)
);
`;

export async function createTables() {
  try {
    console.log('开始创建数据库表...');
    
    // 执行创建表的SQL
    rawDb.exec(createTablesSQL);
    
    console.log('数据库表创建完成！');
  } catch (error) {
    console.error('创建数据库表失败:', error);
    throw error;
  }
}

export async function initializeDatabase() {
  console.log('开始初始化数据库...');

  try {
    // 创建所有表
    await createTables();

    // 检查是否已经初始化
    const existingUsers = await db.select().from(users).limit(1);
    if (existingUsers.length > 0) {
      console.log('数据库已初始化，跳过初始化步骤');
      return;
    }

    // 创建默认角色
    const [bossRole] = await db.insert(roles).values({
      name: '老板',
      description: '系统最高权限',
    }).returning();

    const [adminRole] = await db.insert(roles).values({
      name: '管理员',
      description: '仓库管理员权限',
    }).returning();

    const [employeeRole] = await db.insert(roles).values({
      name: '员工',
      description: '普通员工权限',
    }).returning();

    // 创建默认权限
    const permissionsList = [
      // 仓库管理权限
      { code: 'warehouse.view', name: '查看仓库', module: 'warehouse' },
      { code: 'warehouse.create', name: '创建仓库', module: 'warehouse' },
      { code: 'warehouse.edit', name: '编辑仓库', module: 'warehouse' },
      { code: 'warehouse.delete', name: '删除仓库', module: 'warehouse' },
      
      // 商品管理权限
      { code: 'product.view', name: '查看商品', module: 'product' },
      { code: 'product.create', name: '创建商品', module: 'product' },
      { code: 'product.edit', name: '编辑商品', module: 'product' },
      { code: 'product.delete', name: '删除商品', module: 'product' },
      
      // 入库管理权限
      { code: 'inbound.view', name: '查看入库单', module: 'inbound' },
      { code: 'inbound.create', name: '创建入库单', module: 'inbound' },
      { code: 'inbound.edit', name: '编辑入库单', module: 'inbound' },
      { code: 'inbound.delete', name: '删除入库单', module: 'inbound' },
      { code: 'inbound.confirm', name: '确认入库', module: 'inbound' },
      { code: 'inbound.scan', name: '条码入库', module: 'inbound' },
      
      // 出库管理权限
      { code: 'outbound.view', name: '查看出库单', module: 'outbound' },
      { code: 'outbound.create', name: '创建出库单', module: 'outbound' },
      { code: 'outbound.edit', name: '编辑出库单', module: 'outbound' },
      { code: 'outbound.delete', name: '删除出库单', module: 'outbound' },
      { code: 'outbound.confirm', name: '确认出库', module: 'outbound' },
      
      // 库存管理权限
      { code: 'inventory.view', name: '查看库存', module: 'inventory' },
      { code: 'inventory.adjust', name: '调整库存', module: 'inventory' },
      { code: 'inventory.log', name: '查看库存日志', module: 'inventory' },
      
      // 用户管理权限
      { code: 'user.view', name: '查看用户', module: 'user' },
      { code: 'user.create', name: '创建用户', module: 'user' },
      { code: 'user.edit', name: '编辑用户', module: 'user' },
      { code: 'user.delete', name: '删除用户', module: 'user' },
      
      // 角色权限管理
      { code: 'role.view', name: '查看角色', module: 'role' },
      { code: 'role.create', name: '创建角色', module: 'role' },
      { code: 'role.edit', name: '编辑角色', module: 'role' },
      { code: 'role.delete', name: '删除角色', module: 'role' },
      { code: 'role.assign', name: '分配权限', module: 'role' },
      
      // 报表权限
      { code: 'report.view', name: '查看报表', module: 'report' },
    ];

    const createdPermissions = await db.insert(permissions).values(permissionsList).returning();

    // 为老板角色分配所有权限
    const bossPermissions = createdPermissions.map(p => ({
      roleId: bossRole.id,
      permissionId: p.id,
    }));
    await db.insert(rolePermissions).values(bossPermissions);

    // 为管理员角色分配部分权限
    const adminPermissionCodes = [
      'warehouse.view', 'warehouse.create', 'warehouse.edit',
      'product.view', 'product.create', 'product.edit',
      'inbound.view', 'inbound.create', 'inbound.edit', 'inbound.confirm', 'inbound.scan',
      'outbound.view', 'outbound.create', 'outbound.edit', 'outbound.confirm',
      'inventory.view', 'inventory.adjust', 'inventory.log',
      'user.view',
      'report.view',
    ];
    const adminPermissions = createdPermissions
      .filter(p => adminPermissionCodes.includes(p.code))
      .map(p => ({
        roleId: adminRole.id,
        permissionId: p.id,
      }));
    await db.insert(rolePermissions).values(adminPermissions);

    // 为员工角色分配基础权限
    const employeePermissionCodes = [
      'warehouse.view',
      'product.view',
      'inbound.view', 'inbound.scan',
      'outbound.view',
      'inventory.view',
      'report.view',
    ];
    const employeePermissions = createdPermissions
      .filter(p => employeePermissionCodes.includes(p.code))
      .map(p => ({
        roleId: employeeRole.id,
        permissionId: p.id,
      }));
    await db.insert(rolePermissions).values(employeePermissions);

    // 创建默认用户（密码：admin123）
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await db.insert(users).values([
      {
        username: 'boss',
        password: hashedPassword,
        email: 'boss@company.com',
        name: '老板',
        role: 'boss',
        status: 'active',
      },
      {
        username: 'admin',
        password: hashedPassword,
        email: 'admin@company.com',
        name: '管理员',
        role: 'admin',
        status: 'active',
      },
      {
        username: 'employee',
        password: hashedPassword,
        email: 'employee@company.com',
        name: '员工',
        role: 'employee',
        status: 'active',
      },
    ]);

    // 创建默认仓库
    const [warehouse] = await db.insert(warehouses).values({
      name: '主仓库',
      code: 'WH001',
      address: '北京市朝阳区',
      status: 'active',
    }).returning();

    // 创建默认库位
    await db.insert(locations).values([
      { warehouseId: warehouse.id, code: 'A01', name: 'A区01号', type: 'shelf', status: 'active' },
      { warehouseId: warehouse.id, code: 'A02', name: 'A区02号', type: 'shelf', status: 'active' },
      { warehouseId: warehouse.id, code: 'B01', name: 'B区01号', type: 'floor', status: 'active' },
      { warehouseId: warehouse.id, code: 'B02', name: 'B区02号', type: 'floor', status: 'active' },
    ]);

    console.log('数据库初始化完成！');
    console.log('默认用户账号：');
    console.log('  老板：boss / admin123');
    console.log('  管理员：admin / admin123');
    console.log('  员工：employee / admin123');

  } catch (error) {
    console.error('数据库初始化失败:', error);
    throw error;
  }
}
