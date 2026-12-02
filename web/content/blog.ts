/** Public product notes. Existing slugs remain stable for shared links. */
export interface BlogSection { heading?: string; paragraphs: string[]; }
export interface BlogPost { slug: string; title: string; excerpt: string; date: string; readMinutes: number; sections: BlogSection[]; }
export const blogPosts: BlogPost[] = [
  {
    slug: "why-your-journal-shouldnt-train-a-model",
    title: "Your journal deserves clear boundaries",
    excerpt: "Useful AI starts with understanding what you share, where it goes, and how to change your mind.",
    date: "2026-09-30", readMinutes: 2,
    sections: [
      { paragraphs: ["A journal is a place to think without performing. An assistant can help you reflect, but that help should come with a clear explanation of what happens to your writing."] },
      { heading: "Understand the journey", paragraphs: ["Orovi uses a cloud AI provider. Your messages and the context allowed by your settings may be sent to that provider to generate a response. It requires a connection; the model does not run on your device.", "Provider retention and training policies depend on the service and model configured by the operator. We should not promise that data never leaves your device or that every provider has the same policy."] },
      { heading: "Keep context intentional", paragraphs: ["Memory controls let you decide whether the assistant can use saved context. Turning memory off does not make a new AI message local: the message itself still goes to the configured provider.", "Before sharing sensitive writing, review your privacy settings and the privacy policy. You can still organize tasks and write without asking AI for a response."] },
    ],
  },
  {
    slug: "the-case-for-a-local-ai-companion",
    title: "A productivity companion should make the next step easier",
    excerpt: "Less setup, clearer choices, and a little room to breathe. That is the direction we are building toward.",
    date: "2026-09-30", readMinutes: 2,
    sections: [
      { paragraphs: ["Most days do not need a bigger dashboard. They need one place to put the loose ends and a practical way to choose what comes next."] },
      { heading: "Bring the day together", paragraphs: ["Orovi brings planning, tasks, and reflection into a shared workspace. The goal is to help you move from a crowded mind to a manageable day."] },
      { heading: "Help, with honest limits", paragraphs: ["We have moved away from local models. Cloud AI removes model downloads from the product setup and lets the assistant use the provider configured on the backend. It also introduces real costs, connection requirements, and privacy decisions.", "AI suggestions can be wrong. Treat them as a starting point, and review proposed changes before relying on them."] },
      { heading: "Support what comes next", paragraphs: ["Orovi is free during beta. We are planning Pro as a paid way to help fund the project and its running costs. Pricing and benefits need to be clear before anyone pays. Support should feel voluntary, transparent, and connected to a product you find useful."] },
    ],
  },
];
export function getPostBySlug(slug: string): BlogPost | undefined { return blogPosts.find((post) => post.slug === slug); }
