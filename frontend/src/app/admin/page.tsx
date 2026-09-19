"use client";

import * as React from "react";
import Link from "next/link";
import {
  Users,
  GraduationCap,
  BookOpen,
  Star,
  TrendingUp,
  ArrowLeft,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { listUsers, listTeachers, listSubjects } from "@/lib/admin-api";

export default function AdminDashboardPage() {
  const [stats, setStats] = React.useState({
    totalUsers: 0,
    totalTeachers: 0,
    totalSubjects: 0,
    loading: true,
  });

  React.useEffect(() => {
    async function loadStats() {
      try {
        const [usersRes, teachersRes, subjectsRes] = await Promise.all([
          listUsers({ limit: 1 }),
          listTeachers({ limit: 1 }),
          listSubjects(),
        ]);

        setStats({
          totalUsers: usersRes.pagination.total,
          totalTeachers: teachersRes.pagination.total,
          totalSubjects: subjectsRes.subjects.length,
          loading: false,
        });
      } catch (error) {
        console.error("Failed to load stats:", error);
        setStats((prev) => ({ ...prev, loading: false }));
      }
    }

    loadStats();
  }, []);

  const statCards = [
    {
      title: "إجمالي المستخدمين",
      value: stats.totalUsers,
      icon: Users,
      color: "text-blue-600",
      bgColor: "bg-blue-50 dark:bg-blue-950",
      href: "/admin/users",
    },
    {
      title: "إجمالي المدرّسين",
      value: stats.totalTeachers,
      icon: GraduationCap,
      color: "text-purple-600",
      bgColor: "bg-purple-50 dark:bg-purple-950",
      href: "/admin/teachers",
    },
    {
      title: "المواد الدراسية",
      value: stats.totalSubjects,
      icon: BookOpen,
      color: "text-green-600",
      bgColor: "bg-green-50 dark:bg-green-950",
      href: "/admin/subjects",
    },
    {
      title: "تقييمات المنصة",
      value: "-",
      icon: Star,
      color: "text-yellow-600",
      bgColor: "bg-yellow-50 dark:bg-yellow-950",
      href: "/admin/reviews",
    },
  ];

  const quickActions = [
    {
      title: "إضافة مدرّس جديد",
      description: "إنشاء حساب مدرّس وربطه بمادة دراسية",
      icon: GraduationCap,
      href: "/admin/teachers?action=create",
    },
    {
      title: "إضافة مادة دراسية",
      description: "إضافة مادة جديدة مع الأيقونة واللون",
      icon: BookOpen,
      href: "/admin/subjects?action=create",
    },
    {
      title: "إدارة المستخدمين",
      description: "عرض وإدارة جميع المستخدمين المسجلين",
      icon: Users,
      href: "/admin/users",
    },
    {
      title: "مراجعة التقييمات",
      description: "عرض تقييمات المستخدمين للمنصة",
      icon: Star,
      href: "/admin/reviews",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">لوحة تحكم المسؤول</h1>
          <p className="text-muted-foreground mt-1">
            إدارة المنصة والمستخدمين والمدرّسين
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/">
            <ArrowLeft className="ml-2 size-4" />
            العودة إلى المنصة
          </Link>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <Link key={card.title} href={card.href}>
            <Card className="transition-all hover:shadow-md">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  {card.title}
                </CardTitle>
                <div className={`p-2 rounded-lg ${card.bgColor}`}>
                  <card.icon className={`size-4 ${card.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats.loading ? "..." : card.value}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold mb-4">إجراءات سريعة</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {quickActions.map((action) => (
            <Link key={action.title} href={action.href}>
              <Card className="transition-all hover:shadow-md">
                <CardHeader>
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <action.icon className="size-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-base mb-1">
                        {action.title}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {action.description}
                      </p>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="size-5" />
            نظرة عامة
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
              <div>
                <p className="font-medium">إحصائيات المنصة</p>
                <p className="text-sm text-muted-foreground">
                  عرض الإحصائيات الحالية للمنصة
                </p>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/admin/users">عرض التفاصيل</Link>
              </Button>
            </div>
            <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
              <div>
                <p className="font-medium">الحالة العامة</p>
                <p className="text-sm text-muted-foreground">
                  المنصة تعمل بشكل طبيعي
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="size-2 rounded-full bg-green-500" />
                <span className="text-sm text-green-600 font-medium">نشط</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}