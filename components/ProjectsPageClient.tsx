"use client";

import Link from "next/link";
import { sortedProjects } from "@/lib/projects";
import { useLanguage } from "@/components/LanguageContext";
import { content } from "@/lib/content";

export default function ProjectsPageClient() {
  const { lang } = useLanguage();
  const t = content[lang].projects;

  return (
    <div className="max-w-2xl mx-auto px-6 py-14 sm:py-20">
      <div className="flex items-baseline justify-between mb-2">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">{t.allHeading}</h1>
        <Link href="/#projects" className="text-sm text-gray-400 dark:text-gray-500 hover:text-barca-blue transition-colors">
          {t.back}
        </Link>
      </div>
      <p className="text-xs text-gray-400 dark:text-gray-500 mb-8">{t.sortedChronologically}</p>
      <div className="space-y-4">
        {sortedProjects.map((project) => (
          <Link
            key={project.slug}
            href={`/projects/${project.slug}`}
            className="block p-6 bg-white/60 dark:bg-white/5 backdrop-blur-sm border border-gray-100 dark:border-gray-700 rounded-lg hover:border-gray-300 dark:hover:border-gray-500 hover:bg-white/80 dark:hover:bg-white/10 transition-all group"
          >
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between mb-1 gap-0.5 sm:gap-0">
              <h2 className="font-serif text-lg font-semibold text-gray-900 dark:text-gray-100 group-hover:text-barca-red transition-colors">
                {(lang === "zh" && project.title_zh) ? project.title_zh : project.title} →
              </h2>
              <span className="text-xs text-gray-400 dark:text-gray-500 sm:ml-4 shrink-0">{project.period}</span>
            </div>
            <p className="text-gray-400 dark:text-gray-500 text-sm mb-4 leading-relaxed">
              {(lang === "zh" && project.description_zh) ? project.description_zh : project.description}
            </p>
            <div className="flex flex-wrap gap-2">
              {project.tags.map((tag) => (
                <span key={tag} className="px-2 py-0.5 text-xs text-gray-400 dark:text-gray-500 border border-gray-100 dark:border-gray-700 rounded-full">
                  {tag}
                </span>
              ))}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
