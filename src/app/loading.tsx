export default function Loading() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-gray-300 border-t-amber-600" />
        <p className="mt-4 text-lg font-medium">Loading CaterPro...</p>
      </div>
    </main>
  );
}
