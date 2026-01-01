import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { AlertCircle, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] p-6">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <AlertCircle className="h-16 w-16 text-muted-foreground/30 mb-4" />
          <h1 className="text-2xl font-semibold mb-2">ページが見つかりません</h1>
          <p className="text-muted-foreground mb-6">
            お探しのページは存在しないか、移動した可能性があります。
          </p>
          <Link href="/">
            <Button data-testid="button-go-home">
              <Home className="mr-2 h-4 w-4" />
              ダッシュボードへ
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
