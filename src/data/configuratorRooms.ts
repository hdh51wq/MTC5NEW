import type { LocalizedText } from "@/types/content";

const lt = (fr: string, en: string): LocalizedText => ({ fr, en });

export type ConfiguratorRoomId =
  | "kitchen"
  | "bathroom"
  | "livingRoom"
  | "furniture"
  | "edgeProfiles";

export interface ConfiguratorRoom {
  id: ConfiguratorRoomId;
  image: string;
  name: LocalizedText;
  description: LocalizedText;
  bullets: LocalizedText[];
}

export const configuratorPopupCopy = {
  title: lt("Configurateur 3D", "3D Configurator"),
  subtitle: lt(
    "Choisissez votre espace à visualiser",
    "Choose your space to visualize",
  ),
  visualizeCta: lt("Configurer en 3D", "Configure in 3D"),
};

// SWAP: Replace placeholder images with final room visuals
export const configuratorRooms: ConfiguratorRoom[] = [
  {
    id: "livingRoom",
    image: "/configurateur/photo-living-room/living-room-2/living-room-2-original.webp",
    name: lt("Salon", "Living Room"),
    description: lt(
      "Créez un espace de vie élégant et raffiné",
      "Create an elegant, refined living space",
    ),
    bullets: [
      lt("Revêtements muraux", "Wall cladding"),
      lt("Cheminées", "Fireplaces"),
      lt("Sols en marbre", "Marble flooring"),
    ],
  },
  {
    id: "kitchen",
    image: "/configurateur/kitchen-reference.webp",
    name: lt("Cuisine", "Kitchen"),
    description: lt(
      "Visualisez votre cuisine de rêve avec nos marbres premium",
      "Visualize your dream kitchen with our premium marbles",
    ),
    bullets: [
      lt("Plans de travail", "Countertops"),
      lt("Crédences", "Backsplashes"),
      lt("Îlots centraux", "Central islands"),
    ],
  },
  {
    id: "bathroom",
    image: "/configurateur/photo-bathroom/bathroom-3/bathroom-3-original.webp",
    name: lt("Salle de Bain", "Bathroom"),
    description: lt(
      "Transformez votre salle de bain en espace de bien-être",
      "Transform your bathroom into a wellness space",
    ),
    bullets: [
      lt("Vasques", "Vanities"),
      lt("Douches", "Showers"),
      lt("Revêtements muraux", "Wall cladding"),
    ],
  },
  {
    id: "furniture",
    image: "/configurateur/furniture-reference.webp",
    name: lt("Tables & Mobilier", "Tables & Furniture"),
    description: lt(
      "Concevez des pièces uniques pour votre intérieur",
      "Design unique pieces for your interior",
    ),
    bullets: [
      lt("Tables à manger", "Dining tables"),
      lt("Tables basses", "Coffee tables"),
      lt("Consoles", "Console tables"),
    ],
  },
  {
    // 2026-11-22: the 5th card — countertop edge profiles. The image
    // is the scene photo itself (the island corner).
    id: "edgeProfiles",
    image: "/configurateur/photo-edge/edge-kitchen-2026.webp",
    name: lt("Bords de Plan de Travail", "Countertop Edge Profiles"),
    description: lt(
      "Choisissez la finition du bord de votre plan de travail",
      "Choose the edge finish for your countertop",
    ),
    bullets: [
      lt("17 profils de bords", "17 edge profiles"),
      lt("2 marbres : Calacatta et Marron Emperador", "2 marbles: Calacatta and Marron Emperador"),
      lt("Aperçu photo réaliste", "Realistic photo preview"),
    ],
  },
];
