import { useEffect, useRef, useState } from "react";
import { findProduct, formatCatalogPrice } from "@/lib/catalog";
import { withBasePath } from "@/lib/site-mode";

export type SmallRoute =
  | "/"
  | "/shop"
  | "/our-pov"
  | "/flora-fauna"
  | "/edible-illusions"
  | "/spooky-goth"
  | "/collectibles"
  | "/indian-festivities"
  | "/gifting"
  | "/christmas";

type Product = { name: string; image: string; description: string };
type PageContent = {
  eyebrow: string;
  title: string;
  subtitle: string;
  description: string;
  hero: string;
  sectionTitle: string;
  sectionCopy: string;
  accent?: "mint" | "blush" | "amber";
  products: Product[];
};

const collections: Array<{ label: string; route: SmallRoute }> = [
  { label: "Botanical era", route: "/flora-fauna" },
  { label: "Maximum FOMO", route: "/edible-illusions" },
  { label: "Quirky & Goth", route: "/spooky-goth" },
  { label: "Main shelf energy", route: "/collectibles" },
  { label: "Desicoreities", route: "/indian-festivities" },
];

const navigation: Array<{ label: string; route: SmallRoute }> = [
  { label: "Shop All", route: "/shop" },
  { label: "Christmas", route: "/christmas" },
  { label: "Gifting", route: "/gifting" },
  { label: "Collectibles", route: "/collectibles" },
  { label: "Our POV", route: "/our-pov" },
];

