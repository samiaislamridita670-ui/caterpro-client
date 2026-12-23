import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#fbf8f2] px-6 py-16">
      <div className="w-full max-w-2xl text-center">
        <div className="inline-flex items-center rounded-full border border-[#d6b56d] px-5 py-2 text-sm font-semibold tracking-widest text-[#8b2635]">
          CATERPRO
        </div>

        <div className="my-8 text-[110px] font-extrabold leading-none tracking-tight text-[#7b2638] sm:text-[160px]">
          404
        </div>

        <div className="mx-auto mb-6 h-1 w-24 rounded-full bg-[#c9a44c]" />

        <h1 className="mb-4 text-3xl font-bold text-[#173c32] sm:text-4xl">
          Oops! Page Not Found
        </h1>

        <p className="mx-auto mb-9 max-w-lg text-base leading-7 text-gray-600">
          The page you are looking for may have been moved, deleted, or is
          temporarily unavailable. Let&apos;s get you back to CaterPro.
        </p>

        <div className="flex flex-col justify-center gap-4 sm:flex-row">
          <Link
            href="/"
            className="rounded-lg bg-[#7b2638] px-8 py-3 font-semibold text-white transition hover:bg-[#5f1d2b]"
          >
            Back to Home
          </Link>

          <Link
            href="/packages"
            className="rounded-lg border-2 border-[#173c32] px-8 py-3 font-semibold text-[#173c32] transition hover:bg-[#173c32] hover:text-white"
          >
            Explore Packages
          </Link>
        </div>

        <p className="mt-12 text-sm text-gray-500">
          Need help? Contact the CaterPro team.
        </p>
      </div>
    </main>
  );
}
