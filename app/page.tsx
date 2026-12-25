import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown, ArrowUpRight, CircleHelp, Heart, House, PawPrint,
  ShieldCheck, Upload,
} from "lucide-react";
import Header from "@/components/layout/Header";
import HeaderClient from "@/components/layout/HeaderClient";
import HeaderSkeleton from "@/components/layout/HeaderSkeleton";
import LandingMotion from "@/components/home/LandingMotion";
import LandingHeroGallery from "@/components/home/LandingHeroGallery";
import LandingListingCredits from "@/components/home/LandingListingCredits";
import { loadLandingPets } from "@/components/home/landing-data";
import { BrowseCategories, LandingFaq, LandingSafety, LandingClosing } from "@/components/home/LandingExtras";
import styles from "./landing.module.css";

const routes = [
  { href: "/adoption", title: "Adopt a pet", description: "Make room for a new member of the family.", icon: Heart },
  { href: "/foster", title: "Foster a pet", description: "Offer a safe place to land, even if it’s only for a while.", icon: House },
  { href: "/post-pet", title: "Rehome a pet", description: "Create a listing and get to know the people who apply.", icon: Upload },
];

const steps = [
  { title: "Find your fit", text: "Browse pets and get to know their age, needs and personality before making a decision." },
  { title: "Send a request", text: "Tell the pet’s current carer about your home and the kind of care you can offer." },
  { title: "Plan the handover", text: "If your request is approved, chat with the carer to work out what comes next." },
];

async function LandingHeader() {
  try {
    return await Header({ activeHref: "/" });
  } catch {
    return <HeaderClient isLoggedIn={false} activeHref="/" />;
  }
}

function ListingImage({ src, name }: { src: string | null; name: string }) {
  const isImage = src && /^(https:\/\/[^\s]+|data:image\/(?:jpeg|png|webp|gif|avif);base64,|\/(?!\/)[^\s]+$)/i.test(src);
  return isImage ? (
    // Listing images may come from a user upload (data URL) or an external host.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={name} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
  ) : <PawPrint size={62} strokeWidth={1.2} aria-hidden />;
}

