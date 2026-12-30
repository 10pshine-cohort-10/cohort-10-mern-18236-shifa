import type { ReactElement } from "react";
import { useAuth } from "../hooks/useAuth";

const DashboardPage = (): ReactElement => {
  const { user } = useAuth();
  return (
    <main className="dashboard-page">
      <h1>Dashboard</h1>
      <p>Welcome, {user?.name ?? "there"}!</p>
    </main>
  );
};

export default DashboardPage;