const pageContent: Record<SmallRoute, PageContent> = {
  "/": {
    eyebrow: "THE CURIOUS WORKSHOP",
    title: "Hand-poured. Wonderfully odd.",
    subtitle: "Artisan soy wax & handcrafted sculptural candles",
    description:
      "Discover artisanal, hand-poured soy wax candles crafted with unique, quirky designs—from realistic mithai and chai cups to gothic decor. Made in Pune, shipped across India.",
    hero: "/assets/ea5134be4a49e3c3.png",
    sectionTitle: "The Christmas drop.",
    sectionCopy: "Snowy trees, gingerbread details and little festive scenes, hand-poured in Pune.",
    accent: "mint",
    products: [
      { name: "Baked & Unbothered", image: "/assets/cf6cc025696d5ea4.png", description: "A gingerbread world in hand-poured wax." },
      { name: "Forest Gossip", image: "/assets/693ff608a1fa66df.png", description: "A miniature forest with a very cosy secret." },
      { name: "Ice Ice Maybe", image: "/assets/125a262fa20c1344.png", description: "Snowy trees, tiny details and festive charm." },
      { name: "Santa’s Nepo Baby", image: "/assets/6e79e0113047de30.png", description: "A wonderfully odd reindeer centrepiece." },
    ],
  },
  "/shop": {
    eyebrow: "SHOP ALL",
    title: "A little odd. Entirely yours.",
    subtitle: "Shop artisan soy wax & sculptural candles online",
    description:
      "Explore handmade soy wax and sculptural candles online. Find slow-made gifts, playful forms and hand-finished details from our Pune workshop.",
    hero: "/assets/955038f57b059f74.png",
    sectionTitle: "The whole curious lot.",
    sectionCopy: "Big ideas in wax: edible illusions, botanical worlds and wonderfully odd festive pieces.",
    products: [
      { name: "Chai & Biscuit Soy Wax Candle Duo", image: "/assets/0b6d3fc7aa9d13b6.png", description: "Nostalgic chai, reimagined in wax." },
      { name: "Berry Coded Artisan Soy Wax Dessert Candle", image: "/assets/955038f57b059f74.png", description: "A berry bowl made to glow, never to eat." },
      { name: "Lemongrass Succulent Botanical Candle Bowl", image: "/assets/7d85385abb0b7139.png", description: "A calm little botanical world." },
      { name: "Mithai-Inspired Festive Soy Wax Candle Gift Box", image: "/assets/7de33811c73018ee.png", description: "Indian festivities, hand-poured in wax." },
      { name: "Baked & Unbothered", image: "/assets/cf6cc025696d5ea4.png", description: "Dessert meets Christmas." },
      { name: "Forest Gossip", image: "/assets/693ff608a1fa66df.png", description: "A tiny winter world." },
    ],
  },
  "/our-pov": {
    eyebrow: "OUR POV",
    title: "Some things are better odd.",
    subtitle: "Handcrafted candles, made in Pune",
    description:
      "Melt Culture is an artisan candle studio in Pune, turning familiar forms into hand-poured soy wax and sculptural candles.",
    hero: "/assets/ea5134be4a49e3c3.png",
    sectionTitle: "Behind every little oddity.",
    sectionCopy: "Hand-poured in Pune with soy wax and beeswax blends. Every sculptural candle is finished by hand.",
    accent: "mint",
    products: [
      { name: "From wax to wonder.", image: "/assets/9325ab44bf598965.svg", description: "A little imagination and a lot of handwork." },
      { name: "Shape a little character.", image: "/assets/113c0f2a5538709e.svg", description: "Familiar forms with a wonderfully odd point of view." },
      { name: "Finish with feeling.", image: "/assets/2c8041769a481dee.svg", description: "The finishing details make every piece its own." },
    ],
  },
  "/flora-fauna": {
    eyebrow: "BOTANICAL ERA",
    title: "Flora & Fauna.",
    subtitle: "Handmade botanical & succulent candle bowls",
    description:
      "Discover handmade botanical candles, succulent wax bowls and floral sculptural designs for your favourite corners.",
    hero: "/assets/8c088c39c4b910e1.png",
    sectionTitle: "A little room to breathe.",
    sectionCopy: "Choose an individual colour for your space or a thoughtful botanical gift.",
    accent: "mint",
    products: [
      { name: "Green Botanical Candle Bowl", image: "/assets/7d85385abb0b7139.png", description: "Lemongrass succulent details for a favourite corner." },
      { name: "Violet Botanical Candle Bowl", image: "/assets/a5aeb77c081bcc7e.png", description: "Softly colourful wax botanicals." },
      { name: "Pink Botanical Candle Bowl", image: "/assets/a824851da17c3cab.png", description: "Blush-pink botanicals with hand-poured charm." },
      { name: "Blue Botanical Candle Bowl", image: "/assets/ef6b7e3306b5b824.png", description: "A calm little statement for your space." },
    ],
  },
  "/edible-illusions": {
    eyebrow: "MAXIMUM FOMO",
    title: "Edible Illusions.",
    subtitle: "Artisan dessert, chai & biscuit soy wax candles",
    description:
      "Shop realistic dessert candles, chai and biscuit soy wax candles, and berry-inspired wax bowls. Made to glow, never to eat.",
    hero: "/assets/d98161170ea9af5f.png",
    sectionTitle: "A treat for your shelf.",
    sectionCopy: "Dessert-inspired candles sculpted for decorative corners, cosy rituals and memorable gifts.",
    accent: "amber",
    products: [
      { name: "Chai & Biscuit Soy Wax Candle Duo", image: "/assets/0b6d3fc7aa9d13b6.png", description: "A familiar tea-time ritual in wax." },
      { name: "Mixed Berry Bowl", image: "/assets/955038f57b059f74.png", description: "A colourful berry-coded little oddity." },
      { name: "Raspberry Soy Wax Dessert Candle", image: "/assets/ab4e5df43897d336.png", description: "Raspberry details, hand-finished in Pune." },
      { name: "Jalebi Soy Wax Dessert Candle", image: "/assets/18f50a27adc15bc1.png", description: "A festive favourite, reimagined in wax." },
    ],
  },
  "/spooky-goth": {
    eyebrow: "QUIRKY & GOTH CORE",
    title: "Spooky & Goth.",
    subtitle: "Handcrafted gothic & Halloween candles",
    description:
      "Explore handmade gothic candles, pumpkin bowls and playful Halloween wax designs for statement home décor.",
    hero: "/assets/d4aa9a64bebe6365.png",
    sectionTitle: "For your beautifully strange side.",
    sectionCopy: "Playful seasonal character with a little drama and a lot of hand-finished detail.",
    accent: "blush",
    products: [
      { name: "Pumpkin Duo Candle Bowl", image: "/assets/cdb8095e9720f05a.png", description: "A wonderfully odd little pair." },
      { name: "The Ghost Candle Bowl", image: "/assets/159c7115eb7b3bdf.png", description: "A ghost with main-character energy." },
      { name: "Autumn Pumpkin Candle Bowl", image: "/assets/e3a42535972bb405.png", description: "Warm autumn colour, sculpted in wax." },
      { name: "Halloween Candle", image: "/assets/d4aa9a64bebe6365.png", description: "Little details and a big mood." },
    ],
  },
  "/collectibles": {
    eyebrow: "FOR THE BEAUTIFULLY CURIOUS",
    title: "Main shelf energy.",
    subtitle: "Collectible character & sculptural wax candles",
    description:
      "Discover collectible character candles and little sculptural wax worlds made for bookish shelves and thoughtful gifts.",
    hero: "/assets/8647dfdd53dda9f4.png",
    sectionTitle: "Little characters. Big shelf energy.",
    sectionCopy: "Hand-finished in Pune, these collectible wax objects make thoughtful gifts for wonderfully particular people.",
    accent: "mint",
    products: [
      { name: "The character piece", image: "/assets/8647dfdd53dda9f4.png", description: "A tiny character made to feel like you." },
      { name: "The story bowl", image: "/assets/8647dfdd53dda9f4.png", description: "A small wax world for your favourite spot." },
    ],
  },
  "/indian-festivities": {
    eyebrow: "LITTLE LIGHTS. BIG MOMENTS.",
    title: "Indian festivities.",
    subtitle: "Mithai-inspired soy wax candles & festive gifts",
    description:
      "Shop mithai-inspired soy wax candles, sculptural Indian sweet designs and festive gifting from our Pune workshop.",
    hero: "/assets/0a3cf2e169737473.png",
    sectionTitle: "Sweet memories. Little lights.",
    sectionCopy: "Festive designs for Diwali celebrations, wedding favours and thoughtful gifts across India.",
    accent: "amber",
    products: [
      { name: "Mithai-Inspired Festive Soy Wax Candle Gift Box", image: "/assets/7de33811c73018ee.png", description: "Familiar festive shapes, reimagined as little lights." },
      { name: "Mithai-inspired bowls", image: "/assets/0a3cf2e169737473.png", description: "Little lights for thoughtful celebrations." },
      { name: "The celebration box", image: "/assets/0a3cf2e169737473.png", description: "A keepsake box of hand-poured festive forms." },
    ],
  },
  "/gifting": {
    eyebrow: "A LITTLE LOVE. A LOT OF YOU.",
    title: "For every kind of wonderful.",
    subtitle: "Big milestones. Small thank-yous. People who make life feel a little warmer.",
    description:
      "Hand-poured candle gifts for friends, families, chosen families and teams. Start with a moment; we’ll help make it personal.",
    hero: "/assets/b54b272b36d9d182.png",
    sectionTitle: "What are we celebrating?",
    sectionCopy: "For the big days, the tender ones and all the beautifully ordinary ones in between.",
    accent: "blush",
    products: [
      { name: "Weddings & engagements", image: "/assets/b54b272b36d9d182.png", description: "Favours, keepsakes and candle gifts made personal." },
      { name: "Corporate & teams", image: "/assets/d98161170ea9af5f.png", description: "Thoughtful gifting for teams, clients and collaborators." },
      { name: "Birthdays", image: "/assets/955038f57b059f74.png", description: "A little oddity chosen just for them." },
      { name: "Baby showers & arrivals", image: "/assets/c72fa88c7db8e28f.png", description: "Tender gifts for new beginnings." },
    ],
  },
  "/christmas": {
    eyebrow: "THE CHRISTMAS DROP",
    title: "A little festive. A lot of character.",
    subtitle: "For tables, mantelpieces and people with excellent taste in tiny things.",
    description:
      "Discover hand-poured Christmas candles with gingerbread details, sculptural reindeer and little winter worlds.",
    hero: "/assets/6e79e0113047de30.png",
    sectionTitle: "The Christmas drop.",
    sectionCopy: "Find your favourite tiny winter world. Each piece is hand-poured, so no two are quite the same.",
    accent: "mint",
    products: [
      { name: "Baked & Unbothered", image: "/assets/cf6cc025696d5ea4.png", description: "Gingerbread details in a creamy little wax world." },
      { name: "Forest Gossip", image: "/assets/693ff608a1fa66df.png", description: "A miniature forest, made for cosy corners." },
      { name: "Ice Ice Maybe", image: "/assets/125a262fa20c1344.png", description: "Snowy trees and hand-finished details." },
      { name: "Santa’s Nepo Baby", image: "/assets/6e79e0113047de30.png", description: "A playful reindeer with main-character energy." },
      { name: "Oh, deer Santa", image: "/assets/ed1ee7bbb713a652.png", description: "A snowy tray scene for festive tables." },
      { name: "Santa after hours", image: "/assets/5f69d5bf3e70488b.png", description: "A festive bowl with a wonderfully odd twist." },
    ],
  },
};

