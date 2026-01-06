import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { db, products, inventory, inboundOrders, inboundItems, warehouses } from '@/lib/db';
import { eq, and } from 'drizzle-orm';
import { sql } from 'drizzle-orm';

// 扫描条形码入库
export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth();

    const { barcode, warehouseId, quantity, locationId, remark } = await request.json();

    if (!barcode || !warehouseId || !quantity) {
      return NextResponse.json(
        { success: false, message: '缺少必要参数：barcode, warehouseId, quantity' },
        { status: 400 }
      );
    }

    if (quantity <= 0) {
      return NextResponse.json(
        { success: false, message: '数量必须大于0' },
        { status: 400 }
      );
    }

    // 根据条形码查找商品
    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.barcode, barcode))
      .limit(1);

    if (!product) {
      return NextResponse.json(
        { success: false, message: `未找到条形码为 ${barcode} 的商品` },
        { status: 404 }
      );
    }

    // 检查商品状态
    if (product.status !== 'active') {
      return NextResponse.json(
        { success: false, message: '商品已停用' },
        { status: 400 }
      );
    }

    // 检查仓库是否存在
    const [warehouse] = await db
      .select()
      .from(warehouses)
      .where(eq(warehouses.id, warehouseId))
      .limit(1);

    if (!warehouse) {
      return NextResponse.json(
        { success: false, message: '仓库不存在' },
        { status: 404 }
      );
    }

    // 生成入库单号
    const orderNo = `IN${Date.now()}`;

    // 创建入库单
    const [inboundOrder] = await db.insert(inboundOrders).values({
      orderNo,
      warehouseId,
      type: 'purchase',
      status: 'completed',
      remark: remark || '条码扫描入库',
      createdById: session.userId,
    }).returning();

    // 创建入库明细
    const [inboundItem] = await db.insert(inboundItems).values({
      inboundOrderId: inboundOrder.id,
      productId: product.id,
      locationId,
      quantity,
      actualQuantity: quantity,
      remark: remark || '条码扫描入库',
    }).returning();

    // 更新或创建库存记录
    const existingInventory = await db
      .select()
      .from(inventory)
      .where(
        and(
          eq(inventory.warehouseId, warehouseId),
          eq(inventory.productId, product.id),
          locationId ? eq(inventory.locationId, locationId) : sql`1=1`
        )
      )
      .limit(1);

    if (existingInventory.length > 0) {
      // 更新现有库存
      await db
        .update(inventory)
        .set({
          quantity: sql`${existingInventory[0].quantity} + ${quantity}`,
          updatedAt: Math.floor(Date.now() / 1000),
        })
        .where(eq(inventory.id, existingInventory[0].id));
    } else {
      // 创建新库存记录
      await db.insert(inventory).values({
        warehouseId,
        productId: product.id,
        locationId,
        quantity,
      });
    }

    return NextResponse.json({
      success: true,
      message: '条码入库成功',
      data: {
        product: {
          id: product.id,
          sku: product.sku,
          barcode: product.barcode,
          name: product.name,
          unit: product.unit,
        },
        inboundOrder: {
          id: inboundOrder.id,
          orderNo: inboundOrder.orderNo,
        },
        inboundItem: {
          id: inboundItem.id,
          quantity: inboundItem.quantity,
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
    console.error('条码入库失败:', error);
    return NextResponse.json(
      { success: false, message: '条码入库失败', error: String(error) },
      { status: 500 }
    );
  }
}
