import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, X, ChevronLeft, BookOpen } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { books, CATEGORY_LABELS, type BookCategory } from "@/data/books";
import { BookCover } from "@/components/BookCover";
import { parseSavedPage } from "@/lib/reading-page";

export const Route = createFileRoute("/library")({
  head: () => ({
    meta: [
      { title: "المكتبة الخليلية — رحاب الخليلية" },
      { name: "description", content: "كتب الطريق الخليلي الثمانية، للقراءة والبحث داخل التطبيق دون اتصال." },
      { property: "og:title", content: "المكتبة الخليلية — رحاب الخليلية" },
      { property: "og:locale", content: "ar_AR" },
    ],
    links: [{ rel: "canonical", href: "https://sufi-whispers.lovable.app/library" }],
  }),
  component: LibraryPage,
});

const CATEGORY_FILTERS: { id: BookCategory | "all"; label: string }[] = [
  { id: "all", label: "الكل" },
  ...Object.entries(CATEGORY_LABELS).map(([id, label]) => ({ id: id as BookCategory, label })),
];

function LibraryPage() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<BookCategory | "all">("all");
  const normalized = query.trim().toLocaleLowerCase("ar");
  const results = books.filter(book =>
    (activeCategory === "all" || book.category === activeCategory) &&
    (!normalized || [book.title, book.subtitle ?? "", book.description]
      .join(" ").toLocaleLowerCase("ar").includes(normalized))
  );
  const featuredBook = books.find(book => book.id === "nafahat");
  const featuredId = featuredBook?.id;
  const [hasFeaturedProgress, setHasFeaturedProgress] = useState(false);
  useEffect(() => {
    if (!featuredId) return;
    const key = `reader.page.${featuredId}`;
    const refresh = () => {
      try {
        setHasFeaturedProgress(parseSavedPage(localStorage.getItem(key)) > 1);
      } catch { setHasFeaturedProgress(false); }
    };
    const onStorage = (event: StorageEvent) => { if (!event.key || event.key === key) refresh(); };
    refresh();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [featuredId]);

  return (
    <div className="min-h-screen flex flex-col rihab-luxury-library" dir="rtl">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-3 pb-24 pt-5 sm:px-6 sm:pt-10">
        <header className="mx-auto mb-5 max-w-lg text-center sm:mb-8">
          <div className="library-islamic-frame relative mx-auto px-5 py-4 sm:py-6">
            <h1 className="font-display text-xl leading-relaxed text-gold-soft sm:text-3xl">المكتبة الخليلية</h1>
            <p className="mt-1 text-xs text-muted-foreground">كتب الطريق الخليلي — قراءة محلية وبحث سريع</p>
          </div>
        </header>

        {featuredBook && (
          <section className="library-featured-book mb-5 sm:mb-7" aria-label="كتاب مختار من المكتبة">
            <Link to="/books/$bookId" params={{ bookId: featuredBook.id }} className="library-featured-book__cover">
              <BookCover src={featuredBook.cover} bookId={featuredBook.id} alt={featuredBook.title} sizes="(max-width: 640px) 88px, 140px" />
            </Link>
            <div className="library-featured-book__body">
              <span className="library-featured-book__eyebrow">من مختارات المكتبة</span>
              <h2>{featuredBook.title}</h2>
              {featuredBook.subtitle && <p>{featuredBook.subtitle}</p>}
              <Link to="/books/$bookId" params={{ bookId: featuredBook.id }} className="library-featured-book__cta">
                <BookOpen size={16} /> {hasFeaturedProgress ? "متابعة القراءة" : "ابدأ القراءة"}
              </Link>
            </div>
          </section>
        )}

        <button type="button" onClick={() => { setQuery(""); setSearchOpen(true); }}
          className="rihab-library-search mx-auto mb-4 flex min-h-12 w-full max-w-xl items-center gap-3 rounded-xl border border-gold/30 bg-background/65 px-4 text-right text-sm text-muted-foreground shadow-sm transition-colors hover:border-gold/60 sm:mb-5"
          aria-label="البحث في الكتب">
          <span className="rihab-library-search__icon" aria-hidden="true"><Search className="h-[22px] w-[22px]" strokeWidth={2.25} /></span>
          <span className="flex-1">ابحث عن كتاب...</span>
          <span className="rihab-library-search__count">{books.length} كتب</span>
        </button>

        <div className="library-category-filters mb-5 flex flex-wrap gap-2" role="group" aria-label="تصنيف الكتب">
          {CATEGORY_FILTERS.map(category => (
            <button key={category.id} type="button" aria-pressed={activeCategory === category.id}
              onClick={() => setActiveCategory(category.id)}
              className="library-category-chip">
              {category.label}
            </button>
          ))}
        </div>

        <div className="library-book-grid" aria-label="الكتب المتوفرة" aria-live="polite">
          {results.length === 0 ? (
            <div className="library-empty-state">
              <p>لا توجد كتب مطابقة للتصنيف أو البحث.</p>
              <button type="button" onClick={() => { setQuery(""); setActiveCategory("all"); }}
                className="library-category-chip mt-4 inline-flex min-h-11 items-center justify-center">
                عرض كل الكتب
              </button>
            </div>
          ) : results.map(book => (
            <article key={book.id} className="library-book-card">
              <Link to="/books/$bookId" params={{ bookId: book.id }} className="library-book-card__cover">
                <BookCover src={book.cover} bookId={book.id} alt={book.title} sizes="76px" />
              </Link>
              <div className="library-book-card__body">
                <span className="library-book-card__category">{CATEGORY_LABELS[book.category]}</span>
                <h2>{book.title}</h2>
                {book.subtitle && <p>{book.subtitle}</p>}
                <Link to="/books/$bookId" params={{ bookId: book.id }} className="library-book-card__cta">
                  قراءة الكتاب <ChevronLeft size={16} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </main>

      {searchOpen && (
        <div role="dialog" aria-modal="true" aria-label="بحث المكتبة"
          className="fixed inset-0 z-[100] flex flex-col bg-background/98 px-3 pb-5 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-xl sm:px-6">
          <div className="mx-auto flex w-full max-w-2xl items-center gap-2 border-b border-gold/20 pb-3">
            <button type="button" onClick={() => setSearchOpen(false)}
              aria-label="إغلاق البحث" className="rihab-dialog-close rounded-xl border border-gold/25 p-2.5 text-gold-soft">
              <X className="h-5 w-5" />
            </button>
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-soft" />
              <input autoFocus type="search" value={query} onChange={e => setQuery(e.target.value)}
                placeholder="ابحث في الكتب المتوفرة" aria-label="اسم الكتاب"
                className="h-12 w-full rounded-xl border border-gold/30 bg-background/70 pr-10 pl-3 text-sm text-foreground outline-none focus:border-gold/70" />
            </div>
          </div>
          <div className="mx-auto w-full max-w-2xl flex-1 overflow-y-auto overscroll-contain pt-4">
            <p role="status" className="mb-3 px-2 text-xs text-muted-foreground">
              {normalized ? `نتائج البحث (${results.length})` : `الكتب المتوفرة (${results.length})`}
            </p>
            {results.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">لا توجد كتب مطابقة للبحث.</p>
            ) : (
              <ul className="divide-y divide-gold/15 rounded-xl border border-gold/20 bg-card/35">
                {results.map(book => (
                  <li key={book.id}>
                    <Link to="/books/$bookId" params={{ bookId: book.id }}
                      onClick={() => setSearchOpen(false)}
                      className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 text-right transition-colors hover:bg-gold/10">
                      <span className="min-w-0 font-body text-sm text-foreground">
                        <span className="block font-medium">{book.title}</span>
                        {book.subtitle && <small className="mt-1 block truncate text-xs text-muted-foreground">{book.subtitle}</small>}
                      </span>
                      <ChevronLeft className="h-4 w-4 shrink-0 text-gold-soft" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      <SiteFooter />
    </div>
  );
}
