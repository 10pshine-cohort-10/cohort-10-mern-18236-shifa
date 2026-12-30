import type { ReactElement } from "react";

interface DashboardHeaderProps {
  name: string;
  email: string;
  isLoggingOut: boolean;
  onLogout: () => void;
}

const DashboardHeader = ({
  name,
  email,
  isLoggingOut,
  onLogout,
}: DashboardHeaderProps): ReactElement => (
  <header className="dashboard-header">
    <div className="dashboard-user">
      <h1>{name}</h1>
      <p>{email}</p>
    </div>
    <button type="button" className="button" onClick={onLogout} disabled={isLoggingOut}>
      {isLoggingOut ? "Logging out..." : "Log out"}
    </button>
  </header>
);

export default DashboardHeader;