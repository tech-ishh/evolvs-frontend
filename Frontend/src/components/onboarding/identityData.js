import rawColleges from '../../data/colleges.json';
import rawSchools from '../../data/schools.json';

/** Student → Colleges uses a searchable picker instead of chips. */
export const COLLEGE_CATEGORY = 'Colleges';
export const SCHOOL_CATEGORY = 'Schools';

/** Role → Level 2 category → Level 3 platforms/organizations. */
export const IDENTITY_TREE = {
  Student: {
    Colleges: [], // handled by <CollegePicker />
    Schools: [],
    Internships: ['Internshala', 'AICTE Internship Portal', 'LinkedIn Jobs'],
    'Research Programs': ['IIT Research Programs', 'IISc Research Programs', 'INSPIRE'],
    'Student Competitions': ['Smart India Hackathon', 'Google Solution Challenge', 'ACM ICPC'],
    'Coding Platforms': ['HackerRank', 'LeetCode', 'CodeChef', 'GeeksforGeeks'],
    Other: ['Other'],
  },
  Builder: {
    'Startup Communities': ['Startup India', 'Headstart Network', 'TiE'],
    Incubators: ['iCreate', 'CIIE.CO', 'GUSEC', 'AIC'],
    Accelerators: ['Y Combinator', 'Techstars', '500 Global'],
    'Product Building': ['Product Hunt', 'Indie Hackers', 'Hacker News'],
    'No-Code Platforms': ['Bubble', 'Webflow', 'FlutterFlow', 'Glide'],
    Crowdfunding: ['Kickstarter', 'Indiegogo', 'Milaap'],
    'Startup Competitions': ['Startup India Challenges', 'Smart India Hackathon'],
    'Innovation Labs': ['Atal Innovation Mission', 'T-Hub', 'CIIE.CO'],
    'Co-working Spaces': ['WeWork', 'Awfis', '91Springboard'],
    'Funding Networks': ['AngelList', 'LetsVenture', 'Indian Angel Network'],
    Other: ['Other'],
  },
  Creator: {
    'Video Platforms': ['YouTube', 'Instagram', 'Vimeo'],
    'Podcast Platforms': ['Spotify for Creators', 'Apple Podcasts', 'Buzzsprout'],
    Blogging: ['Medium', 'WordPress', 'Substack', 'Hashnode'],
    Newsletter: ['Substack', 'Beehiiv', 'Mailchimp'],
    'Creator Communities': ['Patreon', 'Ko-fi', 'Discord Communities'],
    'Creator Marketplaces': ['Fiverr', 'Collabstr', 'Creator.co'],
    'Design & Visual Content': ['Canva', 'Adobe Express', 'Behance'],
    'Music Creation': ['SoundCloud', 'BandLab', 'Audiomack'],
    Photography: ['500px', 'Flickr', 'Unsplash'],
    'Brand Collaboration': ['Influencer.in', 'Winkl', 'One Impression'],
    Other: ['Other'],
  },
  Developer: {
    'Code Hosting': ['GitHub', 'GitLab', 'Bitbucket'],
    'Developer Communities': ['Stack Overflow', 'DEV Community', 'Hashnode'],
    'Coding Challenges': ['LeetCode', 'HackerRank', 'CodeChef', 'Codeforces'],
    'Open Source': ['GitHub Open Source', 'GitLab', 'Apache Software Foundation'],
    'API Development': ['Postman', 'SwaggerHub', 'RapidAPI'],
    'Frontend Development': ['React', 'Vue.js', 'Angular Communities'],
    'Backend Development': ['Node.js', 'NestJS', 'Django Communities'],
    'Cloud & DevOps': ['AWS', 'Microsoft Azure', 'Google Cloud'],
    'Developer Learning': ['freeCodeCamp', 'The Odin Project', 'Codecademy'],
    'Developer Events': ['Google I/O', 'Microsoft Build', 'AWS Community Day'],
    'Database Communities': ['PostgreSQL', 'MongoDB Community', 'Redis'],
    'AI Development': ['Hugging Face', 'Kaggle', 'OpenAI Developer Platform'],
    Other: ['Other'],
  },
  Designer: {
    'Design Portfolios': ['Behance', 'Dribbble', 'Adobe Portfolio'],
    'UI/UX Communities': ['UX Collective', 'Designer Hangout', 'ADPList'],
    'Design Tools': ['Figma', 'Sketch', 'Adobe XD'],
    'Design Resources': ['Figma Community', 'UI8', 'Freepik'],
    'Graphic Design': ['Canva', 'Adobe Illustrator', 'CorelDRAW'],
    'Product Design': ['Figma', 'Framer', 'ProtoPie'],
    Typography: ['Google Fonts', 'Fontshare', 'MyFonts'],
    'Design Challenges': ['Daily UI', 'Sharpen', 'UX Challenge'],
    'Design Learning': ['Interaction Design Foundation', 'Coursera', 'Domestika'],
    'Design Events': ['Adobe MAX', 'Config', 'UX India'],
    Other: ['Other'],
  },
  Entrepreneur: {
    'Business Networks': ['TiE', 'BNI', 'FICCI', 'CII'],
    'Startup Networks': ['Startup India', 'Headstart', 'Nasscom'],
    'Investor Networks': ['Indian Angel Network', 'LetsVenture', 'Venture Catalysts'],
    'Business Learning': ['Harvard Online', 'Coursera', 'Udemy Business'],
    Mentorship: ['SCORE', 'ADPList', 'TiE Mentoring'],
    'Business Funding': ['SIDBI', 'Startup India Seed Fund', 'LetsVenture'],
    'Business Events': ['Vibrant Gujarat', 'Startup Mahakumbh', 'TiEcon'],
    'Business Communities': ["Entrepreneurs' Organization", 'YPO'],
    'E-commerce': ['Shopify', 'Amazon Seller Central', 'Flipkart Seller Hub'],
    'Business Management': ['Zoho', 'HubSpot', 'Salesforce'],
    Other: ['Other'],
  },
  Researcher: {
    'Research Networks': ['ResearchGate', 'Academia.edu', 'Mendeley'],
    'Research Papers': ['Google Scholar', 'arXiv', 'PubMed', 'SSRN'],
    Universities: ['IISc', 'IITs', 'Gujarat University', 'Oxford'],
    'Research Institutions': ['ISRO', 'CSIR', 'DRDO', 'ICMR'],
    'Scientific Journals': ['Nature', 'Science', 'IEEE Xplore', 'Springer'],
    'Research Funding': ['ANRF', 'DST', 'SERB legacy programs'],
    'Data Research': ['Kaggle', 'Zenodo', 'Figshare'],
    'Research Collaboration': ['OpenAIRE', 'ORCID', 'OSF'],
    'Research Conferences': ['IEEE Conferences', 'ACM Conferences'],
    'Academic Communities': ['IEEE', 'ACM', 'Royal Society'],
    Other: ['Other'],
  },

  Professional: {
    'Professional Networks': ['LinkedIn', 'Xing'],
    'Industry Associations': ['NASSCOM', 'FICCI', 'CII'],
    'Career Platforms': ['LinkedIn', 'Indeed', 'Naukri'],
    Certification: ['AWS Certification', 'Microsoft Learn', 'Cisco'],
    Mentorship: ['ADPList', 'MentorCruise'],
    'Leadership Communities': ['YPO', 'EO', 'Toastmasters'],
    'Industry Communities': ['PMI', 'IEEE', 'ACM'],
    'Professional Learning': ['Coursera for Business', 'LinkedIn Learning'],
    Conferences: ['Web Summit', 'India Mobile Congress'],
    'Professional Events': ['Meetup', 'Eventbrite'],
    Other: ['Other'],
  },
  Freelancer: {
    'Freelance Marketplaces': ['Upwork', 'Fiverr', 'Freelancer.com'],
    'Premium Freelancing': ['Toptal', 'Contra', 'Braintrust'],
    'Remote Jobs': ['Remote OK', 'We Work Remotely', 'FlexJobs'],
    'Portfolio Platforms': ['Behance', 'Dribbble', 'GitHub'],
    'Client Networking': ['LinkedIn', 'Contra'],
    'Writing Freelance': ['ProBlogger', 'Contently', 'Medium'],
    'Design Freelance': ['99designs', 'Dribbble', 'Behance'],
    'Developer Freelance': ['Upwork', 'Gun.io', 'Arc.dev'],
    'Freelancer Communities': ['Freelancers Union', 'Indie Hackers'],
    'Payment Platforms': ['Payoneer', 'Wise', 'Stripe'],
    Other: ['Other'],
  },
  Educator: {
    'Educational Institutions': ['Schools', 'Colleges', 'Universities'],
    'Teaching Platforms': ['Google Classroom', 'Moodle', 'Canvas LMS'],
    'Online Teaching': ['Udemy', 'Teachable', 'Thinkific'],
    'Teacher Communities': ['Teach For India', 'ISTE', 'Edutopia'],
    'Learning Resources': ['Khan Academy', 'NROER', 'DIKSHA'],
    'Educational Research': ['NCERT', 'SCERT', 'UNESCO'],
    'Teaching Certifications': ['Coursera', 'Microsoft Educator Center'],
    'Academic Networks': ['IEEE Education Society', 'ACM Education'],
    'Educational Events': ['BETT', 'ISTE Conference'],
    'Assessment Platforms': ['Quizizz', 'Kahoot!', 'Google Forms'],
    Other: ['Other'],
  },
  Artist: {
    'Art Communities': ['DeviantArt', 'ArtStation', 'Behance'],
    'Digital Art': ['Procreate', 'Krita', 'Clip Studio Paint'],
    'Art Galleries': ['Google Arts & Culture', 'Saatchi Art'],
    Illustration: ['Dribbble', 'Behance', 'Inprnt'],
    Photography: ['500px', 'Flickr', 'Adobe Stock'],
    Music: ['SoundCloud', 'Bandcamp', 'Spotify for Artists'],
    Animation: ['Blender', 'Toon Boom', 'Autodesk'],
    'Art Marketplaces': ['Etsy', 'Saatchi Art', 'Artfinder'],
    'Art Education': ['Domestika', 'Skillshare', 'Schoolism'],
    'Art Events': ['India Art Fair', 'Art Basel'],
    Other: ['Other'],
  },
  Explorer: {
    'Travel Communities': ['Tripoto', 'Couchsurfing', 'Tripadvisor'],
    'Adventure Groups': ['Meetup', 'Indiahikes', 'Trek The Himalayas'],
    'Science Communities': ['National Geographic', 'NASA', 'ISRO'],
    'Technology Communities': ['Product Hunt', 'Hacker News', 'Reddit'],
    'Cultural Communities': ['UNESCO', 'Incredible India'],
    'Volunteer Networks': ['UN Volunteers', 'Volunteer World'],
    'Learning Communities': ['Coursera', 'edX', 'Khan Academy'],
    'Innovation Communities': ['XPRIZE', 'Singularity University'],
    'Global Networking': ['InterNations', 'Meetup'],
    'Discovery Platforms': ['Atlas Obscura', 'Google Arts & Culture'],
    Other: ['Other'],
  },
  Other: {
    'General Communities': ['Reddit', 'Discord', 'Meetup'],
    'Learning Platforms': ['Coursera', 'Udemy', 'edX'],
    'Professional Networks': ['LinkedIn', 'Xing'],
    'Interest Communities': ['Facebook Groups', 'Reddit Communities'],
    'Volunteer Networks': ['UN Volunteers', 'Give.do'],
    'Collaboration Platforms': ['Slack Communities', 'Discord'],
    'Events & Meetups': ['Meetup', 'Eventbrite'],
    'Innovation Networks': ['Startup India', 'XPRIZE'],
    'Skill Development': ['freeCodeCamp', 'Khan Academy'],
    'Knowledge Sharing': ['Medium', 'Quora', 'Wikipedia'],
    Other: ['Other'],
  },
};

