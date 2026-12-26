"use client";

import { useState, useEffect, useSyncExternalStore, Children } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}
export function Navigation({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const dark = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem("theme") === "dark",
    () => false,
  );
  useEffect(() => {
    document.documentElement.classList.toggle("dark-mode", dark);
  }, [dark]);
  return (
    <div
      className="navigation"
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <nav
        aria-label="Ana menü"
        id="links"
        className={open ? "expanded" : ""}
        onClick={() => setOpen(false)}
      >
        {children}
      </nav>
      <button
        aria-label={dark ? "Açık temaya geç" : "Koyu temaya geç"}
        onClick={() => {
          localStorage.setItem("theme", dark ? "light" : "dark");
          window.dispatchEvent(new Event("storage"));
        }}
      >
        {dark ? <Sun size={19} /> : <Moon size={19} />}
      </button>
      <button
        className="menu"
        aria-controls="links"
        aria-expanded={open}
        aria-label="Menü"
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
    </div>
  );
}

export function Feedback() {
  const [status, setStatus] = useState("");
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        setStatus("Gönderiliyor…");
        try {
          const res = await fetch("/api/comment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.fromEntries(new FormData(form))),
          });
          if (!res.ok) throw Error();
          form.reset();
          setStatus("Teşekkürler. Yorumunuz onaylandıktan sonra yayınlanacak.");
        } catch {
          setStatus("Yorum gönderilemedi. Lütfen tekrar deneyin.");
        }
      }}
    >
      <label>
        Adınız
        <input name="name" required maxLength={90} />
      </label>
      <label>
        Unvanınız (isteğe bağlı)
        <input name="role" maxLength={100} />
      </label>
      <label>
        Yorumunuz
        <textarea name="content" required maxLength={1500} />
      </label>
      <button className="primary" disabled={status === "Gönderiliyor…"}>
        Yorumu gönder
      </button>
      <p role="status">{status}</p>
    </form>
  );
}

export function Activity({ username }: { username: string }) {
  const [summary, setSummary] = useState("");
  return (
    <details
      id="stats"
      onToggle={async (e) => {
        if (!e.currentTarget.open || summary) return;
        try {
          const res = await fetch(
            "https://api.github.com/users/" + encodeURIComponent(username),
          );
          if (!res.ok) throw Error();
          const data = await res.json();
          setSummary(
            data.public_repos +
              " açık depo · " +
              data.followers +
              " takipçi · " +
              data.public_gists +
              " herkese açık Gist",
          );
        } catch {
          setSummary("İstatistikler şu an alınamadı.");
        }
      }}
    >
      <summary>GitHub etkinliği</summary>
      <p>{summary || "Yükleniyor…"}</p>
      <a href={"https://github.com/" + username + "?tab=repositories"}>
        Kod depolarını incele ↗
      </a>
    </details>
  );
}

export function WorkList({
  categories,
  children,
}: {
  categories: string[][];
  children: React.ReactNode;
}) {
  const [filter, setFilter] = useState("");
  const types = Array.from(new Set(categories.flat()));
  return (
    <>
      <div className="sectionTitle">
        <h2>Projeler</h2>
        {types.length > 1 && (
          <div className="filters" role="group" aria-label="Proje türü">
            {["", ...types].map((t) => (
              <button
                key={t}
                aria-pressed={filter === t}
                onClick={() => setFilter(t)}
              >
                {t === "saas"
                  ? "SaaS"
                  : t === "web"
                    ? "Web"
                    : t.toUpperCase() || "Tümü"}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="works">
        {Children.toArray(children).filter(
          (_, i) => !filter || categories[i]?.includes(filter),
        )}
      </div>
    </>
  );
}
