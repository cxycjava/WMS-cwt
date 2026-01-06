import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// 用户表
export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  username: text('username').notNull().unique(),
  password: text('password').notNull(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').notNull().$type<'boss' | 'admin' | 'employee'>(), // 内置角色
  customRoleId: integer('custom_role_id'), // 自定义角色ID
  status: text('status').notNull().$type<'active' | 'inactive'>().default('active'),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at').notNull().default(sql`(unixepoch())`),
});

// 自定义角色表
export const roles = sqliteTable('roles', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  description: text('description'),
  status: text('status').notNull().$type<'active' | 'inactive'>().default('active'),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at').notNull().default(sql`(unixepoch())`),
});

// 权限表
export const permissions = sqliteTable('permissions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  code: text('code').notNull().unique(), // 权限代码，如: 'warehouse.view', 'inbound.create'
  name: text('name').notNull(),
  description: text('description'),
  module: text('module').notNull(), // 模块名称，如: 'warehouse', 'inbound', 'outbound', 'inventory'
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
});

// 角色权限关联表
export const rolePermissions = sqliteTable('role_permissions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  roleId: integer('role_id').notNull().references(() => roles.id, { onDelete: 'cascade' }),
  permissionId: integer('permission_id').notNull().references(() => permissions.id, { onDelete: 'cascade' }),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
});

// 仓库表
export const warehouses = sqliteTable('warehouses', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  address: text('address'),
  managerId: integer('manager_id').references(() => users.id),
  status: text('status').notNull().$type<'active' | 'inactive'>().default('active'),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at').notNull().default(sql`(unixepoch())`),
});

// 库位表
export const locations = sqliteTable('locations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  warehouseId: integer('warehouse_id').notNull().references(() => warehouses.id, { onDelete: 'cascade' }),
  code: text('code').notNull(),
  name: text('name').notNull(),
  type: text('type').notNull().$type<'shelf' | 'floor' | 'zone'>(),
  status: text('status').notNull().$type<'active' | 'inactive'>().default('active'),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
});

// 商品表
export const products = sqliteTable('products', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  sku: text('sku').notNull().unique(),
  barcode: text('barcode').unique(), // 条形码
  name: text('name').notNull(),
  category: text('category'),
  unit: text('unit').notNull(), // 单位，如: 个、箱、kg
  price: real('price'), // 成本价
  sellingPrice: real('selling_price'), // 销售价
  minStock: integer('min_stock').default(0), // 最小库存预警
  maxStock: integer('max_stock'), // 最大库存预警
  status: text('status').notNull().$type<'active' | 'inactive'>().default('active'),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at').notNull().default(sql`(unixepoch())`),
});

// 入库单表
export const inboundOrders = sqliteTable('inbound_orders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  orderNo: text('order_no').notNull().unique(), // 入库单号
  warehouseId: integer('warehouse_id').notNull().references(() => warehouses.id),
  supplier: text('supplier'), // 供应商
  type: text('type').notNull().$type<'purchase' | 'return' | 'transfer'>(), // 入库类型
  status: text('status').notNull().$type<'draft' | 'pending' | 'completed' | 'cancelled'>().default('draft'),
  remark: text('remark'),
  createdById: integer('created_by_id').notNull().references(() => users.id),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at').notNull().default(sql`(unixepoch())`),
});

// 入库明细表
export const inboundItems = sqliteTable('inbound_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  inboundOrderId: integer('inbound_order_id').notNull().references(() => inboundOrders.id, { onDelete: 'cascade' }),
  productId: integer('product_id').notNull().references(() => products.id),
  locationId: integer('location_id').references(() => locations.id),
  quantity: integer('quantity').notNull(),
  actualQuantity: integer('actual_quantity').default(0), // 实际入库数量
  remark: text('remark'),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
});

// 出库单表
export const outboundOrders = sqliteTable('outbound_orders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  orderNo: text('order_no').notNull().unique(), // 出库单号
  warehouseId: integer('warehouse_id').notNull().references(() => warehouses.id),
  customer: text('customer'), // 客户
  type: text('type').notNull().$type<'sale' | 'return' | 'transfer'>(), // 出库类型
  status: text('status').notNull().$type<'draft' | 'pending' | 'completed' | 'cancelled'>().default('draft'),
  remark: text('remark'),
  createdById: integer('created_by_id').notNull().references(() => users.id),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at').notNull().default(sql`(unixepoch())`),
});

// 出库明细表
export const outboundItems = sqliteTable('outbound_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  outboundOrderId: integer('outbound_order_id').notNull().references(() => outboundOrders.id, { onDelete: 'cascade' }),
  productId: integer('product_id').notNull().references(() => products.id),
  locationId: integer('location_id').references(() => locations.id),
  quantity: integer('quantity').notNull(),
  actualQuantity: integer('actual_quantity').default(0), // 实际出库数量
  remark: text('remark'),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
});

// 库存表
export const inventory = sqliteTable('inventory', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  warehouseId: integer('warehouse_id').notNull().references(() => warehouses.id, { onDelete: 'cascade' }),
  productId: integer('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  locationId: integer('location_id').references(() => locations.id, { onDelete: 'set null' }),
  quantity: integer('quantity').notNull().default(0),
  updatedAt: integer('updated_at').notNull().default(sql`(unixepoch())`),
});

// 库存变动日志表
export const inventoryLogs = sqliteTable('inventory_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  warehouseId: integer('warehouse_id').notNull().references(() => warehouses.id),
  productId: integer('product_id').notNull().references(() => products.id),
  locationId: integer('location_id').references(() => locations.id),
  type: text('type').notNull().$type<'inbound' | 'outbound' | 'adjust' | 'transfer'>(),
  quantity: integer('quantity').notNull(),
  beforeQuantity: integer('before_quantity').notNull(),
  afterQuantity: integer('after_quantity').notNull(),
  referenceNo: text('reference_no'), // 关联单号
  remark: text('remark'),
  operatorId: integer('operator_id').notNull().references(() => users.id),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
});
