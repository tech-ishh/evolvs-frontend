/**
 * EVOLV Onboarding — data model, taxonomies, validation.
 *
 * Four steps: 01 IDENTITY · 02 CURIOSITY · 03 SKILLS · 04 FOCUS.
 * The draft matches the backend payload contract 1:1 so the API call is a
 * matter of swapping `saveDraft` for a POST at integration time.
 */

export const MIN_CURIOSITIES = 3;
export const MAX_CURIOSITIES = 10;
export const FOCUS_DOMAIN_MAX = 3;
export const GOAL_MAX = 160;

export const ROLE_OTHER = 'Other';

export const initialProfile = {
  name: '',
  username: '',
  profilePhoto: null,     // data URL string — used for local preview and persisted to localStorage
  profilePhotoFile: null, // actual File object — used for upload; NOT persisted (File cannot be serialised)
  role: '',
  customRole: '',
  country: '',
  ageRange: '',
  identityCategories: [], // Level 2 picks, e.g. ['Colleges', 'Internships']
  identityDetails: {},    // Level 3 picks, e.g. { Internships: ['Internshala'] }
  college: null,
  school: null,
  curiosities: [], // 3–10
  customCuriosity: '',
  skills: {
    canDo: [],
    learning: [],
    wantToImprove: [],
  },
  focusDomains: [], // 1–3 domain names the user is prioritising right now
  focusSkills: [], // optional skills inside those domains (subset)
  focusGoal: '',
  bio: '',
};

/** WHAT DESCRIBES YOU RIGHT NOW? — single select. */
export const ROLES = [
  'Student',
  'Builder',
  'Creator',
  'Developer',
  'Designer',
  'Entrepreneur',
  'Researcher',
  'Professional',
  'Freelancer',
  'Educator',
  'Artist',
  'Explorer',
  'Other',
];

/**
 * WHAT ARE YOU CURIOUS ABOUT? — a DOMAIN → SKILLS hierarchy.
 *
 * A domain is a broad area; the chips under it are the specific skills that
 * belong to that area. Selections are stored by skill name, so a skill listed
 * in two domains (e.g. Storytelling, Debate, Leadership) reads as selected in
 * both — one skill, one selection.
 */
export const CURIOSITY_DOMAINS = [
  {
    id: 'technology',
    label: 'TECHNOLOGY',
    skills: [
      'Python',
      'JavaScript',
      'AI/ML',
      'Cybersecurity',
      'Cloud',
      'DevOps',
      'Web Development',
    ],
  },
  {
    id: 'design',
    label: 'DESIGN & CREATIVE',
    skills: [
      'UI/UX',
      'Graphic Design',
      'Illustration',
      '3D',
      'Animation',
      'Architecture',
    ],
  },
  {
    id: 'media',
    label: 'MEDIA & CONTENT',
    skills: [
      'Photography',
      'Videography',
      'Filmmaking',
      'Editing',
      'Storytelling',
      'Copywriting',
    ],
  },
  {
    id: 'business',
    label: 'BUSINESS & ENTREPRENEURSHIP',
    skills: [
      'Entrepreneurship',
      'Product Management',
      'Sales',
      'Marketing',
      'Negotiation',
    ],
  },
  {
    id: 'finance',
    label: 'FINANCE & ECONOMICS',
    skills: [
      'Investing',
      'Financial Analysis',
      'Economics',
      'Accounting',
      'Personal Finance',
    ],
  },
  {
    id: 'science',
    label: 'SCIENCE & RESEARCH',
    skills: [
      'Physics',
      'Biology',
      'Chemistry',
      'Mathematics',
      'Research Methodology',
    ],
  },
  {
    id: 'thinking',
    label: 'THINKING & INTELLECTUAL',
    skills: [
      'Critical Thinking',
      'Problem Solving',
      'Logic',
      'Philosophy',
      'Decision Making',
    ],
  },
  {
    id: 'communication',
    label: 'COMMUNICATION',
    skills: [
      'Public Speaking',
      'Debate',
      'Writing',
      'Presentation',
      'Communication',
    ],
  },
  {
    id: 'languages',
    label: 'LANGUAGES & CULTURE',
    skills: [
      'English',
      'Hindi',
      'Gujarati',
      'Spanish',
      'Japanese',
      'Translation',
    ],
  },
  {
    id: 'arts',
    label: 'ARTS & PERFORMANCE',
    skills: [
      'Music',
      'Singing',
      'Guitar',
      'Piano',
      'Dance',
      'Acting',
      'Theatre',
    ],
  },
  {
    id: 'practical',
    label: 'PRACTICAL & CRAFT',
    skills: [
      'Woodworking',
      'Electronics',
      'Welding',
      'Cooking',
      'Gardening',
      'DIY',
    ],
  },
  {
    id: 'physical',
    label: 'PHYSICAL & OUTDOOR',
    skills: [
      'Running',
      'Cycling',
      'Trekking',
      'Swimming',
      'Yoga',
      'Martial Arts',
    ],
  },
  {
    id: 'leadership',
    label: 'LEADERSHIP & SOCIAL',
    skills: [
      'Leadership',
      'Teamwork',
      'Mentoring',
      'Community Building',
    ],
  },
  {
    id: 'education',
    label: 'EDUCATION & TEACHING',
    skills: [
      'Teaching',
      'Tutoring',
      'Curriculum Design',
      'Knowledge Sharing',
    ],
  },
  {
    id: 'life',
    label: 'LIFE & PERSONAL DEVELOPMENT',
    skills: [
      'Time Management',
      'Productivity',
      'Habit Building',
      'Goal Setting',
    ],
  },
];

