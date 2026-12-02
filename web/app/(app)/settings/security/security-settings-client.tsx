import Link from "next/link";
import { SettingsCard } from "../components/settings-card";
import { SettingsSection } from "../components/settings-section";

export function SecuritySettingsClient() {
  return (
    <div className="space-y-6">
      <SettingsSection title="Security" description="Availability of account security controls." />
      <SettingsCard
        title="Session management"
        description="A verified list of signed-in devices, login history, and remote session revocation are not available in this release."
      >
        <p className="text-sm text-muted-foreground">
          No device names, locations, or login times are shown without a verified session record.
          Signing out from Account ends the current browser session.
        </p>
        <Link
          href="/settings/account"
          className="mt-3 inline-flex text-sm font-medium text-primary underline"
        >
          Open Account
        </Link>
      </SettingsCard>
      <SettingsCard
        title="Password and multi-factor authentication"
        description="Password changes and MFA setup are not available in this release."
      >
        <p className="text-sm text-muted-foreground">
          Use Help if you need assistance accessing your account.
        </p>
        <Link
          href="/support"
          className="mt-3 inline-flex text-sm font-medium text-primary underline"
        >
          Open Help
        </Link>
      </SettingsCard>
    </div>
  );
}
