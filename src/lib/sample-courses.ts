import type { Access } from "@/lib/catalog";

export type SampleCourse = {
  title: string;
  subject: string;
  category: "HSC" | "SSC" | "Admission";
  batch: string;
  duration: string;
  access: Access;
  isUpdated: boolean;
  image: string;
  syllabus: string[];
};

export type SampleCourseCreator = {
  name: string;
  initial: string;
};

export type SampleCourseDocument = {
  title: string;
  creator: string;
  initial: string;
  duration: string;
  category: string;
  subject: string;
  batch: string;
  access: Access;
  image: string;
  isUpdated: boolean;
  syllabus: string[];
};

const IMAGES = {
  physics:
    "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=700",
  chemistry:
    "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=700",
  math: "https://images.unsplash.com/photo-1509228468518-180dd4864904?w=700",
  biology:
    "https://images.unsplash.com/photo-1576086213369-97a306d36557?w=700",
  english:
    "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=700",
  bangla: "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=700",
  ict: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=700",
  global:
    "https://images.unsplash.com/photo-1524661135-423995f22d0b?w=700",
  library:
    "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=700",
};

export const SAMPLE_COURSES: SampleCourse[] = [
  {
    title: "HSC Physics 1st Paper — Motion & Vectors",
    subject: "Physics",
    category: "HSC",
    batch: "HSC 26",
    duration: "14h 20m",
    access: "free",
    isUpdated: true,
    image: IMAGES.physics,
    syllabus: [
      "Chapter 1: Physical World and Measurement",
      "Chapter 2: Vectors",
      "Chapter 3: Newtonian Mechanics",
      "Chapter 4: Work, Energy and Power",
      "Chapter 5: Gravitation",
      "Chapter 6: Structural Properties of Matter",
    ],
  },
  {
    title: "HSC Chemistry 1st Paper — Bonding & Energetics",
    subject: "Chemistry",
    category: "HSC",
    batch: "HSC 26",
    duration: "12h 45m",
    access: "approval",
    isUpdated: false,
    image: IMAGES.chemistry,
    syllabus: [
      "Chapter 1: Laboratory Safety and Techniques",
      "Chapter 2: Qualitative Chemistry",
      "Chapter 3: Periodic Properties and Chemical Bonding",
      "Chapter 4: Chemical Changes",
      "Chapter 5: Working Principles of Chemistry",
    ],
  },
  {
    title: "HSC Higher Math 1st Paper — Matrix & Calculus",
    subject: "Higher Math",
    category: "HSC",
    batch: "HSC 26",
    duration: "16h 10m",
    access: "paid",
    isUpdated: true,
    image: IMAGES.math,
    syllabus: [
      "Chapter 1: Matrices and Determinants",
      "Chapter 2: Vectors in Two and Three Dimensions",
      "Chapter 3: Straight Lines",
      "Chapter 4: Circle",
      "Chapter 5: Permutations and Combinations",
      "Chapter 6: Trigonometric Ratios",
      "Chapter 7: Differentiation",
    ],
  },
  {
    title: "HSC Biology 1st Paper — Cell & Genetics",
    subject: "Biology",
    category: "HSC",
    batch: "HSC 26",
    duration: "11h 50m",
    access: "free",
    isUpdated: false,
    image: IMAGES.biology,
    syllabus: [
      "Chapter 1: Cell and Its Structure",
      "Chapter 2: Cell Division",
      "Chapter 3: Cell Chemistry",
      "Chapter 4: Microorganisms",
      "Chapter 5: Algae and Fungi",
      "Chapter 6: Bryophyta and Pteridophyta",
      "Chapter 7: Introduction to Genetics",
    ],
  },
  {
    title: "HSC Physics 2nd Paper — Electricity & Waves",
    subject: "Physics",
    category: "HSC",
    batch: "HSC 27",
    duration: "13h 35m",
    access: "approval",
    isUpdated: false,
    image: IMAGES.physics,
    syllabus: [
      "Chapter 1: Thermodynamics",
      "Chapter 2: Static Electricity",
      "Chapter 3: Current Electricity",
      "Chapter 4: Magnetic Effect of Current",
      "Chapter 5: Electromagnetic Induction and Alternating Current",
      "Chapter 6: Geometric Optics",
      "Chapter 7: Physical Optics",
    ],
  },
  {
    title: "HSC Chemistry 2nd Paper — Organic Chemistry",
    subject: "Chemistry",
    category: "HSC",
    batch: "HSC 27",
    duration: "12h 05m",
    access: "free",
    isUpdated: true,
    image: IMAGES.chemistry,
    syllabus: [
      "Chapter 1: Energy Changes in Chemical Reactions",
      "Chapter 2: Reaction Kinetics",
      "Chapter 3: Chemical Equilibrium",
      "Chapter 4: Ionic Equilibrium",
      "Chapter 5: Electrochemistry",
      "Chapter 6: Introduction to Organic Chemistry",
      "Chapter 7: Organic Compounds",
    ],
  },
  {
    title: "HSC English 1st Paper — Reading & Writing",
    subject: "English",
    category: "HSC",
    batch: "HSC 27",
    duration: "9h 30m",
    access: "free",
    isUpdated: false,
    image: IMAGES.english,
    syllabus: [
      "Unit 1: People and Institutions",
      "Unit 2: Art and Craft",
      "Unit 3: Dreams",
      "Unit 4: Youthful Endeavours",
      "Unit 5: Science and Technology",
      "Writing: Paragraph, Summary and Letter",
      "Writing: Report and Graph Description",
    ],
  },
  {
    title: "HSC ICT — Programming & Web Basics",
    subject: "ICT",
    category: "HSC",
    batch: "HSC 27",
    duration: "10h 15m",
    access: "free",
    isUpdated: true,
    image: IMAGES.ict,
    syllabus: [
      "Chapter 1: ICT: World and Bangladesh Perspective",
      "Chapter 2: Communication Systems and Networking",
      "Chapter 3: Number Systems and Digital Devices",
      "Chapter 4: Introduction to Web Design",
      "Chapter 5: Programming Language (C)",
    ],
  },
  {
    title: "HSC Bangla 1st Paper — Prose & Poetry",
    subject: "Bangla",
    category: "HSC",
    batch: "HSC 28",
    duration: "8h 40m",
    access: "free",
    isUpdated: false,
    image: IMAGES.bangla,
    syllabus: [
      "গদ্য: অপরিচিতা",
      "গদ্য: বিলাসী",
      "গদ্য: আমার পথ",
      "পদ্য: সোনার তরী",
      "পদ্য: বিদ্রোহী",
      "পদ্য: তাহারেই পড়ে মনে",
      "উপন্যাস: লালসালু",
    ],
  },
  {
    title: "HSC Biology 2nd Paper — Human Physiology",
    subject: "Biology",
    category: "HSC",
    batch: "HSC 28",
    duration: "12h 20m",
    access: "approval",
    isUpdated: false,
    image: IMAGES.biology,
    syllabus: [
      "Chapter 1: Animal Diversity and Classification",
      "Chapter 2: Introduction to Animals",
      "Chapter 3: Human Physiology: Digestion",
      "Chapter 4: Human Physiology: Blood and Circulation",
      "Chapter 5: Human Physiology: Respiration",
      "Chapter 6: Human Physiology: Excretion",
      "Chapter 7: Human Physiology: Coordination",
    ],
  },
  {
    title: "HSC Higher Math 2nd Paper — Conics & Vectors",
    subject: "Higher Math",
    category: "HSC",
    batch: "HSC 28",
    duration: "14h 55m",
    access: "paid",
    isUpdated: false,
    image: IMAGES.math,
    syllabus: [
      "Chapter 1: Real Numbers and Inequalities",
      "Chapter 2: Complex Numbers",
      "Chapter 3: Polynomials and Polynomial Equations",
      "Chapter 4: Conics",
      "Chapter 5: Inverse Trigonometric Functions",
      "Chapter 6: Properties of Triangles",
      "Chapter 7: Statics",
    ],
  },
  {
    title: "SSC General Math — Algebra & Geometry",
    subject: "General Math",
    category: "SSC",
    batch: "SSC 27",
    duration: "11h 25m",
    access: "free",
    isUpdated: true,
    image: IMAGES.math,
    syllabus: [
      "Chapter 1: Real Numbers",
      "Chapter 2: Set and Function",
      "Chapter 3: Algebraic Expressions",
      "Chapter 4: Exponents and Logarithms",
      "Chapter 6: Lines, Angles and Triangles",
      "Chapter 7: Practical Geometry",
      "Chapter 9: Trigonometric Ratios",
    ],
  },
  {
    title: "SSC Physics — Force, Motion & Energy",
    subject: "Physics",
    category: "SSC",
    batch: "SSC 27",
    duration: "9h 45m",
    access: "free",
    isUpdated: false,
    image: IMAGES.physics,
    syllabus: [
      "Chapter 1: Physical Quantities and Measurement",
      "Chapter 2: Motion",
      "Chapter 3: Force",
      "Chapter 4: Work, Power and Energy",
      "Chapter 5: State of Matter and Pressure",
      "Chapter 6: Effect of Heat on Matter",
    ],
  },
  {
    title: "SSC Chemistry — Acids, Bases & Salts",
    subject: "Chemistry",
    category: "SSC",
    batch: "SSC 27",
    duration: "8h 55m",
    access: "approval",
    isUpdated: false,
    image: IMAGES.chemistry,
    syllabus: [
      "Chapter 1: Concept of Chemistry",
      "Chapter 2: States of Matter",
      "Chapter 3: Structure of Matter",
      "Chapter 4: Periodic Table",
      "Chapter 5: Chemical Bond",
      "Chapter 6: Concept of Mole and Chemical Calculation",
    ],
  },
  {
    title: "SSC English 2nd Paper — Grammar & Composition",
    subject: "English",
    category: "SSC",
    batch: "SSC 27",
    duration: "7h 50m",
    access: "free",
    isUpdated: false,
    image: IMAGES.english,
    syllabus: [
      "Part A: Articles and Prepositions",
      "Part A: Right Form of Verbs",
      "Part A: Changing Sentences",
      "Part A: Narration and Voice",
      "Part B: Completing Stories",
      "Part B: Informal Letters and Emails",
      "Part B: Paragraphs and Composition",
    ],
  },
  {
    title: "SSC Biology — Life Process & Environment",
    subject: "Biology",
    category: "SSC",
    batch: "SSC 28",
    duration: "9h 15m",
    access: "free",
    isUpdated: true,
    image: IMAGES.biology,
    syllabus: [
      "Chapter 1: Lesson on Life",
      "Chapter 2: Cell Division",
      "Chapter 3: Cell Chemistry",
      "Chapter 4: Tissue, Organ and Organ System",
      "Chapter 5: Food, Nutrition and Digestion",
      "Chapter 6: Diffusion and Osmosis",
      "Chapter 7: Human Body: Maintenance and Regulation",
    ],
  },
  {
    title: "SSC ICT — Computer Fundamentals",
    subject: "ICT",
    category: "SSC",
    batch: "SSC 28",
    duration: "6h 40m",
    access: "free",
    isUpdated: false,
    image: IMAGES.ict,
    syllabus: [
      "Chapter 1: ICT and Our Bangladesh",
      "Chapter 2: Computer and Computer Usage",
      "Chapter 3: Data Communication and Computer Networking",
      "Chapter 4: Web Page Design and HTML",
      "Chapter 5: Database Management System",
    ],
  },
  {
    title: "SSC Bangladesh & Global Studies — History & Civics",
    subject: "Bangladesh & Global Studies",
    category: "SSC",
    batch: "SSC 28",
    duration: "8h 05m",
    access: "free",
    isUpdated: false,
    image: IMAGES.global,
    syllabus: [
      "Chapter 1: East Bengal: History and Heritage",
      "Chapter 2: British Rule and the Language Movement",
      "Chapter 3: Liberation War of Bangladesh",
      "Chapter 4: Bangladesh: State and Government",
      "Chapter 5: Democracy and Elections",
      "Chapter 6: Human Rights and Good Governance",
    ],
  },
  {
    title: "SSC Islam & Moral Education — Akhlaq & Ibadah",
    subject: "Islam & Moral Education",
    category: "SSC",
    batch: "SSC 28",
    duration: "6h 20m",
    access: "free",
    isUpdated: false,
    image: IMAGES.library,
    syllabus: [
      "Chapter 1: Aqidah and Moral Life",
      "Chapter 2: Ibadah",
      "Chapter 3: Akhlaq",
      "Chapter 4: Social Life and Morality",
      "Chapter 5: Family Life",
      "Chapter 6: Economic Life",
    ],
  },
  {
    title: "Admission Physics — Vectors & Kinematics Crash Course",
    subject: "Physics",
    category: "Admission",
    batch: "Admission",
    duration: "18h 30m",
    access: "approval",
    isUpdated: true,
    image: IMAGES.physics,
    syllabus: [
      "Vectors: Components, Dot and Cross Product",
      "Kinematics in One and Two Dimensions",
      "Newton's Laws and Friction",
      "Work, Energy and Power",
      "Gravitation and Satellite Motion",
      "Rotational Motion and Moment of Inertia",
      "Past Question Solve: DU, BUET and Medical",
    ],
  },
  {
    title: "Admission Chemistry — Physical Chemistry Rapid Revision",
    subject: "Chemistry",
    category: "Admission",
    batch: "Admission",
    duration: "15h 10m",
    access: "paid",
    isUpdated: false,
    image: IMAGES.chemistry,
    syllabus: [
      "Atomic Structure and Periodic Trends",
      "Chemical Bonding and Hybridisation",
      "Chemical Equilibrium and Ionic Equilibrium",
      "Thermochemistry and Thermodynamics",
      "Reaction Kinetics and Electrochemistry",
      "Past Question Solve: DU and BUET",
    ],
  },
  {
    title: "Admission Higher Math — Calculus & Algebra Booster",
    subject: "Higher Math",
    category: "Admission",
    batch: "Admission",
    duration: "17h 40m",
    access: "free",
    isUpdated: true,
    image: IMAGES.math,
    syllabus: [
      "Limits and Continuity",
      "Differentiation and Its Applications",
      "Integration and Definite Integrals",
      "Differential Equations",
      "Matrix and Determinants",
      "Vector Analysis",
      "Past Question Solve: DU, BUET and Medical",
    ],
  },
  {
    title: "Admission English — Grammar & Vocabulary for Medical Tests",
    subject: "English",
    category: "Admission",
    batch: "Admission",
    duration: "10h 20m",
    access: "free",
    isUpdated: false,
    image: IMAGES.english,
    syllabus: [
      "Grammar: Tenses and Voices",
      "Grammar: Prepositions and Articles",
      "Vocabulary: Synonyms and Antonyms",
      "Vocabulary: Idioms and Phrases",
      "Reading Comprehension Practice",
      "Past Question Solve: Medical and DU",
    ],
  },
  {
    title: "Admission Biology — Medical & DU Question Solve",
    subject: "Biology",
    category: "Admission",
    batch: "Admission",
    duration: "13h 05m",
    access: "approval",
    isUpdated: false,
    image: IMAGES.biology,
    syllabus: [
      "Cell Biology and Genetics",
      "Plant Physiology and Diversity",
      "Human Physiology",
      "Reproduction and Embryology",
      "Ecology and Environment",
      "Past Question Solve: Medical and DU",
    ],
  },
];

function titleKey(title: string) {
  return title.trim().toLowerCase();
}

export function getSampleCoursesToAdd(
  existingTitles: string[],
  creators: SampleCourseCreator[]
): SampleCourseDocument[] {
  if (creators.length === 0) return [];

  const existing = new Set(existingTitles.map(titleKey));

  return SAMPLE_COURSES.map((sample, index) => {
    const creator = creators[index % creators.length];
    return {
      title: sample.title,
      creator: creator.name,
      initial:
        creator.initial.trim().toUpperCase() ||
        creator.name.trim().charAt(0).toUpperCase(),
      duration: sample.duration,
      category: sample.category,
      subject: sample.subject,
      batch: sample.batch,
      access: sample.access,
      image: sample.image,
      isUpdated: sample.isUpdated,
      syllabus: [...sample.syllabus],
    };
  }).filter((doc) => !existing.has(titleKey(doc.title)));
}
