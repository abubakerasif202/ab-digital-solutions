import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { demoSlugs, findDemo } from "../catalog";
import { DemoRuntime } from "../_shared/DemoRuntime";

export const dynamicParams = false;

export function generateStaticParams() {
  return demoSlugs.map((app) => ({ app }));
}

export async function generateMetadata({ params }: { params: Promise<{ app: string }> }): Promise<Metadata> {
  const demo = findDemo((await params).app);
  return demo
    ? { title: demo.name, description: `${demo.product}: an interactive AB Web Studio demonstration with fictional data.`, robots: { index: false, follow: false } }
    : {};
}

export default async function DemoPage({ params }: { params: Promise<{ app: string }> }) {
  const demo = findDemo((await params).app);
  if (!demo) notFound();
  return (
    <>
      <noscript>
        <p style={{ padding: 24, color: "#fff", background: "var(--ink)" }}>
          This demonstration needs JavaScript. Return to <a href="/experience" style={{ color: "#d8b77d" }}>Experience Our Work</a>.
        </p>
      </noscript>
      <DemoRuntime slug={demo.slug} />
    </>
  );
}
