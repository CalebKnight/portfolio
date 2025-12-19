const projects = [
  {
    id: "accspec",
    name: "ACCSPEC",
    icon: "/images/project_logos/accspec.svg",
    type: "Web Platform",
    description:
      "A custom CMS and quotation platform for a scaffolding company.",
    technologies: [
      "Next.js",
      "React",
      "TypeScript",
      "PayloadCMS",
      "Node.js",
      "PostgreSQL",
      "TailwindCSS",
    ],
    images: [
      {
        src: "/images/projects/accspec/a1.webp",
        alt: "ACCSPEC website screenshot",
      },
      {
        src: "/images/projects/accspec/a2.webp",
        alt: "Projects page screenshot",
      },
      {
        src: "/images/projects/accspec/a3.webp",
        alt: "About us page screenshot",
      },
    ],
    link: "https://accspec.com.au",
    content: {
      what: "ACCSPEC required a modern web platform to support their scaffolding hire business, including dynamic marketing content and a streamlined process for handling customer enquiries and quotations. The goal was to replace manual processes with a unified digital system while remaining flexible to evolving business needs.",
      how: "I designed and implemented a fully custom solution using PayloadCMS as a bespoke content management system, enabling all site content to be dynamically managed. I also built an end-to-end quotation workflow that processes existing quotes through the platform, guiding customers seamlessly from enquiry to acceptance and payment. The system was developed with a strong focus on maintainability, security, and real-world operational use.",
    },
  },
  {
    id: "doug-kingwell-orthopedics",
    name: "Dr. Doug Kingwell",
    icon: "/images/project_logos/doug.svg",
    type: "Website",
    description: "A website for surgeon Dr Doug Kingwell",
    technologies: ["React", "TailwindCSS", "HTML", "CSS", "TypeScript"],
    images: [
      {
        src: "/images/projects/doug/doug1.webp",
        alt: "Dr. Doug Kingwell website screenshot",
      },
      {
        src: "/images/projects/doug/doug2.webp",
        alt: "Dr. Doug Kingwell website screenshot",
      },
      {
        src: "/images/projects/doug/doug3.webp",
        alt: "Dr. Doug Kingwell website screenshot",
      },
    ],
    link: "https://dougkingwell.com.au",
    content: {
      what: "Dr. Doug Kingwell required a visually appealing and easy-to-use website for his orthopedic surgery practice. The goal was to create a platform that allowed patients to easily navigate and find the information they needed, while also ensuring the website was highly visible in search engine results.",
      how: "I leveraged smart animations using Framer Motion, applied clever UX/UI principles, and implemented responsive design to create an intuitive and engaging user experience. Additionally, I focused on SEO optimization to ensure the website ranked highly in search results, making it easily accessible to all patients. The result is a modern, user-friendly website that effectively serves Dr. Kingwell's patients and enhances his online presence.",
    },
  },
  {
    id: "complete-face-natural-aesthetics",
    name: "Complete Face Natural Aesthetics",
    icon: "/images/project_logos/cfna.png",
    type: "Website",
    description: "A website for a botox clinic.",
    technologies: [
      "React",
      "TailwindCSS",
      "Node.js",
      "PostgreSQL",
      "TypeScript",
      "HTML",
      "CSS",
    ],
    images: [
      {
        src: "/images/projects/cfna/cfna1.webp",
        alt: "Complete Face Natural Aesthetics website screenshot",
      },
      {
        src: "/images/projects/cfna/cfna2.webp",
        alt: "Complete Face Natural Aesthetics website screenshot",
      },
      {
        src: "/images/projects/cfna/cfna3.webp",
        alt: "Complete Face Natural Aesthetics website screenshot",
      },
    ],
    link: "https://cfna.clinic",
    content: {
      what: "Davide Tonizzo required a digital platform for CFNA, his specialized botox clinic, designed to enhance client interactions and streamline administrative tasks. The focus was on creating an intuitive online experience for clients to book appointments and make inquiries, alongside a secure admin dashboard for Davide to manage the clinic's operations efficiently.",
      how: "By integrating React, Node.js, and SQL, I built a tailored full-stack solution prioritizing functionality and user-friendly design, using TailwindCSS for a straightforward yet polished interface. The platform features a patient portal for convenient service access and an admin section for Davide's secure operational oversight, implemented with robust security protocols for data integrity. This project successfully simplifies clinic workflows while improving patient engagement, reflecting CFNA's dedication to exceptional care and operational efficiency.",
    },
  },
  {
    id: "exclusive-rides",
    name: "Exclusive Rides",
    icon: "/images/project_logos/er.svg",
    type: "Website",
    description: "A website for a luxury car chauffeur rental company.",
    technologies: ["React", "TailwindCSS", "HTML", "CSS", "TypeScript"],
    images: [
      {
        src: "/images/projects/er/er1.webp",
        alt: "Exclusive Rides website screenshot",
      },
      {
        src: "/images/projects/er/er2.webp",
        alt: "Exclusive Rides website screenshot",
      },
      {
        src: "/images/projects/er/er3.webp",
        alt: "Exclusive Rides website screenshot",
      },
    ],
    link: "https://orca-app-uvdf7.ondigitalocean.app",
    content: {
      what: "Sean Dunne approached me to build a website for a new startup venture he was working on. The website needed to exude sophistication and luxury to effectively promote his bespoke chauffeur service. Potential customers would be greeted by commanding professional photographs showcasing his impressive fleet of vehicles, coupled with a seamless and intuitive pathway to explore further details and secure their next Exclusive Ride.",
      how: "To bring this vision to life, I employed specialised animations using Framer Motion, implemented ingenious colour gradient techniques, and adhered to simplistic yet refined design patterns. The project was crafted utilising a React front end enhanced by TailwindCSS and complementary React libraries tailored to meet the project's requirements.",
    },
  },
  {
    id: "cloud-bnb",
    name: "Cloud BnB",
    icon: "/images/project_logos/cb.svg",
    type: "Website",
    description: "A website for a vacation rental company.",
    technologies: ["React", "TailwindCSS", "Node.js", "TypeScript"],
    images: [
      {
        src: "/images/projects/cb/cb1.webp",
        alt: "Cloud BnB website screenshot",
      },
      {
        src: "/images/projects/cb/cb2.webp",
        alt: "Cloud BnB website screenshot",
      },
      {
        src: "/images/projects/cb/cb3.webp",
        alt: "Cloud BnB website screenshot",
      },
    ],
    link: "No longer available",
    content: {
      what: "Cloud BnB is a short stay rental company that required a digital platform to showcase their properties and streamline the booking process. The website needed to be user-friendly, visually appealing, and secure to ensure a seamless experience for both property owners and guests.",
      how: "To market their digital platform, I focused on producing a visually appealing and user-friendly website that would attract both property owners and guests. I utilised React and Framer Motion to create a dynamic and visually appealing interface, ensuring a seamless experience for all users. The project was developed using a combination of React, Node.js, and TypeScript, with a focus on creating a secure and efficient booking system for Cloud BnB's clients.",
    },
  },
];

export default projects;
