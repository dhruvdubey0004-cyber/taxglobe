// Real-world global tax profiles, bilateral DTAA treaties, and HoldCo simulation logic

const COUNTRY_PROFILES = {
  // Asia-Pacific
  IN: { name: 'India', cit: 25.17, capGains: 20, wht: { Royalty: 20, FTS: 20, Dividends: 20, Interest: 20, CapitalGains: 20 }, region: 'APAC', treatyPartners: ['US','GB','SG','AE','DE','NL','JP','FR','AU','CA','IE','MU','CH','LU','HK','MY','KR','ID','TH','VN','CN','ZA','IL','ES','IT','SE','NO','DK','FI','AT','BE','PL','PT','NZ','SA','QA','KW','OM','BH','BD','LK','NP'] },
  SG: { name: 'Singapore', cit: 17, capGains: 0, wht: { Royalty: 10, FTS: 17, Dividends: 0, Interest: 15, CapitalGains: 0 }, region: 'APAC', hub: true, treatyPartners: ['IN','GB','AE','DE','NL','JP','FR','AU','CA','IE','CH','LU','CN','MY','ID','TH','VN','KR','NZ','ZA','IT','ES','SE','NO','DK','FI','AT','BE'] },
  JP: { name: 'Japan', cit: 23.2, capGains: 23.2, wht: { Royalty: 20.42, FTS: 20.42, Dividends: 20.42, Interest: 20.42, CapitalGains: 0 }, region: 'APAC', treatyPartners: ['IN','US','GB','SG','AE','DE','NL','FR','AU','CA','IE','CH','LU','CN','KR','HK','TW','MY','TH','VN','ID','NZ'] },
  AU: { name: 'Australia', cit: 30, capGains: 30, wht: { Royalty: 30, FTS: 30, Dividends: 30, Interest: 10, CapitalGains: 0 }, region: 'APAC', treatyPartners: ['IN','US','GB','SG','DE','NL','JP','FR','CA','IE','CH','NZ','KR','CN','MY','TH','VN','ID','ZA','IT','ES','NO','FI'] },
  HK: { name: 'Hong Kong', cit: 16.5, capGains: 0, wht: { Royalty: 4.95, FTS: 0, Dividends: 0, Interest: 0, CapitalGains: 0 }, region: 'APAC', hub: true, treatyPartners: ['IN','GB','AE','NL','JP','FR','CA','IE','CH','LU','CN','KR','MY','TH','VN','ID','NZ','ZA','IT','ES','AT'] },
  CN: { name: 'China', cit: 25, capGains: 10, wht: { Royalty: 10, FTS: 10, Dividends: 10, Interest: 10, CapitalGains: 10 }, region: 'APAC', treatyPartners: ['IN','US','GB','SG','AE','DE','NL','JP','FR','AU','CA','IE','CH','LU','KR','MY','TH','VN','ID','NZ'] },
  KR: { name: 'South Korea', cit: 24, capGains: 22, wht: { Royalty: 22, FTS: 22, Dividends: 22, Interest: 22, CapitalGains: 11 }, region: 'APAC', treatyPartners: ['IN','US','GB','SG','AE','DE','NL','JP','FR','AU','CA','IE','CH','LU','CN','MY','TH','VN','ID'] },
  ID: { name: 'Indonesia', cit: 22, capGains: 22, wht: { Royalty: 20, FTS: 20, Dividends: 20, Interest: 20, CapitalGains: 5 }, region: 'APAC' },
  MY: { name: 'Malaysia', cit: 24, capGains: 0, wht: { Royalty: 10, FTS: 10, Dividends: 0, Interest: 15, CapitalGains: 0 }, region: 'APAC' },
  TH: { name: 'Thailand', cit: 20, capGains: 20, wht: { Royalty: 15, FTS: 15, Dividends: 10, Interest: 15, CapitalGains: 15 }, region: 'APAC' },
  VN: { name: 'Vietnam', cit: 20, capGains: 20, wht: { Royalty: 10, FTS: 10, Dividends: 0, Interest: 5, CapitalGains: 0.1 }, region: 'APAC' },
  PH: { name: 'Philippines', cit: 25, capGains: 15, wht: { Royalty: 25, FTS: 25, Dividends: 25, Interest: 20, CapitalGains: 15 }, region: 'APAC' },
  NZ: { name: 'New Zealand', cit: 28, capGains: 0, wht: { Royalty: 15, FTS: 15, Dividends: 30, Interest: 15, CapitalGains: 0 }, region: 'APAC' },

  // North America & LATAM
  US: { name: 'United States', cit: 21, capGains: 21, wht: { Royalty: 30, FTS: 30, Dividends: 30, Interest: 30, CapitalGains: 0 }, region: 'NA', hub: true, treatyPartners: ['IN','GB','DE','NL','JP','FR','AU','CA','IE','CH','LU','CN','KR','IL','ES','IT','SE','NO','DK','FI','AT','BE','MX','ZA'] },
  CA: { name: 'Canada', cit: 26.5, capGains: 26.5, wht: { Royalty: 25, FTS: 25, Dividends: 25, Interest: 25, CapitalGains: 0 }, region: 'NA', treatyPartners: ['IN','US','GB','SG','AE','DE','NL','JP','FR','AU','IE','CH','LU','HK','CN','KR','MX','BR'] },
  MX: { name: 'Mexico', cit: 30, capGains: 25, wht: { Royalty: 25, FTS: 25, Dividends: 10, Interest: 35, CapitalGains: 25 }, region: 'LATAM' },
  BR: { name: 'Brazil', cit: 34, capGains: 15, wht: { Royalty: 15, FTS: 15, Dividends: 0, Interest: 15, CapitalGains: 15 }, region: 'LATAM' },
  AR: { name: 'Argentina', cit: 35, capGains: 15, wht: { Royalty: 31.5, FTS: 31.5, Dividends: 7, Interest: 35, CapitalGains: 15 }, region: 'LATAM' },
  CL: { name: 'Chile', cit: 27, capGains: 27, wht: { Royalty: 30, FTS: 35, Dividends: 35, Interest: 35, CapitalGains: 35 }, region: 'LATAM' },
  CO: { name: 'Colombia', cit: 35, capGains: 15, wht: { Royalty: 20, FTS: 20, Dividends: 20, Interest: 20, CapitalGains: 15 }, region: 'LATAM' },

  // Europe
  GB: { name: 'United Kingdom', cit: 25, capGains: 25, wht: { Royalty: 20, FTS: 0, Dividends: 0, Interest: 20, CapitalGains: 0 }, region: 'EU', hub: true, treatyPartners: ['IN','US','SG','AE','DE','NL','JP','FR','AU','CA','IE','MU','CH','LU','HK','CN','KR','SA','QA','ZA','IL','ES','IT','SE','NO','DK','FI','AT','BE'] },
  DE: { name: 'Germany', cit: 29.9, capGains: 1.5, wht: { Royalty: 15.825, FTS: 0, Dividends: 26.375, Interest: 0, CapitalGains: 0 }, region: 'EU', treatyPartners: ['IN','US','GB','SG','AE','NL','JP','FR','AU','CA','IE','CH','LU','CN','KR','ES','IT','SE','NO','DK','FI','AT','BE','ZA'] },
  NL: { name: 'Netherlands', cit: 25.8, capGains: 0, wht: { Royalty: 0, FTS: 0, Dividends: 15, Interest: 0, CapitalGains: 0 }, region: 'EU', hub: true, treatyPartners: ['IN','US','GB','SG','AE','DE','JP','FR','AU','CA','IE','CH','LU','HK','CN','KR','ES','IT','SE','NO','DK','FI','AT','BE','ZA'] },
  IE: { name: 'Ireland', cit: 12.5, capGains: 33, wht: { Royalty: 20, FTS: 0, Dividends: 25, Interest: 20, CapitalGains: 0 }, region: 'EU', hub: true, treatyPartners: ['IN','US','GB','SG','AE','DE','NL','JP','FR','AU','CA','CH','LU','HK','CN','KR','ES','IT','SE','NO','DK','FI','AT','BE','ZA'] },
  FR: { name: 'France', cit: 25, capGains: 25, wht: { Royalty: 25, FTS: 25, Dividends: 25, Interest: 0, CapitalGains: 0 }, region: 'EU', treatyPartners: ['IN','US','GB','SG','AE','DE','NL','JP','AU','CA','IE','CH','LU','HK','CN','KR','ES','IT','SE','NO','DK','FI','AT','BE'] },
  CH: { name: 'Switzerland', cit: 14.9, capGains: 0, wht: { Royalty: 0, FTS: 0, Dividends: 35, Interest: 0, CapitalGains: 0 }, region: 'EU', hub: true, treatyPartners: ['IN','US','GB','SG','AE','DE','NL','JP','FR','AU','CA','IE','LU','HK','CN','KR','ES','IT','SE','NO','DK','FI','AT','BE'] },
  LU: { name: 'Luxembourg', cit: 24.9, capGains: 0, wht: { Royalty: 0, FTS: 0, Dividends: 15, Interest: 0, CapitalGains: 0 }, region: 'EU', hub: true },
  ES: { name: 'Spain', cit: 25, capGains: 25, wht: { Royalty: 24, FTS: 24, Dividends: 19, Interest: 19, CapitalGains: 19 }, region: 'EU' },
  IT: { name: 'Italy', cit: 24, capGains: 26, wht: { Royalty: 30, FTS: 30, Dividends: 26, Interest: 26, CapitalGains: 26 }, region: 'EU' },
  SE: { name: 'Sweden', cit: 20.6, capGains: 0, wht: { Royalty: 0, FTS: 0, Dividends: 30, Interest: 0, CapitalGains: 0 }, region: 'EU' },
  NO: { name: 'Norway', cit: 22, capGains: 22, wht: { Royalty: 15, FTS: 0, Dividends: 25, Interest: 15, CapitalGains: 0 }, region: 'EU' },
  DK: { name: 'Denmark', cit: 22, capGains: 22, wht: { Royalty: 22, FTS: 0, Dividends: 27, Interest: 22, CapitalGains: 0 }, region: 'EU' },
  FI: { name: 'Finland', cit: 20, capGains: 20, wht: { Royalty: 20, FTS: 0, Dividends: 20, Interest: 0, CapitalGains: 0 }, region: 'EU' },
  PL: { name: 'Poland', cit: 19, capGains: 19, wht: { Royalty: 20, FTS: 20, Dividends: 19, Interest: 20, CapitalGains: 19 }, region: 'EU' },
  PT: { name: 'Portugal', cit: 21, capGains: 25, wht: { Royalty: 25, FTS: 25, Dividends: 25, Interest: 25, CapitalGains: 28 }, region: 'EU' },
  EE: { name: 'Estonia', cit: 20, capGains: 0, wht: { Royalty: 10, FTS: 0, Dividends: 0, Interest: 0, CapitalGains: 0 }, region: 'EU' },
  CY: { name: 'Cyprus', cit: 12.5, capGains: 0, wht: { Royalty: 10, FTS: 0, Dividends: 0, Interest: 0, CapitalGains: 0 }, region: 'EU' },
  MT: { name: 'Malta', cit: 35, capGains: 0, wht: { Royalty: 0, FTS: 0, Dividends: 0, Interest: 0, CapitalGains: 0 }, region: 'EU' },

  // Middle East & Africa
  AE: { name: 'United Arab Emirates', cit: 9, capGains: 0, wht: { Royalty: 0, FTS: 0, Dividends: 0, Interest: 0, CapitalGains: 0 }, region: 'MENA', hub: true, treatyPartners: ['IN','GB','SG','DE','NL','JP','FR','CA','IE','CH','LU','HK','CN','KR','SA','QA','EG','ZA','MA'] },
  SA: { name: 'Saudi Arabia', cit: 20, capGains: 20, wht: { Royalty: 15, FTS: 15, Dividends: 5, Interest: 5, CapitalGains: 20 }, region: 'MENA' },
  QA: { name: 'Qatar', cit: 10, capGains: 10, wht: { Royalty: 5, FTS: 5, Dividends: 0, Interest: 5, CapitalGains: 0 }, region: 'MENA' },
  BH: { name: 'Bahrain', cit: 0, capGains: 0, wht: { Royalty: 0, FTS: 0, Dividends: 0, Interest: 0, CapitalGains: 0 }, region: 'MENA' },
  IL: { name: 'Israel', cit: 23, capGains: 23, wht: { Royalty: 25, FTS: 25, Dividends: 25, Interest: 25, CapitalGains: 23 }, region: 'MENA' },
  TR: { name: 'Turkey', cit: 25, capGains: 25, wht: { Royalty: 20, FTS: 20, Dividends: 10, Interest: 10, CapitalGains: 0 }, region: 'MENA' },
  MU: { name: 'Mauritius', cit: 15, capGains: 0, wht: { Royalty: 15, FTS: 15, Dividends: 0, Interest: 15, CapitalGains: 0 }, region: 'AFRICA', hub: true, treatyPartners: ['IN','GB','SG','AE','DE','FR','CN','ZA','KE','NG','EG'] },
  ZA: { name: 'South Africa', cit: 27, capGains: 21.6, wht: { Royalty: 15, FTS: 0, Dividends: 20, Interest: 15, CapitalGains: 0 }, region: 'AFRICA' },
  NG: { name: 'Nigeria', cit: 30, capGains: 10, wht: { Royalty: 10, FTS: 10, Dividends: 10, Interest: 10, CapitalGains: 10 }, region: 'AFRICA' },
  KE: { name: 'Kenya', cit: 30, capGains: 15, wht: { Royalty: 20, FTS: 20, Dividends: 15, Interest: 15, CapitalGains: 15 }, region: 'AFRICA' },
  EG: { name: 'Egypt', cit: 22.5, capGains: 22.5, wht: { Royalty: 20, FTS: 20, Dividends: 10, Interest: 20, CapitalGains: 10 }, region: 'AFRICA' },
};

