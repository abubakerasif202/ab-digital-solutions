import { homeSections, sectionNumber, type HomeSectionId } from "../home-sections";

export function SectionEyebrow({ section }: { section: HomeSectionId }) {
  const label = homeSections.find((entry) => entry.id === section)?.label ?? "";
  return (
    <p className="eyebrow folio-chapter">
      <span>
        <span aria-hidden="true">{`${sectionNumber(section)} / `}</span>
        {label}
      </span>
    </p>
  );
}
