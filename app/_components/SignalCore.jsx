"use client";
import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";

export function Reveal({ children, className = "", delay = 0 }) {
  const reduced = useReducedMotion();
  return <motion.div className={className} initial={reduced ? false : { opacity: 0, y: 35 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .15 }} transition={{ duration: .7, delay }}>{children}</motion.div>;
}

export default function SignalCore() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const move = (event) => {
      const box = el.getBoundingClientRect();
      el.style.setProperty("--rx", `${(event.clientY - box.top - box.height / 2) / -25}deg`);
      el.style.setProperty("--ry", `${(event.clientX - box.left - box.width / 2) / 25}deg`);
    };
    const reset = () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); };
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", reset);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", reset); };
  }, []);
  return <div ref={ref} className="signal-core" role="img" aria-label="Interactive blue orbital signal core">
    <div className="core-coordinate">40.31° N / 74.62° W</div><div className="core-label">HSN SYSTEMS <span>ONLINE</span></div>
    <div className="core-perspective"><div className="core-orbit orbit-one"/><div className="core-orbit orbit-two"/><div className="core-orbit orbit-three"/><div className="core-sphere"><span>H<span className="core-cross">+</span></span></div><div className="core-axis"/></div>
    <div className="core-bottom"><span>IDEAS → REALITY</span><span>SYS.027 / ACTIVE</span></div>
  </div>;
}
