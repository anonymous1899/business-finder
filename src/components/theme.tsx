"use client";
import { Moon, Sun } from "lucide-react";
import { useState } from "react";
export function Theme() {
  const [dark, setDark] = useState(false);
  return (
    <button
      className="icon-button"
      aria-label="Toggle color theme"
      onClick={() => {
        setDark(!dark);
        document.documentElement.dataset.theme = dark ? "light" : "dark";
      }}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
