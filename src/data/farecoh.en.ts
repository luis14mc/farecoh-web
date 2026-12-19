/** English version of src/data/farecoh.ts (same shape; names and URLs stay unchanged). */
import * as es from "./farecoh";

export const FARECOH_METADATA: es.SiteMetadata = {
  ...es.FARECOH_METADATA,
  fullName: "Educational Arts, Choirs and Orchestras Foundation of Honduras",
  tagline: "Transforming lives through art, education and hope.",
  legalSeat: "Tegucigalpa, Honduras",
};

export const FARECOH_NARRATIVE: es.NarrativeContent = {
  about:
    "The Educational Arts, Choirs and Orchestras Foundation of Honduras (FARECOH) is a non-profit organization that uses music, the arts and education as tools for social transformation, promoting the holistic development of Honduran children and youth to build safer, more inclusive and more resilient communities.",
  mission:
    "To provide holistic education to children and young people through artistic, educational and cultural programs that strengthen values, develop talent and help build a fairer, more peaceful and more caring society.",
  vision:
    "To be the leading organization in Honduras and a regional reference in using the arts as a tool for human development, violence prevention and social transformation, creating opportunities for new generations and strengthening the social fabric of our communities.",
};

export const FARECOH_CONTEXT = {
  problem:
    "In Honduras, thousands of children and young people face daily challenges related to violence, social exclusion, poverty and lack of opportunity. At FARECOH we believe art can change this reality.",
  purpose:
    "Since our founding, we have worked so that every child and young person discovers their potential, strengthens their values and finds in art a path toward a dignified, productive life full of opportunities.",
  quote:
    "Where others see vulnerability, we see talent. Where there is risk, we sow hope. Where there is silence, we play the music of change.",
  pillars: "Art • Education • Culture • Social Transformation",
  closing:
    "Transforming lives through art. Strengthening communities through education. Building the future of Honduras through culture.",
} as const;

export const FARECOH_PROGRAMS: readonly es.ProgramItem[] = [
  { ...es.FARECOH_PROGRAMS[0], title: "Children's and Youth Choirs and Orchestras", category: "Collective music education", description: "Collective music education that fosters discipline, leadership, teamwork and artistic excellence.", badge: "Music" },
  { ...es.FARECOH_PROGRAMS[1], title: "Community Music Schools", category: "Access to music education", description: "Access to music education for children and young people from low-income families.", badge: "Community" },
  { ...es.FARECOH_PROGRAMS[2], title: "Arts for Social Transformation", category: "Artistic expression", description: "Programs in painting, theater, dance, literature and artistic expression.", badge: "Arts" },
  { ...es.FARECOH_PROGRAMS[3], title: "Culture of Peace and Violence Prevention", category: "Life skills", description: "Safe spaces that strengthen life skills, peaceful coexistence and positive conflict resolution.", badge: "Culture of peace" },
  { ...es.FARECOH_PROGRAMS[4], title: "Cultural Exchanges and Festivals", category: "National and international reach", description: "Opportunities for growth, learning and national and international exposure.", badge: "Exchanges" },
  { ...es.FARECOH_PROGRAMS[5], title: "Family and Community Strengthening", category: "Civic participation", description: "Activities that promote family integration and civic participation.", badge: "Family" },
];

export const FARECOH_IMPACT = {
  intro:
    "Every instrument delivered, every class taught and every artistic performance is an opportunity for transformation.",
  contributions: [
    "Reduce risk factors associated with violence.",
    "Encourage children to stay in school.",
    "Strengthen self-esteem and emotional health.",
    "Develop leadership and life skills.",
    "Drive social inclusion.",
    "Preserve and promote Honduran cultural identity.",
    "Create opportunities for professional and artistic growth.",
  ],
} as const;

export const FARECOH_METHODOLOGY = {
  lead: "We believe in the power of collective learning.",
  body:
    "Our model draws on successful international experiences in arts education for social transformation, where music and the arts are tools to strengthen values, discipline, responsibility, empathy and a sense of belonging.",
  statement: "We don't only train musicians or artists.",
  emphasis: "We shape citizens committed to peace, culture and the development of Honduras.",
} as const;

