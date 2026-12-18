import type { ResearchCategory, ResearchPublication } from "@/types";

export const categories: ResearchCategory[] = [
  {
    id: "forest-change",
    slug: "forest-change",
    name: "Forest Change",
    description:
      "Monitoring vegetation and forest-cover changes through satellite-derived indicators, seasonal comparison, and careful interpretation of land-surface signals.",
    color: "#4E8A64",
  },
  {
    id: "water-watch",
    slug: "water-watch",
    name: "Water Watch",
    description:
      "Exploring inland water bodies, surface-water variability, and the environmental factors that influence water availability over time.",
    color: "#5B8FB3",
  },
  {
    id: "urban-growth",
    slug: "urban-growth",
    name: "Urban Growth",
    description:
      "Studying urban expansion and land-use change to understand how cities reshape surrounding landscapes and ecological systems.",
    color: "#B07C5A",
  },
  {
    id: "climate-insights",
    slug: "climate-insights",
    name: "Climate Insights",
    description:
      "Examining environmental indicators and long-term observations that help place local change in a broader climate context.",
    color: "#7FA6C5",
  },
];

export const publications: ResearchPublication[] = [
  {
    id: "pub-ndvi-template",
    slug: "vegetation-change-observation-template",
    title: "Vegetation Change Observation: A Reproducible NDVI Workflow",
    summary:
      "A sample research template demonstrating how ORVANTA structures a satellite-based vegetation observation—defining a question, documenting data sources, comparing time periods, and reporting limitations transparently.",
    research_question:
      "How can multi-date satellite observations be used to document vegetation-signal change in a selected region, and what are the limits of that evidence?",
    region: "User-selected region (template)",
    dataset_sources: [
      "NASA MODIS MOD13Q1 (NDVI), 250 m, 16-day composite, via ORNL DAAC MODIS/VIIRS Subset API",
      "NASA GIBS true-color and NDVI imagery for visual context",
      "NASA POWER daily agroclimatology variables for contextual interpretation",
    ],
    methodology:
      "1) Define a geographic point and analysis window. 2) Retrieve MOD13Q1 NDVI observations for the location. 3) Apply the MODIS scale factor (0.0001) to convert raw values to NDVI units. 4) Group observations by year and compute period means. 5) Compare periods and visualize the time series. 6) Interpret alongside cloud/quality context and seasonal timing. This template describes the workflow; it is not a completed field study.",
    analysis_period: "User-defined (example: 2016–2024)",
    results:
      "No pre-filled results. When an observation is run in Explore Earth, measured NDVI values, period summaries, and charts are generated from the selected location and dates. Any interpretation must be grounded in those measured values and stated limitations.",
    limitations:
      "NDVI is a vegetation-signal indicator, not a direct measurement of forest area, biomass, or deforestation cause. MODIS 250 m pixels mix land covers. Cloud, smoke, snow, sensor angle, and seasonal phenology can affect values. Conclusions should be supported by quality screening, local context, and where possible higher-resolution or ground evidence.",
    author: "ORVANTA Research",
    published_at: "2026-12-19",
    is_sample: true,
    category_slug: "forest-change",
  },
  {
    id: "pub-methods-note",
    slug: "reading-satellite-vegetation-indices",
    title: "Reading Satellite Vegetation Indices Responsibly",
    summary:
      "A methods note on what NDVI can and cannot tell us. Intended as a public reference for interpreting ORVANTA observations with scientific care.",
    research_question:
      "What does NDVI measure, and which common interpretation errors should non-specialists avoid?",
    region: "Global (methods note)",
    dataset_sources: [
      "NASA/USGS Landsat and NASA MODIS vegetation index literature (general reference)",
      "NASA Earthdata documentation",
    ],
    methodology:
      "This note synthesizes standard remote-sensing practice for vegetation indices: definition of NDVI, scale factors, common data products, quality considerations, and interpretation boundaries. It is an explanatory reference, not a new empirical study.",
    analysis_period: "Not applicable",
    results:
      "Key takeaways: (1) NDVI reflects the normalized difference between near-infrared and red reflectance. (2) Higher values generally indicate denser or healthier green vegetation, but context matters. (3) Change in NDVI is evidence of surface-signal change, not automatic proof of a specific cause. (4) Responsible analysis reports source, resolution, date, processing, and uncertainty.",
    limitations:
      "This is a general educational note. It does not replace peer-reviewed methods for a specific ecosystem, sensor, or research question.",
    author: "ORVANTA Research",
    published_at: "2026-12-19",
    is_sample: true,
    category_slug: "forest-change",
  },
];

export function getCategory(slug: string) {
  return categories.find((c) => c.slug === slug);
}

export function getPublication(slug: string) {
  return publications.find((p) => p.slug === slug);
}

export function getPublicationsByCategory(slug: string) {
  return publications.filter((p) => p.category_slug === slug);
}
