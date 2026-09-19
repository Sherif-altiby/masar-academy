"use client";

import * as React from "react";
import Link from "next/link";
import { Shield, Menu } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { AdminSidebarContent } from "@/components/admin/admin-sidebar";
import { AdminProtected } from "@/components/admin/admin-protected";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);

  return (
    <AdminProtected>
      <div className="flex min-h-screen">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-l bg-card md:block">
          <AdminSidebarContent />
        </aside>

        {/* Mobile sidebar */}
        <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
          <SheetContent side="left" className="w-72 p-0">
            <SheetTitle className="sr-only">قائمة لوحة تحكم المسؤول</SheetTitle>
            <AdminSidebarContent onNavigate={() => setMobileNavOpen(false)} />
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar */}
          <div className="sticky top-0 z-30 flex items-center justify-between border-b bg-background/85 px-4 py-3 backdrop-blur sm:px-6">
            <Link
              href="/admin"
              className="flex items-center gap-2 md:hidden"
            >
              <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Shield className="size-4" />
              </span>
              <span className="font-display text-sm font-semibold">
                لوحة تحكم المسؤول
              </span>
            </Link>
            <span className="hidden text-sm font-medium text-muted-foreground md:inline">
              لوحة تحكم المسؤول
            </span>
            <div className="flex items-center gap-1">
              <ThemeToggle />
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setMobileNavOpen(true)}
              >
                <Menu />
              </Button>
            </div>
          </div>

          {/* Main content */}
          <main className="flex-1 bg-muted/20 p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
    </AdminProtected>
  );
}