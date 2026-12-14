// Links shown in the site header and the phone menu (social pages, email, phone).
// Default content, used until the owner saves changes in /admin/links.

export const LINK_KINDS = {
  facebook: { name: "Facebook", hint: "https://www.facebook.com/your-page" },
  instagram: { name: "Instagram", hint: "https://www.instagram.com/your-name" },
  youtube: { name: "YouTube", hint: "https://www.youtube.com/@your-channel" },
  tiktok: { name: "TikTok", hint: "https://www.tiktok.com/@your-name" },
  linkedin: { name: "LinkedIn", hint: "https://www.linkedin.com/company/your-company" },
  x: { name: "X (Twitter)", hint: "https://x.com/your-name" },
  email: { name: "Email", hint: "you@example.com" },
  phone: { name: "Phone", hint: "(215) 555-0123" },
  website: { name: "Other website", hint: "https://example.com" },
} as const;

export type LinkKind = keyof typeof LINK_KINDS;

export type SiteLink = {
  id: string;
  kind: LinkKind;
  label: string; // what visitors see, e.g. "Facebook"
  url: string; // https://…, mailto:… or tel:…
};

export const links: SiteLink[] = [
  { id: "facebook", kind: "facebook", label: "Facebook", url: "https://www.facebook.com/" },
];

// How many links fit as icons in the header; the phone menu lists them all.
export const HEADER_LINK_LIMIT = 3;

// The address as the owner typed it (without mailto:/tel:), for the edit form.
export function displayAddress(link: Pick<SiteLink, "url">) {
  return link.url.replace(/^(mailto|tel):/, "");
}
