import type { ReactElement } from "react";

export type IconName =
  | "plus"
  | "trash"
  | "logout"
  | "calendar"
  | "bold"
  | "italic"
  | "heading"
  | "bulletList"
  | "orderedList"
  | "undo"
  | "redo";

interface IconProps {
  name: IconName;
  size?: number;
}

const PATHS: Record<IconName, ReactElement> = {
  plus: <path d="M12 5v14M5 12h14" />,
  trash: (
    <>
      <path d="M4 7h16M10 11v6M14 11v6" />
      <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </>
  ),
  logout: (
    <>
      <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
      <path d="M10 16l-4-4 4-4M6 12h10" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="3" />
      <path d="M8 3v4M16 3v4M4 10h16" />
    </>
  ),
  bold: <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" />,
  italic: <path d="M14 5h-4M14 19h-4M14 5l-4 14" />,
  heading: <path d="M6 5v14M18 5v14M6 12h12" />,
  bulletList: (
    <>
      <path d="M10 7h10M10 12h10M10 17h10" />
      <circle cx="5" cy="7" r="1.2" />
      <circle cx="5" cy="12" r="1.2" />
      <circle cx="5" cy="17" r="1.2" />
    </>
  ),
  orderedList: (
    <>
      <path d="M10 7h10M10 12h10M10 17h10" />
      <path d="M4 5.5l1.5-1V9M3.8 14.2a1.6 1.6 0 0 1 2.9.9c0 1.2-2.9 1.9-2.9 3.4h3" />
    </>
  ),
  undo: <path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />,
  redo: <path d="M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />,
};

/** Small line icons drawn for this app. They are decorative, so screen readers skip them. */
export const Icon = ({ name, size = 18 }: IconProps): ReactElement => (
  <svg
    className="icon"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    {PATHS[name]}
  </svg>
);

interface BrandLogoProps {
  size?: number;
}

/** The Pagebloom mark: a folded page with a small coral bloom. */
export const BrandLogo = ({ size = 36 }: BrandLogoProps): ReactElement => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <rect x="6" y="6" width="52" height="52" rx="16" className="logo-tile" />
    <path d="M22 18h14l8 8v20a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V22a4 4 0 0 1 4-4z" fill="#FFFDF8" />
    <path d="M36 18v6a2 2 0 0 0 2 2h6" fill="#CFCBE6" />
    <path d="M24 34h14M24 40h10" stroke="#9DA3D4" strokeWidth="3" strokeLinecap="round" />
    <circle cx="44" cy="44" r="9" className="logo-bloom" />
    <path
      d="M44 38.5c1 2.4 2.2 3.6 4.5 4.5-2.3 1-3.5 2.2-4.5 4.5-1-2.3-2.2-3.5-4.5-4.5 2.3-.9 3.5-2.1 4.5-4.5z"
      fill="#FFFDF8"
    />
  </svg>
);