type Props = {
  route: SmallRoute;
  onNavigate: (route: SmallRoute) => void;
  onBuy: (product?: string) => void;
  onOpenBag: () => void;
  onDetails: (product: Product) => void;
};

export default function SmallScreenExperience({ route, onNavigate, onBuy, onOpenBag, onDetails }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const content = pageContent[route];

  useEffect(() => {
    if (!menuOpen) return;
    const closeMenu = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    window.addEventListener("keydown", closeMenu);
    return () => window.removeEventListener("keydown", closeMenu);
  }, [menuOpen]);

  const go = (next: SmallRoute) => {
    setMenuOpen(false);
    onNavigate(next);
  };

  return (
    <div className={`small-experience small-experience--${content.accent || "cream"}`}>
      <div className="small-announcement">SLOW LUXURY IN A FAST WORLD · HAND-POURED IN PUNE</div>
      <header className="small-header">
        <button className="small-logo" type="button" onClick={() => go("/")} aria-label="Melt Culture home">
          <img src={withBasePath("/assets/a42b8c969078b231.svg")} alt="Melt Culture" />
        </button>
        <button
          ref={menuButtonRef}
          className="small-menu-button"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="small-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span>{menuOpen ? "Close" : "Menu"}</span>
          <span className="small-menu-lines" aria-hidden="true" />
        </button>
        {menuOpen && (
          <nav id="small-navigation" className="small-menu" aria-label="Main navigation">
            {navigation.map((item) => (
              <button key={item.route} type="button" onClick={() => go(item.route)} aria-current={route === item.route ? "page" : undefined}>
                {item.label}
                <span aria-hidden="true">↗</span>
              </button>
            ))}
          </nav>
        )}
      </header>

      <div className="small-content">
        <section className="small-hero">
          <div className="small-hero-copy">
            <p className="small-eyebrow">{content.eyebrow}</p>
            <h1>{content.title}</h1>
            <h2>{content.subtitle}</h2>
            <p>{content.description}</p>
            <div className="small-hero-actions">
              <button type="button" className="small-button small-button--primary" onClick={() => go(route === "/gifting" ? "/gifting" : "/shop")}>
                {route === "/gifting" ? "Start gifting ↗" : "Shop the collection ↗"}
              </button>
              <button type="button" className="small-button small-button--secondary" onClick={() => go("/shop")}>
                Browse the shop
              </button>
            </div>
          </div>
          <div className="small-hero-media">
            <img src={withBasePath(content.hero)} alt="" />
          </div>
        </section>

        <nav className="small-collection-nav" aria-label="Browse collections">
          {collections.map((item) => (
            <button key={item.route} type="button" onClick={() => go(item.route)} aria-current={route === item.route ? "page" : undefined}>
              {item.label}
            </button>
          ))}
        </nav>

        <section className="small-products">
          <div className="small-section-heading">
            <p className="small-eyebrow">{route === "/gifting" ? "GIFTING MOMENTS" : "THE CURIOUS EDIT"}</p>
            <h2>{content.sectionTitle}</h2>
            <p>{content.sectionCopy}</p>
          </div>
          <div className="small-product-list" role="region" aria-label="Browse products" tabIndex={0}>
            {content.products.map((product) => (
              <article className="small-product-card" key={product.name}>
                <button className="small-product-image" type="button" onClick={() => onDetails(product)} aria-label={`View ${product.name}`}>
                  <img src={withBasePath(product.image)} alt="" />
                </button>
                <div className="small-product-copy">
                  <p className="small-product-meta">HAND-FINISHED · GIFT-READY</p>
                  <h3>{product.name}</h3>
                  {findProduct(product.name) && (
                    <p className="small-product-price">
                      {formatCatalogPrice(findProduct(product.name)!.priceInr)}
                    </p>
                  )}
                  <p>{product.description}</p>
                  <div className="small-product-actions">
                    <button type="button" className="small-button small-button--primary" onClick={() => onBuy(product.name)}>
                      Buy Now
                    </button>
                    <button type="button" className="small-button small-button--secondary" onClick={() => onDetails(product)}>
                      View Details
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="small-gifting-callout">
          <p className="small-eyebrow">MADE PERSONAL</p>
          <h2>Found your kind of odd?</h2>
          <p>Tell us the design, quantity and occasion you have in mind. We’ll help with colours, gifting and delivery across India.</p>
          <button type="button" className="small-button small-button--primary" onClick={() => go("/shop")}>
            Shop candles ↗
          </button>
        </section>
      </div>

      <footer className="small-footer">
        <img src={withBasePath("/assets/0ce47e9b746f4705.svg")} alt="" />
        <p>Hand-poured objects.<br />For wonderfully different people.</p>
        <div>
          {navigation.slice(0, 4).map((item) => (
            <button key={item.route} type="button" onClick={() => go(item.route)}>{item.label}</button>
          ))}
        </div>
        <small>Hand-poured in Handewadi, Pune 411040. Shipping across India.</small>
      </footer>

      <div className="small-sticky-buy" role="group" aria-label="Quick ordering actions">
        <button type="button" onClick={() => go("/shop")}>Shop all oddities</button>
        <button type="button" onClick={onOpenBag}>Your bag · Checkout</button>
      </div>
    </div>
  );
}
