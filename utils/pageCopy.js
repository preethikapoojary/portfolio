export const DEFAULT_PAGE_COPY = {
  home: {
    about: {
      title: 'About Me',
      subtitle: 'Background, academic journey, and technical focus.',
    },
    projects: {
      title: 'My Projects',
      subtitle: 'Selected machine learning, database, and software engineering work.',
    },
    experience: {
      title: 'My Experience',
      subtitle: 'Internships, hackathons, research, and key milestones.',
    },
    certificates: {
      title: 'My Certificates',
      subtitle: 'Verified coursework, technical specializations, and workshop credentials.',
    },
    blog: {
      title: 'My Blogs',
      subtitle: 'Technical writing, learnings, and project reflections.',
    },
    testimonials: {
      title: 'Testimonials',
      subtitle: 'Words from collaborators, peers, and mentors.',
    },
    contact: {
      eyebrow: 'Get in Touch',
      title: "Have an interesting idea? Let's build something meaningful.",
    },
  },
  pages: {
    about: {
      eyebrow: 'About',
      title: 'Background, Academics & Technical Craft',
      description: '',
    },
    projects: {
      eyebrow: 'Selected Work',
      title: 'My Projects',
      description:
        'A collection of machine learning systems, database applications, and software engineering projects.',
    },
    experience: {
      eyebrow: 'Experience & Recognition',
      title: 'My Experience',
      description:
        'Internships, hackathons, research presentations, and academic accomplishments.',
    },
    certificates: {
      eyebrow: 'Credentials',
      title: 'My Certificates',
      description:
        'Verified coursework, technical specializations, and workshop credentials.',
    },
    blog: {
      eyebrow: 'Writing',
      title: 'My Blogs',
      description: 'Technical notes, learnings, and project reflections.',
    },
    testimonials: {
      eyebrow: 'What others say',
      title: 'Testimonials',
      description: 'All testimonials are manually reviewed before publication.',
    },
    contact: {
      eyebrow: 'Contact',
      title: "Let's Connect",
      description:
        'Open to software engineering internships, collaborative projects, and technical conversations.',
    },
  },
};

export function getHomeCopy(settings, key) {
  const custom = settings?.seo?.pageCopy?.home?.[key] || {};
  const def = DEFAULT_PAGE_COPY.home[key] || {};
  return {
    eyebrow: custom.eyebrow || def.eyebrow || '',
    title: custom.title || def.title || '',
    subtitle: custom.subtitle || def.subtitle || '',
  };
}

export function getPageCopy(settings, key) {
  const custom = settings?.seo?.pageCopy?.pages?.[key] || {};
  const def = DEFAULT_PAGE_COPY.pages[key] || {};
  return {
    eyebrow: custom.eyebrow || def.eyebrow || '',
    title: custom.title || def.title || '',
    description: custom.description || def.description || '',
  };
}
