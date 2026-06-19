import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, TrendingUp, Eye, Video, BarChart3 } from "lucide-react";
import { useLocation } from "wouter";

export default function VideoAnalytics() {
  const [, setLocation] = useLocation();
  const [selectedPeriod, setSelectedPeriod] = useState<30 | 7 | 90>(30);

  const { data: allAnalytics, isLoading: isLoadingAll } = trpc.videoAnalytics.getAllAnalytics.useQuery();
  const { data: topVideos, isLoading: isLoadingTop } = trpc.videoAnalytics.getTopVideos.useQuery({ limit: 10 });

  // Calculate total views
  const totalViews = allAnalytics?.reduce((sum, video) => sum + (video.viewCount || 0), 0) || 0;
  const totalVideos = allAnalytics?.length || 0;
  const avgViewsPerVideo = totalVideos > 0 ? Math.round(totalViews / totalVideos) : 0;

  // Group by product
  const productStats = allAnalytics?.reduce((acc, video) => {
    const productId = video.productId;
    if (!acc[productId]) {
      acc[productId] = {
        productName: video.productName || "Unknown Product",
        totalViews: 0,
        videoCount: 0,
      };
    }
    acc[productId].totalViews += video.viewCount || 0;
    acc[productId].videoCount += 1;
    return acc;
  }, {} as Record<number, { productName: string; totalViews: number; videoCount: number }>);

  const topProducts = Object.entries(productStats || {})
    .map(([id, stats]) => ({ productId: parseInt(id), ...stats }))
    .sort((a, b) => b.totalViews - a.totalViews)
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-primary text-primary-foreground py-8">
        <div className="container">
          <Button
            variant="ghost"
            onClick={() => setLocation("/admin")}
            className="mb-4 text-primary-foreground hover:bg-primary-foreground/10"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Admin
          </Button>
          <h1 className="text-4xl font-bold">Video Analytics</h1>
          <p className="text-primary-foreground/80 mt-2">
            Track video performance and optimize your content strategy
          </p>
        </div>
      </div>

      <div className="container py-8">
        {/* Summary Cards */}
        <div className="grid gap-6 md:grid-cols-3 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Video Views</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalViews.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                Across all products
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Videos</CardTitle>
              <Video className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalVideos}</div>
              <p className="text-xs text-muted-foreground">
                Active product videos
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Views per Video</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{avgViewsPerVideo}</div>
              <p className="text-xs text-muted-foreground">
                Average engagement
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Top Performing Videos */}
          <Card>
            <CardHeader>
              <CardTitle>Top Performing Videos</CardTitle>
              <CardDescription>Most viewed product videos</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingTop ? (
                <div className="text-center py-8 text-muted-foreground">Loading...</div>
              ) : topVideos && topVideos.length > 0 ? (
                <div className="space-y-4">
                  {topVideos.map((video, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 rounded-lg border"
                    >
                      <div className="flex-1">
                        <div className="font-medium">{video.productName}</div>
                        <div className="text-sm text-muted-foreground truncate max-w-xs">
                          {video.videoUrl}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Eye className="h-4 w-4 text-muted-foreground" />
                        <span className="font-bold">{video.viewCount}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No video views yet
                </div>
              )}
            </CardContent>
          </Card>

          {/* Top Products by Video Views */}
          <Card>
            <CardHeader>
              <CardTitle>Top Products by Video Engagement</CardTitle>
              <CardDescription>Products with most video views</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingAll ? (
                <div className="text-center py-8 text-muted-foreground">Loading...</div>
              ) : topProducts && topProducts.length > 0 ? (
                <div className="space-y-4">
                  {topProducts.map((product, index) => (
                    <div
                      key={product.productId}
                      className="flex items-center justify-between p-3 rounded-lg border"
                    >
                      <div className="flex-1">
                        <div className="font-medium">{product.productName}</div>
                        <div className="text-sm text-muted-foreground">
                          {product.videoCount} video{product.videoCount !== 1 ? "s" : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                        <span className="font-bold">{product.totalViews}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No video views yet
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* All Videos Table */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>All Video Analytics</CardTitle>
            <CardDescription>Complete list of all product videos and their performance</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingAll ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : allAnalytics && allAnalytics.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-3 font-medium">Product</th>
                      <th className="text-left p-3 font-medium">Video URL</th>
                      <th className="text-right p-3 font-medium">Views</th>
                      <th className="text-right p-3 font-medium">Last Viewed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allAnalytics.map((video, index) => (
                      <tr key={index} className="border-b hover:bg-muted/50">
                        <td className="p-3">{video.productName}</td>
                        <td className="p-3">
                          <div className="max-w-xs truncate text-sm text-muted-foreground">
                            {video.videoUrl}
                          </div>
                        </td>
                        <td className="p-3 text-right font-medium">{video.viewCount}</td>
                        <td className="p-3 text-right text-sm text-muted-foreground">
                          {video.lastViewedAt
                            ? new Date(video.lastViewedAt).toLocaleDateString()
                            : "Never"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No video analytics data yet. Videos will appear here once they start getting views.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
