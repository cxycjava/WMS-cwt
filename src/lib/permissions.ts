import { db, permissions, rolePermissions, users } from './db';
import { eq } from 'drizzle-orm';
import { getSession } from './auth';

export async function getUserPermissions(userId: number, role: string, customRoleId?: number) {
  let permissionsToCheck: string[] = [];

  if (customRoleId) {
    // 自定义角色权限
    const result = await db
      .select({
        code: permissions.code,
      })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(rolePermissions.roleId, customRoleId));
    
    permissionsToCheck = result.map(r => r.code);
  } else {
    // 内置角色权限
    const roleIdMap: Record<string, number> = {
      boss: 1,
      admin: 2,
      employee: 3,
    };
    
    const roleId = roleIdMap[role];
    if (roleId) {
      const result = await db
        .select({
          code: permissions.code,
        })
        .from(rolePermissions)
        .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
        .where(eq(rolePermissions.roleId, roleId));
      
      permissionsToCheck = result.map(r => r.code);
    }
  }

  return permissionsToCheck;
}

export async function hasPermission(permissionCode: string): Promise<boolean> {
  const session = await getSession();
  if (!session) {
    return false;
  }

  const userPermissions = await getUserPermissions(session.userId, session.role, session.customRoleId);
  return userPermissions.includes(permissionCode);
}

export async function checkPermission(permissionCode: string) {
  const hasAccess = await hasPermission(permissionCode);
  if (!hasAccess) {
    throw new Error('没有权限访问此资源');
  }
}

export async function requireAuth() {
  const session = await getSession();
  if (!session) {
    throw new Error('未登录');
  }
  return session;
}
