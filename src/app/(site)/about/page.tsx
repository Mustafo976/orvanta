import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "About ORVANTA",
  description: "Learn about ORVANTA's mission, vision, and principles for transparent Earth-observation research.",
};

export default function AboutPage() {
  return (
    <>
      <section className="bg-[#14283D] text-[#F2F0E8] py-20 md:py-28">
        <div className="container-shell max-w-5xl">
          <p className="eyebrow mb-6">About ORVANTA</p>
          <h1 className="font-serif text-[40px] md:text-[60px] leading-[1.1] mb-8 max-w-4xl">
            A clearer view of a changing planet.
          </h1>
          <p className="text-[20px] leading-9 text-[#C9D8E5] max-w-3xl">
            ORVANTA is an independent Earth-observation and research platform built to make environmental change visible, measurable, and understandable.
          </p>
        </div>
      </section>

      <section className="section-pad bg-[#F2F0E8]">
        <div className="container-shell grid grid-cols-1 lg:grid-cols-12 gap-14">
          <div className="lg:col-span-4">
            <p className="eyebrow eyebrow-dark mb-5">Mission</p>
            <h2 className="font-serif text-[34px] text-[#14283D] leading-[1.2]">
              Understand our planet. Discover what changes.
            </h2>
          </div>
          <div className="lg:col-span-8 prose-note text-[17px]">
            <p>
              Our planet is in constant motion. Forests recover and recede, water bodies shift, cities expand, and climate patterns reshape the conditions of life. Satellite observation gives us a powerful way to witness these changes—but observation alone is not enough.
            </p>
            <p>
              ORVANTA exists to turn Earth-observation data into clear, responsible insight. We combine satellite imagery, open environmental datasets, and transparent methods to help people explore what is changing, where it is changing, and how confidently we can know.
            </p>
            <p>
              We believe scientific understanding should be accessible without being simplified to the point of distortion. That means showing the data, naming the sources, explaining the method, and stating the limits.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white section-pad border-y border-[rgba(20,40,61,0.08)]">
        <div className="container-shell grid grid-cols-1 md:grid-cols-2 gap-14">
          <div>
            <p className="eyebrow eyebrow-dark mb-5">Vision</p>
            <h2 className="font-serif text-[32px] text-[#14283D] mb-5 leading-[1.2]">A trusted lens on Earth.</h2>
            <p className="text-[16px] leading-8 text-[#445565]">
              We envision a platform where anyone—from a curious student to a careful researcher—can examine environmental change with real data and honest context. ORVANTA aims to grow into a durable research environment for Earth observation, comparison, and public understanding.
            </p>
          </div>
          <div>
            <p className="eyebrow eyebrow-dark mb-5">Independence</p>
            <h2 className="font-serif text-[32px] text-[#14283D] mb-5 leading-[1.2]">Independent by design.</h2>
            <p className="text-[16px] leading-8 text-[#445565]">
              ORVANTA is an independent project built by Mustafo Nigmanjonov. It is not affiliated with, endorsed by, or partnered with NASA, ESA, USGS, or any university. We use publicly available scientific data sources and provide attribution to the original providers.
            </p>
          </div>
        </div>
      </section>

      <section className="section-pad bg-[#F2F0E8]">
        <div className="container-shell">
          <p className="eyebrow eyebrow-dark mb-5">Research Principles</p>
          <h2 className="font-serif text-[36px] md:text-[44px] text-[#14283D] mb-14 max-w-3xl leading-[1.15]">
            The standards behind every observation.
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-12">
            {[
              {
                title: "Data transparency",
                text: "We name the dataset, provider, resolution, date range, and access method behind every observation. If data is unavailable or uncertain, we say so.",
              },
              {
                title: "Scientific integrity",
                text: "We distinguish measured values from derived indicators and from interpretation. We do not present fabricated results as real findings.",
              },
              {
                title: "Methodological clarity",
                text: "Methods are documented in plain language alongside technical detail. Another person should be able to understand how a result was produced.",
              },
              {
                title: "Honest limitations",
                text: "Satellite indicators have limits: spatial resolution, cloud cover, seasonality, sensor differences, and context gaps. We surface these limits rather than hide them.",
              },
              {
                title: "Responsible interpretation",
                text: "An index change is not automatically a cause. We avoid overclaiming and frame results as evidence that can support, but not replace, deeper analysis.",
              },
              {
                title: "Open research approach",
                text: "ORVANTA is built on accessible Earth-observation sources and designed to grow into a platform for reproducible, shareable environmental research.",
              },
            ].map((p) => (
              <div key={p.title} className="border-t border-[#D7B875]/50 pt-6">
                <h3 className="font-serif text-[24px] text-[#14283D] mb-3">{p.title}</h3>
                <p className="text-[15px] leading-8 text-[#4F6272]">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#14283D] text-[#F2F0E8] py-20">
        <div className="container-shell flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div>
            <h2 className="font-serif text-[34px] md:text-[42px] mb-4">Explore the evidence.</h2>
            <p className="text-[17px] leading-7 text-[#C2D3E1] max-w-2xl">
              See how ORVANTA turns open satellite data into transparent observations.
            </p>
          </div>
          <Link href="/explore" className="btn-primary shrink-0">
            Explore Earth <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </>
  );
}
