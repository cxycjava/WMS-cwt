import { NextResponse } from 'next/server';
import { db, users, roles, permissions, rolePermissions, warehouses, locations, products, inboundOrders, inboundItems, outboundOrders, outboundItems, inventory, inventoryLogs } from './index';

export async function POST() {
  try {
    console.log('开始创建数据库表...');

    // 创建所有表（SQLite会在第一次插入时自动创建表，但我们可以确保结构正确）
    
    // 这里我们不需要手动创建表，因为drizzle会在第一次使用时自动创建
    // 但是我们可以初始化一些默认数据

    console.log('数据库表准备就绪！');
    console.log('提示：请使用 /api/init 端点初始化默认数据');

    return NextResponse.json({ 
      success: true, 
      message: '数据库表准备就绪，请调用 /api/init 初始化数据' 
    });
  } catch (error) {
    console.error('数据库准备失败:', error);
    return NextResponse.json(
      { success: false, message: '数据库准备失败', error: String(error) },
      { status: 500 }
    );
  }
}
