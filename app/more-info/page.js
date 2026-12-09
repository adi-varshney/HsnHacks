import Link from "next/link";
import NavBar from "../_components/NavBar";
import Footer from "../_components/Footer";

const overview = [
  ["Date", "January 30, 2027"],
  ["Theme", "Revealed on event day"],
  ["Team size", "Up to 4 people"],
  ["Prizes", "$500+"],
];

export const metadata = {
  title: "Event Details | HSN Hacks 2027",
  description: "Date, theme, eligibility, team size, and prizes for HSN Hacks 2027.",
};

export default function Info() {
  return (
    <>
      <NavBar />
      <main id="main-content" className="inner-main section-wrap">
        <header className="inner-hero">
          <p className="section-kicker">/ HSN HACKS 2027</p>
          <h1>Event <em>details.</em></h1>
          <p>Everything you need to know about the event so far, from who can join to what you&apos;ll build.</p>
        </header>

        <div className="info-columns">
          <section className="info-card">
            <div className="info-card-head"><span className="mini-label">01 / OVERVIEW</span><h2>At a glance</h2></div>
            <dl>{overview.map(([term, detail]) => (
              <div className="info-row" key={term}><dt>{term}</dt><dd>{detail}</dd></div>
            ))}</dl>
          </section>
          <section className="info-card eligibility-card">
            <div className="info-card-head"><span className="mini-label">02 / ELIGIBILITY</span><h2>Who can participate?</h2></div>
            <p><strong>All WW-P (West Windsor-Plainsboro) district middle and high school students are welcome!</strong></p>
            <p>Students from other New Jersey schools or clubs may participate. Please <a href="#contact-organizers" className="underline">contact the organizers</a> for details about signing up.</p>
          </section>
        </div>

        <section className="details-section">
          <div><span className="mini-label">03 / REGISTRATION</span><h2>Save your spot</h2></div>
          <p><Link href="/register" className="text-link">Register directly on our website ↗</Link><br/> Venue, hours, the event guide, workshops, schedule, judging, food, and transportation details will be posted as they are confirmed.</p>
        </section>
      </main>
      <Footer />
    </>
  );
}
