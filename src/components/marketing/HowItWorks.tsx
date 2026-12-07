"use client";

import { useState } from "react";
import Link from "next/link";
import { AUTH_ROUTES } from "@/lib/constants/auth";
import styles from "./landing.module.css";

const journeys = {
  hire: {
    label: "I’m hiring",
    action: "Let’s start your project",
    href: AUTH_ROUTES.signupClient,
    steps: [
      { title: "Tell us what’s on your mind.", body: "Share your brief, budget, and timeline. Posting is free, and your idea doesn’t need to be perfect yet." },
      { title: "Find your kind of talent.", body: "Interested freelancers come to you. Explore their samples and approach, then choose the person who gets it." },
      { title: "Make it happen. Together.", body: "Pay when you choose your freelancer. Review the delivery, request a revision if needed, and approve the work." },
    ],
  },
  work: {
    label: "I’m freelancing",
    action: "Put your talent out there",
    href: AUTH_ROUTES.signupWorker,
    steps: [
      { title: "Let your work introduce you.", body: "Choose your skills, upload your best samples, and submit your portfolio for review. Your craft comes first." },
      { title: "Find a brief that feels right.", body: "Once approved, explore projects in your categories. Share your approach to the ones you’d love to work on." },
      { title: "Create something worth sharing.", body: "Get selected, deliver your work, and see your earnings in one place. Build your next chapter, one project at a time." },
    ],
  },
};

export function HowItWorks() {
  const [mode, setMode] = useState<keyof typeof journeys>("hire");
  const journey = journeys[mode];
  return (
    <section id="how-it-works" className={styles.howSection} aria-labelledby="how-heading">
      <div className={styles.sectionTop}>
        <div><p className={styles.eyebrow}>LESS FRICTION. MORE CREATING.</p><h2 id="how-heading">From “what if”<br />to <em>“look at this.”</em></h2></div>
        <div className={styles.journeyToggle} role="group" aria-label="Choose how you’ll use Zevi">
          {(Object.keys(journeys) as Array<keyof typeof journeys>).map((key) => (
            <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)}>{journeys[key].label}</button>
          ))}
        </div>
      </div>
      <div className={styles.steps} aria-live="polite" aria-atomic="true">
        {journey.steps.map((step, index) => <article key={`${mode}-${index}`} className={styles.step}><span className={styles.stepNumber}>0{index + 1}</span><h3>{step.title}</h3><p>{step.body}</p></article>)}
      </div>
      <Link className={styles.textLink} href={journey.href}>{journey.action} <span aria-hidden="true">↗</span></Link>
    </section>
  );
}
