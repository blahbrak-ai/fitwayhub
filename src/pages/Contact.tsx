import { useEffect, useState } from "react";
import SectionRenderer, { CmsSection } from "@/components/cms/SectionRenderer";

export default function Contact() {
  const [sections, setSections] = useState<CmsSection[]>([]);

  useEffect(() => {
    fetch("/api/cms/sections/contact")
      .then(r => r.json())
      .then(d => setSections(d.sections || []))
      .catch(() => {});
  }, []);

  return (
    <div style={{ backgroundColor: "var(--bg-primary)" }}>
      {sections.map(s => <SectionRenderer key={s.id} section={s} />)}
    </div>
  );
}
