import { l, type L10n } from "@/lib/text";
import type { SkillId } from "./skills";

export type Experience = {
  id: string;
  company: string;
  role: L10n;
  kind: "job" | "freelance" | "apprenticeship" | "internship";
  start: string; // YYYY-MM
  end: string | null; // null = ongoing
  place: L10n;
  summary: L10n;
  tasks: L10n[];
  /** Skill ids. The Skills page works out levels and usage from this list. */
  skills: SkillId[];
  results?: L10n[];
  url?: string;
};

/** Most recent first. */
export const experiences: Experience[] = [
  {
    id: "gara", company: "GARA SARL", kind: "job", start: "2025-02", end: null, url: "https://gara.store/",
    role: l("Ingénieur logiciel middle", "Mid-level software engineer"),
    place: l("Toulouse, à distance", "Toulouse, remote"),
    summary: l(
      "GARA édite des plateformes numériques, dont Gara Store, Paykko et Oloroun. J'y développe des microservices et je supervise l'équipe de développement comme PM junior.",
      "GARA publishes digital platforms including Gara Store, Paykko and Oloroun. I build microservices there and supervise the development team as a junior PM.",
    ),
    tasks: [
      l("Développer le backend d'Oloroun : jeux, utilisateurs et paiements.", "Build the Oloroun backend: games, users and payments."),
      l("Développer pour Paykko la vérification d'identité (KYC), les notifications et plusieurs parties du cœur.", "Build identity verification (KYC), notifications and several core parts of Paykko."),
      l("Gérer les jeux de Gara Store côté backend et intégrer les API dans le frontend Angular.", "Handle Gara Store games on the backend and integrate the APIs in the Angular frontend."),
      l("Mettre en place les tests en production des applications web de GARA.", "Set up production testing for GARA's web applications."),
      l("Superviser l'équipe de développement en tant que PM junior.", "Supervise the development team as a junior PM."),
      l("Automatiser des tâches avec n8n et développer avec Claude Code.", "Automate tasks with n8n and develop with Claude Code."),
    ],
    skills: ["spring-boot", "api", "angular", "typescript", "aws", "docker", "redis", "firebase", "n8n", "ai-dev"],
  },
  {
    id: "veone", company: "VEONE Bénin", kind: "job", start: "2025-06", end: "2026-07",
    role: l("Ingénieur logiciel middle", "Mid-level software engineer"),
    place: l("Cotonou, Bénin", "Cotonou, Benin"),
    summary: l("Développement de modules Odoo pour adapter l'ERP à des besoins métier.", "Odoo module development, adapting the ERP to business needs."),
    tasks: [
      l("Développer des modules Odoo.", "Develop Odoo modules."),
      l("Intégrer Claude Code aux processus de développement.", "Bring Claude Code into the development process."),
    ],
    skills: ["odoo", "odoo-functional", "python", "ai-dev"],
  },
  {
    id: "eltange", company: "ELTANGE", kind: "job", start: "2025-03", end: "2025-07",
    role: l("Ingénieur logiciel junior", "Junior software engineer"),
    place: l("Abidjan, à distance", "Abidjan, remote"),
    summary: l(
      "Une plateforme de mise en relation entre coopératives et cultivateurs, et des services de Payiskoul.",
      "A platform connecting cooperatives with farmers, and services for Payiskoul.",
    ),
    tasks: [
      l("Développer la plateforme coopératives et cultivateurs avec React et NestJS.", "Build the cooperatives and farmers platform with React and NestJS."),
      l("Développer le frontend et le backend de services Payiskoul avec Spring Boot, Angular et Docker.", "Build the frontend and backend of Payiskoul services with Spring Boot, Angular and Docker."),
    ],
    skills: ["react", "nestjs", "typescript", "spring-boot", "angular", "docker"],
  },
  {
    id: "gopermis", company: "GoPermis", kind: "freelance", start: "2024-12", end: "2025-04",
    role: l("Développeur backend", "Backend developer"),
    place: l("Cotonou, Bénin", "Cotonou, Benin"),
    summary: l("Une application d'e-learning pour les cours de conduite automobile.", "An e-learning application for driving lessons."),
    tasks: [l("Développer l'application d'e-learning avec Angular et Node.js.", "Build the e-learning application with Angular and Node.js.")],
    skills: ["nodejs", "angular"],
  },
  {
    id: "iwo", company: "IWO Group SARL", kind: "job", start: "2024-12", end: "2025-03", url: "https://iwo.bj/",
    role: l("Développeur backend", "Backend developer"),
    place: l("Cotonou, Bénin", "Cotonou, Benin"),
    summary: l(
      "L'API de gestion de stock d'IWO, reliée à la comptabilité et à la facturation des PME.",
      "IWO's stock management API, connected to accounting and invoicing for small businesses.",
    ),
    tasks: [
      l("Développer, déployer et maintenir avec Django l'API de gestion de stock pour PME agricoles.", "Develop, deploy and maintain the stock management API for agricultural businesses, built with Django."),
      l("Développer un module de facturation normalisée.", "Develop a certified invoicing module."),
      l("Intégrer un module de comptabilité à la gestion de stock.", "Integrate an accounting module into stock management."),
    ],
    skills: ["django", "python", "api", "integration", "invoicing", "deployment"],
  },
  {
    id: "vallistech", company: "VALLISTECH", kind: "internship", start: "2024-03", end: "2024-06",
    role: l("Développeur backend", "Backend developer"),
    place: l("Calavi, Bénin", "Calavi, Benin"),
    summary: l("Un stage entre web, données et traitement du langage.", "An internship across web, data and language processing."),
    tasks: [
      l("Transformer un CV en site web avec WordPress, PHP et MySQL.", "Turn a resume into a website with WordPress, PHP and MySQL."),
      l("Former l'équipe à la méthode agile et à Trello.", "Train the team in agile methods and Trello."),
      l("Collecter des données par scraping et API, puis entraîner un modèle de reconnaissance de sentiment textuel.", "Collect data through scraping and APIs, then train a text sentiment recognition model."),
    ],
    skills: ["wordpress", "php", "mysql", "javascript", "react", "tailwind", "python", "flask", "nlp", "scraping", "integration", "machine-learning", "data-analysis"],
  },
  {
    id: "anyxtech", company: "ANYXTECH", kind: "apprenticeship", start: "2023-09", end: "2024-02",
    role: l("Développeur fullstack", "Full-stack developer"),
    place: l("Cotonou, Bénin", "Cotonou, Benin"),
    summary: l("Une application web de gestion pour un office notarial.", "A web management application for a notary's office."),
    tasks: [
      l("Développer l'application avec Laravel, Tailwind CSS et MySQL.", "Build the application with Laravel, Tailwind CSS and MySQL."),
      l("Présenter l'avancement chaque semaine à l'équipe de direction.", "Present progress to the management team every week."),
    ],
    skills: ["laravel", "php", "mysql", "tailwind", "javascript"],
  },
  {
    id: "tech-sarl", company: "TECH SARL", kind: "internship", start: "2023-08", end: "2023-09",
    role: l("Développeur fullstack", "Full-stack developer"),
    place: l("Cotonou, Bénin", "Cotonou, Benin"),
    summary: l("Premier stage : les bonnes pratiques du développement web et le travail collaboratif avec Git.", "First internship: web development good practice and collaborative work with Git."),
    tasks: [
      l("Résoudre des bugs et optimiser les performances d'une application web.", "Fix bugs and improve the performance of a web application."),
      l("Se former aux technologies et aux bonnes pratiques du développement web.", "Train in web development technologies and good practice."),
    ],
    skills: ["laravel", "php", "javascript", "tailwind", "git"],
  },
];
