export interface NavLink {
  label: string;
  href: string;
}

export interface ExtensionCard {
  id: string;
  name: string;
  description: string;
  icon: string;
  web: string;
  category: "Productivity" | "Engineering" | "Design" | "Writing";
  accent: string;
}

export interface Testimonial {
  name: string;
  handle: string;
  title: string;
  avatar: string;
}

export interface YoutubeVideo {
  id: string;
  title: string;
  thumbnail: string;
}

export interface FooterColumn {
  heading: string;
  links: { label: string; href: string; external?: boolean }[];
}

export interface FeatureWallItem {
  title: string;
  image: string;
}