/** Every selectable preset skill, in authoring order. */
export const ALL_CURIOSITY_SKILLS = CURIOSITY_DOMAINS.flatMap((d) => d.skills);

/** Expanded on first load — the rest start collapsed to keep the step scannable. */
export const DEFAULT_EXPANDED_DOMAINS = ['technology', 'design', 'media', 'business'];

/**
 * WHAT ARE YOU FOCUSING ON? — 1–3 domains from the same taxonomy used in
 * step 02. Focus reuses the DOMAIN → SKILLS relationship: pick an area, then
 * optionally narrow down which skills inside it you're working on.
 * `name` (title case) is what gets stored and displayed.
 */
export const FOCUS_DOMAINS = CURIOSITY_DOMAINS.map((domain) => ({
  ...domain,
  name: domain.label
    .split(' ')
    .map((word) => (word === '&' ? word : word.charAt(0) + word.slice(1).toLowerCase()))
    .join(' '),
}));

export const SKILL_SECTIONS = [
  {
    id: 'canDo',
    title: 'I CAN DO',
    sub: "Things you're already comfortable doing.",
    placeholder: 'e.g. Python',
    hints: [
      'Python',
      'Photography',
      'Writing',
      'Editing',
      'Public Speaking',
      'JavaScript',
      'Graphic Design',
    ],
  },
  {
    id: 'learning',
    title: "I'M LEARNING",
    sub: "Things you're currently learning or practicing.",
    placeholder: 'e.g. UI/UX',
    hints: ['AI/ML', 'Economics', 'UI/UX', 'Web Development', 'Mathematics', 'Communication'],
  },
  {
    id: 'wantToImprove',
    title: 'I WANT TO GET BETTER AT',
    sub: 'Skills you want to improve over time.',
    placeholder: 'e.g. Communication',
    hints: [
      'Leadership',
      'Entrepreneurship',
      'Communication',
      'Public Speaking',
      'Problem Solving',
      'Time Management',
    ],
  },
];

export const FOCUS_HINTS = [
  'Building. Learning. Growing.',
  'Code, create, and keep learning.',
  'Turning ideas into digital experiences.',
  'Learning to build, building to learn.',
  'Developer in progress 🚀',
];

export const AGE_RANGES = ['Under 18', '18–24', '25–34', '35–44', '45+'];

/** value = what we send to the backend, label = what the user sees */
export const GENDERS = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
];