export const FARECOH_WHY_SUPPORT = {
  reasons: [
    "Because investing in art is investing in prevention.",
    "Because an orchestra can keep a child away from violence.",
    "Because an instrument can become a tool of hope.",
    "Because arts education transforms lives and strengthens communities.",
  ],
  body:
    "Your support expands opportunities for children and young people who need safe spaces to learn, grow and build a better future.",
  join:
    "Join a network of individuals, companies, cooperation agencies and partners committed to human development and to building a safer, more inclusive Honduras full of opportunities for its children and youth.",
} as const;

export const FARECOH_HISTORY = {
  title: "A story of transformation that began in 2013",
  paragraphs: [
    "In 2013 a dream was born: to show that art, music and education could become powerful tools to change lives and build a better Honduras.",
    "At a time when thousands of children and young people faced challenges related to violence, social exclusion, poverty and lack of opportunity, a group of educators, musicians, artists and community leaders decided to act. Pointing out the problems was not enough; it was necessary to create spaces where children and youth could discover their talents, strengthen their values and find new opportunities for their future.",
    "That is how the journey of FARECOH, the Educational Arts, Choirs and Orchestras Foundation of Honduras, began. What started as an initiative to bring music to children and young people soon became a social transformation movement that has reached communities, schools and families in different regions of the country.",
    "From the first rehearsals, classes and concerts, it became clear that music can bring people together, build self-esteem, foster discipline and create a sense of belonging. Every instrument delivered was an opportunity; every performance showed that talent exists in every corner of Honduras when the right conditions are in place to develop it.",
    "Over the years, FARECOH expanded its work with arts education programs, children's and youth choirs, orchestras, cultural festivals, and projects in violence prevention, youth leadership, cultural identity and community development in Choluteca, Tela and Francisco Morazán. Thousands of children and young people found in art a positive way to spend their time, strengthen their abilities and build a life plan away from social risks.",
  ],
  regions: ["Choluteca", "Tela", "Francisco Morazán"],
  closing: "Since 2013, our story has been written by thousands of dreams, musical notes, lessons and shared opportunities. And we are just getting started.",
} as const;

export const FARECOH_IMPORTANCE = {
  reasons: [
    "Because Honduras needs more opportunities for its children and youth.",
    "Because prevention is more effective than recovery.",
    "Because culture and the arts are proven tools to strengthen the social fabric and promote peaceful coexistence.",
    "Because every child who learns music, art or culture develops skills that will stay with them for life: discipline, responsibility, teamwork, leadership, creativity and resilience.",
  ],
  body:
    "FARECOH contributes directly to building a safer, more inclusive and more caring society, creating spaces where young people can grow, learn and become agents of change in their communities.",
  investment: [
    "Supporting FARECOH means betting on talent, education, culture and peace.",
    "It means believing that a musical instrument can become a tool of hope.",
    "It means giving a child the chance to discover their abilities and reach their full potential.",
    "It means strengthening communities and building a country where art is a bridge to human development.",
  ],
} as const;

export const FARECOH_CONCERTS = {
  title: "Our concerts: much more than music",
  intro:
    "FARECOH concerts are much more than an artistic performance. Each event is an opportunity to transform lives and strengthen the social programs that benefit vulnerable children and young people.",
  support:
    "By attending, sponsoring or supporting our concerts, you contribute directly to music, arts and personal development initiatives that promote violence prevention, social inclusion and the holistic development of Honduran children and youth.",
  funds: [
    { icon: "music", text: "Award arts education scholarships to children and young people from low-income families." },
    { icon: "violin", text: "Purchase and maintain musical instruments and educational materials." },
    { icon: "teacher", text: "Strengthen teaching and training for teachers and volunteers." },
    { icon: "school", text: "Keep safe spaces for learning, creativity and coexistence." },
    { icon: "sprout", text: "Develop community programs on culture of peace, leadership and values." },
    { icon: "globe", text: "Promote cultural exchanges, festivals and opportunities for artistic growth." },
  ],
  investment:
    "Every ticket purchased, every sponsorship and every contribution becomes a social investment that helps build opportunities, prevent violence and sow hope in new generations.",
  ally:
    "When you support a FARECOH concert, you don't just enjoy a high-level artistic experience; you become an ally of a cause that turns talent into opportunity and art into a tool for human development.",
  closing: ["A concert may last a few hours.", "Its impact can change a life forever."],
} as const;

