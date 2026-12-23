import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { getBook, type Book } from "@/data/books";
import { WebpPicture } from "@/components/WebpPicture";
import { bookCoverWebp, nafahatOpening } from "@/lib/responsive-artwork";
import { parseSavedPage } from "@/lib/reading-page";

const PdfBookViewer = lazy(() => import("@/components/PdfBookViewer"));
const OfflineBookPages = lazy(() => import("@/components/OfflineBookPages"));

export const Route = createFileRoute("/books/$bookId")({
  head: ({ params }) => {
    const book = getBook(params.bookId);
    const title = book ? `${book.title} — رحاب الخليلية` : "كتاب — رحاب الخليلية";
    return {
      meta: [
        { title },
        { property: "og:title", content: title },
        { property: "og:description", content: book?.subtitle ?? book?.description ?? "قراءة الكتاب في رحاب الخليلية" },
        { property: "og:type", content: "book" },
        { name: "twitter:card", content: "summary" },
        {
          name: "description",
          content: book?.subtitle ?? "قراءة الكتاب في رحاب الخليلية",
        },
        { name: "theme-color", content: "#0d1a14" },
      ],
    };
  },
  loader: ({ params }): { book: Book } => {
    const book = getBook(params.bookId);
    if (!book) throw notFound();
    return { book };
  },
  component: BookPage,
  notFoundComponent: () => (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6">
        <p className="font-display text-gold-soft">لم يُعثر على الكتاب</p>
        <Link to="/library" className="text-sm text-gold-soft underline">
          العودة إلى المكتبة
        </Link>
      </div>
    </div>
  ),
});

function BookPreview({ book }: { book: Book }) {
  const [showOpening, setShowOpening] = useState(false);
  useEffect(() => {
    if (import.meta.env.VITE_MOBILE === "true" || book.id !== "nafahat") return;
    let firstPage = true;
    try { firstPage = parseSavedPage(localStorage.getItem("reader.page.nafahat")) === 1; }
    catch { /* Without storage the reader always opens at page one. */ }
    setShowOpening(firstPage);
  }, [book.id]);
  if (showOpening) return (
    <div className="w-full">
      <img src={nafahatOpening} alt="الصفحة الأولى من جامع النفحات" width={900} height={634}
        className="mx-auto block h-auto w-full max-w-[900px]" fetchPriority="high" />
    </div>
  );
  return (
    <div className="glass rounded-2xl p-4 sm:p-8 flex-1 w-full min-w-0 flex flex-col items-center justify-center min-h-[min(70vh,640px)] bg-velvet/30 animate-fade-in">
      <div className="relative w-40 sm:w-56 aspect-[3/4] rounded-lg overflow-hidden glass-gold shadow-2xl mb-5">
        <WebpPicture srcSet={bookCoverWebp[book.id]} sizes="(max-width: 640px) 160px, 224px">
          <img
            src={book.cover}
            alt={book.title}
            className="w-full h-full object-cover"
          />
        </WebpPicture>
        <div className="absolute inset-0 ring-1 ring-inset ring-gold/30 rounded-lg pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-velvet/40 to-transparent pointer-events-none" />
      </div>
      <h1 className="font-display text-gold-soft text-lg sm:text-2xl text-center leading-tight px-2">
        {book.title}
      </h1>
      {book.subtitle && (
        <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground font-body text-center max-w-md px-2">
          {book.subtitle}
        </p>
      )}
      <div className="mt-6 flex items-center gap-2 text-[11px] sm:text-xs text-gold-soft/70 font-body">
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-gold-soft/70 animate-pulse" />
        <span>جارٍ تحميل الكتاب…</span>
      </div>
    </div>
  );
}

function BookPage() {
  const { bookId } = Route.useParams();
  const book = getBook(bookId) as Book;
  const [mounted, setMounted] = useState(false);
  // Mount the client-only reader after hydration without delaying its download.
  useEffect(() => { setMounted(true); }, []);

  return (
    <div className="book-reading-page flex flex-col rihab-book-page">
      <SiteHeader />
      <section className="book-reading-content flex-1 w-full min-w-0 max-w-none mx-auto">
        {mounted ? (
          <Suspense fallback={<BookPreview book={book} />}>
            {import.meta.env.VITE_MOBILE === "true" && book.id !== "nafahat" ? (
              <OfflineBookPages key={book.id} bookId={book.id} />
            ) : (
              <PdfBookViewer key={book.id} pdfUrl={book.pdfUrl} bookId={book.id} />
            )}
          </Suspense>
        ) : (
          <BookPreview book={book} />
        )}
      </section>
    </div>
  );
}
