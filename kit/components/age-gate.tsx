import { confirmAge } from "@/app/age-actions";

// Shown over the site until the visitor confirms they are 18 or older. Leaving sends them away.
export function AgeGate({ name }: { name: string }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-bg/95 p-4 backdrop-blur-xl" role="dialog" aria-modal="true" aria-labelledby="age-title">
      <div className="card w-full max-w-md text-center">
        <p className="text-sm uppercase tracking-[0.2em] text-muted">{name}</p>
        <h1 id="age-title" className="mt-3 font-display text-4xl font-semibold">
          Adults only
        </h1>
        <p className="mt-4 text-muted">
          This site contains material intended for adults. By entering you confirm you are at least 18 years old (or the age of majority where you live) and that viewing it is legal for you.
        </p>
        <form action={confirmAge} className="mt-6 grid gap-3">
          <button className="btn w-full">I am 18 or older — enter</button>
          <a href="https://www.google.com" className="btn-ghost w-full">
            Leave
          </a>
        </form>
      </div>
    </div>
  );
}