export const COUNTRIES = [
  'Afghanistan',
  'Albania',
  'Algeria',
  'Andorra',
  'Angola',
  'Antigua and Barbuda',
  'Argentina',
  'Armenia',
  'Australia',
  'Austria',
  'Azerbaijan',
  'Bahamas',
  'Bahrain',
  'Bangladesh',
  'Barbados',
  'Belarus',
  'Belgium',
  'Belize',
  'Benin',
  'Bhutan',
  'Bolivia',
  'Bosnia and Herzegovina',
  'Botswana',
  'Brazil',
  'Brunei',
  'Bulgaria',
  'Burkina Faso',
  'Burundi',
  'Cabo Verde',
  'Cambodia',
  'Cameroon',
  'Canada',
  'Central African Republic',
  'Chad',
  'Chile',
  'China',
  'Colombia',
  'Comoros',
  'Congo',
  'Costa Rica',
  "Côte d'Ivoire",
  'Croatia',
  'Cuba',
  'Cyprus',
  'Czechia',
  'Democratic Republic of the Congo',
  'Denmark',
  'Djibouti',
  'Dominica',
  'Dominican Republic',
  'Ecuador',
  'Egypt',
  'El Salvador',
  'Equatorial Guinea',
  'Eritrea',
  'Estonia',
  'Eswatini',
  'Ethiopia',
  'Fiji',
  'Finland',
  'France',
  'Gabon',
  'Gambia',
  'Georgia',
  'Germany',
  'Ghana',
  'Greece',
  'Grenada',
  'Guatemala',
  'Guinea',
  'Guinea-Bissau',
  'Guyana',
  'Haiti',
  'Honduras',
  'Hungary',
  'Iceland',
  'India',
  'Indonesia',
  'Iran',
  'Iraq',
  'Ireland',
  'Israel',
  'Italy',
  'Jamaica',
  'Japan',
  'Jordan',
  'Kazakhstan',
  'Kenya',
  'Kiribati',
  'Kuwait',
  'Kyrgyzstan',
  'Laos',
  'Latvia',
  'Lebanon',
  'Lesotho',
  'Liberia',
  'Libya',
  'Liechtenstein',
  'Lithuania',
  'Luxembourg',
  'Madagascar',
  'Malawi',
  'Malaysia',
  'Maldives',
  'Mali',
  'Malta',
  'Marshall Islands',
  'Mauritania',
  'Mauritius',
  'Mexico',
  'Micronesia',
  'Moldova',
  'Monaco',
  'Mongolia',
  'Montenegro',
  'Morocco',
  'Mozambique',
  'Myanmar',
  'Namibia',
  'Nauru',
  'Nepal',
  'Netherlands',
  'New Zealand',
  'Nicaragua',
  'Niger',
  'Nigeria',
  'North Korea',
  'North Macedonia',
  'Norway',
  'Oman',
  'Pakistan',
  'Palau',
  'Palestine',
  'Panama',
  'Papua New Guinea',
  'Paraguay',
  'Peru',
  'Philippines',
  'Poland',
  'Portugal',
  'Qatar',
  'Romania',
  'Russia',
  'Rwanda',
  'Saint Kitts and Nevis',
  'Saint Lucia',
  'Saint Vincent and the Grenadines',
  'Samoa',
  'San Marino',
  'São Tomé and Príncipe',
  'Saudi Arabia',
  'Senegal',
  'Serbia',
  'Seychelles',
  'Sierra Leone',
  'Singapore',
  'Slovakia',
  'Slovenia',
  'Solomon Islands',
  'Somalia',
  'South Africa',
  'South Korea',
  'South Sudan',
  'Spain',
  'Sri Lanka',
  'Sudan',
  'Suriname',
  'Sweden',
  'Switzerland',
  'Syria',
  'Tajikistan',
  'Tanzania',
  'Thailand',
  'Timor-Leste',
  'Togo',
  'Tonga',
  'Trinidad and Tobago',
  'Tunisia',
  'Türkiye',
  'Turkmenistan',
  'Tuvalu',
  'Uganda',
  'Ukraine',
  'United Arab Emirates',
  'United Kingdom',
  'United States',
  'Uruguay',
  'Uzbekistan',
  'Vanuatu',
  'Vatican City',
  'Venezuela',
  'Vietnam',
  'Yemen',
  'Zambia',
  'Zimbabwe',
];
export const COUNTRY_CODES = {
  Afghanistan: "AF",
  Albania: "AL",
  Algeria: "DZ",
  Andorra: "AD",
  Angola: "AO",
  "Antigua and Barbuda": "AG",
  Argentina: "AR",
  Armenia: "AM",
  Australia: "AU",
  Austria: "AT",
  Azerbaijan: "AZ",
  Bahamas: "BS",
  Bahrain: "BH",
  Bangladesh: "BD",
  Barbados: "BB",
  Belarus: "BY",
  Belgium: "BE",
  Belize: "BZ",
  Benin: "BJ",
  Bhutan: "BT",
  Bolivia: "BO",
  "Bosnia and Herzegovina": "BA",
  Botswana: "BW",
  Brazil: "BR",
  Brunei: "BN",
  Bulgaria: "BG",
  "Burkina Faso": "BF",
  Burundi: "BI",
  "Cabo Verde": "CV",
  Cambodia: "KH",
  Cameroon: "CM",
  Canada: "CA",
  "Central African Republic": "CF",
  Chad: "TD",
  Chile: "CL",
  China: "CN",
  Colombia: "CO",
  Comoros: "KM",
  Congo: "CG",
  "Costa Rica": "CR",
  "Côte d'Ivoire": "CI",
  Croatia: "HR",
  Cuba: "CU",
  Cyprus: "CY",
  Czechia: "CZ",
  "Democratic Republic of the Congo": "CD",
  Denmark: "DK",
  Djibouti: "DJ",
  Dominica: "DM",
  "Dominican Republic": "DO",
  Ecuador: "EC",
  Egypt: "EG",
  "El Salvador": "SV",
  "Equatorial Guinea": "GQ",
  Eritrea: "ER",
  Estonia: "EE",
  Eswatini: "SZ",
  Ethiopia: "ET",
  Fiji: "FJ",
  Finland: "FI",
  France: "FR",
  Gabon: "GA",
  Gambia: "GM",
  Georgia: "GE",
  Germany: "DE",
  Ghana: "GH",
  Greece: "GR",
  Grenada: "GD",
  Guatemala: "GT",
  Guinea: "GN",
  "Guinea-Bissau": "GW",
  Guyana: "GY",
  Haiti: "HT",
  Honduras: "HN",
  Hungary: "HU",
  Iceland: "IS",
  India: "IN",
  Indonesia: "ID",
  Iran: "IR",
  Iraq: "IQ",
  Ireland: "IE",
  Israel: "IL",
  Italy: "IT",
  Jamaica: "JM",
  Japan: "JP",
  Jordan: "JO",
  Kazakhstan: "KZ",
  Kenya: "KE",
  Kiribati: "KI",
  Kuwait: "KW",
  Kyrgyzstan: "KG",
  Laos: "LA",
  Latvia: "LV",
  Lebanon: "LB",
  Lesotho: "LS",
  Liberia: "LR",
  Libya: "LY",
  Liechtenstein: "LI",
  Lithuania: "LT",
  Luxembourg: "LU",
  Madagascar: "MG",
  Malawi: "MW",
  Malaysia: "MY",
  Maldives: "MV",
  Mali: "ML",
  Malta: "MT",
  "Marshall Islands": "MH",
  Mauritania: "MR",
  Mauritius: "MU",
  Mexico: "MX",
  Micronesia: "FM",
  Moldova: "MD",
  Monaco: "MC",
  Mongolia: "MN",
  Montenegro: "ME",
  Morocco: "MA",
  Mozambique: "MZ",
  Myanmar: "MM",
  Namibia: "NA",
  Nauru: "NR",
  Nepal: "NP",
  Netherlands: "NL",
  "New Zealand": "NZ",
  Nicaragua: "NI",
  Niger: "NE",
  Nigeria: "NG",
  "North Korea": "KP",
  "North Macedonia": "MK",
  Norway: "NO",
  Oman: "OM",
  Pakistan: "PK",
  Palau: "PW",
  Palestine: "PS",
  Panama: "PA",
  "Papua New Guinea": "PG",
  Paraguay: "PY",
  Peru: "PE",
  Philippines: "PH",
  Poland: "PL",
  Portugal: "PT",
  Qatar: "QA",
  Romania: "RO",
  Russia: "RU",
  Rwanda: "RW",
  "Saint Kitts and Nevis": "KN",
  "Saint Lucia": "LC",
  "Saint Vincent and the Grenadines": "VC",
  Samoa: "WS",
  "San Marino": "SM",
  "São Tomé and Príncipe": "ST",
  "Saudi Arabia": "SA",
  Senegal: "SN",
  Serbia: "RS",
  Seychelles: "SC",
  "Sierra Leone": "SL",
  Singapore: "SG",
  Slovakia: "SK",
  Slovenia: "SI",
  "Solomon Islands": "SB",
  Somalia: "SO",
  "South Africa": "ZA",
  "South Korea": "KR",
  "South Sudan": "SS",
  Spain: "ES",
  "Sri Lanka": "LK",
  Sudan: "SD",
  Suriname: "SR",
  Sweden: "SE",
  Switzerland: "CH",
  Syria: "SY",
  Tajikistan: "TJ",
  Tanzania: "TZ",
  Thailand: "TH",
  "Timor-Leste": "TL",
  Togo: "TG",
  Tonga: "TO",
  "Trinidad and Tobago": "TT",
  Tunisia: "TN",
  Türkiye: "TR",
  Turkmenistan: "TM",
  Tuvalu: "TV",
  Uganda: "UG",
  Ukraine: "UA",
  "United Arab Emirates": "AE",
  "United Kingdom": "GB",
  "United States": "US",
  Uruguay: "UY",
  Uzbekistan: "UZ",
  Vanuatu: "VU",
  "Vatican City": "VA",
  Venezuela: "VE",
  Vietnam: "VN",
  Yemen: "YE",
  Zambia: "ZM",
  Zimbabwe: "ZW",
};

