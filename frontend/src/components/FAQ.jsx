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
