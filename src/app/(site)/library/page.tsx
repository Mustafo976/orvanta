import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { publications } from "@/lib/data/research";
import { formatDate } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Research Library",
  description: "ORVANTA research publications, methods notes, and observation templates grounded in real Earth-observation data.",
};

export default function LibraryPage() {
  return (
    <>
      <section className="bg-[#14283D] text-[#F2F0E8] py-20 md:py-28">
        <div className="container-shell">
          <p className="eyebrow mb-6">Research Library</p>
          <h1 className="font-serif text-[40px] md:text-[60px] leading-[1.1] max-w-4xl mb-6">
            Research built on evidence.
          </h1>
          <p className="text-[18px] leading-8 text-[#C9D8E5] max-w-2xl">
            Publications, methods notes, and observation templates. Every entry documents its sources, method, and limitations. Sample templates are clearly labeled.
          </p>
        </div>
      </section>

      <section className="section-pad bg-[#F2F0E8]">
        <div className="container-shell">
          <div className="space-y-6">
            {publications.map((pub) => (
              <Link
                key={pub.slug}
                href={`/library/${pub.slug}`}
                className="group block bg-white border border-[rgba(20,40,61,0.1)] p-8 md:p-10 hover:border-[#7FA6C5] transition-colors"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-3">
                    <div className="flex flex-wrap gap-x-3 gap-y-2 items-center mb-3">
                      <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#6A7C8D]">
                        {pub.is_sample ? "Sample template" : "Publication"}
                      </span>
                    </div>
                    <p className="text-[13px] text-[#6A7C8D]">{formatDate(pub.published_at)}</p>
                    <p className="text-[13px] text-[#6A7C8D] mt-1">{pub.author}</p>
                  </div>
                  <div className="lg:col-span-9">
                    <h2 className="font-serif text-[28px] md:text-[34px] leading-[1.2] text-[#14283D] mb-4 group-hover:text-[#1f3d5c]">
                      {pub.title}
                    </h2>
                    <p className="text-[16px] leading-8 text-[#4F6272] mb-5 max-w-3xl">{pub.summary}</p>
                    <div className="flex flex-wrap gap-x-6 gap-y-2 text-[12px] text-[#6A7C8D] mb-6">
                      <span><span className="text-[#8A9AA8]">Region:</span> {pub.region}</span>
                      <span><span className="text-[#8A9AA8]">Period:</span> {pub.analysis_period}</span>
                    </div>
                    <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#14283D]">
                      Read publication <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
