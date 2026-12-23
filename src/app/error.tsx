"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-md text-center">
        <h1 className="text-3xl font-bold">Something went wrong</h1>
        <p className="mt-3 text-gray-600">
          We could not load this page. Please try again.
        </p>
        <button
          onClick={() => reset()}
          className="mt-6 rounded-lg bg-amber-600 px-6 py-3 text-white"
        >
          Try Again
        </button>
      </div>
    </main>
  );
}
