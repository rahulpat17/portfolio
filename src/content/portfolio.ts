/**
 * SINGLE SOURCE OF TRUTH for every word, link, date and image on the site.
 *
 * Sourced from the owner's documents in ./content-source/ (latest Nov 2026 resume + portfolio PDF, incl. go-kart and FRC pages) and their own About Me text.
 * Nothing here is invented: anything missing is `null` / empty and marked `TODO:`.
 * Components hide empty fields, so a TODO never shows up as text on the live site.
 */

export type SectionId = 'experience' | 'projects' | 'about' | 'contact' | 'resume';

export interface Profile {
  name: string;
  discipline: string;
  university: string;
  gradYear: string;
  email: string;
  linkedinUrl: string | null;
  githubUrl: string | null;
  xUrl: string | null;
  xHandle: string | null;
  githubHandle: string | null;
  resumePdf: string;
  portfolioUrl: string | null;
  location: string | null;
  /** Used in meta description, Quick View intro, and JSON-LD. */
  summary: string;
  /** Short line at the top of the Contact panel. */
  contactNote: string;
}

export interface ExperienceItem {
  role: string;
  org: string;
  start: string;
  end: string;
  location: string;
  bullets: string[];
  tags: string[];
}

export type Discipline = 'Mechanical' | 'Embedded' | 'Software & AI' | 'Simulation';

export interface ProjectImage {
  src: string;
  alt: string;
}

