// The landing page's one estimate (DESIGN.md §6.17), with its method and sources.
//
// Eesley and Miller's Stanford study (released October 2012, from a 2011 alumni
// survey) estimated $2.7T in annual revenue for companies founded by Stanford
// alumni and faculty. No newer estimate exists, so the figure is scaled by world
// nominal GDP growth from 2011 to 2025 (IMF World Economic Outlook database,
// GDP at current prices, read 2026-12-18): 74,580.8 to 118,485.3 billion USD,
// a factor of about 1.59, giving about $4.29T, shown rounded as "~$4.3T".
//
// That would sit fifth among 2025 national GDPs in the same IMF data, below Japan
// ($4.45T) and above the United Kingdom ($4.01T) and India ($3.91T). The DataMapper
// API serves the latest WEO vintage without naming it; earlier vintages put Japan
// just under $4.29T, which would make it fourth. Either way it is top five, which is
// all the page claims. Revenue isn't value added, so the comparison shows scale,
// not a like-for-like GDP.

export const STUDY_REVENUE_TRILLIONS = 2.7;
export const WORLD_GDP_2011_BILLIONS = 74_580.8;
export const WORLD_GDP_2025_BILLIONS = 118_485.3;

/** The study's figure scaled by world GDP growth, rounded to one decimal. */
export const ESTIMATE_TRILLIONS =
  Math.round(((STUDY_REVENUE_TRILLIONS * WORLD_GDP_2025_BILLIONS) / WORLD_GDP_2011_BILLIONS) * 10) / 10;

/** The readout text, e.g. "~$4.3T". */
export const ESTIMATE_LABEL = `~$${ESTIMATE_TRILLIONS}T`;

export const STUDY_URL =
  "https://engineering.stanford.edu/news/study-reports-stanford-alumni-create-nearly-3-trillion-economic-impact";
export const IMF_GDP_URL = "https://www.imf.org/external/datamapper/NGDPD@WEO/OEMDC/ADVEC/WEOWORLD";
