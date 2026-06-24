const items = [
  {
    q: 'What does Slidr actually output?',
    a: "Slidr exports a finished slideshow as a folder of sequenced images with your captions overlaid — ready to upload directly to TikTok's photo mode. No video encoding, no editing software required.",
  },
  {
    q: 'Do I need design skills to use Slidr?',
    a: "None at all. You pick your photos, write (or generate) your captions, and Slidr handles all the layout and rendering. The output is formatted precisely for TikTok's 9:16 aspect ratio.",
  },
  {
    q: 'How does AI caption assist work?',
    a: 'Give Slidr a topic or paste a brief, and the AI generates a hook, body copy, and CTA for each slide. You can accept, tweak, or regenerate — it\'s a starting point, not a locked output.',
  },
  {
    q: 'What is MCP support and do I need it?',
    a: 'MCP (Model Context Protocol) lets you control Slidr from AI agents like Claude or Cursor. You can build and render slideshows without opening a browser. It\'s optional — the web app works great on its own.',
  },
  {
    q: 'How long does it take to make a slideshow?',
    a: 'A few minutes. Once your photos are picked and your captions are written (or AI-generated), Slidr renders the finished slideshow in seconds. The creative decisions take longer than the tool does.',
  },
  {
    q: 'Does Slidr post to TikTok automatically?',
    a: "Yes. Connect your TikTok account once and Slidr can publish on your behalf — immediately or on a schedule you set. You can also send posts to your TikTok drafts to review before they go live.",
  },
  {
    q: "What's the difference between draft and public posting?",
    a: 'Public posts go live on your profile at the scheduled time and can add music automatically. Draft posts land in your TikTok inbox so you can review and publish manually. Drafts always work; public auto-posting requires TikTok Content Posting API approval on your account.',
  },
  {
    q: 'Can I schedule a batch of slideshows in advance?',
    a: 'Yes. Build several slideshows in one sitting, assign each its own date and time, and Slidr posts them automatically — so you can keep a consistent cadence without uploading every day.',
  },
  {
    q: 'Does it add music to my slideshows?',
    a: 'Public posts can have music added automatically when published. For drafts, you add a trending sound from the TikTok app before publishing — which is the best way to match a sound that is currently performing.',
  },
  {
    q: 'Can I cancel my plan anytime?',
    a: 'Yes. Cancel at any time from your account settings. You keep access until the end of your billing period with no cancellation fees.',
  },
]

export default function FAQ() {
  return (
    <section className="section section--tight" id="faq">
      <div className="wrap">
        <div className="section-head reveal">
          <p className="eyebrow eyebrow--center">FAQ</p>
          <h2>Questions, answered</h2>
        </div>
        <div className="faq">
          {items.map((item) => (
            <details key={item.q}>
              <summary>
                {item.q}
                <span className="faq__icon" />
              </summary>
              <div className="faq__body">{item.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
