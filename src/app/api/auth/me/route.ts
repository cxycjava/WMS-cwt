import { NextResponse } from 'next/server';
import { requireAuth, getSession } from '@/lib/auth';
import { db, users } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { getUserPermissions } from '@/lib/permissions';

export async function GET() {
  try {
    const session = await requireAuth();
    
    // 获取用户完整信息
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1);

    if (!user) {
      return NextResponse.json(
        { success: false, message: '用户不存在' },
        { status: 404 }
      );
    }

    // 获取用户权限
    const userPermissions = await getUserPermissions(user.id, user.role, user.customRoleId || undefined);

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          name: user.name,
          role: user.role,
          customRoleId: user.customRoleId,
        },
        permissions: userPermissions,
      },
    });
  } catch (error: any) {
    if (error.message === '未登录') {
      return NextResponse.json(
        { success: false, message: '未登录' },
        { status: 401 }
      );
    }
    console.error('获取用户信息失败:', error);
    return NextResponse.json(
      { success: false, message: '获取用户信息失败' },
      { status: 500 }
    );
  }
}
