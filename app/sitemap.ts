import type { MetadataRoute } from "next";

const baseUrl = "https://varakhata.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes: {
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }[] = [
    { path: "/", changeFrequency: "weekly", priority: 1 },
    { path: "/tolet", changeFrequency: "daily", priority: 0.9 },
    { path: "/pricing", changeFrequency: "monthly", priority: 0.8 },
    { path: "/about", changeFrequency: "monthly", priority: 0.6 },
    { path: "/help", changeFrequency: "monthly", priority: 0.6 },
    { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
    { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
    { path: "/login", changeFrequency: "monthly", priority: 0.5 },
    { path: "/tenant", changeFrequency: "weekly", priority: 0.7 },
    { path: "/dashboard", changeFrequency: "weekly", priority: 0.8 },
    { path: "/dashboard/buildings", changeFrequency: "weekly", priority: 0.6 },
    { path: "/dashboard/collections", changeFrequency: "weekly", priority: 0.6 },
    { path: "/dashboard/expenses", changeFrequency: "weekly", priority: 0.5 },
    { path: "/dashboard/leads", changeFrequency: "weekly", priority: 0.5 },
    { path: "/dashboard/reports", changeFrequency: "weekly", priority: 0.5 },
    { path: "/dashboard/settings", changeFrequency: "monthly", priority: 0.4 },
    { path: "/dashboard/tenants", changeFrequency: "weekly", priority: 0.6 },
    { path: "/dashboard/vacancies", changeFrequency: "daily", priority: 0.6 },
    { path: "/admin", changeFrequency: "monthly", priority: 0.3 },
    { path: "/caretaker", changeFrequency: "weekly", priority: 0.4 },
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route.path === "/" ? "" : route.path}`,
    lastModified: new Date(),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
