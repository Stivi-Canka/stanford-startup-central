// Companies started by Stanford students, alumni and faculty, oldest first.
// The landing page's plaque wall (components/home/plaque-story.tsx) reads this
// list in order and closes with a blank "20__" plaque after the last one.
//
// Every entry was verified in December 2026, and each fact checked again by a
// second, adversarial pass: the founding year and each named founder's
// Stanford connection, as precisely as a fetched source states it. A degree or
// class year appears only where a source gives it ("attended" for people who
// left without a degree). `sources` keeps the verification URLs as internal
// editorial documentation.
export type StanfordCompany = {
  /** The company's name today. */
  name: string;
  /** The name it was founded under, when different (shown as "as …"). */
  foundedAs?: string;
  /** Founding year. */
  year: number;
  /**
   * One line, at most 60 characters: names and their Stanford connection,
   * class-year style. Full names when they fit one line of a 4-column plaque,
   * surnames when they don't.
   */
  stanfordTie: string;
  /** The pages that verify the year and the tie, primary first. */
  sources: readonly string[];
  /** The company's best-known brand hue (the plaque tints it for contrast, brand-color.ts). */
  brand: string;
  /** Google: one colour per letter of the name. */
  letters?: readonly string[];
  /** Instagram: the gradient's stops, left to right. */
  gradient?: readonly string[];
};

