import avatarImg from '../assets/avatar.webp';

export const PROFILE = {
  name: 'João Vilaça',
  headline: 'Engineering Lead @ Intel',
  shortRole: 'Engineering Lead @ Intel',
  location: 'Amsterdam',
  avatar: avatarImg,
  sellerPitch:
    'Building web software since 2015—4 years leading a 5–7 engineer team at Intel, now working full-stack with AI in digital biology.',
  now: 'Working full-stack with AI tooling in digital biology at Intel.',
  experience: [
    {
      company: 'Intel Corporation',
      period: '2021 – Present',
      role: 'Engineering Lead · Amsterdam',
      summary:
        'Led a 5–7 engineer frontend team on Intel Geti (open-source computer vision platform), owning UI architecture, releases, and mentoring. Now working full-stack across AI and digital biology.',
    },
    {
      company: 'Quin MD',
      period: '2020 – 2021',
      role: 'Web & Mobile Engineer · Amsterdam',
      summary:
        'Shipped a React Native healthcare app and doctor-patient web platform with messaging, video consultations, and unit/E2E test coverage.',
    },
    {
      company: 'ERIKS Digital',
      period: '2018 – 2020',
      role: 'Frontend Engineer · Amsterdam',
      summary:
        'Decoupled a legacy WebSphere storefront to React, built a shared UI component library, and led internal React/GraphQL apps.',
    },
    {
      company: 'Gen Design Studio',
      period: '2015 – 2018',
      role: 'Full-Stack Engineer · Braga',
      summary:
        'Built custom web applications and tailored CMS platforms from scratch alongside designers.',
    },
  ],
  education: 'BSc Computer Science · Universidade do Minho (2016)',
  links: {
    github: 'https://github.com/jpggvilaca',
    repositories: 'https://github.com/jpggvilaca?tab=repositories',
    linkedin: 'https://www.linkedin.com/in/jpggvilaca/',
    email: 'jpggvilaca@gmail.com',
  },
};

export const FEATURED_WORK = [
  {
    id: 'intel-geti',
    title: 'Open Edge Platform · Geti',
    role: 'Frontend Team Lead (5–7 engineers)',
    stack: 'TypeScript · React · Open Source',
    description:
      'Open-source platform for annotating, training, and deploying computer vision models locally.',
    url: 'https://github.com/open-edge-platform/geti',
  },
];

export const PROJECTS = [
  {
    id: 'container-theory',
    title: 'React Container Theory',
    stack: 'React · State Architecture',
    description: 'Comparing connected parent vs. connected child component patterns.',
    url: 'https://github.com/jpggvilaca/container-theory',
  },
  {
    id: 'deep-diff-object',
    title: 'deep-diff-object',
    stack: 'JavaScript',
    description: 'Lightweight recursive object diffing utility.',
    url: 'https://github.com/jpggvilaca/deep-diff-object',
  },
  {
    id: 'uber-clone',
    title: 'Distributed Ride Dispatch',
    stack: 'Erlang · Java',
    description: 'Concurrent Erlang backend paired with a Java dispatch client.',
    url: 'https://github.com/jpggvilaca/uber_erlang_java',
  },
];

export const ARTICLES = [
  {
    id: 'headless-ecommerce',
    title: 'Quest for a Headless eCommerce',
    venue: 'ERIKS Digital · Medium',
    url: 'https://eriksdigital.medium.com/the-quest-for-a-headless-ecommerce-c54ebe593f5b',
  },
];
