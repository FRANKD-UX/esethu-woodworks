import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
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
    <PageIntro number="02 / Training" title={<>Learn the trade.<br />Build your skills.</>}
      visual={<img className="training-drill" src={asset('workshop/cordless-drill.webp')} width="720" height="977" alt="" />}>
      A practical, facilitator-led carpentry programme in Nelspruit, Mpumalanga.
    </PageIntro>
    <section className="paper training-preview">
      <figure className="blue training-scene">
        <img src={asset('workshop/marking-out-900.webp')}
          srcSet={[480, 900, 1536].map(width => `${asset(`workshop/marking-out-${width}.webp`)} ${width}w`).join(', ')}
          sizes="(max-width: 640px) 90vw, min(49vw, 770px)"
          width="1536" height="1024"
          alt="A facilitator points along a carpenter’s square as a learner marks a plywood board with a pencil." />
        <figcaption><span>Measuring &amp; marking</span><span>AI illustration</span></figcaption>
      </figure>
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
    <p className="paper content-pad drill-credit">
      <a href="https://commons.wikimedia.org/wiki/File:Battery_Construction_Cordless_Drill_Edited_2020_(49916988798).jpg" title="Battery Construction Cordless Drill Edited 2020">Drill photo</a> (recoloured) by <a href="https://www.mechanicalcaveman.com/" rel="noreferrer nofollow">Tool Dude8mm</a> · <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>
    </p>
  </>
}

export function Studio() {
  return <>
    <PageIntro number="03 / Design Studio" visual={<TechnicalIcon name="cabinet" />} title={<>Design your<br />custom furniture.</>}>Explore, customise and request a quotation for furniture built around your space.</PageIntro>
    <StudioConfigurator />
  </>
}