export interface Project {
  id: string;
  title: string;
  context: string;
  date: string;
  status?: 'In progress';
  hook: string;
  problem?: string;
  approach: string;
  result?: string;
  disciplines: Discipline[];
  tools: string[];
  images: ProjectImage[];
  links: { github?: string; demo?: string; report?: string };
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface EducationItem {
  degree: string;
  school: string;
  location?: string;
  dates: string;
  honours?: string[];
  coursework?: string[];
}

export interface About {
  portrait: ProjectImage | null;
  bio: string[];
  education: EducationItem[];
  skills: SkillGroup[];
  interests: string[];
}

export interface Repo {
  name: string;
  description: string;
  url: string;
  language?: string;
}

export interface Portfolio {
  profile: Profile;
  experience: ExperienceItem[];
  projects: Project[];
  about: About;
  repos: Repo[];
}

const img = (file: string) => `${import.meta.env.BASE_URL}images/projects/${file}`;

export const portfolio: Portfolio = {
  profile: {
    name: 'Rahul Patel',
    discipline: 'Mechatronics Engineering',
    university: 'University of Waterloo',
    gradYear: '2029',
    email: 'r88patel@uwaterloo.ca',
    linkedinUrl: 'https://www.linkedin.com/in/rahulpatel17',
    githubUrl: 'https://github.com/rahulpat17',
    xUrl: 'https://x.com/rahulpat17',
    xHandle: 'rahulpat17',
    githubHandle: 'rahulpat17',
    resumePdf: `${import.meta.env.BASE_URL}resume.pdf`,
    // Nov 2026 portfolio PDF (this version no longer includes the confidential Direct Coil drawing).
    portfolioUrl: `${import.meta.env.BASE_URL}portfolio.pdf`,
    location: 'Waterloo, ON',
    summary:
      'Mechatronics Engineering student at the University of Waterloo with internships in systems, mechanical and automation engineering: EV thermal modelling, functional safety, HVAC coil design and AI workflow automation.',
    // TODO: optionally say what you're looking for, e.g. 'Looking for Summer 2027 co-op roles in robotics and controls.'
    contactNote: 'The fastest way to reach me is email. I’d be glad to hear from you.',
  },

  experience: [
    {
      role: 'Systems Engineering Intern',
      org: 'Harbinger Motors',
      start: 'Sept. 2026',
      end: 'Present',
      location: 'Garden Grove, CA',
      bullets: [
        'Built a detailed thermal model of the Electric Drive Unit in MATLAB, Simulink and Simscape, giving the team fast access to thermal data accurate to within ±5 °C.',
        'Performed functional safety evaluations of truck cabin systems (movable glass, power mirrors, lighting) through Hazard Analysis and Risk Assessment under ISO 26262.',
        'Configured a Simulink AI agent with Gemini and the Simulink Agentic Toolkit to speed up workflows and eliminate manual data entry.',
      ],
      tags: ['MATLAB', 'Simulink', 'Simscape', 'ISO 26262', 'HARA', 'Gemini'],
    },
    {
      role: 'Mechanical Engineering Intern',
      org: 'Direct Coil',
      start: 'Jan. 2026',
      end: 'Apr. 2026',
      location: 'Kingston, ON',
      bullets: [
        'Designed hot and chilled water, direct expansion and condenser coils in DraftSight and CCSI coil-selection software to strict industry and customer-specific standards.',
        'Reviewed, updated and optimized coil designs against customer requirements: dimensions, materials, cooling capacity, distributor selection, and installation and handling.',
        'Designed a high-performance cooling coil for a hyperscale AI data centre rated at 460 MBH cooling capacity and 34,000 CFM airflow.',
      ],
      tags: ['DraftSight', 'CCSI', 'HVAC', 'Heat Transfer', 'Drafting'],
    },
    {
      role: 'Automation Engineering Intern',
      org: 'Hire DigITalent',
      start: 'May 2025',
      end: 'Aug. 2025',
      location: 'Oakville, ON',
      bullets: [
        'Built an end-to-end workflow automation system with Google AI Studio and Gemini for invoice tracking, payment reconciliation and contractor file management, saving 40+ hours a month of manual work.',
        'Maintained backend operational processes including CRM and pipeline tools, and generated 300+ leads using Apollo.',
      ],
      tags: ['Google AI Studio', 'Gemini', 'Automation', 'CRM', 'Apollo'],
    },
    {
      role: 'Team Member, Driveline Subteam',
      org: 'UWaterloo Formula Electric',
      start: 'Sept. 2024',
      end: 'Apr. 2025',
      location: 'Waterloo, ON',
      bullets: [
        'Inspected a poorly fitting spline on a differential component of the team’s all-electric FSAE race car and developed potential solutions, building hands-on experience in drivetrain performance optimization.',
      ],
      tags: ['FSAE', 'Driveline', 'Differential', 'Root-Cause Analysis'],
    },
  ],

  projects: [
    {
      id: 'edu-thermal-model',
      title: 'EDU Thermal Model',
      context: 'Harbinger Motors',
      date: 'Sept. 2026 – Oct. 2026',
      hook: 'A 1-D thermal model of an electric truck drive unit, accurate to within 5 °C.',
      problem: 'The team needed a more accurate model of the electric drive unit’s (EDU) thermal performance for the Harbinger chassis.',
      approach:
        'Built a one-dimensional model in MATLAB, Simulink and Simscape and correlated it against dynamometer and road-test data.',
      result:
        'Tuned to model EDU thermal performance within 5 °C across a range of test conditions, far exceeding the existing model.',
      disciplines: ['Simulation'],
      tools: ['MATLAB', 'Simulink', 'Simscape'],
      images: [],
      links: {},
    },
    {
      id: 'ai-datacenter-coil',
      title: 'AI Data Centre Cooling Coil',
      context: 'Direct Coil',
      date: 'Mar. 2026',
      hook: 'A high-performance cooling coil sized for a hyperscale AI data centre.',
      problem: 'A hyperscale AI data centre needed a coil able to handle very high airflow and cooling demand.',
      approach:
        'Designed the coil and prepared its drawing, checking every dimension against stringent customer and company standards.',
      result: 'Designed to move 34,000 CFM of air to meet the data centre’s cooling demands.',
      disciplines: ['Mechanical'],
      tools: ['DraftSight', 'CCSI'],
      images: [{ src: img('cooling-coil.jpg'), alt: 'Finished stainless-cased cooling coil on the Direct Coil shop floor' }],
      links: {},
    },
    {
      id: 'differential-turret',
      title: 'Robotic Differential Turret',
      context: 'Personal project',
      date: 'May 2026 – Aug. 2026',
      hook: 'A compact, high-payload 2-DOF turret driven by a differential gear set.',
      problem: 'Object tracking and launcher payloads need a turret that is precise, durable and compact.',
      approach:
        'Designed a differential-style mechanism in OnShape for 2-DOF motion, controlled by an STM32 running FreeRTOS.',
      result: 'Optimized for a range of payloads: computer vision, thermal imaging, LiDAR and projectile launchers.',
      disciplines: ['Mechanical', 'Embedded'],
      tools: ['OnShape', 'STM32', 'FreeRTOS', '3D Printing'],
      images: [{ src: img('turret-cad.jpg'), alt: 'OnShape render of the differential turret with bevel gears and twin stepper motors' }],
      links: { github: 'https://github.com/rahulpat17/Turret' },
    },
    {
      id: 'car-tracking-drone',
      title: 'Car Tracking Drone',
      context: 'Personal project',
      date: 'May 2026 – July 2026',
      hook: 'A computer-vision drone that follows behind cars.',
      approach:
        'Uses a YOLO model with DeepSort for object tracking on a Raspberry Pi, on a 3D-printed heavy-duty platform simulated in Gazebo.',
      result: 'Platform designed for an estimated 1 kg payload.',
      disciplines: ['Software & AI', 'Embedded', 'Mechanical'],
      tools: ['Python', 'YOLO', 'DeepSort', 'Raspberry Pi', 'Gazebo', 'Claude Code', '3D Printing'],
      images: [], // TODO: add a photo or render of the drone
      links: { github: 'https://github.com/rahulpat17/car_tracking_drone' },
    },
    {
      id: 'auto-measuring-machine',
      title: 'Automatic Measuring Machine',
      context: 'MTE 201 · Experimental Measurement & Statistical Analysis',
      date: 'Dec. 2025',
      hook: 'A conveyor-fed machine that measures a LEGO brick on its own.',
      approach:
        'Team build with an automated conveyor belt controlled by an ESP32 running an RTOS. I led mechanical design, assembly and testing.',
      result: 'Measured the LEGO piece to within a few millimetres.',
      disciplines: ['Mechanical', 'Embedded'],
      tools: ['ESP32', 'RTOS', '3D Printing'],
      images: [{ src: img('measuring-machine.jpg'), alt: 'Conveyor-belt measuring rig with ESP32 breadboard and wiring' }],
      links: {},
    },
    {
      id: 'modular-rc-frame',
      title: 'Modular RC Car Frame',
      context: 'Personal project',
      date: 'Jan. 2025',
      hook: 'An extendable RC chassis built for extra payload and battery capacity.',
      approach: 'Designed a modular chassis with easy frame extension, laid out for 3D printing.',
      disciplines: ['Mechanical'],
      tools: ['CAD', '3D Printing'],
      images: [{ src: img('rc-frame-cad.jpg'), alt: 'CAD render of the modular RC car chassis with extension rails' }],
      links: {},
    },
    {
      id: 'resonator-guitar',
      title: 'Custom Resonator Guitar',
      context: 'Personal project',
      date: 'Dec. 2024 – Jan. 2025',
      hook: 'A hand-built resonator guitar inspired by vintage blues and country instruments.',
      approach:
        'Built the body from maple with an aluminium bowl as the resonator, paired with a neck sourced from an existing guitar.',
      disciplines: ['Mechanical'],
      tools: ['Woodworking', 'Carpentry Tools', 'Prototyping'],
      images: [
        { src: img('guitar-1.jpg'), alt: 'Finished maple resonator guitar standing in front of an amplifier' },
        { src: img('guitar-2.jpg'), alt: 'Resonator guitar resting on a couch, showing the aluminium bowl resonator' },
      ],
      links: {},
    },
    {
      id: 'fishing-robot',
      title: 'Automatic Fishing Robot',
      context: 'MTE 100 · Course design project',
      date: 'Oct. 2024 – Dec. 2024',
      hook: 'A LEGO EV3 robot that casts, sweeps, feels for a bite and reels in.',
      approach: 'Team design-and-build of an EV3-powered robot with casting, sweeping, tension-detection and reeling routines.',
      disciplines: ['Mechanical', 'Embedded'],
      tools: ['LEGO EV3', 'Sensors'],
      images: [{ src: img('fishing-robot.jpg'), alt: 'LEGO EV3 fishing robot with its casting arm raised' }],
      links: {},
    },
    {
      id: 'go-kart',
      title: 'Garage-Built Go-Kart',
      context: 'Personal project',
      date: 'Jun. 2022 – Oct. 2024',
      hook: 'A gasoline-powered go-kart built in a home garage on a limited budget.',
      problem: 'Build a working go-kart with a limited budget and limited access to tooling.',
      approach: 'Used Autodesk Inventor and general workshop tools to design and assemble the kart.',
      disciplines: ['Mechanical'],
      tools: ['Autodesk Inventor', 'Workshop Tools'],
      images: [
        { src: img('go-kart-1.jpg'), alt: 'Go-kart frame with its gasoline engine, chain drive and large spoked rear wheels' },
        { src: img('go-kart-2.jpg'), alt: 'Side view of the go-kart chassis and engine in the garage' },
      ],
      links: {},
    },
    {
      id: 'frc-robot',
      title: 'FRC Competition Robots',
      context: 'FIRST Robotics Competition · Team 1360',
      date: 'Sept. 2022 – May 2024',
      hook: 'Two seasons building, assembling and testing FRC competition robots.',
      approach:
        'Responsible for the build, assembly and testing of the competition robots, machining parts on lathes, milling machines and other workshop tools.',
      result: 'Robots built to a high degree of precision and quality that performed well in competition.',
      disciplines: ['Mechanical'],
      tools: ['Lathes', 'Milling Machines', 'Machining', 'Assembly & Testing'],
      images: [
        { src: img('frc-robot-1.jpg'), alt: 'FRC robot with orange intake wheels and exposed wiring on the shop floor' },
        { src: img('frc-robot-2.jpg'), alt: 'FRC Team 1360 robot with sponsor panels and blue LED underglow, viewed from the front' },
      ],
      links: {},
    },
  ],

  /** ABOUT ME: bio in the owner's own words; education and skills from the resume. */
  about: {
    portrait: null, // TODO (optional): add a photo, e.g. { src: `${import.meta.env.BASE_URL}images/portrait.jpg`, alt: 'Rahul Patel' }
    bio: [
      'Hi, my name is Rahul! I am a Mechatronics Engineering student at the University of Waterloo.',
      'For as long as I can remember, I’ve always had a deep interest in learning new things, particularly how the things around me work, and how I could make them better. From sketching out my ideas for a revolutionary new car, to tinkering around in the garage with my dad’s tools, I’ve always gained a deep satisfaction from learning the intricacies of the world around me.',
      'This passion has led me to study Mechatronics Engineering, which I believe gets me the best of mechanical, electrical, computer, and software engineering. Career-wise, I’m interested in robotics, automotive, sustainable tech, and finance. On the side, I love to play guitar, cook, travel, work out, and most importantly, keep learning new things every day.',
    ],
    education: [
      {
        degree: 'BASc, Mechatronics Engineering',
        school: 'University of Waterloo',
        location: 'Waterloo, ON',
        dates: 'Sept. 2024 – May 2029 (expected)',
        honours: ['University of Waterloo President’s Scholarship'],
        coursework: ['Data Structures & Algorithms', 'Digital Logic', 'Sensors & Instrumentation', 'Computer Structures & Real-Time Systems'],
      },
    ],
    skills: [
      { category: 'CAD & Simulation', items: ['SolidWorks', 'Autodesk Inventor', 'Fusion 360', 'OnShape', 'AutoCAD', 'DraftSight', 'Simulink', 'Simscape'] },
      { category: 'Programming', items: ['C', 'C++', 'Python', 'MATLAB', 'VHDL', 'AI Coding'] },
      { category: 'Embedded & Controls', items: ['STM32', 'UART', 'PLC', 'FreeRTOS'] },
      { category: 'Computer Vision', items: ['YOLO', 'DeepSort'] },
      { category: 'Fabrication', items: ['Milling Machines', 'Lathes', 'Soldering', 'Carpentry', 'Prototyping', '3D Printing'] },
    ],
    interests: [], // shown as an 'Off the clock' list if filled; the bio already covers these
  },

  // Pinned repositories on github.com/rahulpat17 (descriptions from the repo or the matching resume project).
  repos: [
    {
      name: 'car_tracking_drone',
      description: 'Car-following drone: YOLO + DeepSort object tracking running on a Raspberry Pi.',
      url: 'https://github.com/rahulpat17/car_tracking_drone',
      language: 'Python',
    },
    {
      name: 'Turret',
      description: 'Robotic turret: a compact 2-DOF differential design controlled by an STM32 running FreeRTOS.',
      url: 'https://github.com/rahulpat17/Turret',
    },
    {
      name: 'objectfollowingsim',
      description: 'Simulation of an object-following robot that uses computer vision.',
      url: 'https://github.com/rahulpat17/objectfollowingsim',
      language: 'CMake',
    },
    {
      name: 'backtest-sandbox',
      description: 'Plain-text trading strategy backtester.',
      url: 'https://github.com/rahulpat17/backtest-sandbox',
      language: 'Python',
    },
    {
      name: 'Growth-Stock-Trend-Analysis',
      description: 'Analyzes financial data for 1,000+ stocks that grew more than 50% in a year, finding correlations in key metrics to predict growth stocks for 2026.',
      url: 'https://github.com/rahulpat17/Growth-Stock-Trend-Analysis',
    },
  ],
};

export function aboutIsEmpty() {
  const a = portfolio.about;
  return !a.portrait && a.bio.length === 0 && a.education.length === 0 && a.skills.length === 0 && a.interests.length === 0;
}

/** Resume facts used outside the About panel (Quick View header, JSON-LD). */
export const resumeSkills: SkillGroup[] = [
  { category: 'Engineering Tools', items: ['SolidWorks', 'Autodesk Inventor', 'Fusion 360', 'OnShape', 'AutoCAD', 'Simulink', 'Simscape', 'DraftSight'] },
  { category: 'Mechanical Tools', items: ['Milling Machines', 'Lathes', 'Workshop Tools', 'Soldering', 'Carpentry Tools', 'Prototyping', '3D Printing'] },
  { category: 'Software Tools', items: ['C', 'C++', 'Python', 'MATLAB', 'VHDL', 'YOLO', 'DeepSort', 'STM32', 'UART', 'PLC', 'AI Coding'] },
];
