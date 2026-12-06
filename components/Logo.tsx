/* eslint-disable @next/next/no-img-element */

/** The School of Computing College Student Council logo. */
export default function Logo({ className = "h-10 w-10" }: { className?: string }) {
  return <img src="/csc-soc-logo.png" alt="School of Computing Student Council logo" width={256} height={256} className={`${className} object-contain`} />;
}
