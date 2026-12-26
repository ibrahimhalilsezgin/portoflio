"use client";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
export default function Login() {
  const [show, toggle] = useState(false),
    [error, report] = useState(""),
    [busy, wait] = useState(false);
  return (
    <main className="gate">
      <div className="login-art">
        <div className="signature">
          İbrahim Halil <em>Sezgin</em>
        </div>
        <div className="engraving" aria-hidden="true" />
        <p>İstanbul, Türkiye</p>
      </div>
      <section className="entry">
        <Link href="/" className="back">
          <ArrowLeft size={16} /> Portföye dön
        </Link>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            wait(true);
            report("");
            try {
              const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(
                  Object.fromEntries(new FormData(e.currentTarget)),
                ),
              });
              if (res.ok) {
                window.location.replace("/admin");
                return;
              }
              report((await res.json()).error);
            } catch {
              report("Bağlantı kurulamadı. Tekrar deneyin.");
            }
            wait(false);
          }}
        >
          <h1>Yönetici girişi</h1>
          <p>Portföyü ve yazıları yönetmek için giriş yapın.</p>
          <label htmlFor="email">E-posta adresi</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            placeholder="ad@ornek.com"
            required
          />
          <label htmlFor="password">Parola</label>
          <div className="pw">
            <input
              id="password"
              name="password"
              type={show ? "text" : "password"}
              required
              autoComplete="current-password"
            />
            <button
              aria-label={show ? "Parolayı gizle" : "Parolayı göster"}
              type="button"
              onClick={() => toggle(!show)}
            >
              {show ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
          <button className="solid" disabled={busy}>
            {busy ? "Kontrol ediliyor…" : "Giriş yap"}
            <ArrowRight size={18} />
          </button>
        </form>
      </section>
    </main>
  );
}
