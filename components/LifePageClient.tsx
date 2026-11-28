"use client";

import Link from "next/link";
import WorldMapClient from "@/components/WorldMapClient";
import FootballGames from "@/components/games/FootballGames";
import { useLanguage } from "@/components/LanguageContext";
import { content } from "@/lib/content";

export default function LifePageClient() {
  const { lang } = useLanguage();
  const t = content[lang].life;

  return (
    <div className="max-w-2xl mx-auto px-6 py-14 sm:py-20">
      <div className="flex items-baseline justify-between mb-8">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">{t.pageHeading}</h1>
        <Link href="/#life" className="text-sm text-gray-400 dark:text-gray-500 hover:text-barca-blue transition-colors">
          {t.pageBack}
        </Link>
      </div>
      {/* Football mini games: folded away until a visitor opens them */}
      <div className="mb-10">
        <FootballGames />
      </div>
      {/* Travel */}
      <section className="mb-14">
        <h2 className="font-serif text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">{t.travelHeading}</h2>
        <p className="text-gray-400 dark:text-gray-500 text-xs tracking-widest uppercase mb-1">{t.travelSubtitle}</p>
        <div className="-mx-6 sm:-mx-16 md:-mx-32">
          <WorldMapClient />
        </div>
        <p className="text-sm text-gray-400 dark:text-gray-500 mt-6 italic text-center">{t.wip}</p>
      </section>
    </div>
  );
}
