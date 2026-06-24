// Blog post metadata, shared by the /blog index and each post page. Order =
// newest first. `slug` is the path under /blog; each post has its own route.
export const POSTS = [
  {
    slug: 'how-many-photos-tiktok-slideshow',
    title: 'How Many Photos Should a TikTok Slideshow Have?',
    description:
      'Most TikTok slideshows perform best with 6–10 photos. Fewer than 4 feels thin; more than ~12 hurts watch-through. Here\'s how to pick the right number.',
    date: '2026-06-24',
    excerpt:
      'The sweet spot is 6–10 slides. Here\'s why too few and too many both cost you reach — and how to decide for your format.',
  },
  {
    slug: 'tiktok-slideshow-not-getting-views',
    title: "Why Your TikTok Slideshow Isn't Getting Views (and How to Fix It)",
    description:
      'TikTok slideshows usually flop because of a weak first slide, no trending sound, too much text, or inconsistent posting. Here are the fixes that move the needle.',
    date: '2026-06-24',
    excerpt:
      'A weak hook, no sound, walls of text, or posting once and quitting — the usual culprits, and what to do about each.',
  },
  {
    slug: 'how-to-add-music-to-tiktok-slideshow',
    title: 'How to Add Music to a TikTok Slideshow',
    description:
      'To add music to a TikTok slideshow: pick a trending sound in the TikTok editor before posting, or let auto-add music handle it on public posts. Full guide.',
    date: '2026-06-24',
    excerpt:
      'Use a trending sound from the TikTok editor, or let public auto-posts add music for you. Here\'s when to use each.',
  },
]

export const postBySlug = (slug) => POSTS.find((p) => p.slug === slug)
