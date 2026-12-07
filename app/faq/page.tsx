import type { Metadata } from "next";
import Image from "next/image";
import CtaPanel from "../components/CtaPanel";
import RichText from "../components/RichText";
import { getFaqs } from "@/lib/content";

export const metadata: Metadata = {
  title: "FAQ | Helping Hands Solutions",
  description:
    "Answers to common questions about CPR, AED, First Aid, and BLS classes with Helping Hands Solutions.",
};

export default async function FaqPage() {
  const faqs = await getFaqs();

  return (
    <>
      <section className="mx-auto w-full max-w-[1800px] px-4 pb-12 pt-12 sm:px-8 lg:px-12 lg:pt-32">
        <p className="text-lg tracking-wide">FREQUENTLY ASKED QUESTIONS</p>
        <h1 className="mt-6 max-w-5xl font-serif text-5xl font-bold leading-[1.1] sm:text-6xl lg:text-7xl 2xl:text-8xl">
          Questions? We&apos;ve got answers.
        </h1>
      </section>

      <section className="mx-auto grid w-full max-w-[1800px] items-start gap-12 px-4 pb-24 sm:px-8 lg:grid-cols-[3fr_2fr] lg:px-12">
        <div className="divide-y divide-black/10 border-y border-black/10">
          {faqs.map((item) => (
            <details key={item.id} className="group py-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-xl font-semibold sm:text-2xl xl:text-3xl [&::-webkit-details-marker]:hidden">
                {item.q}
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6 shrink-0 transition-transform group-open:rotate-45"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  aria-hidden
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </summary>
              <p className="mt-4 max-w-3xl text-xl leading-relaxed text-black/75">
                <RichText text={item.a} />
              </p>
            </details>
          ))}
        </div>

        <div className="grid gap-6 lg:sticky lg:top-8">
          <Image
            src="/images/hero-instructor.png"
            alt="Instructor demonstrating chest compressions on a CPR manikin for two students"
            width={1080}
            height={802}
            loading="eager"
            fetchPriority="high"
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="h-auto w-full rounded-md"
          />
          <Image
            src="/images/about-family.png"
            alt="Family members wearing gloves practicing CPR on manikins in a living room"
            width={1080}
            height={1108}
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="hidden h-auto w-full rounded-md lg:block"
          />
        </div>
      </section>

      <CtaPanel />
    </>
  );
}