// Authentic real-world DTAA treaty entries (replaces old dummy placeholders)
const REAL_TREATIES = [
  // India <-> United States (IN-US DTAA 1990)
  { from_country: 'IN', to_country: 'US', income_type: 'Royalty',      article_no: 'Art. 12(2)', domestic_rate: 20, wht_rate: 15, source_reference: 'India-USA DTAA (15% general / 10% equipment)', status: 'Active' },
  { from_country: 'IN', to_country: 'US', income_type: 'FTS',          article_no: 'Art. 12(4)', domestic_rate: 20, wht_rate: 15, source_reference: 'India-USA DTAA (FIS - Make Available)', status: 'Active' },
  { from_country: 'IN', to_country: 'US', income_type: 'Dividends',    article_no: 'Art. 10(2)', domestic_rate: 20, wht_rate: 15, source_reference: 'India-USA DTAA (15% >=10% voting / 25% others)', status: 'Active' },
  { from_country: 'IN', to_country: 'US', income_type: 'Interest',     article_no: 'Art. 11(2)', domestic_rate: 20, wht_rate: 15, source_reference: 'India-USA DTAA (10% banks / 15% others)', status: 'Active' },
  { from_country: 'IN', to_country: 'US', income_type: 'CapitalGains', article_no: 'Art. 13',    domestic_rate: 20, wht_rate: 20, source_reference: 'India-USA DTAA (Domestic law taxation)', status: 'Active' },

  // United States -> India (US FDAP 30% statutory -> IN-US DTAA)
  { from_country: 'US', to_country: 'IN', income_type: 'Royalty',      article_no: 'Art. 12(2)', domestic_rate: 30, wht_rate: 15, source_reference: 'US-India DTAA (FDAP reduced from 30%)', status: 'Active' },
  { from_country: 'US', to_country: 'IN', income_type: 'Dividends',    article_no: 'Art. 10(2)', domestic_rate: 30, wht_rate: 15, source_reference: 'US-India DTAA (15% >=10% corporate)', status: 'Active' },
  { from_country: 'US', to_country: 'IN', income_type: 'Interest',     article_no: 'Art. 11(2)', domestic_rate: 30, wht_rate: 15, source_reference: 'US-India DTAA (10% banks / 15% standard)', status: 'Active' },

  // India -> Singapore (IN-SG DTAA & 2016 Protocol)
  { from_country: 'IN', to_country: 'SG', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Singapore DTAA', status: 'Active' },
  { from_country: 'IN', to_country: 'SG', income_type: 'FTS',          article_no: 'Art. 12(4)', domestic_rate: 20, wht_rate: 10, source_reference: 'India-Singapore DTAA (Make Available)', status: 'Active' },
  { from_country: 'IN', to_country: 'SG', income_type: 'Dividends',    article_no: 'Art. 10(2)', domestic_rate: 20, wht_rate: 10, source_reference: 'India-Singapore DTAA (10% >=25% / 15% others)', status: 'Active' },
  { from_country: 'IN', to_country: 'SG', income_type: 'Interest',     article_no: 'Art. 11(2)', domestic_rate: 20, wht_rate: 15, source_reference: 'India-Singapore DTAA (10% banks / 15% others)', status: 'Active' },
  { from_country: 'IN', to_country: 'SG', income_type: 'CapitalGains', article_no: 'Art. 13(4A)',domestic_rate: 20, wht_rate:  0, source_reference: 'India-Singapore DTAA (Non-share/pre-2017 assets; post-2017 shares taxed in source)', status: 'Active' },

  // India -> UAE (IN-UAE DTAA 1993 & 2007 Protocol)
  { from_country: 'IN', to_country: 'AE', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-UAE DTAA (10% WHT cap)', status: 'Active' },
  { from_country: 'IN', to_country: 'AE', income_type: 'FTS',          article_no: 'Art. 7 / 14',domestic_rate: 20, wht_rate:  0, source_reference: 'India-UAE DTAA (No FTS article -> 0% without PE)', status: 'Active' },
  { from_country: 'IN', to_country: 'AE', income_type: 'Dividends',    article_no: 'Art. 10',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-UAE DTAA (10% WHT cap)', status: 'Active' },
  { from_country: 'IN', to_country: 'AE', income_type: 'Interest',     article_no: 'Art. 11',    domestic_rate: 20, wht_rate: 12.5, source_reference: 'India-UAE DTAA (5% banks / 12.5% general)', status: 'Active' },
  { from_country: 'IN', to_country: 'AE', income_type: 'CapitalGains', article_no: 'Art. 13(5)', domestic_rate: 20, wht_rate: 20, source_reference: 'India-UAE DTAA (Indian shares taxable in India; funds/derivatives 0%)', status: 'Active' },

  // India -> United Kingdom (IN-UK DTAA & 2014 Protocol)
  { from_country: 'IN', to_country: 'GB', income_type: 'Royalty',      article_no: 'Art. 13(2)', domestic_rate: 20, wht_rate: 15, source_reference: 'India-UK DTAA (15% general / 10% equipment)', status: 'Active' },
  { from_country: 'IN', to_country: 'GB', income_type: 'FTS',          article_no: 'Art. 13(4)', domestic_rate: 20, wht_rate: 15, source_reference: 'India-UK DTAA (15% FTS cap)', status: 'Active' },
  { from_country: 'IN', to_country: 'GB', income_type: 'Dividends',    article_no: 'Art. 11',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-UK DTAA (10% standard / 15% REIT)', status: 'Active' },
  { from_country: 'IN', to_country: 'GB', income_type: 'Interest',     article_no: 'Art. 12',    domestic_rate: 20, wht_rate: 15, source_reference: 'India-UK DTAA (10% banks / 15% general)', status: 'Active' },

  // India -> Germany (IN-DE DTAA)
  { from_country: 'IN', to_country: 'DE', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Germany DTAA', status: 'Active' },
  { from_country: 'IN', to_country: 'DE', income_type: 'FTS',          article_no: 'Art. 12',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Germany DTAA', status: 'Active' },
  { from_country: 'IN', to_country: 'DE', income_type: 'Dividends',    article_no: 'Art. 10',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Germany DTAA', status: 'Active' },
  { from_country: 'IN', to_country: 'DE', income_type: 'Interest',     article_no: 'Art. 11',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Germany DTAA', status: 'Active' },

  // India -> Netherlands (IN-NL DTAA)
  { from_country: 'IN', to_country: 'NL', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Netherlands DTAA', status: 'Active' },
  { from_country: 'IN', to_country: 'NL', income_type: 'FTS',          article_no: 'Art. 12',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Netherlands DTAA (Make Available)', status: 'Active' },
  { from_country: 'IN', to_country: 'NL', income_type: 'Dividends',    article_no: 'Art. 10',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Netherlands DTAA', status: 'Active' },
  { from_country: 'IN', to_country: 'NL', income_type: 'Interest',     article_no: 'Art. 11',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Netherlands DTAA', status: 'Active' },

  // India -> Japan (IN-JP DTAA)
  { from_country: 'IN', to_country: 'JP', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Japan DTAA (2006 Protocol)', status: 'Active' },
  { from_country: 'IN', to_country: 'JP', income_type: 'FTS',          article_no: 'Art. 12',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Japan DTAA', status: 'Active' },
  { from_country: 'IN', to_country: 'JP', income_type: 'Dividends',    article_no: 'Art. 10',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Japan DTAA', status: 'Active' },
  { from_country: 'IN', to_country: 'JP', income_type: 'Interest',     article_no: 'Art. 11',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Japan DTAA', status: 'Active' },

  // India -> France (IN-FR DTAA)
  { from_country: 'IN', to_country: 'FR', income_type: 'Royalty',      article_no: 'Art. 13',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-France DTAA', status: 'Active' },
  { from_country: 'IN', to_country: 'FR', income_type: 'FTS',          article_no: 'Art. 13',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-France DTAA', status: 'Active' },
  { from_country: 'IN', to_country: 'FR', income_type: 'Dividends',    article_no: 'Art. 11',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-France DTAA', status: 'Active' },

  // India -> Australia (IN-AU DTAA)
  { from_country: 'IN', to_country: 'AU', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 20, wht_rate: 15, source_reference: 'India-Australia DTAA (15% general / 10% equipment)', status: 'Active' },
  { from_country: 'IN', to_country: 'AU', income_type: 'Dividends',    article_no: 'Art. 10',    domestic_rate: 20, wht_rate: 15, source_reference: 'India-Australia DTAA', status: 'Active' },
  { from_country: 'IN', to_country: 'AU', income_type: 'Interest',     article_no: 'Art. 11',    domestic_rate: 20, wht_rate: 15, source_reference: 'India-Australia DTAA', status: 'Active' },

  // India -> Canada (IN-CA DTAA)
  { from_country: 'IN', to_country: 'CA', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 20, wht_rate: 15, source_reference: 'India-Canada DTAA (15% FIS / 10% equip)', status: 'Active' },
  { from_country: 'IN', to_country: 'CA', income_type: 'Dividends',    article_no: 'Art. 10',    domestic_rate: 20, wht_rate: 15, source_reference: 'India-Canada DTAA (15% >=10% voting)', status: 'Active' },

  // India -> Ireland (IN-IE DTAA)
  { from_country: 'IN', to_country: 'IE', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Ireland DTAA', status: 'Active' },
  { from_country: 'IN', to_country: 'IE', income_type: 'FTS',          article_no: 'Art. 12',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Ireland DTAA', status: 'Active' },
  { from_country: 'IN', to_country: 'IE', income_type: 'Dividends',    article_no: 'Art. 10',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Ireland DTAA', status: 'Active' },

  // India -> Mauritius (IN-MU DTAA)
  { from_country: 'IN', to_country: 'MU', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 20, wht_rate: 15, source_reference: 'India-Mauritius DTAA', status: 'Active' },
  { from_country: 'IN', to_country: 'MU', income_type: 'Dividends',    article_no: 'Art. 10',    domestic_rate: 20, wht_rate:  5, source_reference: 'India-Mauritius DTAA (5% >=10% / 15% others)', status: 'Active' },
  { from_country: 'IN', to_country: 'MU', income_type: 'Interest',     article_no: 'Art. 11',    domestic_rate: 20, wht_rate: 7.5, source_reference: 'India-Mauritius DTAA (2016 Protocol)', status: 'Active' },

  // India -> Switzerland (IN-CH DTAA)
  { from_country: 'IN', to_country: 'CH', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Switzerland DTAA', status: 'Active' },
  { from_country: 'IN', to_country: 'CH', income_type: 'Dividends',    article_no: 'Art. 10',    domestic_rate: 20, wht_rate: 10, source_reference: 'India-Switzerland DTAA', status: 'Active' },

  // Global Corridors (US, UK, EU, APAC, Middle East)
  { from_country: 'US', to_country: 'GB', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 30, wht_rate:  0, source_reference: 'US-UK Income Tax Treaty (0% Royalty)', status: 'Active' },
  { from_country: 'US', to_country: 'GB', income_type: 'Dividends',    article_no: 'Art. 10',    domestic_rate: 30, wht_rate: 15, source_reference: 'US-UK Tax Treaty (0% >=80% / 5% >=10% / 15%)', status: 'Active' },
  { from_country: 'US', to_country: 'IE', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 30, wht_rate:  0, source_reference: 'US-Ireland Tax Treaty (0% Royalty)', status: 'Active' },
  { from_country: 'US', to_country: 'IE', income_type: 'Dividends',    article_no: 'Art. 10',    domestic_rate: 30, wht_rate:  5, source_reference: 'US-Ireland Tax Treaty (5% >=10% / 15% others)', status: 'Active' },
  { from_country: 'US', to_country: 'NL', income_type: 'Royalty',      article_no: 'Art. 13',    domestic_rate: 30, wht_rate:  0, source_reference: 'US-Netherlands Tax Treaty (0% Royalty)', status: 'Active' },
  { from_country: 'US', to_country: 'DE', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 30, wht_rate:  0, source_reference: 'US-Germany Tax Treaty (0% Royalty)', status: 'Active' },
  { from_country: 'US', to_country: 'CA', income_type: 'Royalty',      article_no: 'Art. XII',   domestic_rate: 30, wht_rate:  0, source_reference: 'US-Canada Tax Treaty (0% software/copyright)', status: 'Active' },
  { from_country: 'US', to_country: 'JP', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 30, wht_rate:  0, source_reference: 'US-Japan Tax Treaty (0% Royalty)', status: 'Active' },
  { from_country: 'GB', to_country: 'SG', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 20, wht_rate:  8, source_reference: 'UK-Singapore DTAA (8% Royalty)', status: 'Active' },
  { from_country: 'GB', to_country: 'AE', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 20, wht_rate:  0, source_reference: 'UK-UAE DTAA (0% Royalty & Interest)', status: 'Active' },
  { from_country: 'SG', to_country: 'AE', income_type: 'Royalty',      article_no: 'Art. 12',    domestic_rate: 10, wht_rate:  5, source_reference: 'Singapore-UAE DTAA (5% Royalty)', status: 'Active' },
  { from_country: 'DE', to_country: 'CH', income_type: 'Dividends',    article_no: 'Art. 10',    domestic_rate: 26.375, wht_rate: 15, source_reference: 'Germany-Switzerland DTAA (0% >=10% parent)', status: 'Active' },
];

const REAL_CORRIDORS = [
  {
    fromCountry: 'India', toCountry: 'United States',
    fromCode: 'IN', toCode: 'US',
    whtRate: '20%', dtaaRate: '15%',
    highlight: 'Art. 12 FIS & Royalty at 15% (10% equipment); US FDAP reduced 30% → 15%',
    notes: 'Requires valid TRC, Form 10F, and Form W-8BEN-E for US payers.',
    tags: ['Royalty', 'FIS / FTS', 'Dividends', 'Interest', 'Capital Gains'],
    treaties: 8, avgSavings: '5–15%', status: 'Active'
  },
  {
    fromCountry: 'India', toCountry: 'Singapore',
    fromCode: 'IN', toCode: 'SG',
    whtRate: '20%', dtaaRate: '10%',
    highlight: '10% Royalty & FTS; 0% Singapore Dividend WHT & Capital Gains hub',
    notes: 'LOB clause requires genuine commercial substance in Singapore.',
    tags: ['Royalty', 'FTS', 'Dividends', 'Interest', 'Capital Gains'],
    treaties: 5, avgSavings: '10%', status: 'Active'
  },
  {
    fromCountry: 'India', toCountry: 'United Arab Emirates',
    fromCode: 'IN', toCode: 'AE',
    whtRate: '20%', dtaaRate: '10%',
    highlight: '10% Royalty/Dividends; 0% FTS without PE (Art. 7) & 0% UAE local WHT',
    notes: 'Requires UAE Tax Residency Certificate (FTA) for treaty relief.',
    tags: ['Royalty', 'FTS (0%)', 'Dividends', 'Interest', 'Advisory'],
    treaties: 5, avgSavings: '10–20%', status: 'Active'
  },
  {
    fromCountry: 'India', toCountry: 'United Kingdom',
    fromCode: 'IN', toCode: 'GB',
    whtRate: '20%', dtaaRate: '10–15%',
    highlight: '10% Dividends (Art. 11) & 15% Royalty/FTS (Art. 13); 0% UK Dividend WHT',
    notes: 'Make-available test applies on technical & consulting services.',
    tags: ['Royalty', 'FTS', 'Dividends', 'Interest'],
    treaties: 4, avgSavings: '5–10%', status: 'Active'
  },
  {
    fromCountry: 'India', toCountry: 'Netherlands',
    fromCode: 'IN', toCode: 'NL',
    whtRate: '20%', dtaaRate: '10%',
    highlight: 'Uniform 10% cap across Royalty, FTS, Dividends & Interest; 0% NL Royalty WHT',
    notes: 'Popular EU holding & IP licensing corridor.',
    tags: ['Royalty', 'FTS', 'Dividends', 'Interest'],
    treaties: 4, avgSavings: '10%', status: 'Active'
  },
  {
    fromCountry: 'India', toCountry: 'Germany',
    fromCode: 'IN', toCode: 'DE',
    whtRate: '20%', dtaaRate: '10%',
    highlight: '10% WHT on Royalty, FTS, Dividends & Interest; 0% German WHT on pure B2B services',
    notes: 'Eliminates Germany 26.375% dividend & 15.825% royalty WHT.',
    tags: ['Royalty', 'FTS', 'Dividends', 'Interest'],
    treaties: 4, avgSavings: '10%', status: 'Active'
  },
  {
    fromCountry: 'United States', toCountry: 'United Kingdom',
    fromCode: 'US', toCode: 'GB',
    whtRate: '30%', dtaaRate: '0%',
    highlight: '0% WHT on Royalties & Interest; 0–15% on Dividends under US-UK Treaty',
    notes: 'Subject to Limitation on Benefits (LOB) Art. 23 qualification.',
    tags: ['Royalty (0%)', 'Dividends', 'Interest (0%)', 'SaaS'],
    treaties: 2, avgSavings: '15–30%', status: 'Active'
  },
  {
    fromCountry: 'United States', toCountry: 'Ireland',
    fromCode: 'US', toCode: 'IE',
    whtRate: '30%', dtaaRate: '0%',
    highlight: '0% WHT on IP/SaaS Royalties & 5% Dividends (12.5% Irish CIT)',
    notes: 'Primary transatlantic SaaS & IP headquarters corridor.',
    tags: ['Royalty (0%)', 'Dividends (5%)', 'Interest (0%)', 'IP Licensing'],
    treaties: 2, avgSavings: '25–30%', status: 'Active'
  },
];

function normalizeCode(code) {
  if (!code) return 'IN';
  const up = String(code).trim().toUpperCase();
  if (up === 'UAE') return 'AE';
  if (up === 'UK') return 'GB';
  return up;
}

function getCountryProfile(code) {
  const norm = normalizeCode(code);
  if (COUNTRY_PROFILES[norm]) return { code: norm, ...COUNTRY_PROFILES[norm] };
  // Reasonable global statutory baseline for any country outside the core 40 table
  return {
    code: norm,
    name: norm,
    cit: 25,
    capGains: 20,
    wht: { Royalty: 20, FTS: 20, Dividends: 20, Interest: 15, CapitalGains: 20 },
    region: 'GLOBAL',
    treatyPartners: [],
  };
}

// Maps arbitrary free-text income types entered by user into standard DTAA treaty categories
function classifyIncomeType(rawText) {
  const txt = String(rawText || 'Royalty').toLowerCase().trim();
  if (/divid|profit\s*dist|payout/.test(txt)) return 'Dividends';
  if (/interest|loan|debt|bond|coupon/.test(txt)) return 'Interest';
  if (/capital|gain|share|equity|exit|stock|esop|sale\s*of\s*asset/.test(txt)) return 'CapitalGains';
  if (/fts|technical|consult|freelanc|advis|agency|develop|service|design|audit|legal|manage/.test(txt)) return 'FTS';
  if (/royalt|saas|software|licen|ip|patent|copyright|trademark|franchise/.test(txt)) return 'Royalty';
  return 'FTS';
}

function lookupGlobalTreatyRate(fromCode, toCode, rawIncomeType, fallbackRules) {
  const from = normalizeCode(fromCode);
  const to = normalizeCode(toCode);
  const category = classifyIncomeType(rawIncomeType);

  // 1. Direct match in REAL_TREATIES
  let found = REAL_TREATIES.find(
    t => normalizeCode(t.from_country) === from && normalizeCode(t.to_country) === to && t.income_type === category
  );
  if (found) {
    return {
      domestic_rate: found.domestic_rate,
      wht_rate: found.wht_rate,
      treaty_article: found.article_no,
      source_reference: found.source_reference,
      category,
      isFallback: false,
    };
  }

  // 2. Reverse symmetric treaty lookup if bilateral DTAA exists (uses source country domestic rate + reciprocal treaty rate)
  const reverse = REAL_TREATIES.find(
    t => normalizeCode(t.from_country) === to && normalizeCode(t.to_country) === from && t.income_type === category
  );
  const sourceProf = getCountryProfile(from);
  const targetProf = getCountryProfile(to);
  const domesticRate = sourceProf.wht[category] ?? fallbackRules?.defaultWhtRate ?? 20;

  if (reverse) {
    const cappedRate = Math.min(domesticRate, reverse.wht_rate);
    return {
      domestic_rate: domesticRate,
      wht_rate: cappedRate,
      treaty_article: reverse.article_no,
      source_reference: `${sourceProf.name}-${targetProf.name} DTAA (reciprocal treaty cap)`,
      category,
      isFallback: false,
    };
  }

  // 3. Check if the two countries share a known bilateral treaty network -> OECD/UN standard DTAA rate
  const hasTreaty =
    (sourceProf.treatyPartners && sourceProf.treatyPartners.includes(to)) ||
    (targetProf.treatyPartners && targetProf.treatyPartners.includes(from));

  if (hasTreaty) {
    const oecdTreatyCap = category === 'CapitalGains' ? 0 : category === 'Dividends' ? 15 : 10;
    const effectiveTreaty = Math.min(domesticRate, oecdTreatyCap);
    return {
      domestic_rate: domesticRate,
      wht_rate: effectiveTreaty,
      treaty_article: category === 'Dividends' ? 'Art. 10' : category === 'Interest' ? 'Art. 11' : category === 'CapitalGains' ? 'Art. 13' : 'Art. 12',
      source_reference: `${sourceProf.name}-${targetProf.name} DTAA (Standard bilateral relief)`,
      category,
      isFallback: false,
    };
  }

  // 4. Same-country transaction -> 0 cross-border WHT
  if (from === to) {
    return {
      domestic_rate: domesticRate,
      wht_rate: 0,
      treaty_article: 'Domestic',
      source_reference: `Same-jurisdiction transaction (${sourceProf.name}): no cross-border treaty WHT`,
      category,
      isFallback: false,
    };
  }

  // 5. Fallback: Statutory domestic rate vs Admin Calculator Rules / unilateral credit
  const fallbackDtaa = fallbackRules?.dtaaRate ?? 10;
  const effectiveWht = domesticRate === 0 ? 0 : Math.min(domesticRate, Math.max(domesticRate - 5, fallbackDtaa));
  return {
    domestic_rate: domesticRate,
    wht_rate: effectiveWht,
    treaty_article: 'Statutory / FTC Relief',
    source_reference: `Estimated statutory ${sourceProf.name} WHT (${domesticRate}%) with unilateral/credit relief (${from} → ${to})`,
    category,
    isFallback: true,
  };
}

// Dynamic HoldCo Structure Simulation tailored to ANY selected Founder, Customer, Investor & Business Type
function buildDynamicHoldCoSimulation({ customer_location, investor_location, founder_location, business_type }) {
  const fCode = normalizeCode(founder_location);
  const cCode = normalizeCode(customer_location);
  const iCode = normalizeCode(investor_location);

  const founder = getCountryProfile(fCode);
  const customer = getCountryProfile(cCode);
  const investor = getCountryProfile(iCode);

  const benchmarkRevenue = 10000000; // ₹1 Cr base revenue model for annual savings calculation
  const isIPHeavy = business_type === 'SaaS' || business_type === 'FinTech' || business_type === 'E-commerce';
  const incomeCat = isIPHeavy ? 'Royalty' : 'FTS';

  // Option 1: Direct Home Structure (Founder Country -> Customer Country)
  const directTreaty = lookupGlobalTreatyRate(cCode, fCode, incomeCat);
  const directEffectiveTax = Number(Math.min(45, Math.max(founder.cit * 0.85, directTreaty.wht_rate + founder.cit * 0.45)).toFixed(1));
  const structures = [];

  structures.push({
    name: `Direct ${founder.name} Structure`,
    path: `${founder.name} -> ${customer.name}`,
    effective_tax_rate: directEffectiveTax,
    annual_savings: 0,
    setup_cost: 0,
    pros: [
      'Single entity & simplest compliance',
      'Zero offshore incorporation cost',
    ],
    cons: [
      `Customer outbound WHT (~${directTreaty.wht_rate}%) + ${founder.cit}% CIT`,
      iCode !== fCode ? `Friction for ${investor.name} institutional investors` : 'Limited global IP tax optimization',
    ],
  });

  // Candidate intermediate hubs tailored to Founder / Customer / Investor
  const candidates = [];

  // Hub A: Singapore (best for APAC/India/SaaS & APAC/US investors)
  if (fCode !== 'SG') {
    const sgTreaty = lookupGlobalTreatyRate(cCode, 'SG', incomeCat);
    const sgEffective = Number(Math.min(directEffectiveTax - 3, Math.max(8.5, 8.5 + sgTreaty.wht_rate * 0.45)).toFixed(1));
    candidates.push({
      name: 'Singapore HoldCo / IP Hub',
      path: `${founder.name} -> Singapore -> ${customer.name}`,
      effective_tax_rate: sgEffective,
      annual_savings: Math.max(50000, Math.round((benchmarkRevenue * (directEffectiveTax - sgEffective)) / 100)),
      setup_cost: 210000,
      pros: [
        `0% Capital Gains & 8.5–17% Corporate Tax`,
        `Treaty WHT (${sgTreaty.wht_rate}%) with ${customer.name}`,
        iCode === 'SG' || investor.region === 'APAC' || iCode === 'US' ? `Preferred by ${investor.name} VCs` : 'Strong APAC DTAA network',
      ],
      cons: [
        'Requires local director & annual ACRA/IRAS filings',
        'Substance/LOB checks for treaty relief',
      ],
      score: (investor.region === 'APAC' || customer.region === 'APAC' || fCode === 'IN' ? 10 : 6) + (directEffectiveTax - sgEffective),
    });
  }

  // Hub B: US Delaware C-Corp (best when Customer or Investor is North America / US)
  if (fCode !== 'US' && (iCode === 'US' || iCode === 'CA' || cCode === 'US' || cCode === 'CA')) {
    const usCustomerWht = cCode === 'US' ? 0 : lookupGlobalTreatyRate(cCode, 'US', incomeCat).wht_rate;
    const usEffective = Number(Math.max(15, Math.min(24, 21 * 0.75 + usCustomerWht * 0.3)).toFixed(1));
    candidates.push({
      name: 'US Delaware C-Corp Parent',
      path: `${founder.name} -> United States (DE) -> ${customer.name}`,
      effective_tax_rate: usEffective,
      annual_savings: Math.max(40000, Math.round((benchmarkRevenue * Math.max(2, directEffectiveTax - usEffective)) / 100)),
      setup_cost: 125000,
      pros: [
        cCode === 'US' ? '0% US domestic WHT on customer SaaS billing' : `${usCustomerWht}% WHT via US treaty network`,
        'Gold standard for US/Global VC fundraising & Stripe Atlas',
      ],
      cons: [
        '21% US Federal CIT + Delaware franchise tax',
        'Transfer pricing documentation required for foreign OpCo',
      ],
      score: (iCode === 'US' ? 18 : 11) + (cCode === 'US' ? 6 : 0),
    });
  }

  // Hub C: UAE DIFC / ADGM HoldCo (0% - 9% Corporate Tax, 0% Dividend/Cap Gains, strong for MENA/India/UK)
  if (fCode !== 'AE') {
    const uaeTreaty = lookupGlobalTreatyRate(cCode, 'AE', incomeCat);
    const uaeEffective = Number(Math.min(directEffectiveTax - 4, Math.max(4.5, 4.5 + uaeTreaty.wht_rate * 0.5)).toFixed(1));
    candidates.push({
      name: 'UAE (DIFC / Free Zone) HoldCo',
      path: `${founder.name} -> UAE -> ${customer.name}`,
      effective_tax_rate: uaeEffective,
      annual_savings: Math.max(60000, Math.round((benchmarkRevenue * (directEffectiveTax - uaeEffective)) / 100)),
      setup_cost: 295000,
      pros: [
        '0% Qualifying Free Zone CIT & 0% WHT in UAE',
        `Favorable ${uaeTreaty.wht_rate}% WHT profile with ${customer.name}`,
        investor.region === 'MENA' ? `Tailored for ${investor.name} / Gulf LPs` : 'Zero personal income/dividend tax',
      ],
      cons: [
        'Weaker treaty access with US/North America',
        'Requires Economic Substance (ESR) & FTA TRC',
      ],
      score: (investor.region === 'MENA' || customer.region === 'MENA' ? 18 : 7) + (cCode === 'US' ? -4 : 3),
    });
  }

  // Hub D: Netherlands / Ireland EU HoldCo (when Customer or Investor is in Europe / UK)
  if ((investor.region === 'EU' || customer.region === 'EU') && fCode !== 'NL' && fCode !== 'IE') {
    const useIE = isIPHeavy || iCode === 'GB' || iCode === 'US';
    const euCode = useIE ? 'IE' : 'NL';
    const euName = useIE ? 'Ireland' : 'Netherlands';
    const euTreaty = lookupGlobalTreatyRate(cCode, euCode, incomeCat);
    const euCit = useIE ? 12.5 : 19;
    const euEffective = Number(Math.min(directEffectiveTax - 2, Math.max(11, euCit * 0.75 + euTreaty.wht_rate * 0.4)).toFixed(1));
    candidates.push({
      name: `${euName} EU Holding Structure`,
      path: `${founder.name} -> ${euName} -> ${customer.name}`,
      effective_tax_rate: euEffective,
      annual_savings: Math.max(50000, Math.round((benchmarkRevenue * Math.max(3, directEffectiveTax - euEffective)) / 100)),
      setup_cost: 350000,
      pros: [
        `EU Parent-Subsidiary & Interest-Royalty Directive (0% intra-EU WHT)`,
        `${useIE ? '12.5% Irish trading CIT' : 'Participation exemption on dividends/capital gains'}`,
        `Preferred by ${customer.name} / European enterprise buyers`,
      ],
      cons: [
        'Higher European accounting & audit overhead',
        'EU ATAD anti-hybrid & substance compliance',
      ],
      score: (investor.region === 'EU' && customer.region === 'EU' ? 19 : 12),
    });
  }

  // Pick top 2 intermediate hubs & mark the highest-scoring one as recommended
  candidates.sort((a, b) => b.score - a.score);
  const topCandidates = candidates.slice(0, 2).map((c, idx) => {
    const { score, ...rest } = c;
    return { ...rest, recommended: idx === 0 };
  });

  return [...structures, ...topCandidates];
}

module.exports = {
  COUNTRY_PROFILES,
  REAL_TREATIES,
  REAL_CORRIDORS,
  normalizeCode,
  getCountryProfile,
  classifyIncomeType,
  lookupGlobalTreatyRate,
  buildDynamicHoldCoSimulation,
};