/**
 * Colleges parsed once at load: "Name (Id: C-6498)" → { id, name, search }.
 * Handles the "ld:" typos in the data and entries with no id.
 */
const ID_RE = /\s*\(\s*(?:id|ld)\s*:\s*(C-\d+)\s*\)\s*$/i;

export const COLLEGE_LIST = rawColleges.map((raw, i) => {
  const match = raw.match(ID_RE);
  const name = raw.replace(ID_RE, '').trim();
  return {
    key: `${match?.[1] ?? 'x'}-${i}`,
    id: match?.[1] ?? '',
    name,
    search: name.toLowerCase(),
  };
});
/** "AADARSH PRIMARY SCHOOL" → "aadarsh-primary-school" */
const slugify = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
    
/** Schools: plain names, de-duplicated (case-insensitive), sorted A→Z. */
const seenSchools = new Set();
export const SCHOOL_LIST = rawSchools
  .map((s) => String(s).replace(/\s+/g, ' ').trim())
  .filter((name) => {
    if (!name) return false;
    const k = name.toLowerCase();
    if (seenSchools.has(k)) return false;
    seenSchools.add(k);
    return true;
  })
  .sort((a, b) => a.localeCompare(b))
  .map((name, i) => ({
    key: `s-${i}`,
    id: '',
    name,
    slug: slugify(name),
    search: name.toLowerCase(),
  }));