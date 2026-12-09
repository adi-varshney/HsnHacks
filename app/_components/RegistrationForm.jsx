"use client";
import { useRef, useState } from "react";
import { grades, experiences, teamOptions } from "../../lib/registration.mjs";
export default function RegistrationForm() {
 const [status, setStatus] = useState("idle");
 const [message, setMessage] = useState("");
 const [team, setTeam] = useState("");
 const notice = useRef(null);
 async function submit(event) {
  event.preventDefault();
  if (status === "sending") return;
  setStatus("sending"); setMessage("");
  const values = Object.fromEntries(new FormData(event.currentTarget));
  values.consent = values.consent === "on";
  try {
   const response = await fetch("/api/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
   const result = await response.json();
   if (!response.ok || !result.ok) throw new Error(result.error || "We couldn’t confirm your registration. Please try again.");
   setStatus("success");
   requestAnimationFrame(() => notice.current?.focus());
  } catch (error) {
   setStatus("error"); setMessage(error.message === "Failed to fetch" ? "Connection interrupted. Your answers are still here. Please try again." : error.message);
   requestAnimationFrame(() => notice.current?.focus());
  }
 }
 if (status === "success") return <section className="success-panel" ref={notice} tabIndex={-1} aria-live="polite"><span className="success-icon" aria-hidden="true">✓</span><p className="section-kicker">REGISTRATION RECEIVED</p><h2>You’re on the list.</h2><p>Your signup has been saved. Keep an eye on your email for updates from the organizers.</p><p>January 30, 2027. We can’t wait to see what you build.</p><a href="/more-info" className="text-link">Explore the event ↗</a></section>;
 return <form onSubmit={submit} className="registration-form" aria-label="HSN Hacks registration" aria-busy={status === "sending"}>
  <div className="form-topline"><span>YOUR BUILDER PROFILE</span><span>2027 / REGISTRATION</span></div>
  <p className="form-note">Required fields are marked *. Each participant should register individually.</p>
  <fieldset disabled={status === "sending"}><legend>01 / The basics</legend><div className="field-grid">
   <label className="field">First name *<input name="firstName" autoComplete="given-name" required maxLength={80}/></label>
   <label className="field">Last name *<input name="lastName" autoComplete="family-name" required maxLength={80}/></label>
   <div className="field full">
    <label htmlFor="school-email">WW-P school email *</label>
    <input id="school-email" name="schoolEmail" type="email" autoComplete="section-school email" required maxLength={254} pattern={String.raw`.+@[wW][wW][pP][rR][sS][dD]\.[oO][rR][gG]`} title="Use your school email ending in @wwprsd.org" placeholder="you@wwprsd.org" aria-describedby="school-email-hint"/>
    <p className="field-hint" id="school-email-hint">WW-P students should use their @wwprsd.org email. Students from other New Jersey schools or clubs may participate. Please <a href="#contact-organizers" className="underline">contact the organizers</a> for details instead of submitting this form.</p>
   </div>
   <div className="field full">
    <label htmlFor="personal-email">Personal email (recommended, optional)</label>
    <input id="personal-email" name="personalEmail" type="email" autoComplete="section-personal email" maxLength={254} placeholder="you@example.com" aria-describedby="personal-email-hint"/>
    <p className="field-hint" id="personal-email-hint">School email may block messages from outside the district. If you add a personal email, use one you can check. We’ll only use it to contact you about HSN Hacks.</p>
   </div>
   <label className="field">School *<input name="school" required maxLength={150} autoComplete="organization" placeholder="Your school name"/></label>
   <label className="field">Grade *<select name="grade" defaultValue="" required><option value="" disabled>Select grade</option>{grades.map(g=><option key={g} value={g}>{g}</option>)}</select></label>
  </div></fieldset>
  <fieldset disabled={status === "sending"}><legend>02 / Your starting point</legend><div className="field-grid">
   <label className="field full">Coding experience *<select name="experience" defaultValue="" required><option value="" disabled>Select your experience</option>{experiences.map(x=><option key={x}>{x}</option>)}</select><span className="field-hint">All experience levels welcome. This helps us plan.</span></label>
   <label className="field full">Team status *<select name="team" required value={team} onChange={e=>setTeam(e.target.value)}><option value="" disabled>Select team status</option>{teamOptions.map(x=><option key={x}>{x}</option>)}</select></label>
   {team === "Already have a team" && <label className="field full">Teammates’ names (optional)<input name="teammates" maxLength={400} placeholder="Up to 3 other teammates"/><span className="field-hint">Teams can have up to 4 people. Your teammates must also register.</span></label>}
   <label className="field full">Anything else? (optional)<textarea name="notes" maxLength={1000} placeholder="Questions or anything you’d like the organizers to know. Please don’t include sensitive personal information."/></label>
  </div></fieldset>
  <div className="honeypot" aria-hidden="true"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
  <label className="check-field"><input name="consent" type="checkbox" required disabled={status === "sending"}/><span>I agree that the HSN Hacks organizers may store these registration details and contact me about this event. Details are used for event planning and coordination. *</span></label>
  {status === "error" && <div className="form-message" role="alert" ref={notice} tabIndex={-1}>{message}</div>}
  <button type="submit" className="button button-primary form-submit" disabled={status === "sending"}>{status === "sending" ? "Saving your registration…" : "Register for HSN Hacks"}<span aria-hidden="true">↗</span></button>
  <p className="form-note">Need to change a submitted response? <a href="#contact-organizers" className="underline">Contact the organizers</a>.</p>
 </form>;
}
