import { createFileRoute, Link } from "@tanstack/react-router";
import { FacebookGroupIcon } from "@/components/FacebookGroupIcon";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/about")({
  head: () => {
    const title = "عن الجمعية — الجمعية الخليلية الإسلامية";
    const description =
      "تعريف بالجمعية الخليلية الإسلامية ورسالتها، ومرجع نص المصحف الشريف (مجمع الملك فهد — رواية حفص)، وبيانات مطوّر الموقع.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: "https://sufi-whispers.lovable.app/about" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
      links: [{ rel: "canonical", href: "https://sufi-whispers.lovable.app/about" }],
    };
  },
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col rihab-about-page" dir="rtl">
      <SiteHeader />
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-8">
        <h1 className="font-display text-2xl sm:text-3xl text-gradient-gold text-center leading-[1.6]">
          عن الجمعية
        </h1>
        <p className="mt-3 text-center text-sm text-muted-foreground font-body leading-8">
          الجمعية الخليلية الإسلامية — تحت لواء شيخها فضيلة العارف بالله سيدي الشيخ
          صالح أحمد الشافعي محمد محمد أبو خليل.
        </p>

        <section className="mt-7 glass rounded-2xl px-5 py-5">
          <h2 className="font-display text-lg text-gold-soft">رسالتنا</h2>
          <p className="mt-2 text-sm text-foreground/85 font-body leading-8">
            نشر كتاب الله وسنّة نبيّه ﷺ، وتربية النفوس على التقوى والأدب، وإتاحة
            كتب الطريق الخليلي وأوراده للقرّاء في منصّة عربية خفيفة تعمل على الهاتف
            وتحفظ موضع القراءة.
          </p>
          <Link
            to="/shaykh"
            className="mt-3 inline-flex min-h-11 items-center text-sm font-body text-gold-soft underline underline-offset-4"
          >
            نبذة عن شيخ الطريق
          </Link>
        </section>

        <section className="mt-4 glass rounded-2xl px-5 py-5">
          <h2 className="font-display text-lg text-gold-soft">مرجع نص المصحف</h2>
          <p className="mt-2 text-sm text-foreground/85 font-body leading-8">
            نص المصحف من مجمع الملك فهد لطباعة المصحف الشريف — رواية حفص عن عاصم
            (KFGQPC Uthmanic Hafs v2.0)، ويُعرض بخطّه الرسمي دون أي تعديل على النص.
          </p>
        </section>

        <section className="mt-4 glass-gold rounded-2xl px-5 py-5">
          <h2 className="font-display text-lg text-gold-soft">تواصل مع المطور</h2>
          <a
            href="https://www.facebook.com/elmadni1998"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="تواصل مع المطور عبر فيسبوك"
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg border border-gold/25 px-4 py-2 font-body text-sm text-foreground transition-colors hover:border-gold/50 hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            <FacebookGroupIcon className="h-5 w-5" />
            تواصل مع المطور
          </a>
        </section>

        <p className="mt-8 text-center text-[11px] text-muted-foreground font-body">
          ﷺ اللهم صلِّ وسلم وبارك على سيدنا محمد وعلى آله وصحبه أجمعين
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
