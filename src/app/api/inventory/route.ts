import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { db, inventory, products, warehouses, locations } from '@/lib/db';
import { eq, sql, and } from 'drizzle-orm';

// 获取库存列表
export async function GET(request: NextRequest) {
  try {
    await requireAuth();

    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const keyword = searchParams.get('keyword') || '';
    const warehouseId = searchParams.get('warehouseId');
    const offset = (page - 1) * pageSize;

    // 构建查询条件
    let whereConditions: any[] = [];

    if (keyword) {
      whereConditions.push(
        sql`(${products.name} LIKE ${'%' + keyword + '%'} OR ${products.sku} LIKE ${'%' + keyword + '%'} OR ${products.barcode} LIKE ${'%' + keyword + '%'})`
      );
    }

    if (warehouseId) {
      whereConditions.push(eq(inventory.warehouseId, parseInt(warehouseId)));
    }

    // 查询库存
    const query = db
      .select({
        id: inventory.id,
        warehouseId: inventory.warehouseId,
        productId: inventory.productId,
        locationId: inventory.locationId,
        quantity: inventory.quantity,
        product: {
          id: products.id,
          sku: products.sku,
          barcode: products.barcode,
          name: products.name,
          unit: products.unit,
          price: products.price,
          sellingPrice: products.sellingPrice,
          minStock: products.minStock,
          maxStock: products.maxStock,
        },
        warehouse: {
          id: warehouses.id,
          name: warehouses.name,
          code: warehouses.code,
        },
        location: {
          id: locations.id,
          code: locations.code,
          name: locations.name,
        },
      })
      .from(inventory)
      .innerJoin(products, eq(inventory.productId, products.id))
      .innerJoin(warehouses, eq(inventory.warehouseId, warehouses.id))
      .leftJoin(locations, eq(inventory.locationId, locations.id));

    const inventoryList = await query
      .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)
      .orderBy(sql`${inventory.id} DESC`)
      .limit(pageSize)
      .offset(offset);

    // 获取总数
    const countQuery = db
      .select({ count: sql`COUNT(*)` })
      .from(inventory)
      .innerJoin(products, eq(inventory.productId, products.id));

    const totalCount = await countQuery
      .where(whereConditions.length > 0 ? and(...whereConditions) : undefined);

    return NextResponse.json({
      success: true,
      data: {
        list: inventoryList,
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
    console.error('获取库存列表失败:', error);
    return NextResponse.json(
      { success: false, message: '获取库存列表失败' },
      { status: 500 }
    );
  }
}
