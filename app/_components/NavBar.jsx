"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const links = [["/more-info","The event"],["/team","The crew"],["/workshops","Workshops"],["/sponsorships","Sponsors"]];
export default function NavBar() {
 const pathname = usePathname();
 return <header className="site-header"><a href="#main-content" className="skip-link">Skip to content</a><div className="section-wrap nav-inner"><Link href="/" className="wordmark" aria-label="HSN Hacks home"><span className="wordmark-icon" aria-hidden="true">H<span>+</span></span><span>HSN HACKS<small>BUILD WHAT’S NEXT / 2027</small></span></Link><nav className="main-nav" aria-label="Main navigation">{links.map(([href,label])=><Link href={href} key={href} className={pathname===href?"active":""} aria-current={pathname===href?"page":undefined}>{label}</Link>)}</nav><Link href="/register" className="nav-register" aria-current={pathname==="/register"?"page":undefined}>Register <span aria-hidden="true">↗</span></Link></div></header>;
}
