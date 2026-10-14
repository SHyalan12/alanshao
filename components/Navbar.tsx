"use client";

import { useState } from "react";
import { useLanguage } from "@/components/LanguageContext";
import { content } from "@/lib/content";
import type { Lang } from "@/lib/content";
import { setTheme } from "@/lib/theme";
import { useTheme } from "@/lib/useTheme";

function LanguageToggle({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="relative flex items-center bg-gray-100 dark:bg-gray-800 rounded-full p-0.5 text-xs shrink-0">
      <div
        className="absolute top-0.5 bottom-0.5 w-[calc(50%-2px)] bg-barca-blue rounded-full transition-transform duration-200 ease-in-out"
        style={{ transform: lang === "en" ? "translateX(2px)" : "translateX(calc(100% + 2px))" }}
      />
      <button
        onClick={() => setLang("en")}
        className={`relative z-10 px-3 py-1 rounded-full transition-colors duration-200 ${lang === "en" ? "text-white dark:text-gray-950" : "text-gray-400 dark:text-gray-500 hover:text-gray-500 dark:hover:text-gray-400"}`}
      >
        EN
      </button>
      <button
        onClick={() => setLang("zh")}
        className={`relative z-10 px-3 py-1 rounded-full transition-colors duration-200 ${lang === "zh" ? "text-white dark:text-gray-950" : "text-gray-400 dark:text-gray-500 hover:text-gray-500 dark:hover:text-gray-400"}`}
      >
        中
      </button>
    </div>
  );
}

function ThemeToggle({ toDark, toLight }: { toDark: string; toLight: string }) {
  const theme = useTheme();

  return (
    <button
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      aria-label={theme === "dark" ? toLight : toDark}
      className="p-1.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-barca-blue transition-colors shrink-0"
    >
      {/* Icons switch on the CSS class, so the right one shows from the first paint */}
      <svg className="dark:hidden" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
      <svg className="hidden dark:block" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="5" />
        <line x1="12" y1="1" x2="12" y2="3" />
        <line x1="12" y1="21" x2="12" y2="23" />
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
        <line x1="1" y1="12" x2="3" y2="12" />
        <line x1="21" y1="12" x2="23" y2="12" />
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
      </svg>
    </button>
  );
}

export default function Navbar() {
  const { lang, setLang } = useLanguage();
  const t = content[lang].nav;
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    { href: "/#about", label: t.about },
    { href: "/projects", label: t.projects },
    { href: "/life", label: t.life },
    { href: "/#contact", label: t.contact },
  ];

  return (
    <header className="sticky top-0 z-10 bg-white/70 dark:bg-night/70 backdrop-blur-sm">
      <nav className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
        {/* Logo */}
        <div>
          <a href="/" className="font-serif text-xl font-bold text-gray-900 dark:text-gray-100 leading-tight hover:text-barca-blue transition-colors">
            {t.logo}
          </a>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 hidden sm:block">{t.subtitle}</p>
        </div>

        {/* Desktop nav */}
        <div className="hidden sm:flex items-center gap-8">
          <ul className="flex gap-8">
            {links.map(({ href, label }) => (
              <li key={href}>
                <a href={href} className="text-sm text-gray-500 dark:text-gray-400 hover:text-barca-red tracking-wide transition-colors">
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <LanguageToggle lang={lang} setLang={setLang} />
            <ThemeToggle toDark={t.themeToDark} toLight={t.themeToLight} />
          </div>
        </div>

        {/* Mobile: toggles + hamburger */}
        <div className="flex sm:hidden items-center gap-2">
          <LanguageToggle lang={lang} setLang={setLang} />
          <ThemeToggle toDark={t.themeToDark} toLight={t.themeToLight} />
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
            className="p-1 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
          >
            {menuOpen ? (
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="4" y1="4" x2="16" y2="16" />
                <line x1="16" y1="4" x2="4" y2="16" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="3" y1="6" x2="17" y2="6" />
                <line x1="3" y1="10" x2="17" y2="10" />
                <line x1="3" y1="14" x2="17" y2="14" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      {/* Mobile dropdown menu */}
      {menuOpen && (
        <div className="sm:hidden border-t border-gray-100 dark:border-gray-700 bg-white/95 dark:bg-night/95 backdrop-blur-sm px-6 py-4">
          <ul className="space-y-1">
            {links.map(({ href, label }) => (
              <li key={href}>
                <a
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  className="block text-sm text-gray-500 dark:text-gray-400 hover:text-barca-red tracking-wide transition-colors py-2"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}
