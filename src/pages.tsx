import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { WorkshopDrawing } from './Blueprint'
import { Arrow, Cube, EnquiryBand, FounderPortrait, PageIntro, Process, SectionLabel, TechnicalIcon, TextLink, WhatsAppButton, WhatsAppIcon } from './components'
import { asset, locationName, phone, trainingSessions, whatsapp } from './content'
import { HeroWardrobe } from './studio/HeroWardrobe'
import { StudioConfigurator } from './studio/StudioConfigurator'

export function Home() {
  return <>
    <section className="blue home-hero content-pad">
      <div className="hero-copy">
        <p className="eyebrow project-id">Project / EW–001</p>
        <h1>The future<br className="hero-break" /> is yours<br className="hero-break" /> to build.</h1>
        <div className="hero-hatch" aria-hidden="true" />
        <p className="hero-description">Practical carpentry training.<br />Custom furniture. Real opportunities.</p>
        <div className="button-row">
          <Link className="button button-paper" to="/training">Explore Training <Arrow /></Link>
          <Link className="button" to="/design-studio">Design Studio <Cube /></Link>
        </div>
      </div>
      <HeroWardrobe />
    </section>
    <Process />
    <section className="blue founder-split">
      <div className="founder-photo-panel"><FounderPortrait /></div>
      <div className="founder-copy">
        <p className="eyebrow">Meet Esethu</p>
        <h2>Carpenter.<br />Entrepreneur.<br />Facilitator.</h2>
        <p>Meet Esethu Mashobane, the founder helping others discover what they are capable of building.</p>
        <TextLink to="/about">Read her story</TextLink>
      </div>
    </section>
    <section className="paper home-offerings">
      <article>
        <SectionLabel>02 / Training</SectionLabel><TechnicalIcon name="practice-drill" />
        <h2>Learn the trade.</h2>
        <p>Practical, facilitator-led carpentry training in Nelspruit. Enquire about the proposed five-day format and upcoming sessions.</p>
        <TextLink to="/training">See the programme</TextLink>
      </article>
      <article>
        <SectionLabel>03 / Design Studio</SectionLabel><TechnicalIcon name="wardrobe" />
        <h2>Build for your space.</h2>
        <p>See a wardrobe come apart, explore materials and dimensions, and use your preferences to start a custom furniture enquiry.</p>
        <TextLink to="/design-studio">Open the studio</TextLink>
      </article>
    </section>
    <EnquiryBand />
  </>
}

const facts = [
  ['calendar', 'Five-day format (to be confirmed)'], ['location', locationName],
  ['people', 'Hands-on training'], ['safety-helmet', 'Facilitator-led'],
] as const

const faqs = [
  ['When is the next session?', 'Session dates will appear here once confirmed. Register your interest on WhatsApp to ask about the next available session.'],
  ['How long is the programme?', 'The proposed format is five days. Confirm the schedule and daily times with Esethu when you enquire.'],
  ['Can I enquire if I’m new to carpentry?', 'Yes. Tell Esethu about your experience so she can advise you on the right next step and confirm any requirements.'],
  ['How much does training cost?', 'Training fees are available on enquiry. Contact Esethu for the cost and what is included.'],
  ['What do I need to bring?', 'Confirm any materials, tools and safety equipment requirements with Esethu before attending.'],
] as const

function TrainingEnquiry() {
  const [sessionId, setSessionId] = useState('next')
  function sendEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const session = trainingSessions.find(item => item.id === sessionId)
    const notes = String(data.get('notes')).trim()
    const message = [
      'Hi Esethu Woodworks, I’d like to register my interest in practical carpentry training.',
      `Name: ${String(data.get('name')).trim()}`,
      `Session: ${session ? `${session.label} — ${session.date} (${session.location})` : 'Next available session'}`,
      `Experience: ${data.get('experience')}`,
      notes ? `Questions: ${notes}` : '',
      'Please confirm availability, the schedule and fees.',
    ].filter(Boolean).join('\n')
    window.location.assign(whatsapp(message))
  }
  return <form className="draft-form" onSubmit={sendEnquiry}>
    <label>Your name<input name="name" autoComplete="name" required maxLength={80} /></label>
    <label>Preferred session<select name="session" value={sessionId} onChange={event => setSessionId(event.target.value)}>
      <option value="next">Next available session</option>
      {trainingSessions.map(session => <option key={session.id} value={session.id}>{session.label} — {session.date}</option>)}
    </select></label>
    <label>Carpentry experience<select name="experience"><option>New to carpentry</option><option>Some hands-on experience</option><option>Looking to build on existing skills</option></select></label>
    <label>Questions (optional)<textarea name="notes" rows={3} maxLength={400} /></label>
    <button className="button button-blue" type="submit"><WhatsAppIcon /> Register your interest</button>
  </form>
}

