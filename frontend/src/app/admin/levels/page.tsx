"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, GraduationCap, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createLevel, deleteLevel, listLevels, updateLevel } from "@/lib/admin-api";
import { ApiLevel } from "@/lib/api-types";
import { getApiErrorMessage } from "@/lib/get-api-error-message";

function LevelRow({ level }: { level: ApiLevel }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = React.useState(false);
  const [name, setName] = React.useState(level.name);
  const [order, setOrder] = React.useState(String(level.order));

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-levels"] });
    queryClient.invalidateQueries({ queryKey: ["levels"] });
  };
  const save = useMutation({
    mutationFn: () => updateLevel(level.id, { name: name.trim(), order: Number(order) || 0 }),
    onSuccess: () => {
      toast.success("تم حفظ المرحلة");
      setEditing(false);
      invalidate();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "تعذّر حفظ المرحلة")),
  });
  const remove = useMutation({
    mutationFn: () => deleteLevel(level.id),
    onSuccess: () => {
      toast.success("تم حذف المرحلة");
      invalidate();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "تعذّر حذف المرحلة")),
  });

  return (
    <tr className="border-t">
      <td className="p-3">
        {editing ? (
          <Input className="w-20" type="number" value={order} onChange={(e) => setOrder(e.target.value)} />
        ) : (
          <span className="text-muted-foreground">{level.order}</span>
        )}
      </td>
      <td className="p-3">
        {editing ? (
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        ) : (
          <span className="font-medium">{level.name}</span>
        )}
      </td>
      <td className="p-3 text-center">{level.courseCount}</td>
      <td className="p-3">
        <div className="flex justify-end gap-1">
          {editing ? (
            <>
              <Button size="icon" variant="ghost" onClick={() => save.mutate()} disabled={save.isPending}>
                {save.isPending ? <Loader2 className="animate-spin" /> : <Check />}
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => {
                  setEditing(false);
                  setName(level.name);
                  setOrder(String(level.order));
                }}
              >
                <X />
              </Button>
            </>
          ) : (
            <>
              <Button size="icon" variant="ghost" onClick={() => setEditing(true)} aria-label="تعديل">
                <Pencil />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="text-destructive"
                aria-label="حذف"
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm(`حذف مرحلة "${level.name}"؟`)) remove.mutate();
                }}
              >
                <Trash2 />
              </Button>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

export default function AdminLevelsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin-levels"], queryFn: listLevels });
  const [name, setName] = React.useState("");

  const create = useMutation({
    mutationFn: () => createLevel({ name: name.trim() }),
    onSuccess: () => {
      toast.success("تمت إضافة المرحلة");
      setName("");
      queryClient.invalidateQueries({ queryKey: ["admin-levels"] });
      queryClient.invalidateQueries({ queryKey: ["levels"] });
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "تعذّر إضافة المرحلة")),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-3xl font-bold">
          <GraduationCap className="size-7 text-primary" /> المراحل الدراسية
        </h1>
        <p className="mt-1 text-muted-foreground">
          المراحل التي يختار منها المدرسون عند إنشاء الدورات، مثل &quot;الصف الثالث الثانوي&quot;.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">إضافة مرحلة</CardTitle>
          <CardDescription>تظهر المراحل بالترتيب المحدد في عمود &quot;الترتيب&quot;.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim().length >= 2) create.mutate();
            }}
          >
            <Input
              placeholder="مثال: الصف الثالث الثانوي"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
            />
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? <Loader2 className="animate-spin" /> : <Plus />} إضافة
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="overflow-hidden p-0">
        {isLoading ? (
          <div className="flex min-h-40 items-center justify-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="w-24 p-3 text-start font-medium">الترتيب</th>
                <th className="p-3 text-start font-medium">المرحلة</th>
                <th className="w-24 p-3 text-center font-medium">الدورات</th>
                <th className="w-28 p-3" />
              </tr>
            </thead>
            <tbody>
              {data?.levels.map((level) => <LevelRow key={level.id} level={level} />)}
              {data?.levels.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-muted-foreground">
                    لا توجد مراحل بعد
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
