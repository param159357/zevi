import Link from "next/link";

import { Logo } from "@/components/brand/Logo";
import { Icon, type IconName } from "@/components/ui/Icon";
import { AUTH_ROUTES } from "@/lib/constants/auth";
import { SUPPORT_EMAIL } from "@/lib/constants/email";

import { MobileNav } from "./MobileNav";
import styles from "./landing.module.css";

export const LANDING_NAV = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
  { href: "#protection", label: "Protection" },
  { href: "#freelancers", label: "For freelancers" },
  { href: "#faq", label: "FAQ" },
] as const;

const CLIENT_STEPS = [
  { title: "Post a brief", body: "Describe the work, set a budget from ₹149 and a deadline. Posting is free." },
  { title: "Review who opts in", body: "Reviewed freelancers in that category apply with their samples and a note on your brief." },
  { title: "Hire and pay into escrow", body: "Pick one person. You pay only now, and the money is held until you approve." },
  { title: "Approve the work", body: "Accept, ask for one free revision, or open a dispute. Silence auto-approves after 36 hours." },
];

const FREELANCER_STEPS = [
  { title: "Get approved once", body: "Choose up to three categories and submit 3–6 samples each. A person reviews them." },
  { title: "Opt in to briefs", body: "See projects in your categories with the price already set. Applying is always free." },
  { title: "Deliver through Zevi", body: "Upload your files. Clients see a watermarked preview until they approve." },
  { title: "Get paid on schedule", body: "Approved earnings are paid out every Tuesday and Friday to your bank or UPI." },
];

const PROTECTIONS: { icon: IconName; title: string; body: string }[] = [
  {
    icon: "shield",
    title: "Escrow on every project",
    body: "The client pays before work starts. The money is held by Zevi and released only when the work is approved.",
  },
  {
    icon: "clock",
    title: "Paid twice a week",
    body: "Approved earnings go out every Tuesday and Friday. Your earnings page shows the exact date.",
  },
  {
    icon: "image",
    title: "Watermarked previews",
    body: "Designs and PDFs are reviewed as watermarked previews. Clean files unlock the moment the work is approved.",
  },
  {
    icon: "scale",
    title: "Disputes decided by a person",
    body: "If something goes wrong, the money is frozen and a Zevi reviewer reads both sides before deciding.",
  },
  {
    icon: "star",
    title: "Blind, two-way ratings",
    body: "Neither side sees the other's rating until both have rated, so reviews stay honest.",
  },
  {
    icon: "id",
    title: "Verified people",
    body: "Every account verifies email and mobile. Freelancers verify their bank account before the first payout.",
  },
];

const SLABS = [
  { range: "₹149 – ₹499", client: "7%", freelancer: "6%", note: "₹25 minimum, split between both" },
  { range: "₹500 – ₹1,999", client: "6%", freelancer: "5%", note: null },
  { range: "₹2,000 – ₹4,999", client: "5%", freelancer: "4%", note: null },
  { range: "₹5,000 and above", client: "4.5%", freelancer: "3.5%", note: "Capped at ₹1,500 per project" },
];

const CATEGORIES = [
  "Presentations",
  "Graphic design",
  "Video editing",
  "Social media creatives",
  "Writing & editing",
  "Photo editing",
  "Web & development",
  "Something else",
];

const FAQS = [
  {
    question: "When do I pay?",
    answer:
      "Only when you choose a freelancer. Posting is free, and the project price, our fee and GST are shown as separate lines before you pay. The money is held in escrow until you approve the work.",
  },
  {
    question: "What if I'm not happy with the delivery?",
    answer:
      "Every project includes one free revision. If the work still doesn't match the brief, open a dispute: the money stays frozen and a Zevi reviewer decides to release, refund or split it.",
  },
  {
    question: "Is there a maximum project size?",
    answer:
      "No. Projects start at ₹149 and there's no upper limit, and fees get lower as projects get bigger. A client's first project above ₹2,000 is reviewed by our team before it goes live.",
  },
  {
    question: "How do freelancers get approved?",
    answer:
      "Choose up to three categories and upload 3–6 of your own work samples for each. A person reviews them, usually within 24 hours.",
  },
  {
    question: "When do freelancers get paid?",
    answer:
      "Earnings become payable 48 hours after the client approves and are paid in the next Tuesday or Friday payout. On a new client's first three projects, payouts are held for 14 days as protection against chargebacks.",
  },
  {
    question: "Do I need separate accounts to hire and to freelance?",
    answer: "No. You sign up once and choose how you want to start.",
  },
];

