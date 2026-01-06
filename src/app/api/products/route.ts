import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { db, products } from '@/lib/db';
import { eq, sql } from 'drizzle-orm';
import { checkPermission } from '@/lib/permissions';

// 获取商品列表
export async function GET(request: NextRequest) {
  try {
    await requireAuth();

    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const keyword = searchParams.get('keyword') || '';
    const offset = (page - 1) * pageSize;

    // 构建查询条件
    let query = db.select().from(products);
    
    if (keyword) {
      query = query.where(
        sql`(${products.sku} LIKE ${'%' + keyword + '%'} OR ${products.name} LIKE ${'%' + keyword + '%'} OR ${products.barcode} LIKE ${'%' + keyword + '%'})`
      );
    }

    const allProducts = await query
      .orderBy(sql`${products.id} DESC`)
      .limit(pageSize)
      .offset(offset);

    const totalCount = await db
      .select({ count: sql`COUNT(*)` })
      .from(products);

    return NextResponse.json({
      success: true,
      data: {
        list: allProducts,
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
    console.error('获取商品列表失败:', error);
    return NextResponse.json(
      { success: false, message: '获取商品列表失败' },
      { status: 500 }
    );
  }
}

// 创建商品
export async function POST(request: NextRequest) {
  try {
    await requireAuth();
    await checkPermission('product.create');

    const { sku, barcode, name, category, unit, price, sellingPrice, minStock, maxStock } = await request.json();

    if (!sku || !name || !unit) {
      return NextResponse.json(
        { success: false, message: '缺少必要参数：sku, name, unit' },
        { status: 400 }
      );
    }

    // 检查SKU是否已存在
    const existingProduct = await db
      .select()
      .from(products)
      .where(eq(products.sku, sku))
      .limit(1);

    if (existingProduct.length > 0) {
      return NextResponse.json(
        { success: false, message: 'SKU已存在' },
        { status: 400 }
      );
    }

    // 检查条形码是否已存在
    if (barcode) {
      const existingBarcode = await db
        .select()
        .from(products)
        .where(eq(products.barcode, barcode))
        .limit(1);

      if (existingBarcode.length > 0) {
        return NextResponse.json(
          { success: false, message: '条形码已存在' },
          { status: 400 }
        );
      }
    }

    const [newProduct] = await db.insert(products).values({
      sku,
      barcode,
      name,
      category,
      unit,
      price,
      sellingPrice,
      minStock,
      maxStock,
    }).returning();

    return NextResponse.json({
      success: true,
      message: '商品创建成功',
      data: newProduct,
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
    console.error('创建商品失败:', error);
    return NextResponse.json(
      { success: false, message: '创建商品失败', error: String(error) },
      { status: 500 }
    );
  }
}
