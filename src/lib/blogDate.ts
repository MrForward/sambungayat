// The blog is Indonesian-only (no hreflang alternates), so its dates are always id-ID, in UTC to match the front matter.
export const blogDate = (d: Date): string =>
  d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
