import { createFileRoute } from "@tanstack/react-router";
import { HomeContent } from "@/components/site/home-sections";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Udo Ezekiel | Web Design, eCommerce & Digital Platforms" },
      {
        name: "description",
        content:
          "Udo Ezekiel designs and develops high-performing websites, eCommerce stores, and online learning platforms that help businesses attract customers and scale.",
      },
      { property: "og:title", content: "Udo Ezekiel | Web Design, eCommerce & Digital Platforms" },
      {
        property: "og:description",
        content:
          "High-performing websites, eCommerce stores, and online learning platforms built to help businesses attract customers and grow.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Udo Ezekiel",
          url: "https://udoezekiel.dev/",
          logo: "https://udoezekiel.dev/__l5e/assets-v1/d73154b0-2f04-4609-8a7c-2aab89d8b049/udo-ezekiel-logo.png",
        }),
      },
    ],
  }),
  component: Index,
});

function Index() { return <HomeContent />; }
