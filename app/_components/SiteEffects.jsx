"use client";
import { useEffect, useRef } from "react";
import { motion, useReducedMotion, useScroll } from "framer-motion";

export default function SiteEffects() {
  const canvas = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  useEffect(() => {
    if (reduced) return;
    const element = canvas.current;
    const context = element.getContext("2d");
    if (!context) return;
    let frame, width, height, visible = true;
    const pointer = { x: -1000, y: -1000 };
    const dots = Array.from({ length: 48 }, (_, i) => ({ x: (i * .618034) % 1, y: (i * .414214) % 1 }));
    const resize = () => {
      width = window.innerWidth; height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      element.width = width * ratio; element.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const move = e => { pointer.x = e.clientX; pointer.y = e.clientY; };
    const draw = time => {
      if (visible) {
        context.clearRect(0, 0, width, height);
        dots.forEach((dot, i) => {
          const x = dot.x * width + Math.sin(time / 6000 + i) * 18;
          const y = dot.y * height + Math.cos(time / 8000 + i) * 18;
          context.fillStyle = "rgba(110,160,255,.4)";
          context.fillRect(x, y, 1.5, 1.5);
          const distance = Math.hypot(x - pointer.x, y - pointer.y);
          if (distance < 180) {
            context.strokeStyle = `rgba(80,145,255,${(1-distance/180)*.3})`;
            context.beginPath(); context.moveTo(x,y); context.lineTo(pointer.x,pointer.y); context.stroke();
          }
        });
      }
      frame = requestAnimationFrame(draw);
    };
    const visibility = () => { visible = !document.hidden; };
    resize(); frame = requestAnimationFrame(draw);
    window.addEventListener("resize", resize); window.addEventListener("pointermove", move);
    document.addEventListener("visibilitychange", visibility);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", resize); window.removeEventListener("pointermove", move); document.removeEventListener("visibilitychange", visibility); };
  }, [reduced]);
  return <><canvas className="signal-field" ref={canvas} aria-hidden="true"/><motion.div className="scroll-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true"/></>;
}
