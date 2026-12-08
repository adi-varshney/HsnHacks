import NavBar from "../_components/NavBar";
import Footer from "../_components/Footer";
import RegistrationForm from "../_components/RegistrationForm";
export const metadata = { title: "Register | HSN Hacks 2027", description: "Register for HSN Hacks on January 30, 2027. All experience levels welcome." };
export default function Register() {
 return <><NavBar/><main id="main-content" className="inner-main section-wrap"><div className="registration-layout"><div className="registration-intro"><p className="section-kicker">THE NEXT CHAPTER / YOU’RE INVITED</p><h1>Great things<br/>start with<br/><em>“I’m in.”</em></h1><p>Save your spot at HSN Hacks. Whether this is your first line of code or your next big project, we’re excited to build with you.</p><div className="registration-facts"><span>↗ JANUARY 30, 2027</span><span>↗ TEAMS OF UP TO 4</span><span>↗ $500+ PRIZE POOL</span><span>↗ THEME REVEALED ON EVENT DAY</span></div></div><RegistrationForm/></div></main><Footer/></>;
}
