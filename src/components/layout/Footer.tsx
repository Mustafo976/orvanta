import Link from "next/link";
import Image from "next/image";

const cols = [
  {
    title: "Platform",
    links: [
      { href: "/explore", label: "Explore Earth" },
      { href: "/research", label: "Research Areas" },
      { href: "/library", label: "Research Library" },
      { href: "/about", label: "About ORVANTA" },
    ],
  },
  {
    title: "Research",
    links: [
      { href: "/research/forest-change", label: "Forest Change" },
      { href: "/research/water-watch", label: "Water Watch" },
      { href: "/research/urban-growth", label: "Urban Growth" },
      { href: "/research/climate-insights", label: "Climate Insights" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/auth/sign-in", label: "Sign in" },
      { href: "/account", label: "My account" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-[#040a14] text-[#D7E2EC] border-t border-[rgba(127,212,230,0.12)]">
      <div className="container-shell py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8">
          <div className="lg:col-span-5">
            <Image src="/logo-orvanta-light.svg" alt="ORVANTA" width={220} height={50} className="h-10 w-auto mb-6" />
            <p className="text-[15px] leading-7 text-[#B2C5D8] max-w-md">
              Exploring Earth&apos;s changing environment through satellite imagery, science, and technology.
            </p>
            <p className="mt-6 text-[13px] leading-6 text-[#8298ad] max-w-md">
              ORVANTA is an independent research platform. Data attributions and methodological limitations are documented on each observation and publication.
            </p>
          </div>
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            {cols.map((col) => (
              <div key={col.title}>
                <h3 className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#9fd3e2] mb-5">
                  {col.title}
                </h3>
                <ul className="space-y-3">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-[14px] text-[#B7C9D9] hover:text-[#eef3f8] transition-colors">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <hr className="hairline-light my-10" />

        <div className="flex flex-col md:flex-row justify-between gap-4 text-[12px] text-[#8298ad] tracking-[0.01em]">
          <p>© {new Date().getFullYear()} ORVANTA. Built by Mustafo Nigmanjonov.</p>
          <p>
            Satellite imagery courtesy of NASA GIBS / NASA Earthdata. Not affiliated with NASA or ESA.
          </p>
        </div>
      </div>
    </footer>
  );
}
