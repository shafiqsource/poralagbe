import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import logo from "@/assets/logo.png";

export function Header() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });

  const link = (to: string, label: string) => (
    <Link
      to={to}
      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
        path === to ? "bg-primary/10 text-primary" : "text-foreground/70 hover:text-foreground hover:bg-secondary"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-background/80 border-b">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <img
            src={logo}
            alt="Porte Hobee"
            className="w-10 h-10 object-contain"
          />
          <span className="font-display text-lg font-bold">Porte Hobee</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {user && link("/dashboard", "ড্যাশবোর্ড")}
          {user && link("/courses", "কোর্স")}
          {link("/leaderboard", "লিডারবোর্ড")}
          {user && link("/profile", "প্রোফাইল")}
          {isAdmin && link("/admin", "অ্যাডমিন")}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link
                to="/profile"
                className="block"
                aria-label="প্রোফাইল"
                title="প্রোফাইল"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="w-9 h-9 rounded-full object-cover border hover:ring-2 hover:ring-primary transition"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div
                    className="w-9 h-9 rounded-full grid place-items-center text-primary-foreground text-sm font-bold hover:ring-2 hover:ring-primary transition"
                    style={{ background: "var(--gradient-primary)" }}
                  >
                    {user.name?.[0]?.toUpperCase() || "U"}
                  </div>
                )}
              </Link>
              <button
                onClick={async () => {
                  await logout();
                  toast.success("লগআউট হয়েছে");
                  navigate({ to: "/" });
                }}
                className="text-sm px-3 py-2 rounded-lg border hover:bg-secondary transition-colors"
              >
                লগআউট
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm px-3 py-2 rounded-lg hover:bg-secondary">
                লগইন
              </Link>
              <Link
                to="/signup"
                className="text-sm px-4 py-2 rounded-lg text-primary-foreground font-medium"
                style={{ background: "var(--gradient-primary)", boxShadow: "var(--shadow-soft)" }}
              >
                শুরু করো
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
