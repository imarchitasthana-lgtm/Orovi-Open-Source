/** Empty public preview. Account records are never manufactured. */
export const LANDING_PREVIEW = {
  /** First impression: greeting + supportive subtitle. */
  greeting: {
    salutation: "Welcome to",
    name: "Orovi",
    subtitle: "One meaningful thing is enough for today.",
  },

  /** Pace-not-productivity headline stats (no infra phrasing). */
  metrics: [] as { label: string; value: string; tone: "primary" | "neutral" }[],
  tasks: [] as { title: string; priority: "high" | "medium" | "low"; when: string }[],

  /** Journal panel inside the mock dashboard. */
  journal: {
    kicker: "Today",
    excerpt: "Your journal starts empty. Write your first reflection.",
    wordCount: 0,
    insight: "No insights yet",
    insightDetail: "Insights require your own journal entries.",
  },

  /** Chat-style preview pane shown when the user clicks "Chat". */
  chat: {
    question: "Start your own conversation",
    answer: "Responses will appear after you send a message.",
  },

  /** What the tiny preview-state strip shows above the frame. */
  stateLabels: {
    today: "Today",
    journal: "Journal",
    chat: "Chat",
  },

  /** Footer trust line. Editorial, no marketing copy. */
  trust: "Your workspace starts with your own content",
} as const;

export type PreviewView = "today" | "journal" | "chat";
