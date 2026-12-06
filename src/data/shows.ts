import type {
  BudgetTier,
  CategorySlug,
  EventTypeSlug,
  ProviderSummary,
  Show,
  ShowGalleryItem,
  TechnicalSpec,
} from "@/lib/types";

const EVENT_LABELS: Record<EventTypeSlug, string> = {
  entreprise: "Événement d'entreprise & convention",
  "lancement-produit": "Lancement de produit & keynote",
  inauguration: "Inauguration & anniversaire de marque",
  "gala-prive": "Soirée de gala & dîner d'exception",
  "mariage-exception": "Mariage & célébration privée",
  festival: "Festival, concert & arène",
  collectivite: "Événement municipal & collectivité",
};

const CATEGORY_LABELS: Record<CategorySlug, string> = {
  "drone-shows": "Drone shows",
  "laser-shows": "Laser shows",
  "mapping-video": "Mapping vidéo",
  "experiences-immersives": "Expériences immersives",
  "spectacles-technologiques": "Spectacles technologiques",
};

const ATELIER_CIEL: ProviderSummary = {
  id: "atelier-ciel-noir",
  name: "Atelier Ciel Noir",
  city: "Lyon",
  certifications: ["DGAC S1 / S2 / S3", "Assurance RC 10 M€"],
  rating: 4.9,
};

const STUDIO_PRISME: ProviderSummary = {
  id: "studio-prisme",
  name: "Studio Prisme",
  city: "Paris",
  certifications: ["Laser classe 4 maîtrisé", "Assurance RC 10 M€"],
  rating: 4.8,
};

const MAISON_FACADE: ProviderSummary = {
  id: "maison-facade",
  name: "Maison Façade",
  city: "Bordeaux",
  certifications: ["Projection architecturale", "Assurance RC 10 M€"],
  rating: 4.9,
};

const COLLECTIF_ONDINE: ProviderSummary = {
  id: "collectif-ondine",
  name: "Collectif Ondine",
  city: "Nantes",
  certifications: ["Scénographie d'eau", "Assurance RC 10 M€"],
  rating: 4.8,
};

const LABORATOIRE_HELIOS: ProviderSummary = {
  id: "laboratoire-helios",
  name: "Laboratoire Hélios",
  city: "Paris",
  certifications: ["Scène augmentée", "NDA & assurance RC 10 M€"],
  rating: 4.9,
};

interface ShowDraft {
  slug: string;
  title: string;
  subtitle: string;
  category: CategorySlug;
  shortDescription: string;
  experienceDescription: string;
  highlights: string[];
  pricingMode: Show["pricingMode"];
  priceFromEur: number | null;
  budgetTier: BudgetTier;
  durationLabel: string;
  audienceMin: number;
  audienceMax: number;
  audienceLabel: string;
  eventTypes: EventTypeSlug[];
  coverageZone: string;
  leadTimeDays: number;
  setupTime: string;
  indoorOutdoor: Show["indoorOutdoor"];
  technicalSpecs: TechnicalSpec[];
  coverImage: string;
  gallery: ShowGalleryItem[];
  videoPreviewCaption: string;
  videoPreviewDuration: string;
  featured: boolean;
  provider: ProviderSummary;
}

function priceLabel(mode: Show["pricingMode"], amount: number | null): string {
  if (mode === "custom_quote" || amount === null) return "Sur devis";
  return `À partir de ${amount.toLocaleString("fr-FR")} €`;
}

function defineShow(draft: ShowDraft): Show {
  return {
    ...draft,
    categoryLabel: CATEGORY_LABELS[draft.category],
    priceLabel: priceLabel(draft.pricingMode, draft.priceFromEur),
    eventTypeLabels: draft.eventTypes.map((type) => EVENT_LABELS[type]),
  };
}

