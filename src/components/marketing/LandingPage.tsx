import type { ReactNode } from "react";
import Link from "next/link";
import { AUTH_ROUTES } from "@/lib/constants/auth";
import { HowItWorks } from "./HowItWorks";
import { MobileNav } from "./MobileNav";
import styles from "./landing.module.css";

type IconName = "arrow" | "check" | "spark" | "pen" | "video" | "code" | "slides" | "writing" | "photo" | "shield";

function Icon({ name, className }: { name: IconName; className?: string }) {
  const paths: Record<IconName, ReactNode> = {
    arrow: <path d="M5 19 19 5M5 5h14v14" />,
    check: <path d="m5 12 4 4L19 6" />,
    spark: <path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z" />,
    pen: <path d="m4 20 4-1 12-12-3-3L5 16l-1 4ZM14 7l3 3M4 20h16" />,
    video: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m10 9 5 3-5 3V9Z" /></>,
    code: <path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18" />,
    slides: <><rect x="3" y="3" width="18" height="13" rx="2" /><path d="m8 21 4-5 4 5M7 12l3-3 3 2 4-5" /></>,
    writing: <path d="M5 4h14v17H5zM8 8h8M8 12h8M8 16h4M9 2v4" />,
    photo: <><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="8" cy="9" r="1.5" /><path d="m4 17 5-5 4 4 3-3 5 5" /></>,
    shield: <><path d="m12 2 8 3v6c0 5-8 11-8 11S4 16 4 11V5l8-3Z" /><path d="m8 11 3 3 5-5" /></>,
  };
  return <svg className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function Brand() {
  return <Link href="/" aria-label="Zevi home" className={styles.brand}><span className={styles.brandMark} aria-hidden="true">✳</span>zevi<span className={styles.brandDot}>.</span></Link>;
}

function PortfolioArtwork() {
  return (
    <div className={styles.artwork} role="img" aria-label="Creative possibilities: a bold orange brand concept, a blue abstract design, and a lilac digital experience">
      <div className={styles.artGrid} /><span className={styles.artOrbit} />
      <div className={styles.artNote}><Icon name="spark" /><span>A little talent.<br /><strong>A lot of possibility.</strong></span></div>
      <div className={styles.orangeProject}>
        <div className={styles.projectOverline}><span>INDEPENDENT THINKING®</span><Icon name="arrow" /></div>
        <div className={styles.posterType}>MAKE<br />SOME<br /><span>NOISE.</span></div>
        <div className={styles.posterFlower} aria-hidden="true">✳</div>
        <div className={styles.projectBottom}><span>Ideas with a personality.</span><span>BRAND DESIGN</span></div>
      </div>
      <div className={styles.blueProject}><div className={styles.blueTop}>Beyond the ordinary.<span>↗</span></div><div className={styles.sculpture}><div /><div /><div /></div><span className={styles.blueCaption}>A DIFFERENT DIMENSION</span></div>
      <div className={styles.digitalProject}><div className={styles.browserBar}><span /><span /><span /><i>your next big thing</i></div><div className={styles.digitalContent}><span className={styles.digitalLabel}>GOOD THINGS<br />ARE GROWING.</span><div className={styles.digitalFlower}><span /><span /><span /><span /><i /></div><div className={styles.digitalButton}>Let’s begin <span>↗</span></div></div></div>
      <div className={styles.craftTag}><span className={styles.craftIcon}><Icon name="check" /></span><span>Great ideas deserve<br /><strong>great execution.</strong></span></div>
      <span className={styles.artCaption}>A SPACE FOR EVERY KIND OF BRILLIANT.</span>
    </div>
  );
}

const categories: { icon: IconName; name: string; detail: string; tone: string }[] = [
  { icon: "pen", name: "Design & branding", detail: "Give your ideas an identity.", tone: "peach" },
  { icon: "video", name: "Video & motion", detail: "Make them stop scrolling.", tone: "lavender" },
  { icon: "code", name: "Web & development", detail: "Build what comes next.", tone: "green" },
  { icon: "slides", name: "Presentations", detail: "Make your next big point.", tone: "yellow" },
  { icon: "writing", name: "Writing & content", detail: "Find the words that work.", tone: "pink" },
  { icon: "photo", name: "Photo & visual editing", detail: "A fresh perspective, every time.", tone: "blue" },
];

const faqs = [
  { question: "Is Zevi for me?", answer: "If you have an idea that needs a skilled pair of hands, or a skill you want to put to work, you’re in the right place. Zevi connects businesses, creators, and individuals with independent talent for digital projects." },
  { question: "Do I need a different account to hire and freelance?", answer: "No. Everyone uses the same sign-in. Choose how you want to get started when you create your account: hiring talent or offering your skills." },
  { question: "When do I pay for a project?", answer: "Posting a project is free. You pay when you choose a freelancer, with the project price, platform fee, and applicable tax shown before checkout. Payment is held while the work is completed, then released to the freelancer’s earnings when you accept it or the review window ends." },
  { question: "What if the work needs a few changes?", answer: "You can request one free revision during the review window. If something still isn’t right, you can open a dispute for the Zevi team to review. The delivery screen shows your review deadline and available actions." },
  { question: "How do I start finding work?", answer: "Create an account as a freelancer, choose your categories, and submit work samples for review. Once approved, you can explore relevant projects and tell clients how you’d approach their brief." },
];

export function LandingPage() {
  return (
    <div className={styles.landing}>
      <a href="#main" className={styles.skipLink}>Skip to content</a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Brand />
          <nav className={styles.desktopNav} aria-label="Main navigation"><a href="#explore">Explore skills</a><a href="#why-zevi">Why Zevi</a><a href="#how-it-works">How it works</a><a href="#for-talent">For freelancers <span>↗</span></a></nav>
          <div className={styles.headerActions}><Link href={AUTH_ROUTES.login} className={styles.signIn}>Log in</Link><Link href={AUTH_ROUTES.signup} className={styles.navCta}>Get started <Icon name="arrow" /></Link></div>
          <MobileNav />
        </div>
      </header>
      <main id="main">
        <section className={styles.hero} aria-labelledby="hero-heading">
          <div className={styles.heroCopy}>
            <p className={styles.heroEyebrow}><span /> INDEPENDENT TALENT. ENDLESS POSSIBILITY.</p>
            <h1 id="hero-heading">Big ideas.<br />Meet your<br /><em>people.</em><span className={styles.headingStar} aria-hidden="true">✳</span></h1>
            <p className={styles.heroDescription}>That thing you’ve been imagining?<br />There’s someone who can make it happen.<br className={styles.mobileBreak} /> Find them on Zevi.</p>
            <div className={styles.heroActions}><Link href={AUTH_ROUTES.signupClient} className={styles.primaryButton}>Find your talent <Icon name="arrow" /></Link><Link href={AUTH_ROUTES.signupWorker} className={styles.secondaryButton}>Find your next project <span aria-hidden="true">↗</span></Link></div>
            <div className={styles.heroReassurance}><span><Icon name="check" /> Free to post</span><span><Icon name="check" /> Your budget. Your choice.</span></div>
          </div>
          <PortfolioArtwork />
        </section>
        <div className={styles.manifestoStrip}><p>FOR THE <strong>IDEA PEOPLE.</strong> THE <strong>DOERS.</strong> THE <strong>“LET’S TRY IT” PEOPLE.</strong></p><span>Good people. Great work. <Icon name="spark" /></span></div>
        <section id="explore" className={styles.exploreSection} aria-labelledby="explore-heading">
          <div className={styles.sectionTop}><div><p className={styles.eyebrow}>FIND YOUR NEXT COLLABORATOR</p><h2 id="explore-heading">Different skills.<br /><em>Same possibility.</em></h2></div><p className={styles.sectionDescription}>A fresh identity. A smarter website. Content that connects. Whatever’s next, start with the right talent.</p></div>
          <div className={styles.categoryGrid}>{categories.map((category, index) => <Link key={category.name} href="/post" className={`${styles.categoryCard} ${styles[category.tone]}`}><div className={styles.categoryCardTop}><span className={styles.categoryIcon}><Icon name={category.icon} /></span><span className={styles.categoryIndex}>0{index + 1}</span></div><h3>{category.name}</h3><div className={styles.categoryCardBottom}><p>{category.detail}</p><Icon name="arrow" /></div></Link>)}</div>
          <div className={styles.categoryFoot}><span>Have something else in mind? There’s room for that, too.</span><Link href="/post" className={styles.textLink}>Post your idea <Icon name="arrow" /></Link></div>
        </section>
        <section className={styles.beliefSection} aria-labelledby="belief-heading">
          <div className={styles.beliefIntro}><span className={styles.beliefStar} aria-hidden="true">✳</span><p className={styles.eyebrow}>GOOD WORK STARTS WITH TRUST</p><h2 id="belief-heading">Less guesswork.<br />More <em>good work.</em></h2><p>You focus on the possibilities.<br />We make the working-together part clearer.</p></div>
          <div className={styles.beliefItems}><article><Icon name="pen" /><div><h3>See the craft before you commit.</h3><p>Explore reviewed work samples and a freelancer’s approach to your actual brief. Find a fit beyond a profile picture.</p></div></article><article><Icon name="shield" /><div><h3>Your money has a plan.</h3><p>Choose your freelancer before you pay. Review the delivery before the payment is released to their earnings.</p></div></article><article><Icon name="check" /><div><h3>Clear from the first hello.</h3><p>Your brief. Your budget. A shared deadline. Fees shown upfront, with room for a revision along the way.</p></div></article></div>
        </section>
        <section id="why-zevi" className={styles.promiseSection} aria-labelledby="promise-heading">
          <div className={styles.promiseIntro}><p className={styles.eyebrow}>WHY ZEVI</p><h2 id="promise-heading">Fair to both sides.<br /><em>In writing.</em></h2><p>Four promises the product enforces, not just a page that mentions them.</p></div>
          <div className={styles.promiseGrid}>
            <article><span className={styles.promiseFigure}>3.5–6%</span><h3>Freelancers keep more.</h3><p>Our freelancer fee is 6% on small jobs and falls to 3.5% on larger ones, capped at ₹1,500 per job. Many marketplaces keep up to 20%. Applying is always free: no credits, no bids, no pay-to-pitch.</p></article>
            <article><span className={styles.promiseFigure}>Tue · Fri</span><h3>Paid on a schedule.</h3><p>The client pays into escrow before work starts, so the money already exists. Accepted work is paid out twice a week, and your earnings page shows the exact date.</p></article>
            <article><span className={styles.promiseFigure}>0</span><h3>Bidding wars.</h3><p>The client sets the price. Freelancers opt in with three short answers about the actual brief, so nobody races to the bottom and nobody wins with a copy-pasted pitch.</p></article>
            <article><span className={styles.promiseFigure}>1:1</span><h3>Fair when it goes wrong.</h3><p>One free revision, blind ratings neither side can see until both have rated, and every dispute decided by a person who reads both sides.</p></article>
          </div>
        </section>
        <HowItWorks />
        <section id="for-talent" className={styles.talentSection} aria-labelledby="talent-heading"><div className={styles.talentArt} aria-hidden="true"><span className={styles.talentArtLabel}>INDEPENDENT BY NATURE.</span><div className={styles.talentWord}>Create.<br /><i>Connect.</i><br />Repeat.</div><span className={styles.talentAsterisk}>✳</span><span className={styles.talentSticker}>YOUR SKILL.<br />YOUR NEXT CHAPTER. ↗</span></div><div className={styles.talentCopy}><p className={styles.eyebrow}>FOR THE ONES WHO MAKE THINGS</p><h2 id="talent-heading">Your talent.<br /><em>New possibilities.</em></h2><p>You’ve got the skills. Let’s put them in front of people who need them. Discover projects that fit your craft and make your next move on your terms.</p><ul><li><Icon name="check" /> A portfolio that does the talking</li><li><Icon name="check" /> Projects matched to your categories</li><li><Icon name="check" /> The freedom to choose your work</li></ul><Link href={AUTH_ROUTES.signupWorker} className={styles.primaryButton}>Find your next project <Icon name="arrow" /></Link></div></section>
        <section className={styles.faqSection} aria-labelledby="faq-heading"><div><p className={styles.eyebrow}>A LITTLE MORE CLARITY</p><h2 id="faq-heading">Good questions.<br /><em>Straight answers.</em></h2></div><div className={styles.faqList}>{faqs.map((faq) => <details key={faq.question}><summary>{faq.question}<span aria-hidden="true">+</span></summary><p>{faq.answer}</p></details>)}</div></section>
        <section className={styles.finalCta} aria-labelledby="final-heading"><span className={styles.ctaDecor} aria-hidden="true">✳</span><p className={styles.eyebrow}>THE NEXT GREAT THING STARTS SOMEWHERE.</p><h2 id="final-heading">Why not <em>here?</em></h2><p>A bold idea. A fresh start. A person who gets it.<br />Your next chapter is waiting.</p><Link href={AUTH_ROUTES.signup} className={styles.limeButton}>Let’s make it happen <Icon name="arrow" /></Link><span className={styles.ctaFootnote}>One community. So many possibilities.</span></section>
      </main>
      <footer className={styles.footer}><div className={styles.footerTop}><div><Brand /><p>Good people. Great work.</p></div><nav aria-label="Footer navigation"><a href="#explore">Explore skills</a><a href="#how-it-works">How it works</a><Link href={AUTH_ROUTES.signupWorker}>Become a freelancer</Link><Link href={AUTH_ROUTES.login}>Log in</Link></nav></div><nav aria-label="Legal" className={styles.legalNav}><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><Link href="/refunds">Refunds &amp; cancellations</Link><Link href="/prohibited-work">Prohibited work</Link></nav><div className={styles.footerBottom}><span>© {new Date().getFullYear()} Zevi. Made for what’s next.</span><span>Independent minds. Shared possibilities. <Icon name="spark" /></span></div></footer>
    </div>
  );
}
