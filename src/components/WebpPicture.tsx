import type { ReactNode } from "react";

/** Keep the original img as the fallback, and avoid changing its layout box. */
export function WebpPicture({ srcSet, sizes, children }: {
  srcSet?: string;
  sizes: string;
  children: ReactNode;
}) {
  return srcSet ? (
    <picture className="contents">
      <source type="image/webp" srcSet={srcSet} sizes={sizes} />
      {children}
    </picture>
  ) : <>{children}</>;
}
