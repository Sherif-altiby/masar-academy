"use client";

import * as React from "react";
import { useState } from "react";
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Shield,
  GraduationCap,
  User,
  Ban,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { listUsers, type ListUsersParams } from "@/lib/admin-api";
import { type ApiAdminUser } from "@/lib/api-types";

export default function AdminUsersPage() {
  const [users, setUsers] = React.useState<ApiAdminUser[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [params, setParams] = useState<ListUsersParams>({
    page: 1,
    limit: 20,
    role: undefined,
    search: "",
  });
  const [pagination, setPagination] = React.useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const loadUsers = React.useCallback(async () => {
    setLoading(true);
    try {
      const response = await listUsers(params);
      setUsers(response.users);
      setPagination(response.pagination);
    } catch (error) {
      console.error("Failed to load users:", error);
      toast.error("فشل في تحميل المستخدمين");
    } finally {
      setLoading(false);
    }
  }, [params]);

  React.useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleSearch = (value: string) => {
    setParams((prev) => ({ ...prev, search: value, page: 1 }));
  };

  const handleRoleFilter = (value: string) => {
    setParams((prev) => ({
      ...prev,
      role: value === "all" ? undefined : (value as any),
      page: 1,
    }));
  };

  const handlePageChange = (newPage: number) => {
    setParams((prev) => ({ ...prev, page: newPage }));
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "ADMIN":
        return <Shield className="size-4 text-purple-600" />;
      case "TEACHER":
        return <GraduationCap className="size-4 text-blue-600" />;
      default:
        return <User className="size-4 text-green-600" />;
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case "ADMIN":
        return "مسؤول";
      case "TEACHER":
        return "مدرّس";
      default:
        return "طالب";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold font-display">إدارة المستخدمين</h1>
        <p className="text-muted-foreground mt-1">
          عرض وإدارة جميع المستخدمين المسجلين في المنصة
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="بحث بالاسم أو البريد الإلكتروني أو الهاتف..."
                className="pr-10"
                value={params.search}
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="size-4 text-muted-foreground" />
              <Select
                value={params.role || "all"}
                onValueChange={handleRoleFilter}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="تصفية حسب الدور" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الأدوار</SelectItem>
                  <SelectItem value="STUDENT">الطلاب</SelectItem>
                  <SelectItem value="TEACHER">المدرّسون</SelectItem>
                  <SelectItem value="ADMIN">المسؤولون</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            المستخدمون ({pagination.total})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-muted-foreground">جاري التحميل...</div>
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8">
              <User className="size-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">لا يوجد مستخدمين</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-right p-3 text-sm font-medium">المستخدم</th>
                    <th className="text-right p-3 text-sm font-medium">الدور</th>
                    <th className="text-right p-3 text-sm font-medium">الهاتف</th>
                    <th className="text-right p-3 text-sm font-medium">الحالة</th>
                    <th className="text-right p-3 text-sm font-medium">تاريخ التسجيل</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b hover:bg-muted/50">
                      <td className="p-3">
                        <div>
                          <p className="font-medium">{user.fullName}</p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          {getRoleIcon(user.role)}
                          <span className="text-sm">{getRoleLabel(user.role)}</span>
                        </div>
                      </td>
                      <td className="p-3 text-sm">{user.phone}</td>
                      <td className="p-3">
                        {user.isBlocked ? (
                          <div className="flex items-center gap-1.5 text-red-600">
                            <Ban className="size-3" />
                            <span className="text-sm">محظور</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-green-600">
                            <div className="size-2 rounded-full bg-green-500" />
                            <span className="text-sm">نشط</span>
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-sm text-muted-foreground">
                        {new Date(user.createdAt).toLocaleDateString("ar-SA")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                صفحة {pagination.page} من {pagination.totalPages} ({pagination.total} إجمالي)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                >
                  <ChevronRight className="size-4 ml-1" />
                  السابق
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.totalPages}
                >
                  التالي
                  <ChevronLeft className="size-4 mr-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}