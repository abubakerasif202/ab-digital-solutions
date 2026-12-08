import { folioSocialImage } from "../../folio-social-image";
import { findProject, isSoftwareProject } from "../../project-data";

export const alt = "AB Web Studio client case study";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = findProject(slug);
  const name = project?.name ?? "Client work";
  const detail = project
    ? `${project.category} · ${isSoftwareProject(project) ? "Custom software" : "Website"} case study`
    : "Case study";

  return folioSocialImage(size, name, detail, "SELECTED WORK");
}
