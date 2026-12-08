import { sectionEyebrow, type HomeSectionId } from "../home-sections";

export function SectionEyebrow({ section }: { section: HomeSectionId }) {
  return <p className="eyebrow folio-chapter">{sectionEyebrow(section)}</p>;
}
