// NOTE: `datePosted` / `validThrough` feed the JobPosting structured data used
// for Google Job rich results. Keep them accurate (ISO YYYY-MM-DD) whenever a
// role is opened or refreshed — stale dates hurt eligibility.
export const jobData = [
  {
    id: 1,
    title: "Electrical Engineer",
    department: "Hardware",
    location: " NIT Trichy",
    employmentType: "Internship",
    description: "Design, integrate and validate UAV electrical power systems, including batteries, ESCs, motors, power distribution, and avionics. Support hardware integration, PCB and harness design, testing, and troubleshooting to ensure safe, reliable, and efficient flight operations.",
    datePosted: "2026-07-19",
    validThrough: "2026-12-31",
    googleFormLink: "https://forms.gle/RHMxoehoMv4BRntz8"
  },
  {
    id: 2,
    title: "Embedded Systems",
    department: "Engineering",
    location: "NIT Trichy",
    employmentType: "Internship",
    description: "Design and develop embedded firmware for UAVs and autonomous systems, integrating sensors, communication modules and power management while ensuring reliable real time performance through testing, debugging, and system optimization.",
    datePosted: "2026-07-19",
    validThrough: "2026-12-31",
    googleFormLink: "https://forms.gle/mh6qex63QWvsgxTh8"
  }
];
