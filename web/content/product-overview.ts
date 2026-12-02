/** Public facts shared by the product page and its plain-text representation. */
export const productOverview = {
  description:
    "Orovi is a beta productivity app with live capabilities for task management, capture, calendar, journal, notes, and optional NVIDIA cloud AI chat.",
  steps: [
    {
      title: "Capture what matters",
      detail: "Quickly record priorities, tasks, and ideas as they come to you.",
    },
    {
      title: "Shape your day",
      detail: "Organize your calendar, tasks, and notes to create a realistic daily plan.",
    },
    {
      title: "Reflect in journals and notes",
      detail: "Review what happened, consider what worked, and adjust your approach.",
    },
    {
      title: "Think with optional AI",
      detail: "Use NVIDIA cloud AI chat to help think through plans and reflections when enabled.",
    },
  ],
  questions: [
    {
      question: "What can I do with Orovi right now?",
      answer:
        "Orovi's live beta includes tasks, capture, calendar, journal, notes, and optional NVIDIA cloud AI chat.",
    },
    {
      question: "How does Orovi's optional AI work?",
      answer:
        "When enabled, Orovi connects to NVIDIA cloud AI chat to help you think through goals, plans, and reflections. You decide which actions to take; AI responses can be mistaken and should be verified. Prompts and the context you choose to share are sent to a cloud AI provider; see the privacy and AI transparency policies.",
    },
    {
      question: "Is Orovi available as a finished product?",
      answer:
        "Orovi is currently in beta. Live features include tasks, capture, calendar, journal, notes, and optional cloud AI chat. Features may change as the beta develops.",
    },
  ],
} as const;
