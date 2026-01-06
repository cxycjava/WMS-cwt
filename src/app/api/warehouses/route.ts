import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { db, warehouses } from '@/lib/db';
import { eq, sql } from 'drizzle-orm';
import { checkPermission } from '@/lib/permissions';

// 获取仓库列表
export async function GET(request: NextRequest) {
  try {
    await requireAuth();

    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const keyword = searchParams.get('keyword') || '';
    const offset = (page - 1) * pageSize;

    let query = db.select().from(warehouses);
    
    if (keyword) {
      query = query.where(
        sql`(${warehouses.name} LIKE ${'%' + keyword + '%'} OR ${warehouses.code} LIKE ${'%' + keyword + '%'})`
      );
    }

    const allWarehouses = await query
      .orderBy(sql`${warehouses.id} DESC`)
      .limit(pageSize)
      .offset(offset);

    const totalCount = await db
      .select({ count: sql`COUNT(*)` })
      .from(warehouses);

    return NextResponse.json({
      success: true,
      data: {
        list: allWarehouses,
        pagination: {
          page,
          pageSize,
          total: totalCount[0]?.count || 0,
          totalPages: Math.ceil((totalCount[0]?.count || 0) / pageSize),
        },
      },
    });
  } catch (error: any) {
    if (error.message === '未登录') {
      return NextResponse.json(
        { success: false, message: '未登录' },
        { status: 401 }
      );
    }
    console.error('获取仓库列表失败:', error);
    return NextResponse.json(
      { success: false, message: '获取仓库列表失败' },
      { status: 500 }
    );
  }
}

// 创建仓库
export async function POST(request: NextRequest) {
  try {
    await requireAuth();
    await checkPermission('warehouse.create');

    const { name, code, address } = await request.json();

    if (!name || !code) {
      return NextResponse.json(
        { success: false, message: '缺少必要参数：name, code' },
        { status: 400 }
      );
    }

    // 检查仓库代码是否已存在
    const existingWarehouse = await db
      .select()
      .from(warehouses)
      .where(eq(warehouses.code, code))
      .limit(1);

    if (existingWarehouse.length > 0) {
      return NextResponse.json(
        { success: false, message: '仓库代码已存在' },
        { status: 400 }
      );
    }

    const [newWarehouse] = await db.insert(warehouses).values({
      name,
      code,
      address,
    }).returning();

    return NextResponse.json({
      success: true,
      message: '仓库创建成功',
      data: newWarehouse,
    });
  } catch (error: any) {
    if (error.message === '未登录') {
      return NextResponse.json(
        { success: false, message: '未登录' },
        { status: 401 }
      );
    }
    if (error.message === '没有权限访问此资源') {
      return NextResponse.json(
        { success: false, message: '没有权限' },
        { status: 403 }
      );
    }
    console.error('创建仓库失败:', error);
    return NextResponse.json(
      { success: false, message: '创建仓库失败', error: String(error) },
      { status: 500 }
    );
  }
}