export function About() {
  return <>
    <PageIntro number="04 / About" visual={<TechnicalIcon name="set-square" />} title={<>The maker<br />behind the builds.</>}>Esethu Mashobane took her first carpentry course while she was at university. Within a year, she was teaching the trade in her own workshop in Nelspruit.</PageIntro>
    <section className="paper training-preview ew-beginning">
      <div className="blue founder-photo-panel"><FounderPortrait eager /></div>
      <div className="draft-frame training-facts ew-origin">
        <SectionLabel>04.01 / The beginning</SectionLabel>
        <h2>From Umlazi to the workshop.</h2>
        <p>Esethu is from Umlazi, Durban. She was in her final year of Development Studies at the University of Mpumalanga when she decided to try carpentry.</p>
        <ol className="ew-dates">
          <li><time dateTime="2026-01">January 2026</time>She enrolled in a short course at Umalume Wamakhabethe Training Academy. Her facilitator inspired her to take the trade further.</li>
          <li><time dateTime="2026-02">February 2026</time>Just a month later, she opened Esethu Woodworks in Mbombela, Mpumalanga.</li>
        </ol>
      </div>
    </section>
    <section className="paper content-pad section-pad detail-split ew-story ew-start">
      <div>
        <SectionLabel>04.02 / The first orders</SectionLabel>
        <h2><span>R4,000</span> and a vision.</h2>
        <div className="ew-tools" aria-hidden="true">
          <TechnicalIcon name="tape-measure" /><TechnicalIcon name="practice-drill" /><TechnicalIcon name="build-panels" />
        </div>
      </div>
      <div className="ew-prose">
        <p>Esethu started with about R4,000. Her first orders were for small, freestanding pieces of furniture. She put her earnings towards new tools, including a drill and a compressor.</p>
        <p>Then came her first large TV stand. She’d grown comfortable making smaller pieces. Finishing that stand gave her the confidence to take on bigger commissions.</p>
        <p>Between lectures, assignments and customer orders, she shared her work on TikTok, Facebook and Instagram. Those posts helped her reach new customers.</p>
      </div>
    </section>
    <section className="blue content-pad section-pad detail-split ew-story ew-voice">
      <div>
        <SectionLabel>04.03 / Women in woodwork</SectionLabel>
        <h2>Challenging expectations.</h2>
        <p>Some people doubted Esethu’s ability because she was a young woman. She wanted other women to see that there was a place for them in the workshop, too.</p>
      </div>
      <figure>
        <blockquote cite="https://scrolla.africa/student-breaks-barriers-in-male-dominated-carpentry-industry/">“I use that as motivation to prove that I’m capable through the quality of my work.”</blockquote>
        <figcaption>Esethu, speaking to <a href="https://scrolla.africa/student-breaks-barriers-in-male-dominated-carpentry-industry/">Scrolla Africa</a></figcaption>
      </figure>
    </section>
    <section className="paper content-pad section-pad detail-split ew-story">
      <div><SectionLabel>04.04 / From student to facilitator</SectionLabel><h2>Passing the skill forward.</h2></div>
      <div className="ew-prose">
        <p>In January 2026, Esethu stood at the workbench as a student. By September, she was running five-day carpentry courses of her own.</p>
        <p>Esethu has employed young women in her business. She describes teaching as one of the most rewarding parts of her work because a skill learned in the workshop can give someone a way to earn a living.</p>
        <p>Her next goal is a bigger workshop, with room for more equipment and more women to learn and work alongside her.</p>
        <TextLink to="/training">Explore training</TextLink>
      </div>
    </section>
    <section className="paper content-pad section-pad detail-split ew-story">
      <div><SectionLabel>04.05 / In the media</SectionLabel><h2>Her story in the press.</h2></div>
      <ul className="ew-press">
        <li><a href="https://vutivibusiness.co.za/business/woman-carpenter-breaks-barriers-in-male-dominated-industry/"><span className="eyebrow">Vutivi Business · Sep 2026</span><span>How Esethu became a carpentry facilitator</span><Arrow /></a></li>
        <li><a href="https://scrolla.africa/student-breaks-barriers-in-male-dominated-carpentry-industry/"><span className="eyebrow">Scrolla Africa · Aug 2026</span><span>Starting a workshop while studying</span><Arrow /></a></li>
        <li><a href="https://mdntvlive.com/22-year-old-student-builds-carpentry-business-to-empower-young-women/"><span className="eyebrow">MDNtv · Aug 2026</span><span>Opening the workshop to young women</span><Arrow /></a></li>
      </ul>
    </section>
    <section className="blue content-pad section-pad ew-story ew-close">
      <SectionLabel>04.06 / The next generation</SectionLabel>
      <h2>The future is yours to build.</h2>
      <figure>
        <blockquote cite="https://mdntvlive.com/22-year-old-student-builds-carpentry-business-to-empower-young-women/">“Start where you are, learn, make mistakes, and keep improving.”</blockquote>
        <figcaption>Esethu’s advice to women entering the trade, <a href="https://mdntvlive.com/22-year-old-student-builds-carpentry-business-to-empower-young-women/">MDNtv</a></figcaption>
      </figure>
      <div className="button-row">
        <WhatsAppButton className="button-paper" message="Hi Esethu, I’m interested in carpentry training. Could you share the next available dates, fees and what’s included?">Enquire about training</WhatsAppButton>
        <Link className="button" to="/design-studio">Explore the Design Studio <Cube /></Link>
      </div>
    </section>
  </>
}

export function Contact() {
  return <>
    <PageIntro number="05 / Contact" title="Start your build."
      visual={<img className="contact-tape" src={asset('workshop/measuring-tape.webp')} width="845" height="540" alt="" />}>Talk to Esethu about carpentry training, group workshops or furniture for your space.</PageIntro>
    <section className="paper content-pad section-pad detail-split">
      <div><SectionLabel>05.01 / Send an enquiry</SectionLabel><h2>What are you working on?</h2><p>Message Esethu directly, or use the training and furniture enquiry tools to share a few details first.</p>
        <div className="contact-actions"><WhatsAppButton className="button-blue">Message on WhatsApp</WhatsAppButton><TextLink to="/training">Training enquiries</TextLink><TextLink to="/design-studio">Custom furniture quotations</TextLink></div>
      </div>
      <div className="draft-frame contact-details"><p className="eyebrow">Workshop details</p><h3>{locationName}</h3><p><a href="tel:+27762061830">{phone}</a></p><p>Training fees and furniture quotations are available on enquiry.</p></div>
    </section>
  </>
}
