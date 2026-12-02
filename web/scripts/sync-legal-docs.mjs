// Keep reviewable Markdown copies synchronized with the public policy content.
import { readFileSync, writeFileSync } from "node:fs";
const legal = JSON.parse(readFileSync(new URL("../content/legal.json", import.meta.url), "utf8"));
for (const policy of legal.policies) {
  const text =
    [
      `# ${policy.title}`,
      `**Updated:** ${legal.updatedAt} · **Version:** ${legal.version}`,
      `**Effective date:** ${legal.effectiveDate ?? "Not yet set; revision date is not an effective date."}`,
      `**Operator:** ${legal.operatorName} · ${legal.operatorLocation}`,
      `**Contact:** ${legal.contactEmail}`,
      policy.summary,
      ...policy.sections.flatMap((section) => [
        `## ${section.title}`,
        ...section.paragraphs,
        ...(section.items.length ? [section.items.map((item) => `- ${item}`).join("\n")] : []),
      ]),
    ].join("\n\n") + "\n";
  const path = new URL(`../../docs/legal/${policy.slug}.md`, import.meta.url);
  if (process.argv.includes("--check")) {
    if (readFileSync(path, "utf8") !== text)
      throw new Error(`${policy.slug}: legal documents need synchronization`);
  } else writeFileSync(path, text);
}
