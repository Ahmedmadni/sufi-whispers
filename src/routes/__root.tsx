import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useLocation,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";
import visualCss from "../visual-experience.css?url";
import premiumCss from "../premium-ui.css?url";
import printedMushafCss from "../printed-mushaf.css?url";
import printedPdfCss from "../printed-pdf-reader.css?url";
import refinementsCss from "../ios-refinements.css?url";
import daylightCss from "../rihab-daylight.css?url";
import identityCss from "../rihab-identity.css?url";
import luxuryCss from "../rihab-luxury-glass.css?url";
import interiorCss from "../rihab-luxury-interior.css?url";
import { Toaster } from "@/components/ui/sonner";
import { SalawatReminder } from "@/components/Salawat";
import { BottomNav } from "@/components/BottomNav";
import { useEffect } from "react";
import { applySavedFontScale } from "@/components/FontSizeControl";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center glass rounded-2xl p-10">
        <h1 className="text-7xl font-display text-gradient-gold">٤٠٤</h1>
        <h2 className="mt-4 text-xl font-display text-foreground">الصفحة غير موجودة</h2>
        <p className="mt-2 text-sm text-muted-foreground font-body">
          الصفحة التي تبحث عنها قد انتقلت أو لم تعد متاحة.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-lg glass-gold px-5 py-2 text-sm font-body text-gold-soft hover:scale-105 transition-transform"
        >
          العودة إلى الديوان
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  const isAndroid = import.meta.env.VITE_MOBILE === "true";
  const diagnostic = error instanceof Error ? `${error.name}: ${error.message}` : String(error ?? "Unknown reader error");
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center glass rounded-2xl p-10">
        <h1 className="text-xl font-display text-gold-soft">حدث خطأ ما</h1>
        <p className="mt-2 text-sm text-muted-foreground font-body">
          لم نتمكن من تحميل هذه الصفحة.
        </p>
        {isAndroid && (
          <details className="mt-4 rounded-lg border border-gold/20 px-3 py-2 text-right">
            <summary className="cursor-pointer text-xs text-gold-soft">تفاصيل الخطأ للمساعدة في إصلاح القارئ</summary>
            <p className="mt-2 break-all text-left text-xs text-muted-foreground" dir="ltr" data-testid="rihab-reader-error-detail">
              {diagnostic.slice(0, 400)}
            </p>
          </details>
        )}
        <div className="mt-6 flex justify-center gap-2">
          <button
            onClick={() => { if (isAndroid) window.location.reload(); else { router.invalidate(); reset(); } }}
            className="rounded-lg glass-gold px-4 py-2 text-sm text-gold-soft"
          >
            إعادة المحاولة
          </button>
          <a href="/" className="rounded-lg border border-gold/30 px-4 py-2 text-sm text-foreground">
            الرئيسية
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "رحاب الخليلية" },
      { name: "description", content: "الموقع الرسمي للجمعية الخليلية الإسلامية: المصحف الشريف كاملاً، ومكتبة كتب الطريق الخليلي وأوراده، ونبذة عن شيخ الطريق." },
      { name: "author", content: "الجمعية الخليلية الإسلامية" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "الجمعية الخليلية الإسلامية" },
      { property: "og:locale", content: "ar_AR" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "stylesheet", href: visualCss },
      { rel: "stylesheet", href: premiumCss },
      { rel: "stylesheet", href: printedMushafCss },
      { rel: "stylesheet", href: printedPdfCss },
      { rel: "stylesheet", href: refinementsCss },
      { rel: "stylesheet", href: daylightCss },
      { rel: "stylesheet", href: identityCss },
      { rel: "stylesheet", href: luxuryCss },
      { rel: "stylesheet", href: interiorCss },
      { rel: "preload", href: "/__l5e/assets-v1/0672fba1-2706-4d5c-a2ab-244997041972/uthmanic_hafs_v20.ttf", as: "font", type: "font/ttf", crossOrigin: "anonymous" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", href: "/icon-192.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cairo:wght@600;700&family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&family=Amiri:wght@400;700&family=Tajawal:wght@400;500;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  // TanStack Start renders <html>/<body> for SSR; the standalone Android SPA
  // mounts inside #root and must not nest another HTML document.
  if (import.meta.env.VITE_MOBILE === "true") return <>{children}</>;
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{document.documentElement.classList.remove('dark');document.documentElement.classList.add('light');}catch(e){}`,
          }}
        />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useEffect(() => { applySavedFontScale(); }, []);
  const pathname = useLocation({ select: (location) => location.pathname });
  // The native SPA has no document transitions unless we supply them.
  // Keep the immersive Mushaf outside animated ancestors, so fixed viewport
  // coordinates and touch panning remain exact.
  // CSS entrance transforms on Android would anchor fixed audio controls to
  // the route rather than the viewport; skip that animation for the Wird.
  const animateMobileRoute = import.meta.env.VITE_MOBILE === "true" &&
    pathname !== "/quran/printed" && pathname !== "/books/ward";
  return (
    <QueryClientProvider client={queryClient}>
      <div className="rihab-luxury-app" data-home={pathname === "/" ? "true" : undefined}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:z-[9999] focus:rounded-lg focus:bg-background focus:px-4 focus:py-3 focus:text-foreground font-body"
          onClick={(event) => {
            const content = document.querySelector<HTMLElement>("main, .rihab-luxury-home, .reader-continuous, section");
            if (!content) return;
            event.preventDefault();
            content.tabIndex = -1;
            content.focus();
          }}
        >
          تخطّي إلى المحتوى الرئيسي
        </a>
        {animateMobileRoute
          ? <div key={pathname} className="rihab-mobile-route"><Outlet /></div>
          : <Outlet />}
        <BottomNav />
      </div>
      <SalawatReminder />
      <Toaster position="bottom-center" />
    </QueryClientProvider>
  );
}
