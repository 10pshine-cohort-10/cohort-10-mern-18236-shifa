import type { ReactElement } from "react";
import { BrandLogo, Icon } from "./Icon";

interface DashboardHeaderProps {
  name: string;
  email: string;
  isLoggingOut: boolean;
  onLogout: () => void;
}

/** Top bar: app brand, the logged-in user's details and the logout button. */
const DashboardHeader = ({
  name,
  email,
  isLoggingOut,
  onLogout,
}: DashboardHeaderProps): ReactElement => (
  <header className="dashboard-header">
    <div className="brand">
      <BrandLogo size={36} />
      <span className="brand-name">Pagebloom</span>
    </div>
    <div className="dashboard-account">
      <div className="dashboard-user">
        <span className="avatar" aria-hidden="true">
          {Array.from(name.trim())[0]?.toUpperCase() ?? "?"}
        </span>
        <div className="dashboard-user-text">
          <h1>{name}</h1>
          <p>{email}</p>
        </div>
      </div>
      <button type="button" className="button button-ghost" onClick={onLogout} disabled={isLoggingOut}>
        <Icon name="logout" />
        <span>{isLoggingOut ? "Logging out..." : "Log out"}</span>
      </button>
    </div>
  </header>
);

export default DashboardHeader;
