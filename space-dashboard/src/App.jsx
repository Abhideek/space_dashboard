import { useState, useEffect } from "react";
import Login from "./Login";
import SpaceDashboard from "./SpaceDashboard";

export default function App() {
  const [user, setUser] = useState(null);

  // Persist login across page refresh
  useEffect(() => {
    const saved = localStorage.getItem("space_user");
    if (saved) setUser(JSON.parse(saved));
  }, []);

  const handleLogin = (userData) => {
    localStorage.setItem("space_user", JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem("space_user");
    setUser(null);
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return <SpaceDashboard user={user} onLogout={handleLogout} />;
}