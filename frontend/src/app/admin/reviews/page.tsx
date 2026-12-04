"use client";

import * as React from "react";
import { useState } from "react";
import { Star, ChevronLeft, ChevronRight, MessageSquare } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { listPlatformReviews, type ListPlatformReviewsParams } from "@/lib/admin-api";
import { type ApiAdminPlatformReview } from "@/lib/api-types";

export default function AdminReviewsPage() {
  const [reviews, setReviews] = React.useState<ApiAdminPlatformReview[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [params, setParams] = useState<ListPlatformReviewsParams>({
    page: 1,
    limit: 20,
  });
  const [pagination, setPagination] = React.useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const loadReviews = React.useCallback(async () => {
    setLoading(true);
    try {
      const response = await listPlatformReviews(params);
      setReviews(response.reviews);
      setPagination(response.pagination);
    } catch (error) {
      console.error("Failed to load reviews:", error);
      toast.error("فشل في تحميل التقييمات");
    } finally {
      setLoading(false);
    }
  }, [params]);

  React.useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handlePageChange = (newPage: number) => {
    setParams((prev) => ({ ...prev, page: newPage }));
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`size-4 ${
              star <= rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
            }`}
          />
        ))}
      </div>
    );
  };

  const getRatingLabel = (rating: number) => {
    if (rating >= 4.5) return "ممتاز";
    if (rating >= 3.5) return "جيد جداً";
    if (rating >= 2.5) return "جيد";
    if (rating >= 1.5) return "مقبول";
    return "ضعيف";
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 4.5) return "text-green-600";
    if (rating >= 3.5) return "text-blue-600";
    if (rating >= 2.5) return "text-yellow-600";
    if (rating >= 1.5) return "text-orange-600";
    return "text-red-600";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold font-display">تقييمات المنصة</h1>
        <p className="text-muted-foreground mt-1">
          عرض جميع تقييمات المستخدمين للمنصة
        </p>
      </div>

      {/* Reviews */}
      <Card>
        <CardHeader>
          <CardTitle>
            التقييمات ({pagination.total})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-muted-foreground">جاري التحميل...</div>
            </div>
          ) : reviews.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8">
              <MessageSquare className="size-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">لا يوجد تقييمات</p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="size-10 rounded-full bg-secondary flex items-center justify-center">
                        <span className="text-sm font-semibold">
                          {review.student.fullName.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium">{review.student.fullName}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(review.createdAt).toLocaleDateString("ar-SA", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="text-left">
                      <div className="flex items-center gap-2">
                        {renderStars(review.rating)}
                        <span className={`text-sm font-medium ${getRatingColor(review.rating)}`}>
                          {review.rating}
                        </span>
                      </div>
                      <p className={`text-xs ${getRatingColor(review.rating)}`}>
                        {getRatingLabel(review.rating)}
                      </p>
                    </div>
                  </div>
                  {review.comment && (
                    <p className="text-sm text-muted-foreground mt-2">
                      {review.comment}
                    </p>
                  )}
                </div>
              ))}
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

      {/* Stats Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-yellow-50 dark:bg-yellow-950">
                <Star className="size-4 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm font-medium">متوسط التقييم</p>
                <p className="text-2xl font-bold">
                  {reviews.length > 0
                    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
                    : "-"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950">
                <MessageSquare className="size-4 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium">إجمالي التقييمات</p>
                <p className="text-2xl font-bold">{pagination.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}