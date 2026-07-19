// ISO 3166-1 alpha-2 country codes. Curated for common international
// destinations; extend as the business expands.
export interface Country {
  iso2: string;
  name: string;
  dial: string;
}

export const COUNTRIES: Country[] = [
  { iso2: 'AE', name: 'United Arab Emirates', dial: '+971' },
  { iso2: 'AU', name: 'Australia',           dial: '+61'  },
  { iso2: 'BD', name: 'Bangladesh',          dial: '+880' },
  { iso2: 'BE', name: 'Belgium',             dial: '+32'  },
  { iso2: 'BR', name: 'Brazil',              dial: '+55'  },
  { iso2: 'CA', name: 'Canada',              dial: '+1'   },
  { iso2: 'CH', name: 'Switzerland',         dial: '+41'  },
  { iso2: 'CN', name: 'China',               dial: '+86'  },
  { iso2: 'DE', name: 'Germany',             dial: '+49'  },
  { iso2: 'DK', name: 'Denmark',             dial: '+45'  },
  { iso2: 'ES', name: 'Spain',               dial: '+34'  },
  { iso2: 'FR', name: 'France',              dial: '+33'  },
  { iso2: 'GB', name: 'United Kingdom',      dial: '+44'  },
  { iso2: 'HK', name: 'Hong Kong',           dial: '+852' },
  { iso2: 'ID', name: 'Indonesia',           dial: '+62'  },
  { iso2: 'IE', name: 'Ireland',             dial: '+353' },
  { iso2: 'IT', name: 'Italy',               dial: '+39'  },
  { iso2: 'JP', name: 'Japan',               dial: '+81'  },
  { iso2: 'KR', name: 'South Korea',         dial: '+82'  },
  { iso2: 'KW', name: 'Kuwait',              dial: '+965' },
  { iso2: 'LK', name: 'Sri Lanka',           dial: '+94'  },
  { iso2: 'MX', name: 'Mexico',              dial: '+52'  },
  { iso2: 'MY', name: 'Malaysia',            dial: '+60'  },
  { iso2: 'NL', name: 'Netherlands',         dial: '+31'  },
  { iso2: 'NO', name: 'Norway',              dial: '+47'  },
  { iso2: 'NP', name: 'Nepal',               dial: '+977' },
  { iso2: 'NZ', name: 'New Zealand',         dial: '+64'  },
  { iso2: 'PH', name: 'Philippines',         dial: '+63'  },
  { iso2: 'QA', name: 'Qatar',               dial: '+974' },
  { iso2: 'SA', name: 'Saudi Arabia',        dial: '+966' },
  { iso2: 'SE', name: 'Sweden',              dial: '+46'  },
  { iso2: 'SG', name: 'Singapore',           dial: '+65'  },
  { iso2: 'TH', name: 'Thailand',            dial: '+66'  },
  { iso2: 'TR', name: 'Turkey',              dial: '+90'  },
  { iso2: 'US', name: 'United States',       dial: '+1'   },
  { iso2: 'VN', name: 'Vietnam',             dial: '+84'  },
  { iso2: 'ZA', name: 'South Africa',        dial: '+27'  },
];

export const COUNTRY_BY_ISO = Object.fromEntries(
  COUNTRIES.map(c => [c.iso2, c]),
) as Record<string, Country>;
