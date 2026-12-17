import { execFileSync, type ExecFileSyncOptionsWithStringEncoding } from "node:child_process";
import type { MetadataRoute } from "next";
import { siteConfig } from "./site-config";
import { servicePages } from "./services/service-data";
import { allLandingPages, landingPath } from "./services/landing-data";
import { projects } from "./project-data";

const gitOptions: ExecFileSyncOptionsWithStringEncoding = {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "ignore"],
  timeout: 2000,
  windowsHide: true,
};

/** Do not date pages from the synthetic root of a shallow checkout. */
function hasContentHistory(): boolean {
  try {
    return execFileSync("git", ["rev-parse", "--is-shallow-repository"], gitOptions).trim() === "false";
  } catch {
    return false;
  }
}

function contentCommitDate(file: string): string | undefined {
  try {
    const date = execFileSync("git", ["log", "-1", "--format=%cs", "--", file], gitOptions).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined;
  } catch {
    return undefined;
  }
}

export default function sitemap(): MetadataRoute.Sitemap {
  const useGitDates = hasContentHistory();
  return [
    {
      url: siteConfig.url,
      lastModified: useGitDates ? contentCommitDate("app/agency-home.tsx") : undefined,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${siteConfig.url}/studio`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${siteConfig.url}/work`,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${siteConfig.url}/experience`,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    // A shared registry's commit date cannot date each case study independently.
    ...projects.map(({ slug }) => ({
      url: `${siteConfig.url}/work/${slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    {
      url: `${siteConfig.url}/services`,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    },
    ...servicePages.map(({ slug }) => ({
      url: `${siteConfig.url}/services/${slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    // Audience and location pages under /services, and long-form guides under /guides.
    ...allLandingPages.map((page) => ({
      url: `${siteConfig.url}${landingPath(page)}`,
      lastModified: page.lastModified,
      changeFrequency: "monthly" as const,
      priority: page.kind === "guide" ? 0.6 : 0.7,
    })),
    {
      url: `${siteConfig.url}/about`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    {
      url: `${siteConfig.url}/contact`,
      changeFrequency: "yearly" as const,
      priority: 0.7,
    },
    {
      url: `${siteConfig.url}/privacy`,
      lastModified: useGitDates ? contentCommitDate("app/privacy/page.tsx") : undefined,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
  ];
}
