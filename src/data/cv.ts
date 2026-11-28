/**
 * The CV on the yellow timetable poster. Plain data, so it is easy to edit.
 * Never add the email address, phone number or home address from the PDF: the site is public.
 */

import { links } from './site';

export const about =
  "I’m a software engineer at Microsoft, working in C# and .NET on Azure Storage buildout since January 2026. Before that I built high-throughput .NET services at Connatix (now JWX), where I joined as a junior developer and was promoted to mid-level engineer. Outside work I make small web apps, a newsletter that writes itself, and games in Godot.";

export interface Stop {
  /** Matches a station on the line map, where there is one. */
  id?: string;
  from: string;
  to?: string;
  title: string;
  org?: string;
  detail?: string;
  highlights?: string[];
  link?: { href: string; label: string };
}

/** Most recent first. */
export const experience: Stop[] = [
  {
    id: 'microsoft',
    from: 'January 2026',
    to: 'now',
    title: 'Software Engineer',
    org: 'Microsoft',
    detail: 'C# and .NET.',
  },
  {
    id: 'jwx',
    from: 'July 2023',
    to: 'December 2025',
    title: 'Mid-level software engineer',
    org: 'Connatix, now JWX, Cluj-Napoca',
    detail:
      'Joined as a junior .NET developer and was promoted to mid-level engineer. Connatix merged with JW Player in 2024, and the company became JWX in December 2025.',
    highlights: [
      'Built backend services in .NET 5 to 9 with RabbitMQ for high-throughput applications.',
      'Refactored a LINQ and PostgreSQL query, cutting its execution time by 80%.',
      'Cut S3 costs by 70% with Terraform changes to AWS, including S3 lifecycle rules.',
      'Improved the microservices architecture.',
    ],
  },
  {
    id: 'accesa',
    from: 'July 2022',
    to: 'June 2023',
    title: 'Junior front-end developer',
    org: 'Accesa, Cluj-Napoca',
    highlights: [
      'Built Angular web applications for a German banking client.',
      'Worked in Agile sprints with designers and backend teams.',
    ],
  },
];

export const education: Stop[] = [
  {
    id: 'thesis',
    from: 'September 2021',
    to: 'June 2024',
    title: 'Bachelor of Computer Science',
    org: 'Babeș-Bolyai University, Cluj-Napoca',
    detail: 'Thesis: detecting hate speech with an LSTM model.',
  },
];

export const earlier: Stop[] = [
  {
    from: '2021',
    title: 'GettingHome',
    detail: 'A Unity game I made for my high-school final certificate.',
    link: { href: 'https://github.com/PetrMihai/GettingHome', label: 'Source on GitHub' },
  },
  {
    from: '2018 and 2019',
    title: 'Discover Your Passion in IT',
    detail: 'Team member building apps with AROBS and Accenture, using Mendix, Java, MySQL and React.',
  },
];

export const awards = [
  '2nd place in the “Marian Tarina” inter-county informatics contest',
  'Mentions at the Cluj county informatics olympiad, March 2018 and March 2020',
  'Participant in the International Informatics Olympiad in Teams',
];

export const spokenLanguages = [
  { name: 'Romanian', level: 'Native' },
  { name: 'English', level: 'Advanced' },
  { name: 'French', level: 'Beginner' },
];

/** Only these two. No email, phone or address. */
export const contact = [
  { label: 'GitHub', href: links.github, text: 'github.com/PetrMihai' },
  { label: 'LinkedIn', href: links.linkedin, text: 'Mihai-Bogdan Petrutiu' },
];
