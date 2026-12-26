"use client";
import { useRef, useState } from "react";
export default function CopyCode({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLPreElement>(null);
  const [label, set] = useState("Kopyala");
  return (
    <div className="snippet">
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(ref.current?.textContent || "");
            set("Kopyalandı");
          } catch {
            set("Metni seçip kopyalayın");
          }
          setTimeout(() => set("Kopyala"), 2200);
        }}
      >
        {label}
      </button>
      <pre ref={ref}>{children}</pre>
    </div>
  );
}