async function LiveListings() {
  const pets = await loadLandingPets();
  if (!pets?.length) {
    return (
      <div className={styles.empty} data-landing-reveal>
        <PawPrint aria-hidden />
        <div>
          <h3>{pets === null ? "Pet listings are temporarily unavailable" : "No pets are listed right now"}</h3>
          <p>{pets === null ? "Please check back soon. You can still learn how adoption and fostering work below." : "Check back for new adoption and foster listings."}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={styles.cardGrid}>
        {pets.map((pet, i) => (
          <Link key={pet.id} href={`/pets/${encodeURIComponent(pet.id)}`} className={styles.petCard} data-landing-reveal data-delay={i}>
            <div className={styles.petPhoto}>
              <ListingImage src={pet.img} name={pet.name} />
              <span className={styles.petTag}>{pet.status === "adoption" ? "Adoption" : "Foster"}</span>
              {pet.emergency && <span className={styles.petUrgent}>Urgent</span>}
            </div>
            <div className={styles.petLabel}>
              <div>
                <h3>{pet.name}</h3>
                <p><span className={styles.petCategory}>{pet.category}</span>{pet.city && ` · ${pet.city}`}</p>
              </div>
              <ArrowUpRight aria-hidden />
            </div>
          </Link>
        ))}
      </div>
      <LandingListingCredits photos={pets.map((pet) => pet.img)} className={styles.listingCredits} />
    </>
  );
}

export default function Home() {
  return (
    <>
      <div className={styles.nav}>
        <a className={styles.skip} href="#paws-landing">Skip to content</a>
        <Suspense fallback={<HeaderSkeleton />}><LandingHeader /></Suspense>
      </div>
      <main id="paws-landing" className={styles.landing} tabIndex={-1}>
        <LandingMotion />
        <section className={styles.hero} aria-labelledby="landing-title">
          <div className={styles.heroInner}>
            <div className={styles.heroCopy}>
              <p className={styles.kicker}><span className={styles.dot} /> THE PET REHOMING COMMUNITY</p>
              <h1 id="landing-title">
                <span className={styles.h1Lead}>Every paw</span>
                <span className={styles.h1Rest}><em>deserves</em><span className={styles.h1ArticleA}> a</span></span>
                <span className={styles.h1Tail}><span className={styles.h1ArticleB}>a&nbsp;</span>home<span>.</span></span>
              </h1>
              <p className={styles.intro}>Find a pet to adopt, give one a temporary home, or help yours find their next family.</p>
              <div className={styles.actions}>
                <a href="#meet-the-pets" className={styles.primary}>Meet the pets <ArrowDown size={18} aria-hidden /></a>
                <a href="#how-it-works" className={styles.inline}>How it works <ArrowUpRight size={17} aria-hidden /></a>
              </div>
            </div>
            <LandingHeroGallery />
          </div>
        </section>
        <nav className={styles.pathBand} aria-label="Ways to help a pet">
          <div className={styles.wrap}>
            {routes.map(({ href, title, description, icon: Icon }, i) => (
              <Link key={href} href={href} prefetch={false} className={styles.path} data-landing-reveal data-delay={i}>
                <span className={styles.pathGlyph}><Icon aria-hidden /></span>
                <span><strong>{title}</strong><small>{description}</small></span>
                <span className={styles.pathNumber} aria-hidden>0{i + 1}</span>
                <ArrowUpRight className={styles.pathArrow} size={20} aria-hidden />
              </Link>
            ))}
          </div>
        </nav>
        <section className={`${styles.wrap} ${styles.listings}`} id="meet-the-pets" aria-labelledby="pet-title">
          <div className={styles.sectionLead} data-landing-reveal>
            <div>
              <p className={styles.kicker}><span className={styles.dot} /> 01 / LIVE LISTINGS</p>
              <h2 id="pet-title">Meet the pets<span>.</span></h2>
              <p>Find pets looking for a new home or a temporary one. Urgent listings appear first.</p>
            </div>
            <Link href="/adoption" prefetch={false} className={styles.outline}>Explore adoption <ArrowUpRight size={17} aria-hidden /></Link>
          </div>
          <Suspense fallback={<div className={styles.empty} role="status"><PawPrint aria-hidden /><p>Loading live pet listings…</p></div>}>
            <LiveListings />
          </Suspense>
        </section>
        <Suspense fallback={null}><BrowseCategories /></Suspense>
        <section className={styles.journey} id="how-it-works" aria-labelledby="journey-title">
          <div className={`${styles.wrap} ${styles.journeyGrid}`}>
            <div className={styles.journeyArt} data-landing-reveal data-reveal="left" data-landing-parallax>
              <Image src="/imgs/landing-dog-handover.webp" alt="A person gently petting a grey dog in the grass" fill sizes="(max-width: 740px) 90vw, (max-width: 1300px) 45vw, 530px" />
              <span className={styles.journeyNote}><ShieldCheck size={18} aria-hidden /> PETS FIRST. ALWAYS.</span>
              <a className={styles.journeyCredit} href="https://unsplash.com/photos/WWVvGuMY5pg">Photo: Aldo Houtkamp</a>
            </div>
            <div className={styles.journeyCopy}>
              <div data-landing-reveal data-reveal="right">
                <p className={styles.kicker}><span className={styles.dot} /> 02 / HOW IT WORKS</p>
                <h2 id="journey-title">From hello<br />to home<span>.</span></h2>
              </div>
              <ol className={styles.steps}>
                {steps.map((step, i) => (
                  <li key={step.title} data-landing-reveal data-delay={i}>
                    <span aria-hidden>0{i + 1}</span><div><h3>{step.title}</h3><p>{step.text}</p></div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
        <LandingSafety />
        <LandingFaq />
        <LandingClosing />
      </main>
      <footer className={styles.footer}>
        <div className={styles.wrap} data-landing-reveal>
          <div className={styles.footerTop}>
            <Link href="/" className={styles.wordmark}><PawPrint size={25} aria-hidden /> Paws<span>Safe</span></Link>
            <nav aria-label="Footer"><Link href="/adoption">Adopt</Link><Link href="/foster">Foster</Link><Link href="/post-pet">Post a pet</Link><Link href="/contact"><CircleHelp size={15} aria-hidden /> Contact</Link></nav>
          </div>
          <div className={styles.footerBottom}><span>Made for pets and the people who love them.</span><Link href="/terms">Terms &amp; conditions</Link></div>
        </div>
      </footer>
    </>
  );
}
