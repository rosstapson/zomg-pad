import { useEffect, useState } from "react";
import type { PublicUser } from "@shared/contracts";
import { getCurrentUser } from "./api/client";
import { AuthPage } from "./pages/AuthPage";
import { NotesPage } from "./pages/NotesPage";

export function App() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    void (async () => {
      try {
        const response = await getCurrentUser();

        if (mounted) {
          setUser(response.user);
        }
      } catch {
        if (mounted) {
          setUser(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return <div className="centered-card">Loading your workspace...</div>;
  }

  if (!user) {
    return <AuthPage onAuthenticated={setUser} />;
  }

  return <NotesPage user={user} onLoggedOut={() => setUser(null)} />;
}