export function Training() {
  return <>
    <PageIntro number="02 / Training" icon="practice-drill" title={<>Learn the trade.<br />Build your skills.</>}>A practical, facilitator-led carpentry programme in Nelspruit, Mpumalanga.</PageIntro>
    <section className="paper training-preview">
      <div className="blue"><WorkshopDrawing /></div>
      <div className="draft-frame training-facts">
        <p className="eyebrow">Programme at a glance</p>
        <ul>{facts.map(([icon, fact]) => <li key={icon}><TechnicalIcon name={icon} />{fact}</li>)}</ul>
        <button className="button button-blue" onClick={() => document.getElementById('training-enquiry')?.focus()}>Register your interest <Arrow /></button>
      </div>
    </section>
    <Process title="The learning framework" />
    <section className="blue content-pad section-pad compact-feature facilitator-feature">
      <div><p className="eyebrow">Your facilitator</p><h2>Learn with Esethu.</h2><p>Esethu Mashobane is a carpenter, entrepreneur and facilitator. Her approach puts hands-on practice at the centre of learning the trade.</p><TextLink to="/about">Meet Esethu</TextLink></div>
      <FounderPortrait compact />
    </section>
    <section className="paper content-pad section-pad detail-split">
      <div><SectionLabel>02.01 / Upcoming sessions</SectionLabel><h2>Plan your training.</h2>
        {trainingSessions.length ? <ul className="ruled-list">{trainingSessions.map(session => <li key={session.id}>{session.label} — {session.date}, {session.location}</li>)}</ul> : <p>No dates have been confirmed yet. Register your interest to ask about the next session.</p>}
      </div>
      <div><h3 tabIndex={-1} id="training-enquiry">Training enquiry</h3><TrainingEnquiry /></div>
    </section>
    <section className="paper content-pad section-pad faq"><SectionLabel>02.02 / Field notes</SectionLabel><h2>Frequently asked questions</h2>
      {faqs.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
    </section>
  </>
}

export function Studio() {
  return <>
    <PageIntro number="03 / Design Studio" icon="cabinet" title={<>Design your<br />custom furniture.</>}>Explore, customise and request a quotation for furniture built around your space.</PageIntro>
    <StudioConfigurator />
  </>
}

export function About() {
  return <>
    <PageIntro number="04 / About" icon="set-square" title={<>The maker<br />behind the builds.</>}>Esethu Mashobane is a carpenter, entrepreneur and facilitator with a passion for skills development and practical craftsmanship.</PageIntro>
    <section className="paper training-preview">
      <div className="blue founder-photo-panel"><FounderPortrait eager /></div>
      <div className="draft-frame training-facts"><p className="eyebrow">Meet Esethu Mashobane</p><ul className="maker-list">
        <li>Carpentry and furniture making</li><li>Training and facilitation</li><li>Women in woodwork</li><li>Based in {locationName}</li>
      </ul></div>
    </section>
    <section className="paper content-pad section-pad detail-split">
      <div><SectionLabel>04.01 / The workshop</SectionLabel><h2>Skills you can build on.</h2></div>
      <div><p>Esethu Woodworks is a training-first woodworking business. The focus is on making carpentry practical and giving people the chance to learn by doing.</p><p>The workshop also takes enquiries for custom furniture. The Design Studio lets you explore a concept and share the preferences that matter for your space.</p><TextLink to="/training">Explore training</TextLink></div>
    </section>
    <EnquiryBand />
  </>
}

export function Contact() {
  return <>
    <PageIntro number="05 / Contact" icon="tape-measure" title={<>Start your build.</>}>Talk to Esethu about carpentry training, group workshops or furniture for your space.</PageIntro>
    <section className="paper content-pad section-pad detail-split">
      <div><SectionLabel>05.01 / Send an enquiry</SectionLabel><h2>What are you working on?</h2><p>Message Esethu directly, or use the training and furniture enquiry tools to share a few details first.</p>
        <div className="contact-actions"><WhatsAppButton className="button-blue">Message on WhatsApp</WhatsAppButton><TextLink to="/training">Training enquiries</TextLink><TextLink to="/design-studio">Custom furniture quotations</TextLink></div>
      </div>
      <div className="draft-frame contact-details"><p className="eyebrow">Workshop details</p><h3>{locationName}</h3><p><a href="tel:+27762061830">{phone}</a></p><p>Training fees and furniture quotations are available on enquiry.</p></div>
    </section>
  </>
}
