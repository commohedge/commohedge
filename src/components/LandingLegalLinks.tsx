import { Link } from "react-router-dom";
import { openConsentPreferences } from "@/lib/landing-consent";

type Props = {
  className?: string;
  linkClassName?: string;
  separatorClassName?: string;
  showManage?: boolean;
};

const defaultLink =
  "font-headline text-[10px] uppercase tracking-widest text-[#8c947b] transition-colors hover:text-[#aef833]";

const Sep = ({ className }: { className: string }) => (
  <span className={className} aria-hidden>
    ·
  </span>
);

/**
 * Terms · Privacy · Cookies · Disclosure · Manage preferences — marketing footers.
 */
export function LandingLegalLinks({
  className = "flex flex-wrap items-center gap-x-3 gap-y-2",
  linkClassName = defaultLink,
  separatorClassName = "text-[#424a35]",
  showManage = true,
}: Props) {
  return (
    <nav aria-label="Legal" className={className}>
      <Link to="/terms" className={linkClassName}>
        Terms
      </Link>
      <Sep className={separatorClassName} />
      <Link to="/privacy" className={linkClassName}>
        Privacy
      </Link>
      <Sep className={separatorClassName} />
      <Link to="/cookies" className={linkClassName}>
        Cookies
      </Link>
      <Sep className={separatorClassName} />
      <Link to="/disclosure" className={linkClassName}>
        Disclosure
      </Link>
      {showManage ? (
        <>
          <Sep className={separatorClassName} />
          <button type="button" onClick={() => openConsentPreferences()} className={linkClassName}>
            Manage preferences
          </button>
        </>
      ) : null}
    </nav>
  );
}
