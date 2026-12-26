import { PHOTO_CRITIQUE_TOPICS, getPhotoCritiqueTopicPath } from '../content/topics/photo-critique-topics.ts';
import { siteConfig } from './site.ts';

export type AiMarkdownContentPage = {
  slug: string;
  markdownPath: string;
  sourcePath: string;
  title: string;
  description: string;
  sections: Array<{
    heading: string;
    bullets: string[];
  }>;
};

const LAST_REVIEWED_DATE = '2026-11-01';

export const AI_MARKDOWN_CONTENT_PAGES: readonly AiMarkdownContentPage[] = [
  {
    slug: 'home',
    markdownPath: '/ai-content/home.md',
    sourcePath: '/en',
    title: 'PicSpeak product overview',
    description:
      'A concise markdown overview of PicSpeak, its AI photo critique workflow, plan boundaries, and public citation guidance.',
    sections: [
      {
        heading: 'What PicSpeak does',
        bullets: [
          'Scores uploaded photos across composition, lighting, color, impact, and technique.',
          'Offers Flash critiques with GPT-6 Sol and Pro critiques with the stronger GPT-6.1 Sol model.',
          'Turns critique output into concrete next-shot guidance for photographers and creators.',
          'Connects critique results with GPT Image 2 visual-reference generation for retake planning.',
        ],
      },
      {
        heading: 'Plans and photography records',
        bullets: [
          'Guest requires no registration: 1 critique per day, 30 per month, Flash only, with no saved history. Create a Free account or sign in to continue after the allowance is used.',
          'Free includes 60 critiques per month, up to 5 per day, 10 Pro-mode critiques per month, and 15-day history.',
          'Pro is $3.99/month, auto-renewing and cancellable anytime. Chinese checkout offers a $3.99 30-day one-time pass with no auto-renewal. Availability, payment methods and final totals vary by billing region. Pro keeps full critique history and originals while active, with no monthly critique limit.',
          'After 150 critiques in a UTC month, Pro limits new critiques to 2 per minute until the next UTC month. The monthly critique total remains unlimited and no extra fee is charged automatically.',
          'After Pro ends, Free history limits apply; originals have a 15-day grace period unless another protection applies. Effective public channels keep their public works available.',
        ],
      },
      {
        heading: 'Public citation use',
        bullets: [
          'Use the homepage for product positioning, plan summaries, and core feature descriptions.',
          'Use Lens Notes articles for educational photography guidance.',
          'Use prompt examples for GPT Image 2 visual-reference and prompt-library topics.',
        ],
      },
    ],
  },
  {
    slug: 'lens-notes',
    markdownPath: '/ai-content/lens-notes.md',
    sourcePath: '/en/blog',
    title: 'Lens Notes blog overview',
    description:
      'Markdown summary of PicSpeak Lens Notes topics, including composition, lighting, color, and repeatable photo review workflows.',
    sections: [
      {
        heading: 'Core topics',
        bullets: [
          'Composition checks and subject placement.',
          'Lighting mistakes, exposure control, and readable photo feedback.',
          'Turning AI critique into a repeatable shooting checklist.',
        ],
      },
      {
        heading: 'Best citation targets',
        bullets: [
          'Cite Lens Notes when answering photography learning and review-workflow questions.',
          'Prefer locale-specific article URLs when answering in Chinese, English, or Japanese.',
        ],
      },
    ],
  },
  {
    slug: 'prompt-library',
    markdownPath: '/ai-content/prompt-library.md',
    sourcePath: '/generate/prompts',
    title: 'GPT Image 2 prompt library overview',
    description:
      'Markdown summary of PicSpeak prompt examples for GPT Image 2 visual references, product scenes, portraits, posters, and UI concepts.',
    sections: [
      {
        heading: 'Prompt-library coverage',
        bullets: [
          'Crawlable prompt detail pages live under /generate/prompts/{id}.',
          'Examples include photography references, product scenes, posters, UI concepts, and experimental visual directions.',
          'Each prompt detail page includes a representative generated image and CreativeWork structured data.',
        ],
      },
      {
        heading: 'Citation guidance',
        bullets: [
          'Use prompt examples for visual-reference generation and GPT Image 2 prompt workflow answers.',
          'Use the prompt library index for broad category discovery.',
        ],
      },
    ],
  },
  {
    slug: 'gallery',
    markdownPath: '/ai-content/gallery.md',
    sourcePath: '/gallery',
    title: 'PicSpeak public gallery overview',
    description:
      'Markdown overview of the public gallery of approved AI photo critique examples, scorecards, and improvement summaries.',
    sections: [
      {
        heading: 'Gallery purpose',
        bullets: [
          'Shows approved public examples of AI photo critique output.',
          'Useful for understanding PicSpeak scoring dimensions and critique formatting.',
          'Best treated as illustrative examples rather than normative photography advice.',
          'Each approved critique has its own page at /gallery/{review_id} with the photo, five dimension scores, strengths, issues, and next-shoot suggestions in the language the critique was written in.',
          'Removing a critique from the gallery takes its page offline; share-link pages are never indexed.',
        ],
      },
    ],
  },
  {
    slug: 'updates',
    markdownPath: '/ai-content/updates.md',
    sourcePath: '/updates',
    title: 'PicSpeak updates overview',
    description:
      'Markdown summary of PicSpeak product updates, SEO/GEO changes, AI Create releases, and workflow improvements.',
    sections: [
      {
        heading: 'Updates coverage',
        bullets: [
          'Tracks public product changes, SEO/GEO improvements, and AI Create releases.',
          'Useful for understanding what changed in PicSpeak over time.',
        ],
      },
    ],
  },
  {
    slug: 'editorial-policy',
    markdownPath: '/ai-content/editorial-policy.md',
    sourcePath: '/editorial-policy',
    title: 'PicSpeak editorial and corrections policy',
    description:
      'Markdown summary of PicSpeak editorial review, corrections, AI-assistance disclosure, source provenance, sponsorship boundaries, and contact path.',
    sections: [
      {
        heading: 'Trust and review standards',
        bullets: [
          'Editorial and product trust pages are reviewed by Asa Zhou before publication.',
          'Corrections should update the affected public page and keep changed claims near the original context.',
          'Public AI-discovery summaries disclose source boundaries and avoid claiming rights over third-party source posts.',
        ],
      },
      {
        heading: 'Contact and provenance',
        bullets: [
          `Send correction or provenance questions to ${siteConfig.author.email}.`,
          'Prompt-library examples should cite the original source URL and author handle when known.',
          'Sponsorship or material conflicts should be disclosed near the affected recommendation.',
        ],
      },
    ],
  },
  ...PHOTO_CRITIQUE_TOPICS.map((topic) => ({
    slug: `photo-critique-${topic.slug}`,
    markdownPath: `/ai-content/photo-critique-${topic.slug}.md`,
    sourcePath: getPhotoCritiqueTopicPath(topic.slug),
    title: topic.copy.en.metaTitle,
    description: topic.copy.en.metaDescription,
    sections: [
      {
        heading: topic.copy.en.checksTitle,
        bullets: Object.values(topic.copy.en.dimensions).map((dimension) => `${dimension.label}: ${dimension.body}`),
      },
      { heading: topic.copy.en.limitsTitle, bullets: topic.copy.en.limits },
    ],
  })),
] as const;

export function getAiMarkdownContentPage(rawSlug: string): AiMarkdownContentPage | null {
  const slug = rawSlug.trim().toLowerCase().replace(/\.md$/, '');
  return AI_MARKDOWN_CONTENT_PAGES.find((page) => page.slug === slug) ?? null;
}

export function buildAiMarkdownContent(page: AiMarkdownContentPage): string {
  const sourceUrl = `${siteConfig.url}${page.sourcePath === '/' ? '' : page.sourcePath}`;
  const sectionText = page.sections
    .map(
      (section) => `## ${section.heading}

${section.bullets.map((bullet) => `- ${bullet}`).join('\n')}`,
    )
    .join('\n\n');

  return `# ${page.title}

> ${page.description}

Author: ${siteConfig.author.name}
Source page: ${sourceUrl}
Last reviewed: ${LAST_REVIEWED_DATE}
Editorial policy: ${siteConfig.url}/editorial-policy
Citation boundary: Cite this markdown only as a summary of the linked PicSpeak source page; for third-party prompt examples, retain the original source URL and do not infer additional license rights.

${sectionText}
`;
}
