import { WebpPicture } from "@/components/WebpPicture";
import { logoWebp } from "@/lib/responsive-artwork";
import { Link } from "@tanstack/react-router";
import { Settings2 } from "lucide-react";
import { FacebookGroupIcon } from "@/components/FacebookGroupIcon";
import logo from "@/assets/rihab-logo-clean.png";

const linkClass =
  "rihab-header-link hidden lg:inline-flex min-h-11 items-center justify-center rounded-xl px-3 font-body text-sm text-foreground/80 hover:text-gold-soft transition-colors whitespace-nowrap";
const activeClass = { className: "text-gold-soft bg-gold/10" };

export function SiteHeader() {
  return (
    <header className="site-header sticky top-0 z-40 border-b border-gold/25 bg-velvet/90 backdrop-blur-xl">
      <div className="mx-auto max-w-5xl px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
        <Link to="/" className="site-header__brand flex items-center gap-2.5 min-w-0 group">
          <WebpPicture srcSet={logoWebp} sizes="40px">
          <img
              src={logo}
              alt="شعار الجمعية الخليلية الإسلامية"
              width={36}
              height={36}
              decoding="async"
              className="w-10 h-10 shrink-0 object-contain group-hover:scale-105 transition-transform"
            />
          </WebpPicture>
          <span className="font-display text-gold-soft text-base leading-tight truncate">
            رحاب الخليلية
          </span>
        </Link>

        <nav className="flex items-center gap-[8px] text-[11px] sm:text-sm font-body" aria-label="التنقل الرئيسي">
          <Link to="/" activeOptions={{ exact: true }} activeProps={activeClass} className={`${linkClass}`}>
            الرئيسية
          </Link>
          <Link to="/library" activeProps={activeClass} className={`${linkClass}`}>
            المكتبة
          </Link>
          <Link to="/quran/printed" search={{ page: 1 }} activeProps={activeClass} className={`${linkClass}`}>
            المصحف
          </Link>
          <Link to="/shaykh" activeProps={activeClass} className={`${linkClass}`}>
            الطريق
          </Link>
          <a
            href="https://www.facebook.com/groups/alkhaleelih/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="مجموعة الجمعية على فيسبوك"
            title="فيسبوك الجمعية"
            className="rihab-header-action inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border border-gold/20 bg-card/65 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft"
          >
            <FacebookGroupIcon className="h-[22px] w-[22px] shrink-0" />
          </a>
          <Link to="/settings" aria-label="الإعدادات والنسخ الاحتياطي" title="الإعدادات والنسخ الاحتياطي"
            className="rihab-header-action inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border border-gold/20 text-gold-soft hover:bg-gold/10">
            <Settings2 className="h-[22px] w-[22px] shrink-0" strokeWidth={2.25} aria-hidden="true" />
          </Link>
        </nav>
      </div>
    </header>
  );
}
