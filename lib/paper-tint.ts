// The paper's time-of-day tint (DESIGN.md §2.1, §10): html[data-sky="day" |
// "night"] follows the same rule as the scenes (lib/sky-time.ts): ?time=, then
// the visitor's sun/moon switch for this visit (sessionStorage "sky-override"),
// else daylight at Stanford. The script below runs before the first paint so
// arriving from the night scene never flashes bright paper; PaperTint (a
// client component) keeps it in step afterwards.

/**
 * A static script (no user data), inlined in <head>. The sunrise equation is
 * the one in lib/sky-time.ts, simplified to "is the sun up at Stanford now".
 */
export const PAPER_TINT_SCRIPT = `(function(){try{
var v=null,q=new URLSearchParams(location.search).get("time");
if(q==="day"||q==="night")v=q;
if(!v){try{var s=sessionStorage.getItem("sky-override");if(s==="day"||s==="night")v=s;}catch(e){}}
if(!v){var r=Math.PI/180,now=Date.now(),
p=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Los_Angeles",year:"numeric",month:"2-digit",day:"2-digit"}).format(now).split("-").map(Number),
jd=Date.UTC(p[0],p[1]-1,p[2])/864e5+2440587.5,n=Math.ceil(jd-2451545+8e-4),mn=n+122.1697/360,
M=(357.5291+.98560028*mn)%360,C=1.9148*Math.sin(M*r)+.02*Math.sin(2*M*r)+3e-4*Math.sin(3*M*r),
l=(M+C+282.9372)%360,tr=2451545+mn+.0053*Math.sin(M*r)-.0069*Math.sin(2*l*r),sd=Math.sin(l*r)*Math.sin(23.4397*r),
ch=(Math.sin(-.833*r)-Math.sin(37.4275*r)*sd)/(Math.cos(37.4275*r)*Math.cos(Math.asin(sd))),
h=Math.acos(Math.min(1,Math.max(-1,ch)))/r,ms=function(j){return(j-2440587.5)*864e5};
v=now>=ms(tr-h/360)&&now<ms(tr+h/360)?"day":"night";}
document.documentElement.dataset.sky=v;}catch(e){}})();`;
