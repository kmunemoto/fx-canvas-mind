import { Mail } from "lucide-react";
import { useT } from "@/lib/i18n";
import LegalPageLayout from "@/components/LegalPageLayout";

// The legal notice's address (src/test/landing.test.tsx holds every page to the
// same one). A form stood here until 2026-12-27: its button said "sent" and sent
// nothing anywhere (docs §8.175).
const MAIL = "k.munemoto@kyoto-salute.com";

const Contact = () => {
  const t = useT();
  return (
    <LegalPageLayout title={t.contact.title}>
      <p>{t.contact.intro}</p>
      <a href={`mailto:${MAIL}`} className="inline-flex items-center gap-2 text-base font-semibold text-primary">
        <Mail className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="break-all">{MAIL}</span>
      </a>
    </LegalPageLayout>
  );
};

export default Contact;
