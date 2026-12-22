"use client";

import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/lib/projects";
import { useLanguage } from "@/components/LanguageContext";
import { content } from "@/lib/content";

// Detail text is plain paragraphs separated by blank lines. Two optional markers:
// a paragraph starting with "## " is a section heading, and **text** is bold.
// A literal "**" therefore cannot appear in detail text.
function renderInline(text: string) {
  // split() with one capture group puts the matched **bold** pieces at odd indexes
  return text.split(/(\*\*\S(?:[^*]*\S)?\*\*)/g).map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-gray-700 dark:text-gray-200">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    )
  );
}

export default function ProjectDetailClient({ project }: { project: Project }) {
  const { lang } = useLanguage();
  const t = content[lang].projects;

  return (
    <div className="max-w-2xl mx-auto px-6 py-14 sm:py-20">
      <Link href="/projects" className="text-sm text-gray-400 dark:text-gray-500 hover:text-barca-blue transition-colors mb-8 inline-block">
        {t.allProjectsBack}
      </Link>

      <h1 className="font-serif text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100 mt-4 mb-1">
        {(lang === "zh" && project.title_zh) ? project.title_zh : project.title}
      </h1>
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">{project.period}</p>

      <div className="flex flex-wrap gap-2 mb-8">
        {project.tags.map((tag) => (
          <span key={tag} className="px-3 py-1 text-xs tracking-wide rounded-full border text-barca-blue border-barca-blue/30 bg-barca-blue/5">
            {tag}
          </span>
        ))}
      </div>

      <div className="space-y-4 text-gray-500 dark:text-gray-400 leading-relaxed text-sm mb-10">
        {((lang === "zh" && project.detail_zh) ? project.detail_zh : project.detail)
          .split("\n\n").map((para, i) =>
            para.startsWith("## ") ? (
              <h2 key={i} className="font-serif text-lg font-semibold text-gray-900 dark:text-gray-100 pt-4">
                {para.slice(3)}
              </h2>
            ) : (
              <p key={i}>{renderInline(para)}</p>
            )
          )}
      </div>

      {project.images && project.images.length > 0 && (
        <div className="space-y-6 mb-10">
          {project.images.map((img, i) => (
            <div key={i} className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6">
              <Image
                src={img.src}
                alt={img.caption}
                width={160}
                height={200}
                className="rounded border border-gray-100 dark:border-gray-700 object-cover shrink-0 w-full sm:w-auto"
              />
              <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                {(lang === "zh" && img.caption_zh) ? img.caption_zh : img.caption}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {project.href && (
          <a
            href={project.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block px-6 py-2.5 bg-barca-blue text-white dark:text-gray-950 text-sm tracking-wide rounded hover:bg-barca-blue-hover transition-colors"
          >
            {t.viewProject}
          </a>
        )}
        {project.reportHref && (
          <a
            href={project.reportHref}
            target="_blank"
            rel="noopener noreferrer"
            // The report is the main link when a project has no repository or page to point to
            className={
              project.href
                ? "inline-block px-6 py-2.5 text-gray-600 dark:text-gray-300 text-sm tracking-wide rounded border border-gray-200 dark:border-gray-600 hover:border-barca-blue hover:text-barca-blue transition-colors"
                : "inline-block px-6 py-2.5 bg-barca-blue text-white dark:text-gray-950 text-sm tracking-wide rounded hover:bg-barca-blue-hover transition-colors"
            }
          >
            {project.reportKind === "slides" ? t.viewSlides : t.readReport}
          </a>
        )}
        {project.demoHref && (
          <a
            href={project.demoHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block px-6 py-2.5 text-gray-600 dark:text-gray-300 text-sm tracking-wide rounded border border-gray-200 dark:border-gray-600 hover:border-barca-blue hover:text-barca-blue transition-colors"
          >
            {t.tryDemo}
          </a>
        )}
      </div>
    </div>
  );
}
