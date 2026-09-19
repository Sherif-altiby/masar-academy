"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Shield, AlertCircle } from "lucide-react";

import { useAuth } from "@/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function AdminProtected({ children }: { children: React.ReactNode }) {
  const { user, status, isAdmin } = useAuth();
  const router = useRouter();

  // Show loading state while checking authentication
  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-muted-foreground">جاري التحميل...</div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (status === "unauthenticated" || !user) {
    router.push("/login");
    return null;
  }

  // Show access denied if not admin
  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-muted/20">
        <Card className="max-w-md w-full mx-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <AlertCircle className="size-5" />
              الوصول مرفوض
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              هذه الصفحة متاحة فقط للمسؤولين في المنصة.
            </p>
            <div className="flex gap-2">
              <Button onClick={() => router.push("/")} variant="outline" className="flex-1">
                العودة إلى الرئيسية
              </Button>
              <Button onClick={() => router.back()} className="flex-1">
                رجوع
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Render children if admin
  return <>{children}</>;
}