"use client";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto w-[min(600px,92%)] py-24 text-center">
      <h1 className="font-display text-3xl font-extrabold text-heading">
        Something went wrong
      </h1>
      <p className="mt-3 text-muted">
        We could not load this page. Please try again in a moment.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-full bg-primary px-6 py-2 font-bold text-white"
      >
        Try again
      </button>
    </main>
  );
}