export const STANFORD_COMPANIES: readonly StanfordCompany[] = [
  {
    name: "Hewlett-Packard",
    year: 1939,
    stanfordTie: "Hewlett & Packard · ’34, Engr. ’39",
    sources: [
      "https://stanfordmag.org/contents/remember-how-we-got-here",
      "https://engineering.stanford.edu/about/history/heroes/2011-heroes/david-packard",
    ],
    brand: "#0096D6",
  },
  {
    name: "Nike",
    foundedAs: "Blue Ribbon Sports",
    year: 1964,
    stanfordTie: "Phil Knight · MBA ’62",
    sources: [
      "https://www.gsb.stanford.edu/insights/phil-knight-mba-62-never-give",
      "https://about.nike.com/en/magazine/the-handshake-that-started-it-all",
    ],
    brand: "#F2EDE4",
  },
  {
    name: "Charles Schwab",
    year: 1971,
    stanfordTie: "Charles Schwab · ’59, MBA ’61",
    sources: [
      "https://siepr.stanford.edu/news/stanford-launches-initiative-financial-decision-making-transform-personal-finance-education",
      "https://engineering.stanford.edu/sites/default/files/media/file/eesley-alum-survey_0.pdf",
    ],
    brand: "#009CDB",
  },
  {
    name: "Electronic Arts",
    year: 1982,
    stanfordTie: "Trip Hawkins · MBA ’78",
    sources: [
      "https://www.gsb.stanford.edu/experience/news-history/things-would-not-exist-without-stanford-gsb-alums",
      "https://www.sec.gov/Archives/edgar/data/712515/000119312512249324/d318259d10k.htm",
    ],
    brand: "#255AF6",
  },
  {
    name: "Sun Microsystems",
    year: 1982,
    // Andy Bechtolsheim (a Stanford PhD student, SUN's Stanford University Network
    // workstation) is left out only so the line fits one row of a 4-column plaque.
    stanfordTie: "Vinod Khosla & Scott McNealy · MBA ’80",
    sources: [
      "https://stvp.stanford.edu/people/vinod-khosla",
      "https://www.gsb.stanford.edu/insights/new-way-looking-markets",
      "https://web.stanford.edu/group/techventures/1e/book/dor53530_ch01.pdf",
    ],
    brand: "#594FBF",
  },
  {
    name: "Cisco",
    year: 1984,
    stanfordTie: "Len Bosack & Sandy Lerner · Stanford staff",
    sources: [
      "https://engineering.stanford.edu/about/visit/inside-engineering-quad",
      "https://newsroom.cisco.com/c/r/newsroom/en/us/a/y2009/m12/cisco-celebrates-25-years-of-technology-innovation-and-corporate-social-responsibility.html",
    ],
    brand: "#00BCEB",
  },
  {
    name: "NVIDIA",
    year: 1993,
    stanfordTie: "Jensen Huang · MS EE ’92",
    sources: [
      "https://engineering.stanford.edu/about/history/heroes/2018-heroes/jensen-huang",
      "https://www.nvidia.com/en-us/about-nvidia/corporate-timeline/",
    ],
    brand: "#76B900",
  },
  {
    name: "Netscape",
    year: 1994,
    stanfordTie: "Jim Clark · EE faculty, 1979–84",
    sources: ["https://engineering.stanford.edu/about/history/heroes/2013-heroes/james-h-clark"],
    brand: "#007C85",
  },
  {
    name: "Yahoo!",
    year: 1994,
    stanfordTie: "Jerry Yang & David Filo · EE PhD students",
    sources: [
      "https://web.stanford.edu/class/e145/2007_fall/materials/Yahoo_1995_STVPCase.pdf",
      "https://engineering100.stanford.edu/stories/redevelopment-and-an-earthquake",
    ],
    brand: "#6001D2",
  },
  {
    name: "Netflix",
    year: 1997,
    stanfordTie: "Reed Hastings · MS CS ’88",
    sources: ["https://engineering.stanford.edu/about/history/heroes/2016-heroes/reed-hastings"],
    brand: "#E50914",
  },
  {
    name: "Google",
    year: 1998,
    stanfordTie: "Larry Page & Sergey Brin · CS PhD students",
    sources: [
      "https://stvp.stanford.edu/people/larry-page",
      "https://engineering.stanford.edu/about/history/heroes/2014-heroes/larry-page",
    ],
    brand: "#3186FF",
    letters: ["#3186FF", "#FC413D", "#FFBE00", "#3186FF", "#00AF57", "#FC413D"],
  },
  {
    name: "VMware",
    year: 1998,
    stanfordTie: "Rosenblum, faculty · Bugnion, PhD ’12",
    sources: [
      "https://graphics.stanford.edu/~levoy/vmware.html",
      "https://people.epfl.ch/edouard.bugnion",
    ],
    // Its identity is grey, black or white (brand guidelines), so it lights in warm white like the other monochrome brands.
    brand: "#F2EDE4",
  },
  {
    name: "PayPal",
    foundedAs: "Confinity",
    year: 1998,
    stanfordTie: "Peter Thiel · ’89, JD ’92",
    sources: [
      "https://stanfordmag.org/contents/time-to-cash-out",
      "https://www.sec.gov/Archives/edgar/data/1103415/000091205702006471/a2071068z424b4.htm",
    ],
    brand: "#003087",
  },
  {
    name: "LinkedIn",
    year: 2002,
    stanfordTie: "Reid Hoffman · Symbolic Systems ’90",
    sources: [
      "https://sier.stanford.edu/news/reid-hoffman-talks-strategies-nurturing-entrepreneurial-resilience",
      "https://about.linkedin.com/",
    ],
    brand: "#0A66C2",
  },
  {
    name: "Palantir",
    year: 2003,
    stanfordTie: "Peter Thiel & Alex Karp · JD ’92",
    sources: [
      "https://stanforddaily.com/2018/04/10/what-is-stanford-analytica-anyway/",
      "https://www.sec.gov/Archives/edgar/data/1321655/000119312521060650/d65934d10k.htm",
    ],
    brand: "#F2EDE4",
  },
  {
    name: "Instagram",
    year: 2010,
    stanfordTie: "Kevin Systrom ’06 & Mike Krieger ’08",
    sources: [
      "https://stanforddaily.com/2013/11/13/instagram-co-founders-share-success-story/",
      "https://about.instagram.com/blog/announcements/100-million-instagrammers-and-counting",
    ],
    brand: "#FF0069",
    gradient: ["#FFD600", "#FF7A00", "#FF0069", "#D300C5", "#7638FA"],
  },
  {
    name: "Snapchat",
    year: 2011,
    stanfordTie: "Evan Spiegel ’18 & Bobby Murphy ’10",
    sources: [
      "https://stanforddaily.com/2024/10/17/evan-speigel-sal-khan-talk/",
      "https://newsroom.snap.com/lets-chat?lang=en-GB",
    ],
    brand: "#FFFC00",
  },
  {
    name: "DoorDash",
    year: 2013,
    stanfordTie: "Xu & Moore, MBA ’13 · Fang & Tang ’14",
    sources: [
      "https://www.gsb.stanford.edu/insights/doordash-ceo-solving-problems-time-starved-people",
      "https://stanforddaily.com/2013/09/23/alumni-founded-startup-caters-to-palo-alto-mountain-view-food-deliveries/",
    ],
    brand: "#EB1700",
  },
  {
    name: "OpenAI",
    year: 2015,
    stanfordTie: "Karpathy, PhD ’16 · Altman, attended",
    sources: [
      "https://purl.stanford.edu/wf528qt3314",
      "https://stanforddaily.com/2024/04/25/openai-ceo-sam-altman-talks-ai-development-and-society/",
      "https://openai.com/index/introducing-openai/",
    ],
    brand: "#F2EDE4",
  },
  {
    name: "Anthropic",
    year: 2021,
    stanfordTie: "Amodei ’06, Kaplan ’05, McCandlish PhD ’17",
    sources: [
      "https://www.anthropic.com/company/leadership",
      "https://fortune.com/2026/12/11/dario-amodei-person-of-the-year-father-cancer-ai/",
      "https://physics-astronomy.jhu.edu/wp-content/uploads/sites/11/2013/05/JaredKaplanCVFall2018.pdf",
      "https://physics.stanford.edu/events/physics-phd-dissertation-defense-sam-mccandlish",
      "https://www.gsb.stanford.edu/insights/daniela-amodei-says-curiosity-underrated",
    ],
    brand: "#D97757",
  },
];
