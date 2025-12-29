import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";

const NotFound = () => {
  const location = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    // Avoid noisy logs in production; keep as debug signal during development.
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  const href = user ? "/dashboard" : "/auth";
  const label = user ? "Voltar ao Dashboard" : "Ir para Login";

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted">
      <section className="text-center">
        <h1 className="mb-4 text-4xl font-bold">404</h1>
        <p className="mb-4 text-xl text-muted-foreground">
          Opa! Página não encontrada
        </p>
        <Link to={href} className="text-primary underline hover:text-primary/90">
          {label}
        </Link>
      </section>
    </main>
  );
};

export default NotFound;
