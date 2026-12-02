import { SessionClient } from "./session-interactive";

/**
 * Live session route. The body of the route is a client wrapper that
 * owns the timer state machine.
 */
export default function FocusSessionPage() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_minmax(0,360px)]">
      <SessionClient />
    </div>
  );
}