export const FARECOH_MOBILITY: es.MobilityProgram = {
  title: "Cultural Exchanges and Summer Scholarships",
  description:
    "Immersion opportunities and international scholarships at partner conservatories and institutions for outstanding students and volunteers of the foundation.",
  badge: "International Reach",
  destinations: [
    { institution: "International Music Camp", country: "United States" },
    { institution: "Wanny Angerer in Moving Cultures", country: "Germany" },
    { institution: "Conservatorio Nacional", country: "Mexico" },
  ],
};

const BOARD_ROLES: Record<string, string> = {
  Presidenta: "President",
  Vicepresidenta: "Vice President",
  Secretario: "Secretary",
  Tesorero: "Treasurer",
  "Vocal I": "Board Member I",
  "Vocal II": "Board Member II",
  "Vocal III": "Board Member III",
};

export const FARECOH_BOARD: readonly es.BoardMember[] = es.FARECOH_BOARD.map((m) => ({ ...m, role: BOARD_ROLES[m.role] ?? m.role }));

export const FARECOH_PARTNERS: readonly es.StrategicPartner[] = [
  { ...es.FARECOH_PARTNERS[0], name: "Organization of American States", entity: "OAS · Multilateral Cooperation", type: "Multilateral Organization" },
  { ...es.FARECOH_PARTNERS[1], entity: "Mexican Agency for International Development Cooperation", type: "International Cooperation" },
  { ...es.FARECOH_PARTNERS[2], entity: "International Arts Network", type: "Global Cultural Network" },
  { ...es.FARECOH_PARTNERS[3], entity: "Global Music Education", type: "International Music Education" },
  { ...es.FARECOH_PARTNERS[4], entity: "Cultural Development", type: "Cultural Partnership" },
];

export const FARECOH_CONTACT: es.ContactInfo = {
  ...es.FARECOH_CONTACT,
  postalAddress: "Tegucigalpa, Francisco Morazán, Honduras",
  social: [{ label: "Email", href: "mailto:info@farecoh.org" }],
};

export const INSTITUTIONAL_NAV: readonly es.InstitutionalNavItem[] = [
  { label: "About us", href: "/sobre-nosotros" },
  { label: "Programs", href: "/programas" },
  { label: "Exchanges", href: "/programas#intercambios" },
  { label: "Board of Directors", href: "/junta-directiva" },
  { label: "Partnerships", href: "/alianzas" },
];

export const INSTITUTIONAL_STATS: readonly es.InstitutionalStat[] = [
  { value: "06", label: "Programs", caption: "music, arts, culture of peace, exchanges and community" },
  { value: "03", label: "Regions", caption: "Choluteca, Tela and Francisco Morazán" },
  { value: "05", label: "Strategic partners", caption: "multilateral cooperation and international networks" },
];

export const FARECOH_DATA = {
  identity: {
    acronym: FARECOH_METADATA.acronym,
    fullName: FARECOH_METADATA.fullName,
    heroHeadline: "Transforming lives through art, education and hope.",
    heroSubheadline: FARECOH_NARRATIVE.about,
    mission: FARECOH_NARRATIVE.mission,
    vision: FARECOH_NARRATIVE.vision,
  },
  programs: FARECOH_PROGRAMS,
  initiatives: { title: FARECOH_MOBILITY.title, description: FARECOH_MOBILITY.description, badge: FARECOH_MOBILITY.badge },
  board: FARECOH_BOARD,
  partners: FARECOH_PARTNERS,
};
