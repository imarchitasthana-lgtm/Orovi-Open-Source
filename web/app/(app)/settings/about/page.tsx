import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "About Orovi",
};

/**
 * About Orovi — version + architecture summary copied off the
 * landing page so any user can reach it from the settings chrome
 * without bouncing back to the marketing route.
 */
export default function AboutOroviPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">About Orovi</h1>
        <p className="text-sm text-muted-foreground">
          Your AI-powered personal growth companion.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Version</CardTitle>
          <CardDescription>The currently running build of Orovi.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm font-medium text-foreground">Orovi v1.3.0</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Mission</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Orovi helps you understand yourself, build better habits, manage your goals,
            and ascend into your better self. Your journal, habits, reading, schedule,
            and cloud AI work together as one calm, premium surface — built so the
            room is quiet and the work can be loud.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
