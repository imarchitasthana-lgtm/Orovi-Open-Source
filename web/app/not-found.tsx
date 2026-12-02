import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Container } from "@/components/layout/container";

export default function NotFound() {
  return (
    <main id="orovi-main" className="bg-background">
      <Container>
        <Card>
          <CardHeader>
            <CardTitle>This part of Orovi hasn't opened yet</CardTitle>
            <CardDescription>
              The page you wanted isn't part of Orovi yet — it may be a future surface, or the link
              is from before a recent move. Return to your dashboard and take the next step from
              there.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              If you keep landing here, the address you're following may be from an earlier version
              of the product.
            </p>
          </CardContent>
          <CardFooter>
            <span className="flex-1" />
            <Button asChild>
              <Link href="/dashboard">Return to dashboard</Link>
            </Button>
          </CardFooter>
        </Card>
      </Container>
    </main>
  );
}
