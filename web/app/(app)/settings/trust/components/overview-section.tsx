import { SettingsCard } from "../../components/settings-card";

const storedItems = [
  {
    label: "Tasks, goals, and calendar",
    description: "The records and details you add to your account.",
  },
  {
    label: "Journal and notes",
    description: "Your writing and any information you choose to include.",
  },
  { label: "AI conversations", description: "Your messages and the assistant’s responses." },
  { label: "AI memories", description: "Saved context shown in the AI Memory tab, when enabled." },
  {
    label: "Preferences and focus sessions",
    description: "Your saved settings and recorded focus activity.",
  },
];

export function OverviewSection() {
  return (
    <div className="space-y-6">
      <SettingsCard
        title="What Orovi stores"
        description="Your account starts empty. Orovi stores the content you create and the settings you save."
      >
        <ul className="grid gap-3 sm:grid-cols-2">
          {storedItems.map((item) => (
            <li key={item.label} className="rounded-md border border-border p-3">
              <p className="text-sm font-medium">{item.label}</p>
              <p className="text-xs text-muted-foreground">{item.description}</p>
            </li>
          ))}
        </ul>
      </SettingsCard>
      <SettingsCard
        title="AI and your data"
        description="Understand what happens when you use the assistant."
      >
        <p className="text-sm text-muted-foreground">
          AI requests can send your message and relevant account context to the configured cloud AI
          provider. Disabling memory prevents saved AI memories from being formed or used; it does
          not delete conversation history or make cloud requests stay on your device.
        </p>
      </SettingsCard>
      <SettingsCard title="Your controls" description="Review the records in your account.">
        <p className="text-sm text-muted-foreground">
          Use AI Memory to review, edit, or delete saved memories. Data Export provides a JSON copy
          of your account records. Delete Data lets you remove stored content. Review the privacy
          policy for account deletion and retention details.
        </p>
      </SettingsCard>
      <SettingsCard title="Account access" description="Your account requires a signed-in session.">
        <p className="text-sm text-muted-foreground">
          Orovi uses HTTPS for requests to its hosted services. Your records are stored by the
          backend configured for this deployment. This is not end-to-end encryption: the service
          processes your data to provide app features.
        </p>
      </SettingsCard>
    </div>
  );
}
