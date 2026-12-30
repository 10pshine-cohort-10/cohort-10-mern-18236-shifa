import type { ReactElement } from "react";
import { Outlet } from "react-router-dom";
import { BrandLogo } from "./Icon";

/** Shared frame for the log in and sign up screens: brand, tagline and soft decorations. */
const AuthShell = (): ReactElement => (
  <div className="auth-shell">
    <svg className="decor decor-top" viewBox="0 0 220 200" aria-hidden="true" focusable="false">
      <path d="M10 120c40-60 80-60 120 0s80 60 80 0" />
      <path d="M10 140c40-60 80-60 120 0s80 60 80 0" />
    </svg>
    <svg className="decor decor-sparkle" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <path d="M20 2c2 9 5 12 18 18-13 6-16 9-18 18-2-9-5-12-18-18 13-6 16-9 18-18z" />
    </svg>
    <svg className="decor decor-bottom" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <circle cx="100" cy="100" r="90" />
      <circle cx="100" cy="100" r="62" />
      <circle cx="100" cy="100" r="34" />
    </svg>
    <header className="auth-brand">
      <BrandLogo size={48} />
      <p className="auth-brand-name">Pagebloom</p>
      <p className="auth-brand-tagline">Where small notes grow into big ideas.</p>
    </header>
    <Outlet />
  </div>
);

export default AuthShell;
