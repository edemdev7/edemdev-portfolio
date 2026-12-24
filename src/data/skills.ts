import { l, type L10n } from "@/lib/text";

export type Category = "backend" | "frontend" | "databases" | "enterprise" | "devops" | "ai";
export type Level = "core" | "practiced" | "interest" | "unconfirmed";

export const categories: { id: Category; name: L10n }[] = [
  { id: "backend", name: l("Backend", "Backend") },
  { id: "frontend", name: l("Frontend", "Frontend") },
  { id: "databases", name: l("Bases de données", "Databases") },
  { id: "enterprise", name: l("Solutions d'entreprise", "Enterprise solutions") },
  { id: "devops", name: l("DevOps et infrastructure", "DevOps and infrastructure") },
  { id: "ai", name: l("IA et données", "AI and data") },
];

type Def = { name: string | L10n; category: Category; icon: string; text: L10n; level?: Level };

/**
 * `level` is optional. When it is missing, the site works it out from experiences.ts:
 *   2 roles or more → mastered, 1 role or a course → practised, nothing → to confirm.
 * Set it by hand to overrule that. Icons are lucide names, mapped in components/skills/icons.ts.
 */
const defs = {
  "spring-boot": { name: "Java / Spring Boot", category: "backend", icon: "coffee", text: l("Backends d'Oloroun, de Paykko, de Gara Store et de Payiskoul.", "Backends for Oloroun, Paykko, Gara Store and Payiskoul.") },
  api: { name: l("Conception d'API", "API design"), category: "backend", icon: "route", text: l("Concevoir, déployer et maintenir des API métier.", "Designing, deploying and maintaining business APIs.") },
  laravel: { name: "Laravel", category: "backend", icon: "layers", text: l("Applications de gestion, dont celle d'un office notarial.", "Management applications, including one for a notary's office.") },
  php: { name: "PHP", category: "backend", icon: "file-code", text: l("Le langage de mes premiers projets professionnels.", "The language of my first professional projects.") },
  python: { name: "Python", category: "backend", icon: "terminal", text: l("API Django, modules Odoo, collecte de données et NLP.", "Django APIs, Odoo modules, data collection and NLP.") },
  nestjs: { name: "NestJS", category: "backend", icon: "boxes", text: l("Backend de la plateforme coopératives et cultivateurs.", "Backend of the cooperatives and farmers platform.") },
  nodejs: { name: "Node.js", category: "backend", icon: "server", text: l("Application d'e-learning de GoPermis.", "GoPermis e-learning application.") },
  flask: { name: "Flask", category: "backend", icon: "flask", text: l("Services légers autour du scraping.", "Lightweight services around scraping.") },
  django: { name: "Django", category: "backend", icon: "package", text: l("L'API de gestion de stock d'IWO, à un niveau intermédiaire.", "IWO's stock management API, at an intermediate level.") },
  angular: { name: "Angular", category: "frontend", icon: "triangle", text: l("Interfaces de Gara Store, de Payiskoul et de GoPermis.", "Interfaces for Gara Store, Payiskoul and GoPermis.") },
  react: { name: "React", category: "frontend", icon: "atom", text: l("Interface de la plateforme coopératives et cultivateurs.", "Interface of the cooperatives and farmers platform.") },
  typescript: { name: "TypeScript", category: "frontend", icon: "braces", text: l("Avec Angular, React et NestJS.", "With Angular, React and NestJS.") },
  javascript: { name: "JavaScript", category: "frontend", icon: "code", text: l("Présent dans tous mes projets web depuis 2023.", "Part of all my web projects since 2023.") },
  nextjs: { name: "Next.js", category: "frontend", icon: "app-window", text: l("Étudié à la Coding Academy, et utilisé pour ce site.", "Studied at the Coding Academy, and used for this site.") },
  tailwind: { name: "Tailwind CSS", category: "frontend", icon: "paintbrush", text: l("Mise en page des applications de gestion.", "Layout for management applications.") },
  mysql: { name: "MySQL", category: "databases", icon: "database", text: l("La base relationnelle de mes projets Laravel.", "The relational database behind my Laravel projects.") },
  postgresql: { name: "PostgreSQL", category: "databases", icon: "database", text: l("Étudié et pratiqué à la Coding Academy.", "Studied and practised at the Coding Academy.") },
  mongodb: { name: "MongoDB", category: "databases", icon: "leaf", text: l("Modélisation de documents et données NoSQL.", "Document modelling and NoSQL data.") },
  redis: { name: "Redis", category: "databases", icon: "database-zap", text: l("Utilisé pour Gara Store.", "Used for Gara Store.") },
  odoo: { name: l("Modules Odoo", "Odoo modules"), category: "enterprise", icon: "puzzle", text: l("Développement de modules natifs pour l'ERP.", "Native module development for the ERP."), level: "core" },
  "odoo-functional": { name: l("Odoo fonctionnel", "Functional Odoo"), category: "enterprise", icon: "workflow", text: l("Traduire un processus métier en configuration Odoo.", "Turning a business process into an Odoo configuration.") },
  integration: { name: l("Intégration de systèmes", "Systems integration"), category: "enterprise", icon: "cable", text: l("Relier stock, comptabilité et services externes par API.", "Connecting stock, accounting and external services through APIs.") },
  invoicing: { name: l("Facturation normalisée", "Certified invoicing"), category: "enterprise", icon: "receipt", text: l("Module développé pour la gestion de stock d'IWO.", "Module developed for IWO's stock management.") },
  "json-rpc": { name: "JSON-RPC", category: "enterprise", icon: "arrow-left-right", text: l("Le protocole d'échange d'Odoo, à un niveau intermédiaire.", "Odoo's exchange protocol, at an intermediate level."), level: "practiced" },
  wordpress: { name: "WordPress", category: "enterprise", icon: "layout-template", text: l("Site vitrine réalisé en stage.", "Showcase site built during an internship.") },
  docker: { name: "Docker", category: "devops", icon: "container", text: l("Conteneurisation des services en développement et en production.", "Containerising services in development and production.") },
  aws: { name: "AWS", category: "devops", icon: "cloud", text: l("Services de Paykko et de Gara Store.", "Services behind Paykko and Gara Store.") },
  firebase: { name: "Firebase", category: "devops", icon: "flame", text: l("Utilisé pour Paykko.", "Used for Paykko.") },
  "ci-cd": { name: "CI/CD", category: "devops", icon: "infinity", text: l("Pipelines de développement et de déploiement.", "Development and deployment pipelines."), level: "practiced" },
  deployment: { name: l("Déploiement", "Deployment"), category: "devops", icon: "rocket", text: l("Mise en ligne et maintenance d'API en production.", "Releasing and maintaining APIs in production.") },
  git: { name: "Git", category: "devops", icon: "git-branch", text: l("Travail collaboratif sur GitHub depuis mon premier stage.", "Collaborative work on GitHub since my first internship.") },
  n8n: { name: "n8n", category: "devops", icon: "zap", text: l("Automatisation de tâches chez GARA.", "Task automation at GARA.") },
  linux: { name: "Linux", category: "devops", icon: "monitor", text: l("Ligne de commande et administration, à un niveau intermédiaire.", "Command line and administration, at an intermediate level."), level: "practiced" },
  nlp: { name: "NLP", category: "ai", icon: "message", text: l("Reconnaissance de sentiment dans des textes.", "Sentiment recognition in text.") },
  scraping: { name: "Web scraping", category: "ai", icon: "globe", text: l("Collecte de données pour entraîner un modèle.", "Collecting data to train a model.") },
  "ai-dev": { name: l("Développement assisté par IA", "AI-assisted development"), category: "ai", icon: "sparkles", text: l("Claude Code intégré au travail quotidien.", "Claude Code as part of daily work.") },
  "machine-learning": { name: "Machine learning", category: "ai", icon: "brain", text: l("Un premier modèle entraîné en stage, un domaine que j'approfondis.", "A first model trained during an internship, a field I keep exploring."), level: "interest" },
  "data-analysis": { name: l("Analyse de données", "Data analysis"), category: "ai", icon: "chart", text: l("Abordée en stage avec le NLP, un domaine que j'approfondis.", "Approached during an internship with NLP, a field I keep exploring."), level: "interest" },
} satisfies Record<string, Def>;

export type SkillId = keyof typeof defs;
export type SkillDef = Def & { id: SkillId };
export const skillDefs: SkillDef[] = (Object.keys(defs) as SkillId[]).map((id) => ({ id, ...defs[id] }));
export const skillDef = (id: SkillId): SkillDef => ({ id, ...defs[id] });
