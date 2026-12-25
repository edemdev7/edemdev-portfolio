import type { Locale } from "./config";

/** Interface wording. Content about Edem, his work and his skills lives in src/data. */
const fr = {
  skipToContent: "Aller au contenu",
  toConfirm: "À confirmer",
  nav: { label: "Navigation principale", menu: "Menu", close: "Fermer", downloadCv: "Télécharger le CV", cvShort: "CV", soundOn: "Activer le son", soundOff: "Couper le son", language: "Passer le site en anglais", home: "Edemdev, retour à l'accueil" },
  intro: { skip: "Passer l'intro", start: "Start experience", replay: "Revoir l'intro", edition: "Cotonou, Software Engineer Edition" },
  home: {
    briefTitle: "L'essentiel en trente secondes",
    now: "En ce moment", since: "depuis", core: "Technologies maîtrisées", allSkills: "Voir toutes les compétences",
    missions: "Dernières missions", allMissions: "Voir toutes les missions", readyTitle: "Un système à construire ou à connecter ?", write: "Écrire à Edem",
  },
  about: { heading: "Fiche personnage", portraitAlt: "Portrait cartoon d'Edem Kpomachi, haut à motifs wax, devant un coucher de soleil", identity: "Identité", name: "Nom", job: "Métier", base: "Base", speaks: "Langues", since: "En activité", sinceValue: "Depuis août 2023", degree: "Formation", specialties: "Spécialités", approach: "Ma façon de travailler", objectives: "Objectifs en cours", community: "Communauté", background: "Parcours technique", backgroundText: "Huit expériences en entreprise, en freelance et en stage, et une licence en architecture logicielle.", seeStory: "Voir le parcours", links: "Retrouver Edem en ligne" },
  story: { intro: "Chaque ligne est une mission, placée à sa date. Ouvrez-la pour voir ce que j'y ai fait.", chart: "Missions professionnelles", present: "aujourd'hui", tasks: "Ce que j'ai fait", tech: "Technologies", results: "Résultats", visit: "Voir le site de", education: "Formation et certifications", kinds: { job: "Poste", freelance: "Freelance", apprenticeship: "Alternance", internship: "Stage" }, status: "Statut" },
  skills: { intro: "Aucun pourcentage ici. Le niveau vient de mon parcours, et la frise montre quand j'ai utilisé chaque technologie.", categories: "Catégories", usage: "Où je l'ai utilisée", noUsage: "Niveau que j'estime moi-même, sans expérience datée.", work: "En entreprise", study: "En formation", levels: { core: "Maîtrisée", practiced: "Pratiquée", interest: "Centre d'intérêt", unconfirmed: "Niveau à confirmer" }, levelHelp: { core: "utilisée dans au moins deux expériences, ou maîtrise indiquée sur mon CV", practiced: "utilisée dans une expérience ou une formation, ou niveau intermédiaire que j'estime moi-même", interest: "un domaine que j'approfondis", unconfirmed: "information en attente" }, legend: "Comment lire les niveaux" },
  missions: { intro: "Quatre produits en ligne auxquels j'ai contribué. Chaque étoile correspond à une contrainte réelle du projet.", play: "Play mission", mission: "Mission", status: "Statut", type: "Type", difficulty: "Difficulté", stack: "Technologies", owner: "Édité par", states: { live: "En ligne", development: "En développement", archived: "Archivée" }, stars: (n: number) => `${n} sur 5`, problem: "La problématique", solution: "La solution", features: "Fonctionnalités principales", role: "Mon rôle", why: "Pourquoi ce niveau de difficulté", demo: "Ouvrir le site", github: "Voir le code", gallery: "Le produit en images", enlarge: "Agrandir l'image", next: "Mission suivante", all: "Toutes les missions", posterNote: "Affiche illustrée. Les captures du produit restent à ajouter.", stackTodo: "Technologies utilisées sur ce projet.", facts: "Chiffres publiés par" },
  blog: {
    intro: "Ce que j'apprends en construisant des logiciels, raconté depuis Cotonou.", latest: "Dernière émission", read: "Lire l'article", search: "Rechercher un article", categories: "Catégories", all: "Tout", tags: "Tags", clear: "Tout afficher",
    more: "Charger plus", loading: "Chargement…", found: (n: number) => (n === 0 ? "Aucun article ne correspond." : n === 1 ? "1 article trouvé" : `${n} articles trouvés`), failed: "Les articles n'ont pas pu être chargés. Vérifiez votre connexion, puis réessayez.", retry: "Réessayer",
    emptyTitle: "L'antenne est prête", empty: "Le premier article est en cours d'écriture.", minutes: (n: number) => `${n}\u00a0min de lecture`, views: (n: number) => (n > 1 ? `${n.toLocaleString("fr-FR")} vues` : `${n} vue`),
    updated: "Mis à jour le", by: "Par", contents: "Sommaire", share: "Partager", copy: "Copier le lien", copied: "Lien copié", shareOn: "Partager sur", shareMail: "Envoyer par email", system: "Partager avec une application", similar: "Sur la même fréquence", previous: "Article précédent", next: "Article suivant", back: "Tous les articles",
  },
  resume: { intro: "Choisissez un emplacement pour consulter ou télécharger mon CV.", slots: "Emplacements de sauvegarde", langs: { fr: "CV en français", en: "CV en anglais" }, empty: "Emplacement vide. Cette version n'est pas encore disponible.", download: "Télécharger le CV", open: "Ouvrir le PDF", preview: "Aperçu du CV", pages: "pages", updated: "Mis à jour en", profile: "Résumé de profil", mobileHint: "Le PDF s'ouvre dans le lecteur de votre téléphone." },
  contact: {
    intro: "Un projet, une collaboration ou une question technique : écrivez-moi, je réponds à l'adresse que vous indiquez.", direct: "Coordonnées", email: "Email", phone: "Téléphone", whatsapp: "WhatsApp", place: "Localisation", form: "Envoyer un message",
    name: "Nom", subject: "Sujet", message: "Message", send: "Send message", sending: "Envoi en cours…", sent: "Message envoyé. Merci, je vous réponds dès que possible.", again: "Écrire un autre message",
    errors: { required: "Ce champ est nécessaire.", email: "Vérifiez l'adresse, par exemple nom@domaine.com.", short: "Écrivez au moins 10 caractères.", long: "Ce texte est trop long." },
    failures: { invalid: "Corrigez les champs signalés, puis renvoyez le message.", rate: "Trop de messages envoyés d'affilée. Réessayez dans quelques minutes.", not_configured: "L'envoi depuis ce formulaire n'est pas encore activé. Votre message n'est pas parti : envoyez-le par email.", send_failed: "Le message n'est pas parti. Réessayez, ou envoyez-le par email.", network: "Connexion impossible. Vérifiez votre réseau et réessayez." },
    byEmail: "Envoyer ce message par email",
  },
  footer: { line: "Une nuit à Cotonou, de 18:52 à 06:50.", rights: "Illustrations et sons originaux." },
  notFound: { title: "Zone inconnue", text: "Cette page n'existe pas ou a changé d'adresse.", back: "Revenir à l'accueil" },
  error: { title: "La mission a échoué", text: "Une erreur a interrompu l'affichage de cette page.", retry: "Réessayer" },
  meta: {
    home: ["Edem KPOMACHI, Software Engineer", "Ingénieur logiciel béninois : backend, architecture logicielle, Odoo et IA. Parcours, projets, CV et contact."],
    about: ["À propos", "Qui est Edem KPOMACHI : spécialités, façon de travailler et objectifs d'un ingénieur logiciel basé au Bénin."],
    experience: ["Parcours", "Les expériences et la formation d'Edem KPOMACHI depuis 2023 : GARA, VEONE, ELTANGE, IWO Group et d'autres."],
    skills: ["Compétences", "Spring Boot, Odoo, Docker, Laravel, Angular, React : les compétences d'Edem KPOMACHI et où il les a utilisées."],
    projects: ["Projets", "Oloroun, IWO Stock, Gara Store et Paykko : les produits auxquels Edem KPOMACHI a contribué."],
    blog: ["Blog", "Les articles d'Edem KPOMACHI, Software Engineer : backend, architecture logicielle, Odoo, IA et vie de développeur au Bénin."],
    resume: ["CV", "Consulter et télécharger le CV d'Edem KPOMACHI, Software Engineer."],
    contact: ["Contact", "Écrire à Edem KPOMACHI : formulaire, email, WhatsApp, LinkedIn et GitHub."],
  } as Record<string, [string, string]>,
};

