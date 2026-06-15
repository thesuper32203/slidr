const steps = [
  { num: '01', title: 'Upload your photos', body: 'Drop your photos into a collection. Organize by project, campaign, or vibe. Everything stays sorted and ready to use.' },
  { num: '02', title: 'Write your captions', body: 'Set a hook, body, and CTA for each slide. Use AI caption assist to generate options in seconds or write them yourself.' },
  { num: '03', title: 'Render and download', body: 'Hit render. Slidr builds your finished slideshow with all captions overlaid and ready to upload straight to TikTok.' },
]

export default function HowItWorks() {
  return (
    <section className="section" id="how">
      <div className="wrap">
        <div className="section-head reveal">
          <p className="eyebrow eyebrow--center">How it works</p>
          <h2>From photos to posted in three steps</h2>
          <p>No timeline editor, no export settings. Just a straight line from your ideas to a finished TikTok slideshow.</p>
        </div>
        <div className="steps">
          {steps.map((s, i) => (
            <div className="step reveal" key={s.num}>
              <div className="step__num">{s.num}</div>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
              {i < steps.length - 1 && <div className="step__line" />}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
