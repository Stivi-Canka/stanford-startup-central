// Companies started by Stanford students, alumni and faculty, oldest first.
// The landing page's plaque sequence (components/home/plaque-story.tsx) reads
// this list in order and adds a blank "20__" plaque after the last one.
//
// Every entry was checked against its sources (December 2026): the founding
// year and the founders' Stanford connection, as precisely as the source states
// them (a degree year appears only where the source gives it). Keep `stanfordTie`
// to one line that names the founders and states only what the source says.

export type StanfordCompany = {
  /** The company's name today. */
  name: string;
  /** The name it was founded under, when different (shown as "as …"). */
  foundedAs?: string;
  /** Founding year. */
  year: number;
  /** One line naming the founders and their Stanford connection. */
  stanfordTie: string;
  /** Where the Stanford connection (and, unless `yearSourceUrl` is set, the year) was verified. */
  sourceUrl: string;
  /** Where the founding year was verified, when `sourceUrl` doesn't state it. */
  yearSourceUrl?: string;
};

export const STANFORD_COMPANIES: readonly StanfordCompany[] = [
  {
    name: "Hewlett-Packard",
    year: 1939,
    stanfordTie: "Bill Hewlett and David Packard, Stanford engineering graduates, encouraged by professor Fred Terman.",
    sourceUrl: "https://engineering.stanford.edu/about/history/heroes/2011-heroes/david-packard",
  },
  {
    name: "Nike",
    foundedAs: "Blue Ribbon Sports",
    year: 1964,
    stanfordTie: "Phil Knight, Stanford MBA 1962, started it with his college track coach, Bill Bowerman.",
    sourceUrl: "https://www.gsb.stanford.edu/insights/phil-knight-mba-62-never-give",
    yearSourceUrl: "https://about.nike.com/en/magazine/the-handshake-that-started-it-all",
  },
  {
    name: "Dolby Laboratories",
    year: 1965,
    stanfordTie: "Ray Dolby, a Stanford electrical engineering graduate (BS 1957), founded it in London.",
    sourceUrl: "https://engineering.stanford.edu/about/history/heroes/2011-heroes/ray-dolby",
    yearSourceUrl: "https://www.dolby.com/about/leadership/ray-dolby/",
  },
  {
    name: "Trader Joe's",
    year: 1967,
    stanfordTie: "Joe Coulombe, Stanford class of 1952 and MBA 1954, after a decade running convenience stores.",
    sourceUrl: "https://stanfordmag.org/contents/trader-joe-s-founder-offered-shoppers-novel-goods-cool-vibe",
  },
  {
    name: "Charles Schwab",
    year: 1971,
    stanfordTie: "Charles Schwab, Stanford class of 1959 and MBA 1961, started it as First Commander Corp.",
    sourceUrl: "https://www.gsb.stanford.edu/experience/news-history/things-would-not-exist-without-stanford-gsb-alums",
    yearSourceUrl: "https://engineering.stanford.edu/sites/default/files/media/file/eesley-alum-survey_0.pdf",
  },
  {
    name: "Electronic Arts",
    year: 1982,
    stanfordTie: "Trip Hawkins, Stanford MBA 1978, who had planned the company since 1975.",
    sourceUrl: "https://stanfordmag.org/contents/game-changers",
  },
  {
    name: "Sun Microsystems",
    year: 1982,
    stanfordTie: "Stanford grad student Andy Bechtolsheim and Stanford MBAs Vinod Khosla and Scott McNealy, with Bill Joy.",
    sourceUrl: "https://www.gsb.stanford.edu/insights/new-way-looking-markets",
    yearSourceUrl: "https://web.stanford.edu/group/techventures/1e/book/dor53530_ch01.pdf",
  },
  {
    name: "Cisco",
    year: 1984,
    stanfordTie: "Len Bosack, a Stanford alumnus, and Sandy Lerner, both on Stanford's computer operations staff.",
    sourceUrl: "https://engineering.stanford.edu/about/visit/inside-engineering-quad",
    yearSourceUrl: "https://newsroom.cisco.com/c/r/newsroom/en/us/a/y2009/m12/cisco-celebrates-25-years-of-technology-innovation-and-corporate-social-responsibility.html",
  },
  {
    name: "NVIDIA",
    year: 1993,
    stanfordTie: "Jensen Huang, who earned a Stanford master's in electrical engineering in 1992.",
    sourceUrl: "https://engineering.stanford.edu/about/history/heroes/2018-heroes/jensen-huang",
  },
  {
    name: "Netscape",
    year: 1994,
    stanfordTie: "Jim Clark, a Stanford electrical engineering professor from 1979 to 1984, with Marc Andreessen.",
    sourceUrl: "https://engineering.stanford.edu/about/history/heroes/2013-heroes/james-h-clark",
  },
  {
    name: "Yahoo!",
    year: 1994,
    stanfordTie: "Jerry Yang and David Filo, Stanford electrical engineering PhD students, began it as a web guide.",
    sourceUrl: "https://engineering.stanford.edu/about/history/heroes/2013-heroes/david-filo",
    yearSourceUrl: "https://web.stanford.edu/class/e145/2007_fall/materials/Yahoo_1995_STVPCase.pdf",
  },
  {
    name: "Netflix",
    year: 1997,
    stanfordTie: "Reed Hastings, who earned a Stanford master's in computer science in 1988.",
    sourceUrl: "https://engineering.stanford.edu/about/history/heroes/2016-heroes/reed-hastings",
  },
  {
    name: "Google",
    year: 1998,
    stanfordTie: "Larry Page and Sergey Brin, Stanford computer science PhD students, building on their PageRank research.",
    sourceUrl: "https://engineering.stanford.edu/about/history/heroes/2014-heroes/larry-page",
  },
  {
    name: "VMware",
    year: 1998,
    stanfordTie: "Stanford professor Mendel Rosenblum and his former PhD student Edouard Bugnion, with Diane Greene.",
    sourceUrl: "https://graphics.stanford.edu/~levoy/vmware.html",
  },
  {
    name: "PayPal",
    foundedAs: "Confinity",
    year: 1998,
    stanfordTie: "Peter Thiel (Stanford BA 1989, JD 1992) and Max Levchin, who met at a lecture at Stanford.",
    sourceUrl: "https://stanfordmag.org/contents/time-to-cash-out",
    yearSourceUrl: "https://www.sec.gov/Archives/edgar/data/1103415/000091205702006471/a2071068z424b4.htm",
  },
  {
    name: "LinkedIn",
    year: 2002,
    stanfordTie: "Reid Hoffman, a Stanford symbolic systems graduate, started it in his living room.",
    sourceUrl: "https://sier.stanford.edu/news/reid-hoffman-talks-strategies-nurturing-entrepreneurial-resilience",
    yearSourceUrl: "https://about.linkedin.com/",
  },
  {
    name: "Palantir",
    year: 2003,
    stanfordTie: "Peter Thiel, Alex Karp, Joe Lonsdale and Stephen Cohen, all Stanford graduates, with Nathan Gettings.",
    sourceUrl: "https://stanforddaily.com/2018/04/10/what-is-stanford-analytica-anyway/",
    yearSourceUrl: "https://www.sec.gov/Archives/edgar/data/1321655/000119312521060650/d65934d10k.htm",
  },
  {
    name: "Instagram",
    year: 2010,
    stanfordTie: "Kevin Systrom (BS 2006) and Mike Krieger, Stanford graduates and Mayfield Fellows.",
    sourceUrl: "https://stvp.stanford.edu/news/young-entrepreneurs-are-picture-perfect",
    yearSourceUrl: "https://about.instagram.com/blog/announcements/100-million-instagrammers-and-counting",
  },
  {
    name: "Snapchat",
    year: 2011,
    stanfordTie: "Evan Spiegel and Bobby Murphy, who met as Stanford students in 2009.",
    sourceUrl: "https://newsroom.snap.com/lets-chat?lang=en-GB",
  },
  {
    name: "DoorDash",
    year: 2013,
    stanfordTie: "Tony Xu and Evan Moore, Stanford MBAs (2013), with Andy Fang and Stanley Tang, Stanford CS students.",
    sourceUrl: "https://www.gsb.stanford.edu/insights/doordash-ceo-solving-problems-time-starved-people",
  },
];

/** A decade on the plaque story's era ruler, with the plaques that fall in it. */
export type Era = { label: string; first: number; count: number };

/**
 * The decades the list spans, in order, each with the index of its first
 * company and how many it has. The blank "20__" plaque (index = list length)
 * closes the ruler as its own era.
 */
export function companyEras(companies: readonly StanfordCompany[] = STANFORD_COMPANIES): Era[] {
  const eras: Era[] = [];
  companies.forEach((company, index) => {
    const label = `${Math.floor(company.year / 10) * 10}s`;
    const last = eras[eras.length - 1];
    if (last && last.label === label) last.count += 1;
    else eras.push({ label, first: index, count: 1 });
  });
  eras.push({ label: "20__", first: companies.length, count: 1 });
  return eras;
}
