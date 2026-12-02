"use client";
import Link from "next/link";
import legal from "@/content/legal.json";
import { Button } from "@/components/ui/button";
import { usePreferenceSave } from "./settings/hooks/use-preference-save";

export function PrivacyUpdateNotice() {
  const notice = usePreferenceSave({
    initialValue: "",
    label: "Privacy notice seen",
    key: "privacy_notice_seen_version",
  });
  if (notice.value === legal.version) return null;
  return (
    <aside
      aria-label="Privacy policy update"
      className="mx-4 mt-4 space-y-2 rounded-lg border p-3 text-sm"
    >
      <p>
        Privacy update: hosted workspace data uses cloud services. AI providers may retain or train
        on data you send. Orovi may sell user data in the future, including personal journals and
        chats, with the notices and choices in the Privacy Policy. This notice is not consent to a
        sale.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Link className="underline" href="/privacy-policy">
          Read the updated Privacy Policy
        </Link>
        <Link className="underline" href="/settings/privacy">
          Manage your privacy choices
        </Link>
        <Button
          size="sm"
          variant="ghost"
          disabled={notice.status === "saving"}
          onClick={() => notice.setValue(legal.version)}
        >
          Dismiss notice
        </Button>
      </div>
      {notice.status === "error" && (
        <p role="alert">Couldn't save that you saw this notice. Try again.</p>
      )}
    </aside>
  );
}