const en: typeof fr = {
  skipToContent: "Skip to content",
  toConfirm: "To confirm",
  nav: { label: "Main navigation", menu: "Menu", close: "Close", downloadCv: "Download resume", cvShort: "CV", soundOn: "Turn sound on", soundOff: "Turn sound off", language: "Switch the site to French", home: "Edemdev, back to home" },
  intro: { skip: "Skip intro", start: "Start experience", replay: "Replay the intro", edition: "Cotonou, Software Engineer Edition" },
  home: {
    briefTitle: "The essentials in thirty seconds",
    now: "Right now", since: "since", core: "Technologies mastered", allSkills: "See all skills",
    missions: "Latest missions", allMissions: "See all missions", readyTitle: "Got a system to build or connect?", write: "Write to Edem",
  },
  about: { heading: "Character profile", portraitAlt: "Cartoon portrait of Edem Kpomachi in a wax-print top, in front of a sunset", identity: "Identity", name: "Name", job: "Occupation", base: "Base", speaks: "Languages", since: "Active", sinceValue: "Since August 2023", degree: "Education", specialties: "Specialisation", approach: "How I work", objectives: "Current objectives", community: "Community", background: "Technical background", backgroundText: "Eight roles across companies, freelance work and internships, plus a bachelor's degree in software architecture.", seeStory: "See my experience", links: "Find Edem online" },
  story: { intro: "Each row is a mission, placed on its dates. Open one to see what I did there.", chart: "Professional missions", present: "today", tasks: "What I did", tech: "Technologies", results: "Results", visit: "Visit", education: "Education and certifications", kinds: { job: "Position", freelance: "Freelance", apprenticeship: "Apprenticeship", internship: "Internship" }, status: "Status" },
  skills: { intro: "No percentages here. Levels come from my track record, and the strip shows when I used each technology.", categories: "Categories", usage: "Where I used it", noUsage: "A level I assess myself, with no dated role.", work: "At work", study: "In training", levels: { core: "Mastered", practiced: "Practised", interest: "Interest", unconfirmed: "Level to confirm" }, levelHelp: { core: "used in at least two roles, or stated as mastered on my resume", practiced: "used in one role or course, or an intermediate level I assess myself", interest: "a field I keep exploring", unconfirmed: "information pending" }, legend: "How to read the levels" },
  missions: { intro: "Four live products I contributed to. Each star stands for a real constraint of the project.", play: "Play mission", mission: "Mission", status: "Status", type: "Type", difficulty: "Difficulty", stack: "Tech stack", owner: "Published by", states: { live: "Live", development: "In development", archived: "Archived" }, stars: (n) => `${n} out of 5`, problem: "The problem", solution: "The solution", features: "Main features", role: "My role", why: "Why this difficulty", demo: "Open the site", github: "View the code", gallery: "The product in pictures", enlarge: "Enlarge image", next: "Next mission", all: "All missions", posterNote: "Illustrated poster. Product screenshots are still to be added.", stackTodo: "Technologies used on this project.", facts: "Figures published by" },
  blog: {
    intro: "What I learn while building software, told from Cotonou.", latest: "Latest broadcast", read: "Read the article", search: "Search articles", categories: "Categories", all: "All", tags: "Tags", clear: "Show everything",
    more: "Load more", loading: "Loading…", found: (n) => (n === 0 ? "No article matches." : n === 1 ? "1 article found" : `${n} articles found`), failed: "The articles could not be loaded. Check your connection, then try again.", retry: "Try again",
    emptyTitle: "The antenna is ready", empty: "The first article is being written.", minutes: (n) => `${n}\u00a0min read`, views: (n) => (n === 1 ? "1 view" : `${n.toLocaleString("en-GB")} views`),
    updated: "Updated", by: "By", contents: "Contents", share: "Share", copy: "Copy link", copied: "Link copied", shareOn: "Share on", shareMail: "Send by email", system: "Share with an app", similar: "On the same frequency", previous: "Previous article", next: "Next article", back: "All articles",
  },
  resume: { intro: "Pick a slot to read or download my resume.", slots: "Save slots", langs: { fr: "Resume in French", en: "Resume in English" }, empty: "Empty slot. This version is not available yet.", download: "Download resume", open: "Open the PDF", preview: "Resume preview", pages: "pages", updated: "Updated", profile: "Profile summary", mobileHint: "The PDF opens in your phone's reader." },
  contact: {
    intro: "A project, a collaboration or a technical question: write to me and I'll reply to the address you give.", direct: "Contact details", email: "Email", phone: "Phone", whatsapp: "WhatsApp", place: "Location", form: "Send a message",
    name: "Name", subject: "Subject", message: "Message", send: "Send message", sending: "Sending…", sent: "Message sent. Thank you, I'll reply as soon as I can.", again: "Write another message",
    errors: { required: "This field is needed.", email: "Check the address, for example name@domain.com.", short: "Write at least 10 characters.", long: "This text is too long." },
    failures: { invalid: "Fix the highlighted fields, then send again.", rate: "Too many messages in a row. Try again in a few minutes.", not_configured: "Sending from this form is not active yet. Your message has not gone out: send it by email instead.", send_failed: "The message did not go out. Try again, or send it by email.", network: "Could not connect. Check your network and try again." },
    byEmail: "Send this message by email",
  },
  footer: { line: "One night in Cotonou, from 18:52 to 06:50.", rights: "Original illustrations and sounds." },
  notFound: { title: "Uncharted area", text: "This page doesn't exist or has moved.", back: "Back to home" },
  error: { title: "Mission failed", text: "An error stopped this page from loading.", retry: "Try again" },
  meta: {
    home: ["Edem KPOMACHI, Software Engineer", "Software engineer from Benin: backend, software architecture, Odoo and AI. Experience, projects, resume and contact."],
    about: ["About", "Who Edem KPOMACHI is: the specialities, working style and objectives of a software engineer based in Benin."],
    experience: ["Experience", "Edem KPOMACHI's roles and education since 2023: GARA, VEONE, ELTANGE, IWO Group and more."],
    skills: ["Skills", "Spring Boot, Odoo, Docker, Laravel, Angular, React: Edem KPOMACHI's skills and where he used them."],
    projects: ["Projects", "Oloroun, IWO Stock, Gara Store and Paykko: the products Edem KPOMACHI contributed to."],
    blog: ["Blog", "Articles by Edem KPOMACHI, Software Engineer: backend, software architecture, Odoo, AI and a developer's life in Benin."],
    resume: ["Resume", "Read and download the resume of Edem KPOMACHI, Software Engineer."],
    contact: ["Contact", "Write to Edem KPOMACHI: form, email, WhatsApp, LinkedIn and GitHub."],
  },
};

export type Dictionary = typeof fr;
export const translations: Record<Locale, Dictionary> = { fr, en };
export const ui = (locale: Locale) => translations[locale];
