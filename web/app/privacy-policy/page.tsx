import type { Metadata } from "next";
import { LegalPolicyPage } from "@/components/legal/legal-policy-page";
import legal from "@/content/legal.json";

const policy = legal.policies[1]!;
export const metadata: Metadata = {
  title: policy.title,
  description: policy.summary,
  alternates: { canonical: "/privacy-policy" },
};

export default function PolicyPage() {
  return <LegalPolicyPage policy={policy} />;
}
