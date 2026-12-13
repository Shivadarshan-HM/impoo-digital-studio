import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#090909] text-[#F5F2EB] flex flex-col items-center justify-center px-6 text-center">
      <p
        className="text-xs tracking-[0.35em] uppercase text-[#C8A86B] mb-4"
        style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}
      >
        404 · PAGE NOT FOUND
      </p>
      <h1
        className="text-4xl sm:text-6xl font-light tracking-tight mb-4"
        style={{ fontFamily: "var(--font-cormorant-garamond), Georgia, serif" }}
      >
        Frame Not Found
      </h1>
      <p className="text-sm sm:text-base text-[#A89F92] max-w-md mb-8 font-light">
        The gallery or page you are looking for may have been moved or unpublished.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/"
          className="px-6 py-2.5 rounded-full bg-[#C8A86B] text-[#090909] text-xs uppercase tracking-[0.2em] font-medium hover:bg-[#D8BD77] transition-colors"
        >
          Return Home
        </Link>
        <Link
          href="/#portfolio"
          className="px-6 py-2.5 rounded-full border border-[#F5F2EB]/20 text-[#F5F2EB] text-xs uppercase tracking-[0.2em] hover:border-[#C8A86B] hover:text-[#C8A86B] transition-colors"
        >
          View Portfolio
        </Link>
      </div>
    </main>
  );
}