export const SHOWS: Show[] = [
  defineShow({
    slug: "constellation-imperiale",
    title: "Constellation Impériale",
    subtitle: "Fresque aérienne de 300 drones",
    category: "drone-shows",
    shortDescription:
      "Une constellation lumineuse dessine blasons, messages et trajectoires au-dessus d'un domaine, d'une place ou d'un stade, sans fumée lourde.",
    experienceDescription:
      "Les drones décollent en silence et composent un ciel lisible à plus d'un kilomètre. Chaque figure est prévisualisée en 3D, calée sur votre récit de marque ou le calendrier civique, puis validée avec les autorités aériennes avant le jour J.",
    highlights: [
      "Jusqu'à 300 drones lumineux synchronisés",
      "Messages, logos et figures sur mesure",
      "Dossier DGAC et plan de sécurité inclus",
      "Alternative durable aux grands feux d'artifice",
    ],
    pricingMode: "from_price",
    priceFromEur: 48000,
    budgetTier: "prestige",
    durationLabel: "8 à 12 minutes",
    audienceMin: 500,
    audienceMax: 80000,
    audienceLabel: "500 à 80 000 spectateurs",
    eventTypes: ["collectivite", "festival", "gala-prive", "inauguration"],
    coverageZone: "France & Europe",
    leadTimeDays: 28,
    setupTime: "1 journée de balisage et répétition",
    indoorOutdoor: "Extérieur",
    technicalSpecs: [
      { label: "Flotte", value: "120 à 300 drones, redondance de vol" },
      { label: "Emprise au sol", value: "Zone de décollage sécurisée de 40 × 40 m" },
      { label: "Météo", value: "Vent inférieur à 35 km/h, plafond validé la veille" },
      { label: "Autorisations", value: "DGAC, préfecture et mairie prises en charge" },
    ],
    coverImage: "/images/hero-drones.jpg",
    gallery: [
      {
        src: "/images/hero-drones.jpg",
        alt: "Constellation de drones lumineux au-dessus d'un domaine",
        caption: "Figure d'ouverture lue depuis les tribunes",
        sceneTag: "Ciel ouvert",
      },
      {
        src: "/images/cat-drone-shows.jpg",
        alt: "Essaim de drones formant une fresque nocturne",
        caption: "Logo ou blason tenu plusieurs secondes",
        sceneTag: "Figure marque",
      },
      {
        src: "/images/show-drone-pyro.jpg",
        alt: "Drones lumineux en contrepoint d'un ciel de fête",
        caption: "Final en dialogue avec un éclairage architectural",
        sceneTag: "Final",
      },
    ],
    videoPreviewCaption:
      "Prévisualisation 3D d'une fresque civique au-dessus d'une place illuminée.",
    videoPreviewDuration: "0:42",
    featured: true,
    provider: ATELIER_CIEL,
  }),
  defineShow({
    slug: "eclipse-pyrotechnique",
    title: "Éclipse Pyrotechnique",
    subtitle: "Drones et gerbes chorégraphiées",
    category: "drone-shows",
    shortDescription:
      "Un final de stade où l'essaim lumineux dialogue avec des gerbes pyrotechniques froides, pensé pour les jauges de 10 000 à 150 000 spectateurs.",
    experienceDescription:
      "La séquence commence dans le noir, laisse les drones écrire le motif, puis ouvre des gerbes basses synchronisées à la musique live. Les distances de sécurité, le sens du vent et les issues sont intégrés au storyboard avant toute validation.",
    highlights: [
      "Coordination drones et pyrotechnie dans une même régie",
      "Jauge stade et cérémonie sportive",
      "Plan de sécurité et assurances événementielles",
      "Captation multi-caméras en option",
    ],
    pricingMode: "custom_quote",
    priceFromEur: null,
    budgetTier: "monumental",
    durationLabel: "10 à 15 minutes",
    audienceMin: 5000,
    audienceMax: 150000,
    audienceLabel: "5 000 à 150 000 spectateurs",
    eventTypes: ["festival", "collectivite", "inauguration"],
    coverageZone: "France, Belgique, Suisse, Monaco",
    leadTimeDays: 45,
    setupTime: "36 heures de montage et répétitions",
    indoorOutdoor: "Extérieur",
    technicalSpecs: [
      { label: "Régie", value: "Timecode unique drones, son et pyrotechnie" },
      { label: "Sécurité", value: "Périmètres, sens du vent et issues validés" },
      { label: "Sonorisation", value: "Diffusion stade ou façade line-array" },
      { label: "Météo", value: "Fenêtre de report incluse dans le devis" },
    ],
    coverImage: "/images/show-drone-pyro.jpg",
    gallery: [
      {
        src: "/images/show-drone-pyro.jpg",
        alt: "Drones et gerbes pyrotechniques dans un stade",
        caption: "Final pyrotechnique tenu sous les drones",
        sceneTag: "Stade",
      },
      {
        src: "/images/hero-drones.jpg",
        alt: "Essaim lumineux précédant le final",
        caption: "Ouverture en silence avant les gerbes",
        sceneTag: "Ouverture",
      },
    ],
    videoPreviewCaption:
      "Storyboard d'un final de cérémonie : essaim, puis gerbes basses.",
    videoPreviewDuration: "0:55",
    featured: true,
    provider: ATELIER_CIEL,
  }),
  defineShow({
    slug: "essaim-de-cristal",
    title: "Essaim de Cristal",
    subtitle: "Micro-drones indoor sous verrière",
    category: "drone-shows",
    shortDescription:
      "Un ballet de micro-drones indoor pour dîners, galas et lancements sous verrière, sans filet visible ni odeur de fumée.",
    experienceDescription:
      "L'essaim quitte une table ou un écrin central, dessine le monogramme des hôtes, puis se pose en silence. Le volume de vol est calculé au centimètre près pour les salles classées et les plafonds bas.",
    highlights: [
      "Vol indoor sécurisé, plafonds à partir de 6 m",
      "Monogrammes et chiffres anniversaires",
      "Silence compatible avec un discours",
      "Montage dans la journée",
    ],
    pricingMode: "from_price",
    priceFromEur: 18500,
    budgetTier: "signature",
    durationLabel: "6 à 8 minutes",
    audienceMin: 40,
    audienceMax: 800,
    audienceLabel: "40 à 800 invités",
    eventTypes: ["gala-prive", "mariage-exception", "entreprise", "lancement-produit"],
    coverageZone: "France & grandes villes européennes",
    leadTimeDays: 14,
    setupTime: "4 à 6 heures",
    indoorOutdoor: "Intérieur",
    technicalSpecs: [
      { label: "Volume", value: "Salle ou verrière, hauteur libre dès 6 m" },
      { label: "Flotte", value: "24 à 80 micro-drones" },
      { label: "Alimentation", value: "Prise 16 A et régie discrète" },
      { label: "Contrainte", value: "Compatible monuments et hôtels particuliers" },
    ],
    coverImage: "/images/show-drone-indoor.jpg",
    gallery: [
      {
        src: "/images/show-drone-indoor.jpg",
        alt: "Micro-drones lumineux dans une salle de gala",
        caption: "Ballet au-dessus des tables",
        sceneTag: "Indoor",
      },
      {
        src: "/images/cat-drone-shows.jpg",
        alt: "Détail d'un essaim lumineux",
        caption: "Monogramme tenu en stationnaire",
        sceneTag: "Monogramme",
      },
    ],
    videoPreviewCaption:
      "Répétition indoor : l'essaim quitte l'écrin puis forme un chiffre.",
    videoPreviewDuration: "0:28",
    featured: false,
    provider: ATELIER_CIEL,
  }),
  defineShow({
    slug: "horizon-cinetique",
    title: "Horizon Cinétique",
    subtitle: "Laser grand format de clôture",
    category: "laser-shows",
    shortDescription:
      "Un show laser de stade et d'arène, calé sur le live, pour clôturer un festival ou amplifier une tête d'affiche.",
    experienceDescription:
      "Les faisceaux dessinent un horizon mobile au-dessus du public, avec des graphismes lisibles depuis les gradins les plus hauts. La conduite est asservie au timecode du concert pour rester juste même si le set bouge.",
    highlights: [
      "Portée lisible en stade et plein air",
      "Synchro live et timecode",
      "Graphismes de marque animés",
      "Équipe laser dédiée en régie façade",
    ],
    pricingMode: "from_price",
    priceFromEur: 32000,
    budgetTier: "prestige",
    durationLabel: "12 à 20 minutes",
    audienceMin: 2000,
    audienceMax: 60000,
    audienceLabel: "2 000 à 60 000 spectateurs",
    eventTypes: ["festival", "collectivite", "lancement-produit"],
    coverageZone: "France & Europe",
    leadTimeDays: 21,
    setupTime: "1 journée, balance comprise",
    indoorOutdoor: "Extérieur",
    technicalSpecs: [
      { label: "Sources", value: "Projecteurs laser haute puissance, graphisme RGB" },
      { label: "Public", value: "Distances de sécurité et hauteurs de faisceau validées" },
      { label: "Son", value: "Entrée timecode ou horloge du festival" },
      { label: "Météo", value: "Brume légère souhaitée, report si orage" },
    ],
    coverImage: "/images/show-laser-stadium.jpg",
    gallery: [
      {
        src: "/images/show-laser-stadium.jpg",
        alt: "Show laser au-dessus d'un stade",
        caption: "Horizon de faisceaux en clôture",
        sceneTag: "Arène",
      },
      {
        src: "/images/cat-laser-shows.jpg",
        alt: "Graphisme laser architectural",
        caption: "Logo animé entre deux tableaux",
        sceneTag: "Graphisme",
      },
    ],
    videoPreviewCaption:
      "Simulation de clôture : faisceaux, logo, puis noir complet.",
    videoPreviewDuration: "0:36",
    featured: true,
    provider: STUDIO_PRISME,
  }),
  defineShow({
    slug: "prisme-intime",
    title: "Prisme Intime",
    subtitle: "Laser de salon et de table",
    category: "laser-shows",
    shortDescription:
      "Une écriture laser courte et précise pour un dîner, une remise de prix ou une révélation dans un hôtel particulier.",
    experienceDescription:
      "Les faisceaux restent au-dessus de la ligne des yeux, dessinent un prisme puis le mot de la soirée, et s'éteignent avant le discours. Le dispositif tient dans deux flight-cases.",
    highlights: [
      "Format salon, plafond dès 4 m",
      "Mot ou monogramme de 20 secondes",
      "Aucun résidu ni odeur",
      "Idéal en ouverture de dîner",
    ],
    pricingMode: "from_price",
    priceFromEur: 9800,
    budgetTier: "essentiel",
    durationLabel: "4 à 6 minutes",
    audienceMin: 30,
    audienceMax: 400,
    audienceLabel: "30 à 400 invités",
    eventTypes: ["gala-prive", "mariage-exception", "entreprise", "lancement-produit"],
    coverageZone: "France",
    leadTimeDays: 10,
    setupTime: "3 heures",
    indoorOutdoor: "Intérieur",
    technicalSpecs: [
      { label: "Emprise", value: "Deux flight-cases, régie en fond de salle" },
      { label: "Sécurité", value: "Faisceaux au-dessus du public, arrêt d'urgence" },
      { label: "Création", value: "Un motif et un mot inclus" },
      { label: "Alimentation", value: "Prise standard 16 A" },
    ],
    coverImage: "/images/cat-laser-shows.jpg",
    gallery: [
      {
        src: "/images/cat-laser-shows.jpg",
        alt: "Faisceaux laser dans un salon",
        caption: "Prisme d'ouverture au-dessus des tables",
        sceneTag: "Salon",
      },
      {
        src: "/images/show-laser-stadium.jpg",
        alt: "Détail de faisceaux laser",
        caption: "Le même langage graphique, en petit volume",
        sceneTag: "Détail",
      },
    ],
    videoPreviewCaption: "Répétition salon : prisme, monogramme, extinction.",
    videoPreviewDuration: "0:22",
    featured: false,
    provider: STUDIO_PRISME,
  }),
  defineShow({
    slug: "facade-vivante",
    title: "Façade Vivante",
    subtitle: "Mapping monumental d'inauguration",
    category: "mapping-video",
    shortDescription:
      "La façade d'un siège, d'un hôtel ou d'un monument devient l'écran du récit d'inauguration, du crépuscule au final lumineux.",
    experienceDescription:
      "Un relevé 3D du bâtiment sert de toile. Le film épouse corniches, fenêtres et reliefs, révèle l'ouvrage, puis laisse place à l'éclairage permanent. La prévisualisation photoréaliste est validée par vos équipes avant fabrication.",
    highlights: [
      "Relevé 3D et film sur mesure",
      "Lecture depuis la voie publique",
      "Compatible monuments et sièges neufs",
      "Son spatialisé en option",
    ],
    pricingMode: "from_price",
    priceFromEur: 42000,
    budgetTier: "prestige",
    durationLabel: "8 à 12 minutes",
    audienceMin: 200,
    audienceMax: 20000,
    audienceLabel: "200 à 20 000 spectateurs",
    eventTypes: ["inauguration", "collectivite", "lancement-produit", "entreprise"],
    coverageZone: "France & Europe",
    leadTimeDays: 35,
    setupTime: "Calage projecteurs la veille",
    indoorOutdoor: "Extérieur",
    technicalSpecs: [
      { label: "Support", value: "Façade, pont ou volume architectural relevé en 3D" },
      { label: "Lumière", value: "Extinction partielle de l'éclairage public si autorisée" },
      { label: "Son", value: "Façade sonore ou diffusion publique" },
      { label: "Autorisations", value: "Voirie, ABF et occupation du domaine selon le site" },
    ],
    coverImage: "/images/show-mapping-dome.jpg",
    gallery: [
      {
        src: "/images/show-mapping-dome.jpg",
        alt: "Mapping vidéo sur un dôme architectural",
        caption: "Le relief du bâtiment porte le récit",
        sceneTag: "Monument",
      },
      {
        src: "/images/cat-mapping-video.jpg",
        alt: "Projection mapping sur une façade",
        caption: "Tableau d'ouverture au crépuscule",
        sceneTag: "Façade",
      },
    ],
    videoPreviewCaption:
      "Prévisualisation photoréaliste d'une façade avant validation com.",
    videoPreviewDuration: "0:48",
    featured: true,
    provider: MAISON_FACADE,
  }),
  defineShow({
    slug: "dome-narratif",
    title: "Dôme Narratif",
    subtitle: "Film à 360° sous coupole",
    category: "mapping-video",
    shortDescription:
      "Un film immersif projeté sous un dôme ou une coupole, pour une keynote, un musée éphémère ou la clôture d'un congrès.",
    experienceDescription:
      "Les invités sont assis ou debout au centre. L'image couvre la voûte, le son descend puis remonte, et le dernier plan laisse apparaître le produit ou l'orateur dans la lumière réelle.",
    highlights: [
      "Projection 360° sous dôme ou chapiteau",
      "Transition film vers prise de parole",
      "Création originale de 6 minutes",
      "Régie invisible pour le public",
    ],
    pricingMode: "from_price",
    priceFromEur: 22000,
    budgetTier: "signature",
    durationLabel: "6 à 9 minutes",
    audienceMin: 80,
    audienceMax: 1500,
    audienceLabel: "80 à 1 500 spectateurs",
    eventTypes: ["entreprise", "lancement-produit", "festival", "inauguration"],
    coverageZone: "France, Suisse, Belgique",
    leadTimeDays: 21,
    setupTime: "8 à 12 heures de calage",
    indoorOutdoor: "Intérieur & Extérieur",
    technicalSpecs: [
      { label: "Support", value: "Dôme, coupole, chapiteau ou cyclorama" },
      { label: "Image", value: "Plusieurs projecteurs fusionnés, masques sur mesure" },
      { label: "Son", value: "Spatialisation 5.1 ou objet" },
      { label: "Plateau", value: "Ouverture possible sur un orateur réel" },
    ],
    coverImage: "/images/cat-mapping-video.jpg",
    gallery: [
      {
        src: "/images/cat-mapping-video.jpg",
        alt: "Projection sous une voûte",
        caption: "La voûte devient l'écran",
        sceneTag: "Dôme",
      },
      {
        src: "/images/show-mapping-dome.jpg",
        alt: "Détail d'un mapping de coupole",
        caption: "Dernier plan avant le retour à la lumière",
        sceneTag: "Final",
      },
    ],
    videoPreviewCaption: "Extrait du film 360° : ascension, puis révélation centrale.",
    videoPreviewDuration: "0:31",
    featured: false,
    provider: MAISON_FACADE,
  }),
  defineShow({
    slug: "oracle-aquatique",
    title: "Oracle Aquatique",
    subtitle: "Écran d'eau et récit lumineux",
    category: "experiences-immersives",
    shortDescription:
      "Un écran d'eau géant porte images, silhouettes et musique, pour une clôture de festival ou une soirée au bord d'un bassin.",
    experienceDescription:
      "Le rideau d'eau s'élève devant le public, reçoit le film, puis s'ouvre pour découvrir la scène ou le bâtiment. La brume, les jets et la lumière sont conduits ensemble, avec une récupération d'eau prévue au devis.",
    highlights: [
      "Écran d'eau de 8 à 30 mètres",
      "Film et jets synchronisés",
      "Ouverture physique du rideau en final",
      "Adapté bassins, places et scènes outdoor",
    ],
    pricingMode: "from_price",
    priceFromEur: 36000,
    budgetTier: "prestige",
    durationLabel: "8 à 12 minutes",
    audienceMin: 300,
    audienceMax: 25000,
    audienceLabel: "300 à 25 000 spectateurs",
    eventTypes: ["festival", "gala-prive", "collectivite", "inauguration"],
    coverageZone: "France & Europe",
    leadTimeDays: 28,
    setupTime: "1 à 2 journées selon le bassin",
    indoorOutdoor: "Extérieur",
    technicalSpecs: [
      { label: "Eau", value: "Alimentation et récupération étudiées avec le lieu" },
      { label: "Vent", value: "Rideau stable jusqu'au seuil indiqué au devis" },
      { label: "Image", value: "Projection arrière ou avant selon l'axe public" },
      { label: "Sécurité", value: "Sols glissants, câblage et public éloignés des buses" },
    ],
    coverImage: "/images/show-immersive-water.jpg",
    gallery: [
      {
        src: "/images/show-immersive-water.jpg",
        alt: "Écran d'eau lumineux lors d'un spectacle nocturne",
        caption: "Le rideau porte le film puis s'ouvre",
        sceneTag: "Eau",
      },
      {
        src: "/images/cat-immersive.jpg",
        alt: "Ambiance immersive autour d'un bassin",
        caption: "Le public est dans la brume, pas face à elle",
        sceneTag: "Brume",
      },
    ],
    videoPreviewCaption:
      "Répétition de nuit : montée du rideau, film, ouverture.",
    videoPreviewDuration: "0:40",
    featured: true,
    provider: COLLECTIF_ONDINE,
  }),
  defineShow({
    slug: "chambre-sensorielle",
    title: "Chambre Sensorielle",
    subtitle: "Parcours lumière, son et matière",
    category: "experiences-immersives",
    shortDescription:
      "Un cabinet de quelques minutes où lumière, matière et voix préparent une révélation de produit ou un moment privé.",
    experienceDescription:
      "Les invités entrent par petits groupes. Les parois réagissent à leur présence, une voix pose le récit, puis la dernière salle découvre l'objet ou le toast. Le dispositif se démonte sans trace.",
    highlights: [
      "Groupes de 8 à 20 personnes",
      "Parcours de 6 à 10 minutes",
      "Décor textile et lumière, sans gros œuvre",
      "Adapté hôtels et pop-up",
    ],
    pricingMode: "from_price",
    priceFromEur: 14000,
    budgetTier: "essentiel",
    durationLabel: "6 à 10 minutes par groupe",
    audienceMin: 20,
    audienceMax: 400,
    audienceLabel: "20 à 400 invités en rotation",
    eventTypes: ["lancement-produit", "entreprise", "mariage-exception", "gala-prive"],
    coverageZone: "France",
    leadTimeDays: 18,
    setupTime: "1 journée",
    indoorOutdoor: "Intérieur",
    technicalSpecs: [
      { label: "Surface", value: "À partir de 40 m² cloisonnables" },
      { label: "Flux", value: "Une rotation toutes les 10 minutes" },
      { label: "Accès", value: "Parcours de plain-pied sur demande" },
      { label: "Technique", value: "Capteurs, lumière et son en flight-cases" },
    ],
    coverImage: "/images/cat-immersive.jpg",
    gallery: [
      {
        src: "/images/cat-immersive.jpg",
        alt: "Salle immersive baignée de lumière",
        caption: "Première chambre, avant la révélation",
        sceneTag: "Seuil",
      },
      {
        src: "/images/show-immersive-water.jpg",
        alt: "Lumière rasante dans un parcours immersif",
        caption: "Matière et reflet dans la seconde salle",
        sceneTag: "Matière",
      },
    ],
    videoPreviewCaption: "Parcours caméra subjective jusqu'à la salle de révélation.",
    videoPreviewDuration: "0:26",
    featured: false,
    provider: COLLECTIF_ONDINE,
  }),
  defineShow({
    slug: "odyssee-holographique",
    title: "Odyssée Holographique",
    subtitle: "Révélation produit en lévitation",
    category: "spectacles-technologiques",
    shortDescription:
      "Une keynote où le produit apparaît en lévitation holographique, avant que l'orateur ne le prenne réellement en main.",
    experienceDescription:
      "La salle reste dans une pénombre maîtrisée. L'image volumétrique présente l'objet, les chiffres clés s'inscrivent dans l'air, puis le vrai produit est révélé sous les projecteurs. Le dispositif est conçu pour les captations presse.",
    highlights: [
      "Révélation produit lisible caméra",
      "Chiffres et éclatés animés dans l'espace",
      "Transition vers l'orateur réel",
      "Kit presse et multi-caméras en option",
    ],
    pricingMode: "custom_quote",
    priceFromEur: null,
    budgetTier: "monumental",
    durationLabel: "7 à 12 minutes",
    audienceMin: 80,
    audienceMax: 3000,
    audienceLabel: "80 à 3 000 spectateurs",
    eventTypes: ["lancement-produit", "entreprise", "inauguration"],
    coverageZone: "France & Europe",
    leadTimeDays: 30,
    setupTime: "Veille complète et filage",
    indoorOutdoor: "Intérieur",
    technicalSpecs: [
      { label: "Scène", value: "Profondeur minimale selon la taille de l'objet" },
      { label: "Lumière", value: "Pénombre contrôlée, retour progressif salle" },
      { label: "Captation", value: "Axes caméra validés pour ne pas voir le dispositif" },
      { label: "Confidentialité", value: "NDA et stockage sécurisé des assets" },
    ],
    coverImage: "/images/show-tech-holo-keynote.jpg",
    gallery: [
      {
        src: "/images/show-tech-holo-keynote.jpg",
        alt: "Révélation holographique lors d'une keynote",
        caption: "L'objet apparaît avant d'être saisi",
        sceneTag: "Keynote",
      },
      {
        src: "/images/cat-tech-shows.jpg",
        alt: "Scène technologique de révélation",
        caption: "Chiffres clés inscrits dans le volume",
        sceneTag: "Data",
      },
    ],
    videoPreviewCaption:
      "Filage presse : apparition, éclaté, prise en main réelle.",
    videoPreviewDuration: "0:44",
    featured: true,
    provider: LABORATOIRE_HELIOS,
  }),
  defineShow({
    slug: "automata-symphonie",
    title: "Automata Symphonie",
    subtitle: "Bras lumineux et micro-drones",
    category: "spectacles-technologiques",
    shortDescription:
      "Pour conventions et galas : des bras lumineux et un essaim indoor jouent la même partition, du lever de rideau au toast.",
    experienceDescription:
      "Les bras dessinent une architecture de lumière au-dessus de la scène pendant que les micro-drones portent le motif de la marque. Tout est silencieux assez pour laisser parler un dirigeant entre deux tableaux.",
    highlights: [
      "Bras robotiques lumineux et drones indoor",
      "Partition originale de 8 minutes",
      "Pauses prévues pour les prises de parole",
      "Un directeur de production unique",
    ],
    pricingMode: "from_price",
    priceFromEur: 27500,
    budgetTier: "prestige",
    durationLabel: "8 à 10 minutes",
    audienceMin: 100,
    audienceMax: 2500,
    audienceLabel: "100 à 2 500 invités",
    eventTypes: ["entreprise", "gala-prive", "lancement-produit"],
    coverageZone: "France & Europe",
    leadTimeDays: 21,
    setupTime: "1 journée de montage et filage",
    indoorOutdoor: "Intérieur",
    technicalSpecs: [
      { label: "Scène", value: "Plateau ou piste, hauteur libre dès 7 m" },
      { label: "Robots", value: "2 à 6 bras lumineux selon la largeur" },
      { label: "Drones", value: "Essaim indoor dans un volume balisé" },
      { label: "Son", value: "Départ régie ou orchestre, timecode" },
    ],
    coverImage: "/images/show-tech-light-dance.jpg",
    gallery: [
      {
        src: "/images/show-tech-light-dance.jpg",
        alt: "Danse de lumière robotisée sur une scène",
        caption: "Les bras ouvrent la symphonie",
        sceneTag: "Scène",
      },
      {
        src: "/images/show-drone-indoor.jpg",
        alt: "Micro-drones au-dessus d'une scène indoor",
        caption: "L'essaim reprend le motif des bras",
        sceneTag: "Essaim",
      },
      {
        src: "/images/cat-tech-shows.jpg",
        alt: "Tableau technologique de gala",
        caption: "Noir complet avant le toast",
        sceneTag: "Final",
      },
    ],
    videoPreviewCaption:
      "Filage de convention : bras, essaim, silence pour le discours.",
    videoPreviewDuration: "0:38",
    featured: false,
    provider: LABORATOIRE_HELIOS,
  }),
  defineShow({
    slug: "scene-augmentee",
    title: "Scène Augmentée",
    subtitle: "Keynote lumière et tracking",
    category: "spectacles-technologiques",
    shortDescription:
      "La scène suit l'orateur : lumière, mots et silhouettes se calent sur ses déplacements pour une keynote nette et filmable.",
    experienceDescription:
      "Un tracking discret relie le présentateur aux projecteurs et à un écran de sol. Les slides ne sont plus un rectangle derrière lui : elles l'accompagnent, puis s'effacent quand il s'arrête.",
    highlights: [
      "Tracking orateur sans marqueur visible",
      "Mots et silhouettes au sol et en fond",
      "Compatible captation multicam",
      "Filage avec votre présentateur",
    ],
    pricingMode: "from_price",
    priceFromEur: 16500,
    budgetTier: "signature",
    durationLabel: "20 à 40 minutes de conduite",
    audienceMin: 50,
    audienceMax: 2000,
    audienceLabel: "50 à 2 000 spectateurs",
    eventTypes: ["entreprise", "lancement-produit", "inauguration"],
    coverageZone: "France, Belgique, Suisse, Luxembourg",
    leadTimeDays: 14,
    setupTime: "Veille ou matin même",
    indoorOutdoor: "Intérieur",
    technicalSpecs: [
      { label: "Plateau", value: "Scène ou estrade, fond sombre de préférence" },
      { label: "Tracking", value: "Caméras discrètes, aucun costume spécial" },
      { label: "Contenu", value: "Habillage de vos slides, pas de refonte éditoriale" },
      { label: "Régie", value: "Un opérateur pendant toute la prise de parole" },
    ],
    coverImage: "/images/cat-tech-shows.jpg",
    gallery: [
      {
        src: "/images/cat-tech-shows.jpg",
        alt: "Scène de keynote augmentée",
        caption: "La lumière suit le présentateur",
        sceneTag: "Tracking",
      },
      {
        src: "/images/show-tech-holo-keynote.jpg",
        alt: "Keynote technologique en pénombre",
        caption: "Les mots quittent l'écran pour le sol",
        sceneTag: "Sol",
      },
    ],
    videoPreviewCaption: "Répétition : l'orateur traverse la scène, les mots suivent.",
    videoPreviewDuration: "0:24",
    featured: false,
    provider: LABORATOIRE_HELIOS,
  }),
];

const showsBySlug = new Map(SHOWS.map((show) => [show.slug, show]));

export function getShowBySlug(slug: string): Show | undefined {
  return showsBySlug.get(slug);
}

export function getFeaturedShows(): Show[] {
  return SHOWS.filter((show) => show.featured);
}

export function getRelatedShows(show: Show, limit = 3): Show[] {
  const sameCategory = SHOWS.filter(
    (candidate) =>
      candidate.slug !== show.slug && candidate.category === show.category
  );
  const otherCategories = SHOWS.filter(
    (candidate) =>
      candidate.slug !== show.slug && candidate.category !== show.category
  );
  return [...sameCategory, ...otherCategories].slice(0, limit);
}