export function LandingPage() {
  return (
    <div className={styles.landing}>
      <a href="#main" className={styles.skipLink}>
        Skip to content
      </a>

      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Logo />
          <nav className={styles.nav} aria-label="Main">
            {LANDING_NAV.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>
          <div className={styles.headerActions}>
            <Link href={AUTH_ROUTES.login} className={styles.loginLink}>
              Log in
            </Link>
            <Link href={AUTH_ROUTES.signupClient} className={styles.buttonPrimarySmall}>
              Post a project
            </Link>
            <MobileNav />
          </div>
        </div>
      </header>

      <main id="main">
        {/* ---------------------------------------------------------- Hero */}
        <section className={styles.hero} aria-labelledby="hero-heading">
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>Freelance marketplace for India</p>
            <h1 id="hero-heading">Hire a freelancer. Pay when you approve.</h1>
            <p className={styles.lede}>
              From a ₹149 poster to a complete brand identity. Reviewed freelancers opt in to
              your brief, you choose one, and your payment stays in escrow until you approve
              the work.
            </p>
            <div className={styles.heroActions}>
              <Link href={AUTH_ROUTES.signupClient} className={styles.buttonPrimary}>
                Post a project — it&apos;s free
              </Link>
              <Link href={AUTH_ROUTES.signupWorker} className={styles.buttonSecondary}>
                Find work as a freelancer
              </Link>
            </div>
            <ul className={styles.heroPoints}>
              <li>
                <Icon name="check" /> No payment until you hire
              </li>
              <li>
                <Icon name="check" /> One free revision
              </li>
              <li>
                <Icon name="check" /> Fees shown upfront
              </li>
            </ul>
          </div>

          <HeroPreview />
        </section>

        {/* ------------------------------------------------- How it works */}
        <section id="how-it-works" className={styles.section} aria-labelledby="how-heading">
          <div className={styles.sectionHead}>
            <p className={styles.kicker}>How it works</p>
            <h2 id="how-heading">No bidding. No haggling. A fixed price and a clear process.</h2>
          </div>
          <div className={styles.flows}>
            <Flow title="If you're hiring" steps={CLIENT_STEPS} cta="Post a project" href={AUTH_ROUTES.signupClient} />
            <Flow title="If you're a freelancer" steps={FREELANCER_STEPS} cta="Apply as a freelancer" href={AUTH_ROUTES.signupWorker} />
          </div>
        </section>

        {/* ------------------------------------------------------ Pricing */}
        <section id="pricing" className={`${styles.sectionAlt} ${styles.tintGreen}`} aria-labelledby="pricing-heading">
          <div className={styles.sectionInner}>
            <div className={styles.pricingGrid}>
              <div className={styles.sectionHeadLeft}>
                <p className={styles.kicker}>Pricing</p>
                <h2 id="pricing-heading">Low fees on every project, at any size.</h2>
                <p>
                  Posting and applying are free. We charge a low fee on each side only when a
                  project is hired, and it falls as the project gets bigger. GST (18%) is added
                  to each fee as its own line.
                </p>
                <p className={styles.compare}>
                  Freelancers keep <strong>94–96.5%</strong> of the project price before GST.
                  Many marketplaces keep up to 20%.
                </p>
              </div>

              <div className={styles.tableCard}>
                <table className={styles.table}>
                  <caption className="sr-only">Zevi fees by project value</caption>
                  <thead>
                    <tr>
                      <th scope="col">Project value</th>
                      <th scope="col">Client fee</th>
                      <th scope="col">Freelancer fee</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SLABS.map((slab) => (
                      <tr key={slab.range}>
                        <th scope="row">
                          {slab.range}
                          {slab.note ? <span>{slab.note}</span> : null}
                        </th>
                        <td>{slab.client}</td>
                        <td>{slab.freelancer}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className={styles.example}>
                  <p className={styles.exampleTitle}>Example: a ₹1,200 project</p>
                  <dl>
                    <div>
                      <dt>Client pays</dt>
                      <dd>₹1,284.96</dd>
                    </div>
                    <div>
                      <dt>Freelancer receives</dt>
                      <dd>₹1,129.20</dd>
                    </div>
                  </dl>
                  <p className={styles.exampleNote}>
                    Client: ₹1,200 + 6% fee (₹72) + GST (₹12.96). Freelancer: ₹1,200 − 5% fee
                    (₹60) − GST (₹10.80).
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* --------------------------------------------------- Protection */}
        <section id="protection" className={styles.darkBand} aria-labelledby="protection-heading">
          <div className={styles.sectionInner}>
          <div className={styles.sectionHead}>
            <p className={styles.kicker}>Protection</p>
            <h2 id="protection-heading">Built so both sides can trust a stranger.</h2>
          </div>
          <ul className={styles.features}>
            {PROTECTIONS.map((item) => (
              <li key={item.title}>
                <span className={styles.featureIcon}>
                  <Icon name={item.icon} />
                </span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
          </div>
        </section>

        {/* --------------------------------------------------- Categories */}
        <section className={styles.categories} aria-labelledby="categories-heading">
          <h2 id="categories-heading">What people hire for</h2>
          <ul>
            {CATEGORIES.map((category) => (
              <li key={category}>{category}</li>
            ))}
          </ul>
        </section>

        {/* -------------------------------------------------- Freelancers */}
        <section id="freelancers" className={`${styles.sectionAlt} ${styles.tintSand}`} aria-labelledby="freelancers-heading">
          <div className={`${styles.sectionInner} ${styles.split}`}>
            <div className={styles.sectionHeadLeft}>
              <p className={styles.kicker}>For freelancers</p>
              <h2 id="freelancers-heading">Work comes to you. You never have to pitch.</h2>
              <p>
                Clients set the price before you see the brief. If it fits, opt in with three
                short answers about the work itself. There are no credits to buy and no bidding
                down your rate.
              </p>
              <ul className={styles.checkList}>
                <li>
                  <Icon name="check" /> Keep at least 94% of every project, before GST
                </li>
                <li>
                  <Icon name="check" /> Money is in escrow before you start
                </li>
                <li>
                  <Icon name="check" /> Paid every Tuesday and Friday
                </li>
                <li>
                  <Icon name="check" /> Ratings that build a reputation you own on Zevi
                </li>
              </ul>
              <Link href={AUTH_ROUTES.signupWorker} className={styles.buttonPrimary}>
                Apply as a freelancer
              </Link>
            </div>
            <EarningsPreview />
          </div>
        </section>

        {/* ---------------------------------------------------------- FAQ */}
        <section id="faq" className={styles.section} aria-labelledby="faq-heading">
          <div className={styles.faqGrid}>
            <div className={styles.sectionHeadLeft}>
              <p className={styles.kicker}>FAQ</p>
              <h2 id="faq-heading">Questions, answered.</h2>
              <p>
                Something else? Write to{" "}
                <a href={`mailto:${SUPPORT_EMAIL}`} className={styles.inlineLink}>
                  {SUPPORT_EMAIL}
                </a>
                .
              </p>
            </div>
            <div className={styles.faqList}>
              {FAQS.map((faq) => (
                <details key={faq.question}>
                  <summary>
                    {faq.question}
                    <Icon name="plus" className={styles.faqIcon} />
                  </summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------- CTA */}
        <section className={styles.cta} aria-labelledby="cta-heading">
          <h2 id="cta-heading">Post your first project in two minutes.</h2>
          <p>It&apos;s free to post. You only pay when you hire someone.</p>
          <div className={styles.heroActions}>
            <Link href={AUTH_ROUTES.signupClient} className={styles.buttonLight}>
              Post a project
            </Link>
            <Link href={AUTH_ROUTES.signupWorker} className={styles.buttonGhostLight}>
              Join as a freelancer
            </Link>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <Logo />
            <p>A freelance marketplace for India, with escrow on every project.</p>
          </div>
          <nav aria-label="Product" className={styles.footerCol}>
            <h3>Product</h3>
            <a href="#how-it-works">How it works</a>
            <a href="#pricing">Pricing</a>
            <a href="#protection">Protection</a>
            <Link href={AUTH_ROUTES.login}>Log in</Link>
          </nav>
          <nav aria-label="Freelancers" className={styles.footerCol}>
            <h3>Freelancers</h3>
            <Link href={AUTH_ROUTES.signupWorker}>Apply</Link>
            <a href="#freelancers">Why Zevi</a>
            <a href="#faq">Payouts</a>
          </nav>
          <nav aria-label="Legal" className={styles.footerCol}>
            <h3>Company</h3>
            <Link href="/terms">Terms of Service</Link>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/refunds">Refunds &amp; Cancellations</Link>
            <Link href="/prohibited-work">Prohibited Work</Link>
            <a href={`mailto:${SUPPORT_EMAIL}`}>Contact</a>
          </nav>
        </div>
        <div className={styles.footerBottom}>
          <span>© {new Date().getFullYear()} Zevi. All rights reserved.</span>
          <span>Made in India</span>
        </div>
      </footer>
    </div>
  );
}

function Flow({
  title,
  steps,
  cta,
  href,
}: {
  title: string;
  steps: { title: string; body: string }[];
  cta: string;
  href: string;
}) {
  return (
    <div className={styles.flow}>
      <h3>{title}</h3>
      <ol>
        {steps.map((step, index) => (
          <li key={step.title}>
            <span className={styles.stepNumber}>{index + 1}</span>
            <div>
              <h4>{step.title}</h4>
              <p>{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <Link href={href} className={styles.textLink}>
        {cta}
        <Icon name="arrow-right" className="size-4" />
      </Link>
    </div>
  );
}

/**
 * A static picture of the real shortlist screen, built in HTML so it stays
 * sharp and matches the product. Example data, hidden from assistive tech —
 * the copy beside it says everything this shows.
 */
function HeroPreview() {
  const applicants = [
    { initials: "AS", name: "Aditi", rating: "4.9", jobs: 38, noticed: "Slides 3 and 7 quote different revenue for Q2." },
    { initials: "RK", name: "Rohan", rating: "4.8", jobs: 21, noticed: "Your brand colours aren't in the template yet." },
    { initials: "MN", name: "Meera", rating: "New", jobs: 0, noticed: "The investor ask is buried on slide 11." },
  ];

  return (
    <div className={styles.preview} aria-hidden="true">
      <div className={styles.previewWindow}>
        <div className={styles.previewBar}>
          <span />
          <span />
          <span />
        </div>
        <div className={styles.previewBody}>
          <div className={styles.previewJob}>
            <div>
              <p className={styles.previewTitle}>Pitch deck redesign, 12 slides</p>
              <p className={styles.previewMeta}>Presentations · Due Fri, 19 Dec</p>
            </div>
            <span className={styles.previewPrice}>₹1,200</span>
          </div>
          <p className={styles.previewLabel}>3 freelancers opted in</p>
          <ul className={styles.previewList}>
            {applicants.map((applicant, index) => (
              <li key={applicant.name}>
                <span className={styles.avatar}>{applicant.initials}</span>
                <div className={styles.previewPerson}>
                  <p>
                    <strong>{applicant.name}</strong>
                    <span className={styles.rating}>
                      {applicant.jobs > 0 ? (
                        <>
                          ★ {applicant.rating} <em>({applicant.jobs} jobs)</em>
                        </>
                      ) : (
                        <em>New on Zevi</em>
                      )}
                    </span>
                  </p>
                  <p className={styles.noticed}>&ldquo;{applicant.noticed}&rdquo;</p>
                </div>
                <span className={index === 0 ? styles.chooseActive : styles.choose}>Choose</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className={styles.receipt}>
        <p className={styles.receiptTitle}>Payment summary</p>
        <dl>
          <div>
            <dt>Project price</dt>
            <dd>₹1,200.00</dd>
          </div>
          <div>
            <dt>Service fee (6%)</dt>
            <dd>₹72.00</dd>
          </div>
          <div>
            <dt>GST on fee</dt>
            <dd>₹12.96</dd>
          </div>
          <div className={styles.receiptTotal}>
            <dt>Total</dt>
            <dd>₹1,284.96</dd>
          </div>
        </dl>
        <p className={styles.receiptNote}>
          <Icon name="shield" className="size-4" /> Held in escrow until you approve
        </p>
      </div>
    </div>
  );
}

function EarningsPreview() {
  const rows = [
    { title: "Wedding invite design", amount: "₹1,129.20", status: "Paid · Tue" },
    { title: "Instagram reel edit", amount: "₹658.70", status: "Paid · Fri" },
    { title: "Product photo retouch", amount: "₹371.68", status: "Next payout" },
  ];

  return (
    <div className={styles.earnings} aria-hidden="true">
      <div className={styles.earningsHead}>
        <div>
          <p className={styles.previewLabel}>Next payout</p>
          <p className={styles.earningsDate}>Friday, 19 December</p>
        </div>
        <p className={styles.earningsAmount}>₹371.68</p>
      </div>
      <ul>
        {rows.map((row) => (
          <li key={row.title}>
            <span>{row.title}</span>
            <span className={styles.earningsStatus}>{row.status}</span>
            <strong>{row.amount}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
