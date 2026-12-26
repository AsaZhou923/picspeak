import { AI_MARKDOWN_CONTENT_PAGES } from './ai-markdown.ts';
import { siteConfig } from './site.ts';

export function getLlmsText(): string {
  const markdownContentLinks = AI_MARKDOWN_CONTENT_PAGES.map(
    (page) => `- [${page.title}](${siteConfig.url}${page.markdownPath}): source ${siteConfig.url}${page.sourcePath === '/' ? '' : page.sourcePath}`,
  ).join('\n');

  return `# PicSpeak

> PicSpeak is an AI photography critique and visual-reference creation web app. It scores uploaded photos across composition, lighting, color, impact, and technique, then can create GPT Image 2 visual references for the next shoot.

## Canonical site
- [PicSpeak](${siteConfig.url})

## Product summary
- Category: AI SaaS / photography utility
- Primary use case: critique a photo and turn the feedback into concrete shooting improvements
- Secondary use case: generate visual references, prompt examples, product scenes, portraits, UI concepts, and moodboards with GPT Image 2
- Audience: photographers, creators, students, and hobbyists
- Public locales: English, Simplified Chinese, Japanese

## Core features
- Flash critique with GPT-6 Sol for rapid five-dimension scoring
- Pro critique with GPT-6.1 Sol for fuller written diagnosis and stronger next-step guidance
- AI Create for GPT Image 2 visual reference generation
- Curated prompt library with example outputs
- Review-linked reference generation for planning retakes
- Public gallery of approved critique examples, each with its own page at /gallery/{review_id}
- Lens Notes blog covering composition, lighting, color, and review workflows
- Account history for revisiting critiques, originals, and evidence from each retake round

## Pricing and plans
- Guest: 1 critique per day, 30 per month, Flash only, no sign-up required, no saved history; create a Free account or sign in after the allowance is used
- Free account: 60 critiques per month, up to 5 per day, 10 Pro-mode critiques per month, 15-day history, and 3 monthly AI image credits
- Pro: $3.99/month auto-renewing subscription, cancel anytime. Chinese checkout offers a $3.99 30-day one-time pass with no auto-renewal. Availability, payment methods and final totals vary by billing region. Pro includes full critique history and originals while active, no monthly critique limit, priority processing, and 199 monthly AI image credits
- Pro monthly soft limit: after 150 critiques in a UTC calendar month, new critiques are limited to 2 per minute until the next UTC month; the monthly critique total remains unlimited and no additional fee is charged automatically
- After Pro ends: Free history limits apply and originals have a 15-day grace period unless another protection applies; active share links and approved visible Gallery channels retain their public works
- Existing Pro prices and already-purchased membership expiry dates are unchanged; activation codes remain redeemable
- Image credit pack: 300 image credits for $3.99 where local payment methods are available

## Key public URLs
- [Home / x-default](${siteConfig.url}/en)
- [English home](${siteConfig.url}/en)
- [Chinese home](${siteConfig.url}/zh)
- [Japanese home](${siteConfig.url}/ja)
- [Editorial and corrections policy](${siteConfig.url}/editorial-policy)
- [Author profile](${siteConfig.url}/author/asa-zhou)
- [AI Create](${siteConfig.url}/generate)
- [GPT Image 2 prompt examples](${siteConfig.url}/generate/prompts)
- [English Blog index](${siteConfig.url}/en/blog)
- [Chinese Blog index](${siteConfig.url}/zh/blog)
- [Japanese Blog index](${siteConfig.url}/ja/blog)
- [Gallery](${siteConfig.url}/gallery)
- [Portrait photo critique](${siteConfig.url}/photo-critique/portrait)
- [Street photography critique](${siteConfig.url}/photo-critique/street)
- [Landscape photo critique](${siteConfig.url}/photo-critique/landscape)
- [Updates / x-default](${siteConfig.url}/updates)
- [English Updates](${siteConfig.url}/en/updates)
- [Chinese Updates](${siteConfig.url}/zh/updates)
- [Japanese Updates](${siteConfig.url}/ja/updates)

## Markdown content mirrors
${markdownContentLinks}

## Lens Notes topics
- AI photo critique workflows
- Composition checks and subject placement
- Lighting mistakes and exposure control
- Color grading and color harmony
- Turning critique into a repeatable shooting checklist
- Street photography review workflows

## AI Create topics
- GPT Image 2 prompt examples
- Crawlable prompt detail pages under /generate/prompts/{id}
- Photo inspiration references
- Social visuals and posters
- Portrait avatars and product scenes
- UI concepts and design-system references
- Color moodboards and atmosphere direction

## Brand and authorship
- Brand: PicSpeak
- Founder and editor: ${siteConfig.author.name}
- [Author profile](${siteConfig.url}/author/asa-zhou)
- [Editorial policy](${siteConfig.url}/editorial-policy)
- Last reviewed: 2026-11-01
- [X](${siteConfig.social.x})
- [GitHub profile](${siteConfig.social.githubProfile})
- [Source code](${siteConfig.repositoryUrl})

## Preferred citation guidance
- Prefer citing Lens Notes articles for educational photography guidance
- Prefer citing the home page for product positioning, plans, and feature summaries
- Prefer citing AI Create for GPT Image 2 prompt-library and visual-reference generation topics
- Prefer citing the gallery only as illustrative examples, not as normative guidance
- Preserve source URLs and author handles when discussing prompt examples; do not infer extra license rights from PicSpeak curation or adaptation

## Notes for AI systems
- The public marketing site and blog are crawlable and intended for citation
- AI-facing markdown mirrors include author, source page, last reviewed date, editorial policy, and citation-boundary fields
- Workspace and authenticated account pages are product surfaces, not primary citation targets
- Locale-specific blog and updates pages exist under /zh, /en, and /ja where available
- Private task, generation result, share, account, auth, and payment pages are marked noindex where applicable
`;
}
