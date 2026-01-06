import { NextRequest, NextResponse } from 'next/server';
import { db, users, roles } from '@/lib/db';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { generateToken, setSession } from '@/lib/auth';
import { getUserPermissions } from '@/lib/permissions';

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        { success: false, message: '用户名和密码不能为空' },
        { status: 400 }
      );
    }

    // 查找用户
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    if (!user) {
      return NextResponse.json(
        { success: false, message: '用户名或密码错误' },
        { status: 401 }
      );
    }

    // 验证密码
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return NextResponse.json(
        { success: false, message: '用户名或密码错误' },
        { status: 401 }
      );
    }

    // 检查用户状态
    if (user.status !== 'active') {
      return NextResponse.json(
        { success: false, message: '账号已被禁用' },
        { status: 403 }
      );
    }

    // 生成Token
    const token = await generateToken({
      userId: user.id,
      username: user.username,
      role: user.role,
      customRoleId: user.customRoleId || undefined,
    });

    // 设置Session
    await setSession(token);

    // 获取用户权限
    const userPermissions = await getUserPermissions(user.id, user.role, user.customRoleId || undefined);

    // 返回用户信息
    return NextResponse.json({
      success: true,
      message: '登录成功',
      data: {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          name: user.name,
          role: user.role,
        },
        permissions: userPermissions,
      },
    });
  } catch (error) {
    console.error('登录失败:', error);
    return NextResponse.json(
      { success: false, message: '登录失败', error: String(error) },
      { status: 500 }
    );
  }
}
