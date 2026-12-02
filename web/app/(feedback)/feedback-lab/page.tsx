import type { Metadata } from "next";

import { FeedbackLabClient } from "./feedback-lab-client";

export const metadata: Metadata = {
  title: "Send feedback — Orovi",
  robots: { index: false, follow: false },
};

export default function FeedbackLabPage() {
  return <FeedbackLabClient />;
}
