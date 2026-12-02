"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SettingsCard } from "../components/settings-card";
import { SettingsSection } from "../components/settings-section";
import { TogglePreference } from "../components/toggle-preference";
import { usePreferenceSave } from "../hooks/use-preference-save";

export function PrivacySettingsClient() {
  const sale = usePreferenceSave({
    initialValue: true,
    label: "Do not sell or share my data",
    key: "data_sale_opt_out",
  });
  return (
    <div className="space-y-6">
      <SettingsSection title="Privacy" description="Control how your data is used and shared." />
      <SettingsCard
        title="Possible sale of user data"
        description="This includes personal journals and chats, not just anonymous statistics."
      >
        <div className="space-y-3 py-3">
          <p className="text-sm">
            Orovi may sell user data in the future, including identifiable information and workspace
            content. No sale program is implemented in this release. Before a sale begins, the
            specific data, recipients, purposes, and required choices must be explained.
          </p>
          <TogglePreference
            label="Do not sell or share my data"
            description="Record your opt-out preference. It is on by default. Turning it off is not consent to sell sensitive information."
            checked={sale.value}
            onCheckedChange={sale.setValue}
            status={sale.status}
          />
          <p className="text-sm">
            You can also email{" "}
            <a className="underline" href="mailto:orovilife@gmail.com">
              orovilife@gmail.com
            </a>{" "}
            with a privacy request.{" "}
            <Link className="underline" href="/privacy-policy">
              Read the Privacy Policy
            </Link>
            .
          </p>
        </div>
      </SettingsCard>
      <SettingsCard title="Cloud storage and AI">
        <p className="py-3 text-sm">
          Your hosted workspace uses cloud services. AI messages and selected context are sent to
          the chosen provider, which may retain them or use them for training under its policies and
          settings. Orovi cannot inspect or control the provider's internal copies. Copies saved in
          Orovi may remain in our systems.
        </p>
        <Button variant="outline" asChild>
          <Link href="/settings/trust">Manage memory, export, and workspace data</Link>
        </Button>
      </SettingsCard>
      <SettingsCard
        title="Request account deletion"
        description="Account closure is handled by Orovi after verifying your request."
      >
        <Button variant="outline" asChild>
          <a href="mailto:orovilife@gmail.com?subject=Orovi%20account%20deletion%20request">
            Message Orovi to delete your account
          </a>
        </Button>
      </SettingsCard>
    </div>
  );
}
