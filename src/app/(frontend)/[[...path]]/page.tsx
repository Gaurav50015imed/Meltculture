import { notFound } from "next/navigation";
import StorefrontApp, { type Route } from "@/components/storefront/StorefrontApp";

const routes = [
  "/",
  "/shop",
  "/our-pov",
  "/flora-fauna",
  "/edible-illusions",
  "/spooky-goth",
  "/collectibles",
  "/indian-festivities",
  "/gifting",
  "/christmas",
] as const satisfies readonly Route[];

export const dynamicParams = false;

export function generateStaticParams() {
  return routes.map((route) => ({
    path: route === "/" ? [] : route.slice(1).split("/"),
  }));
}

export default async function StorefrontPage({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path } = await params;
  const route = `/${path?.join("/") || ""}` as Route;

  if (!routes.includes(route)) notFound();

  return <StorefrontApp initialRoute={route} />;
}