export const getCountryCode = (name) => {
  const country = String(name ?? "").trim();
  return COUNTRY_CODES[country] ?? "";
};

// ─── Username rules ───────────────────────────────────────────────────────────
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
const USERNAME_RE = /^[a-z0-9_]+$/;

export function validateUsername(raw) {
  const v = raw.trim();
  if (v.length === 0) return null; // "required" handled separately for calm UX
  if (v.length < USERNAME_MIN) return `Min ${USERNAME_MIN} characters`;
  if (v.length > USERNAME_MAX) return `Max ${USERNAME_MAX} characters`;
  if (!USERNAME_RE.test(v)) return 'Letters, numbers and _ only';
  return null;
}
// Live checklist shown under the username field
export const getUsernameChecks = (value = '') => {
  const v = value.trim();
  return [
    {
      id: 'length',
      label: `${USERNAME_MIN}–${USERNAME_MAX} characters`,
      ok: v.length >= USERNAME_MIN && v.length <= USERNAME_MAX,
    },
    {
      id: 'chars',
      label: 'Only letters, numbers and _ (no spaces or symbols like # @ . -)',
      ok: v.length > 0 && /^[A-Za-z0-9_]+$/.test(v),
    },
  ];
};

/** THE resolved role label — either the chosen chip or the custom "Other" text. */
export function resolvedRole(draft) {
  if (draft.role === ROLE_OTHER) return draft.customRole.trim();
  return draft.role;
}

export function totalSkills(draft) {
  return draft.skills.canDo.length + draft.skills.learning.length + draft.skills.wantToImprove.length;
}

/**
 * Per-step gating. Returns true when "Continue" unlocks.
 */
export function isStepComplete(step, draft) {
  switch (step) {
    case 1: {
      if (draft.name.trim().length === 0) return false;
      if (draft.username.trim().length === 0 || validateUsername(draft.username)) return false;
      if (!draft.role) return false;
      if (draft.role === ROLE_OTHER && draft.customRole.trim().length === 0) return false;
      return draft.country.trim().length > 0;
    }
    case 2:
      return draft.curiosities.length >= MIN_CURIOSITIES;
    case 3:
      return totalSkills(draft) > 0;
    case 4:
      return true;
    default:
      return false;
  }
}
