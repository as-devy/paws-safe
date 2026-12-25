import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, Bird, Cat, Dog, Fish, HeartHandshake, MessageCircle,
  PawPrint, Plus, Rabbit, ShieldCheck, Stethoscope,
} from "lucide-react";
import styles from "@/app/landing.module.css";
import { loadLandingCategories } from "./landing-data";

const categories = [
  { key: "dog", label: "Dogs", icon: Dog },
  { key: "cat", label: "Cats", icon: Cat },
  { key: "rabbit", label: "Rabbits", icon: Rabbit },
  { key: "bird", label: "Birds", icon: Bird },
  { key: "fish", label: "Fish", icon: Fish },
  { key: "other", label: "Other pets", icon: PawPrint },
];

export async function BrowseCategories() {
  const available = await loadLandingCategories();
  const visible = categories.flatMap((category) => {
    const modes = new Set(available.filter((row) => row.category === category.key).map((row) => row.status));
    return modes.size ? [{ ...category, modes }] : [];
  });
  if (!visible.length) return null;

  return (
    <section className={styles.browse} aria-labelledby="browse-title">
      <div className={styles.wrap}>
        <div className={styles.browseHeading} data-landing-reveal>
          <div><p className={styles.kicker}><span className={styles.dot} /> FIND YOUR FIT</p><h2 id="browse-title">Browse by pet<span>.</span></h2></div>
          <p>Start with a type of pet you’re ready to care for. Only categories with open listings appear here.</p>
        </div>
        <div className={styles.categoryGrid}>
          {visible.map(({ key, label, icon: Icon, modes }, index) => (
            <div className={styles.categoryTile} key={key} data-landing-reveal data-reveal="scale" data-delay={index % 3}>
              <div><Icon aria-hidden size={27} strokeWidth={1.7} /><h3>{label}</h3></div>
              <nav aria-label={`Browse ${label.toLowerCase()}`}>
                {modes.has("adoption") && <Link prefetch={false} href={`/adoption?category=${key}`}>Adopt <ArrowUpRight aria-hidden size={15} /></Link>}
                {modes.has("foster") && <Link prefetch={false} href={`/foster?category=${key}`}>Foster <ArrowUpRight aria-hidden size={15} /></Link>}
              </nav>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const safety = [
  { icon: MessageCircle, title: "Talk first", text: "Keep early conversations on Paws Safe. Ask about the pet’s routine, behaviour, and how they get along with people or other animals." },
  { icon: Stethoscope, title: "Ask for records", text: "Ask the current carer for vaccination and vet records, and check whether the pet has any medication or dietary needs." },
  { icon: HeartHandshake, title: "Plan the first meeting", text: "Agree on a safe, suitable place to meet. Bring someone you trust if it helps, and don’t rush into a handover if you’re unsure." },
];

export function LandingSafety() {
  return (
    <section className={`${styles.wrap} ${styles.safety}`} aria-labelledby="safety-title">
      <div className={styles.safetyHeading} data-landing-reveal>
        <div>
          <p className={styles.kicker}><span className={styles.dot} /> 03 / BEFORE YOU MEET</p>
          <h2 id="safety-title">A safer start<span>.</span></h2>
        </div>
        <p>Whether you’re adopting, fostering, or rehoming, take time to check that the arrangement works for the pet and for everyone involved.</p>
      </div>
      <div className={styles.safetyGrid}>
        {safety.map(({ icon: Icon, title, text }, index) => (
          <article className={styles.safetyTile} key={title} data-landing-reveal data-reveal="scale" data-delay={index}>
            <span className={styles.safetyIcon}><Icon aria-hidden size={25} strokeWidth={1.75} /></span>
            <h3>{title}</h3><p>{text}</p>
          </article>
        ))}
      </div>
      <Link className={styles.inline} href="/terms">Read the Paws Safe terms <ArrowUpRight size={17} aria-hidden /></Link>
    </section>
  );
}

const faq = [
  { question: "What’s the difference between adopting and fostering?", answer: "Adoption is a commitment to give a pet a permanent home. Fostering is temporary care. Agree with the current carer on how long it will last, who will cover expenses, and what happens if plans change." },
  { question: "What happens after I request a pet?", answer: "The pet’s current carer reviews your request. If it’s approved, you can use Paws Safe to discuss the pet’s needs and arrange a meeting before deciding on a handover." },
  { question: "Can I apply if I rent or have other pets?", answer: "Check your rental rules or ask your landlord first. Tell the carer about other pets and anyone you live with so you can decide together whether it’s a good fit." },
  { question: "What if I can’t continue caring for the pet?", answer: "Contact the original carer or rehoming coordinator through Paws Safe as soon as possible. The terms explain your responsibilities and who to contact for help." },
];

export function LandingFaq() {
  return (
    <section className={styles.faq} aria-labelledby="faq-title">
      <div className={`${styles.wrap} ${styles.faqGrid}`}>
        <div className={styles.faqIntro} data-landing-reveal>
          <p className={styles.kicker}><span className={styles.dot} /> 04 / GOOD TO KNOW</p>
          <h2 id="faq-title">Good questions<span>.</span></h2>
          <p>Practical answers before you take the next step.</p>
          <Link href="/contact" className={styles.outline}>Ask us a question <ArrowUpRight aria-hidden size={17} /></Link>
        </div>
        <div className={styles.faqItems} data-landing-reveal>
          {faq.map(({ question, answer }, index) => (
            <details key={question} data-landing-reveal data-delay={index % 3}>
              <summary>{question}<span className={styles.faqIcon}><Plus size={19} aria-hidden /></span></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LandingClosing() {
  return (
    <section id="donation" className={styles.closing} aria-labelledby="close-title">
      <PawPrint className={styles.closingMark} size={390} strokeWidth={.65} aria-hidden data-landing-parallax />
      <div className={`${styles.wrap} ${styles.closingInner}`}>
        <div data-landing-reveal>
          <p className={styles.kicker}><ShieldCheck size={18} aria-hidden /> TAKE THE FIRST STEP</p>
          <h2 id="close-title">Make room<br />for a new friend<span>.</span></h2>
        </div>
        <div className={styles.closingCopy} data-landing-reveal data-delay={1}>
          <p>Whether it’s for a few weeks or for good, a safe place to land starts with someone like you.</p>
          <div className={styles.closingActions}>
            <Link prefetch={false} href="/adoption" className={styles.primary}>Explore adoption <ArrowRight size={18} aria-hidden /></Link>
            <Link prefetch={false} href="/foster" className={styles.outline}>Explore fostering <ArrowUpRight size={17} aria-hidden /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
