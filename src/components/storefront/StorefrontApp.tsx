"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import SmallScreenExperience, { type SmallRoute } from "./SmallScreenExperience";
import BagCheckout from "./BagCheckout";
import { bag, openBag } from "./bag";
import { findProduct, findProductInText, formatCatalogPrice, type Product } from "@/lib/catalog";
import { WHATSAPP_PHONE } from "@/lib/contact";
import { stripBasePath, withBasePath } from "@/lib/site-mode";

const Home = lazy(() => import("./pages/home"));
const Shop = lazy(() => import("./pages/shop"));
const Pov = lazy(() => import("./pages/pov"));
const Flora = lazy(() => import("./pages/flora"));
const Edible = lazy(() => import("./pages/edible"));
const Spooky = lazy(() => import("./pages/spooky"));
const Collectibles = lazy(() => import("./pages/collectibles"));
const Festivities = lazy(() => import("./pages/festivities"));
const Gifting = lazy(() => import("./pages/gifting"));
const Christmas = lazy(() => import("./pages/christmas"));

const pages = {
  "/": { component: Home, title: "Melt Culture | Artisan Soy Wax & Handcrafted Sculptural Candles Online" },
  "/shop": { component: Shop, title: "Shop All | Melt Culture" },
  "/our-pov": { component: Pov, title: "Our POV | Melt Culture" },
  "/flora-fauna": { component: Flora, title: "Flora & Fauna | Melt Culture" },
  "/edible-illusions": { component: Edible, title: "Edible Illusions | Melt Culture" },
  "/spooky-goth": { component: Spooky, title: "Spooky & Goth | Melt Culture" },
  "/collectibles": { component: Collectibles, title: "Collectibles | Melt Culture" },
  "/indian-festivities": { component: Festivities, title: "Indian Festivities | Melt Culture" },
  "/gifting": { component: Gifting, title: "Gifting | Melt Culture" },
  "/christmas": { component: Christmas, title: "Christmas | Melt Culture" },
} as const;

export type Route = keyof typeof pages;
type Feedback = { kind: "success" | "error"; message: string };
type ProductDetails = { name: string; description: string; image?: string };

const destinations: Record<string, Route> = {
  "Shop All": "/shop",
  Christmas: "/christmas",
  Gifting: "/gifting",
  Collectibles: "/collectibles",
  "Our POV": "/our-pov",
  "Botanical era": "/flora-fauna",
  "Maximum FOMO": "/edible-illusions",
  "Quirky & Goth core": "/spooky-goth",
  "Main shelf energy": "/collectibles",
  Desicoreities: "/indian-festivities",
};

function normalisePath(path: string): Route {
  const stripped = stripBasePath(path);
  const clean = stripped.length > 1 ? stripped.replace(/\/+$/, "") : stripped;
  return clean in pages ? (clean as Route) : "/";
}

function LoadingSkeleton() {
  return (
    <div className="loading-shell" role="status" aria-live="polite" aria-label="Loading Melt Culture">
      <div className="skeleton skeleton-nav" />
      <div className="skeleton-grid">
        <div>
          <div className="skeleton skeleton-kicker" />
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-copy" />
          <div className="skeleton skeleton-button" />
        </div>
        <div className="skeleton skeleton-hero" />
      </div>
      <span className="sr-only">Preparing something wonderfully odd.</span>
    </div>
  );
}

function App({ initialRoute }: { initialRoute: Route }) {
  const [route, setRoute] = useState<Route>(initialRoute);
  const [clientReady, setClientReady] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<{ src: string; alt: string }>();
  const [productDetails, setProductDetails] = useState<ProductDetails>();
  const [feedback, setFeedback] = useState<Feedback>();
  const [useSmallExperience, setUseSmallExperience] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const Page = pages[route].component;

  useEffect(() => {
    setClientReady(true);
  }, []);

  const navigate = (next: Route) => {
    if (next === route) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    window.history.pushState({}, "", withBasePath(next));
    setRoute(next);
    window.scrollTo(0, 0);
    window.requestAnimationFrame(() => mainRef.current?.focus());
  };

  useEffect(() => {
    const query = window.matchMedia("(max-width: 1023px)");
    const updateExperience = () => {
      setUseSmallExperience(query.matches);
      setRoute(normalisePath(window.location.pathname));
    };
    updateExperience();
    query.addEventListener("change", updateExperience);
    return () => query.removeEventListener("change", updateExperience);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalisePath(window.location.pathname));
      window.scrollTo(0, 0);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    document.title = pages[route].title;
  }, [route]);

  useEffect(() => {
    if (!feedback) return;
    const timeout = window.setTimeout(() => setFeedback(undefined), 3200);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  const modalOpen = Boolean(zoomedImage || productDetails);
  const dialogItem = productDetails ? findProduct(productDetails.name) : undefined;
  const zoomItem = zoomedImage ? findProduct(zoomedImage.alt) : undefined;

  useEffect(() => {
    if (!modalOpen) return;
    lastFocusedRef.current = document.activeElement as HTMLElement | null;
    const main = mainRef.current;
    if (main) main.inert = true;
    const backgroundControls = document.querySelectorAll<HTMLElement>(".skip-link, .floating-whatsapp-cta");
    backgroundControls.forEach((control) => {
      control.inert = true;
    });
    document.body.classList.add("mc-modal-open");

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setZoomedImage(undefined);
        setProductDetails(undefined);
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
      const focusable = Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) || [],
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (main) main.inert = false;
      backgroundControls.forEach((control) => {
        control.inert = false;
      });
      document.body.classList.remove("mc-modal-open");
      lastFocusedRef.current?.focus();
    };
  }, [modalOpen]);

  useEffect(() => {
    if (!clientReady || useSmallExperience) return;
    let revealObserver: IntersectionObserver | undefined;
    let animationFrame = 0;
    let cancelled = false;
    let timeout = 0;
    let enhanceAttempts = 0;
    let cardPreviewObserver: ResizeObserver | undefined;
    const enhanceCanvas = () => {
      if (cancelled || !canvasRef.current) return;
      const canvas = canvasRef.current;
      const page = canvas.firstElementChild as HTMLElement | null;
      if (!page?.hasAttribute("data-node-id") || !page.children.length) {
        enhanceAttempts += 1;
        if (enhanceAttempts < 30) timeout = window.setTimeout(enhanceCanvas, 100);
        return;
      }
      page?.classList.add("web-page");
      Array.from(page?.children || []).forEach((section) => section.classList.add("web-section"));
      page?.setAttribute("role", "document");
      const header = canvas.querySelector<HTMLElement>('[data-name^="Header"]');
      header?.setAttribute("role", "banner");
      const primaryNav = canvas.querySelector<HTMLElement>('[data-name="Primary navigation links"]');
      primaryNav?.setAttribute("role", "navigation");
      primaryNav?.setAttribute("aria-label", "Main navigation");
      Array.from(primaryNav?.children || []).forEach((item) => {
        const element = item as HTMLElement;
        const label = element.textContent?.replace(/\s+/g, " ").trim() || "";
        const destination = destinations[label];
        if (!destination) return;
        element.classList.add("mc-interactive");
        if (!element.matches("button") && (!element.matches("a") || !element.hasAttribute("href"))) {
          element.setAttribute("role", "link");
          element.tabIndex = 0;
        }
        if (destination === route) {
          element.setAttribute("aria-current", "page");
          element.classList.add("is-active");
        }
      });
      const firstHeadline =
        canvas.querySelector<HTMLElement>('[data-name*="SEO H1"] > :first-child, [data-name*="Display headline"] > :first-child') ||
        Array.from(canvas.querySelectorAll<HTMLElement>('[data-name*="hero" i] div, [data-name*="hero" i] p')).find(
          (element) => typeof element.className === "string" && element.className.includes("DM_Serif"),
        );
      firstHeadline?.setAttribute("role", "heading");
      firstHeadline?.setAttribute("aria-level", "1");
      const sections = Array.from(
        canvas.querySelectorAll<HTMLElement>(
          ':scope > div > div:not([data-name^="Header"]), [data-name*="product row"], [data-name*="responsive wrap"], [data-name*="More collections"]',
        ),
      );
      sections.forEach((section) => section.classList.add("mc-reveal"));
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-revealed");
              revealObserver?.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
      );
      sections.forEach((section) => revealObserver?.observe(section));

      const cards = new Set(
        canvas.querySelectorAll<HTMLElement>(
          '[data-name*="card" i]:not([data-name*="cards" i]), [data-name*="responsive wrap"] > div, [data-name*="Related collection"], [data-name^="Best seller"], [data-name^="Category ·"], [data-name^="To pdp-"], [data-name*="engagements"], [data-name="Corporate & teams"], [data-name="Birthdays"], [data-name*="showers & arrivals"], [data-name^="Festive product row"] > div',
        ),
      );
      cards.forEach((card) => {
        card.classList.add("mc-card");
        card.setAttribute("role", "group");
        const label = card.dataset.name?.split(" · ")[0] || card.querySelector("p")?.textContent?.trim();
        if (label) card.setAttribute("aria-label", label);
        const image = card.querySelector<HTMLImageElement>("img");
        if (image) {
          const imageControl = image.closest<HTMLElement>('[aria-hidden="true"]') || image;
          imageControl.removeAttribute("aria-hidden");
          imageControl.setAttribute("role", "button");
          imageControl.tabIndex = 0;
          imageControl.dataset.productImageControl = "true";
          imageControl.setAttribute("aria-label", `View larger image of ${label || "product"}`);
          if (!image.alt) image.alt = label || "Melt Culture handcrafted candle";
        }
      });
      cards.forEach((card) => {
        const product = productFromCard(card);
        if (!product) return;

        const priceNodes = Array.from(card.querySelectorAll<HTMLElement>("p")).filter((node) =>
          /₹\s*0(?:\.00)?|price on request|enquire for price|product details to be added/i.test(
            node.textContent || "",
          ),
        );
        const priceNode = priceNodes[0] || document.createElement("p");
        priceNode.classList.add("mc-card-price");
        priceNode.dataset.mcPrice = product.id;
        priceNode.textContent = formatCatalogPrice(product.priceInr);
        priceNodes.slice(1).forEach((node) => node.remove());

        if (!priceNode.isConnected) {
          const details = card.querySelector<HTMLElement>(
            '[data-name*="Name and price"], [data-name*="About the piece"], [data-name*="Details"]',
          );
          const actions = details?.querySelector<HTMLElement>(
            '[data-name*="actions" i], [data-name*="CTA" i]',
          );
          if (actions) details?.insertBefore(priceNode, actions);
          else details?.append(priceNode);
        }
      });
      cards.forEach((card) => {
        const row = card.parentElement;
        if (row && Array.from(row.children).filter((child) => child.classList.contains("mc-card")).length > 1) {
          row.classList.add("mc-product-grid");
        }
      });

      const christmasPreview = canvas.querySelector<HTMLElement>(
        '[data-name="Christmas drop · Compact collection preview"]',
      );
      if (christmasPreview) {
        const updateChristmasPreview = () => {
          const previewCards = Array.from(christmasPreview.querySelectorAll<HTMLElement>(".mc-card"));
          if (!previewCards.length) return;
          const previewRect = christmasPreview.getBoundingClientRect();
          const firstTop = Math.min(...previewCards.map((card) => card.getBoundingClientRect().top));
          const firstRowCards = previewCards.filter(
            (card) => Math.abs(card.getBoundingClientRect().top - firstTop) < 8,
          );
          const firstRowBottom = Math.max(
            ...firstRowCards.map((card) => card.getBoundingClientRect().bottom - previewRect.top),
          );
          const hasOverflowRow = firstRowCards.length < previewCards.length;
          previewCards.forEach((card) => {
            card.classList.toggle("mc-overflow-card", card.getBoundingClientRect().top > firstTop + 8);
          });
          christmasPreview.classList.toggle("has-card-overflow", hasOverflowRow);
          christmasPreview.style.setProperty("--mc-first-row-height", `${Math.ceil(firstRowBottom)}px`);
        };
        window.requestAnimationFrame(updateChristmasPreview);
        cardPreviewObserver = new ResizeObserver(updateChristmasPreview);
        cardPreviewObserver.observe(christmasPreview);
      }

      const carousels = canvas.querySelectorAll<HTMLElement>(
        '[data-name*="product row" i], [data-name*="responsive wrap" i], [data-name*="collection links" i], [data-name*="collection doorways" i]',
      );
      carousels.forEach((carousel) => {
        carousel.classList.add("mc-carousel");
        carousel.tabIndex = 0;
        carousel.setAttribute("role", "region");
        carousel.setAttribute("aria-label", "Swipe or use arrow keys to browse");
        carousel.addEventListener("keydown", handleCarouselKeys);
      });

      const possibleActions = canvas.querySelectorAll<HTMLElement>("[data-name], button, a");
      possibleActions.forEach((element) => {
        const name = element.dataset.name || "";
        const text = element.textContent?.replace(/\s+/g, " ").trim() || "";
        const compactLabel = text.length <= 80;
        const isActionLeaf = !element.querySelector("[data-name], button, a");
        const destination = isActionLeaf
          ? destinations[text] ||
            Object.entries(destinations).find(([label]) => text === label || text.startsWith(`${label} `))?.[1] ||
            (compactLabel && text.includes("Christmas") ? "/christmas" : undefined) ||
            (compactLabel && text.includes("Gifts made personal") ? "/gifting" : undefined)
          : undefined;
        const actionable =
          (element.matches("button, a") && isActionLeaf) ||
          Boolean(destination) ||
          (isActionLeaf &&
            /CTA|whatsapp|buy now|view details|enquire|find your gifting moment|explore the christmas collection|make it personal/i.test(
              name,
            )) ||
          name.startsWith("Original wordmark");
        if (!actionable) return;
        element.classList.add("mc-interactive");
        if (!element.matches("button") && (!element.matches("a") || !element.hasAttribute("href"))) {
          element.setAttribute("role", destination || name.startsWith("Original wordmark") ? "link" : "button");
          element.tabIndex = 0;
        }
        if (name.startsWith("Original wordmark")) element.setAttribute("aria-label", "Melt Culture home");
        if (route === "/" && name.startsWith("Original wordmark")) {
          element.setAttribute("aria-current", "page");
          element.classList.add("is-active");
        }
      });

      canvas.querySelectorAll<HTMLElement>(".mc-interactive, [data-product-image-control]").forEach((element) => {
        element.addEventListener("keydown", handleGeneratedActivation);
      });
    };
    timeout = window.setTimeout(enhanceCanvas, 80);

    const handleParallax = () => {
      cancelAnimationFrame(animationFrame);
      animationFrame = requestAnimationFrame(() => {
        const canvas = canvasRef.current;
        if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        canvas.querySelectorAll<HTMLElement>('[data-name*="hero" i]').forEach((hero) => {
          const rect = hero.getBoundingClientRect();
          if (rect.bottom < 0 || rect.top > window.innerHeight) return;
          const movement = Math.max(-22, Math.min(22, (window.innerHeight / 2 - rect.top) * 0.035));
          hero.style.setProperty("--parallax-y", `${movement}px`);
        });
      });
    };

    window.addEventListener("scroll", handleParallax, { passive: true });
    handleParallax();
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      window.removeEventListener("scroll", handleParallax);
      cancelAnimationFrame(animationFrame);
      revealObserver?.disconnect();
      cardPreviewObserver?.disconnect();
      canvasRef.current
        ?.querySelectorAll<HTMLElement>(".mc-carousel")
        .forEach((carousel) => carousel.removeEventListener("keydown", handleCarouselKeys));
      canvasRef.current
        ?.querySelectorAll<HTMLElement>(".mc-interactive, [data-product-image-control]")
        .forEach((element) => element.removeEventListener("keydown", handleGeneratedActivation));
    };
  }, [clientReady, route, useSmallExperience]);

  const handleGeneratedActivation = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).click();
  };

  const handleCarouselKeys = (event: KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).scrollBy({
      left: event.key === "ArrowRight" ? 340 : -340,
      behavior: "smooth",
    });
  };

  const openWhatsApp = (product?: string) => {
    const productDetail = product ? `: ${product}` : "";
    const message = encodeURIComponent(`hey i am interested in your product${productDetail}`);
    const opened = window.open(`https://wa.me/${WHATSAPP_PHONE}?text=${message}`, "_blank", "noopener,noreferrer");
    if (opened) {
      setFeedback({ kind: "success", message: "WhatsApp is opening in a new tab." });
    } else {
      setFeedback({ kind: "error", message: "WhatsApp could not open. Please allow pop-ups and try again." });
    }
  };

  const productFromCard = (card?: HTMLElement | null) => {
    if (!card) return undefined;
    return findProductInText(
      card.dataset.name?.split(" · ")[0],
      card.innerText?.replace(/\s+/g, " ").trim(),
      card.textContent?.replace(/\s+/g, " ").trim(),
    );
  };

  const addToBag = (item: Product) => {
    bag.add(item.id);
    setZoomedImage(undefined);
    setProductDetails(undefined);
    openBag();
  };

  const buyNow = (product?: string) => {
    const item = product ? findProduct(product) : undefined;
    if (item) addToBag(item);
    else openWhatsApp(product);
  };

  const handleClick = (event: React.MouseEvent) => {
    const target = event.target as HTMLElement;
    const interactive = target.closest<HTMLElement>("a, button, [data-name], [data-node-id]");
    if (!interactive) return;

    const name = interactive.dataset.name || "";
    const text = interactive.textContent?.replace(/\s+/g, " ").trim() || "";
    const card = target.closest<HTMLElement>(".mc-card");
    const cardProduct = productFromCard(card);
    const cardName = cardProduct?.name || card?.dataset.name?.split(" · ")[0] || card?.querySelector("h2, h3, h4, p")?.textContent?.trim();

    if (/buy now/i.test(text) || /buy now/i.test(name)) {
      if (cardProduct) {
        event.preventDefault();
        addToBag(cardProduct);
        return;
      }
    }

    if (/whatsapp|buy now|enquire about/i.test(text) || /whatsapp|buy now|enquire/i.test(name)) {
      event.preventDefault();
      openWhatsApp(cardName);
      return;
    }

    if (/view details/i.test(text) || /view details/i.test(name)) {
      event.preventDefault();
      if (!card) return;
      const paragraphs = Array.from(card.querySelectorAll("p"))
        .map((paragraph) => paragraph.textContent?.replace(/\s+/g, " ").trim())
        .filter(Boolean);
      setProductDetails({
        name: cardName || "Melt Culture candle",
        description: paragraphs.slice(1, 5).join(" "),
        image: card.querySelector("img")?.src,
      });
      return;
    }

    const clickedImage = card?.querySelector("img");
    if (card && clickedImage && (target === clickedImage || target.contains(clickedImage))) {
      event.preventDefault();
      setZoomedImage({ src: clickedImage.src, alt: cardName || "Melt Culture handcrafted candle" });
      return;
    }

    if (name.includes("Original wordmark")) {
      event.preventDefault();
      navigate("/");
      return;
    }

    const exactDestination = destinations[text];
    const partialDestination = Object.entries(destinations).find(([label]) => text === label || text.startsWith(`${label} `))?.[1];
    const destination =
      exactDestination ||
      partialDestination ||
      (text.includes("Christmas") ? "/christmas" : undefined) ||
      (text.includes("Gifts made personal") || text.includes("personal gifting") ? "/gifting" : undefined);

    if (destination) {
      event.preventDefault();
      navigate(destination);
      return;
    }

    if (text.includes("Find your gifting moment")) {
      event.preventDefault();
      document.querySelector('[data-name*="Occasions"]')?.scrollIntoView({ behavior: "smooth" });
    } else if (text.includes("Explore the Christmas collection")) {
      event.preventDefault();
      document.querySelector('[data-name="Christmas collection"]')?.scrollIntoView({ behavior: "smooth" });
    } else if (text.includes("Make it personal") || text.includes("Enquire about")) {
      event.preventDefault();
      document.querySelector('[data-name*="enquiry"], [data-name*="ordering"]')?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className={useSmallExperience ? "small-viewport" : "design-viewport"}
        onClickCapture={useSmallExperience ? undefined : handleClick}
      >
        {!clientReady ? (
          <LoadingSkeleton />
        ) : useSmallExperience ? (
          <SmallScreenExperience
            route={route as SmallRoute}
            onNavigate={(next) => navigate(next as Route)}
            onBuy={buyNow}
            onOpenBag={openBag}
            onDetails={(product) => setProductDetails(product)}
          />
        ) : (
          <div className="design-canvas" ref={canvasRef}>
            <Suspense fallback={<LoadingSkeleton />}>
              <Page key={route} />
            </Suspense>
          </div>
        )}
      </main>

      <button className="floating-whatsapp-cta" type="button" onClick={() => openWhatsApp()} aria-label="Ask about a custom order on WhatsApp">
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path d="M16.03 3.2A12.68 12.68 0 0 0 5.1 22.3L3.3 28.8l6.68-1.75A12.66 12.66 0 1 0 16.03 3.2Zm0 22.98c-2.03 0-4.02-.55-5.75-1.58l-.41-.24-3.96 1.04 1.06-3.86-.27-.4a10.32 10.32 0 1 1 9.33 5.04Zm5.66-7.73c-.31-.16-1.84-.91-2.13-1.01-.28-.11-.49-.16-.7.15-.2.31-.8 1.01-.98 1.22-.18.21-.36.23-.67.08-.31-.16-1.31-.48-2.5-1.54a9.35 9.35 0 0 1-1.73-2.15c-.18-.31-.02-.48.14-.63.14-.14.31-.36.46-.54.16-.18.21-.31.31-.52.11-.2.06-.39-.02-.54-.08-.16-.7-1.69-.96-2.31-.25-.61-.51-.52-.7-.53h-.59c-.2 0-.54.08-.82.39-.28.31-1.08 1.06-1.08 2.58s1.11 2.99 1.26 3.2c.16.21 2.18 3.33 5.28 4.67.74.32 1.31.51 1.76.65.74.23 1.41.2 1.94.12.59-.09 1.84-.75 2.1-1.48.26-.73.26-1.36.18-1.49-.08-.13-.28-.21-.59-.36Z" />
        </svg>
      </button>

      <BagCheckout />

      {zoomedImage && (
        <div className="mc-dialog-backdrop" role="presentation" onMouseDown={() => setZoomedImage(undefined)}>
          <div
            className="mc-image-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={zoomedImage.alt}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="mc-dialog-close"
              type="button"
              onClick={() => setZoomedImage(undefined)}
              aria-label="Close image"
              autoFocus
            >
              ×
            </button>
            <img src={zoomedImage.src} alt={zoomedImage.alt} />
            <p>{zoomedImage.alt}</p>
            {zoomItem && (
              <button type="button" className="mc-dialog-action" onClick={() => addToBag(zoomItem)}>
                Add to Bag · {formatCatalogPrice(zoomItem.priceInr)}
              </button>
            )}
          </div>
        </div>
      )}

      {productDetails && (
        <div className="mc-dialog-backdrop" role="presentation" onMouseDown={() => setProductDetails(undefined)}>
          <article
            className="mc-product-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-dialog-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="mc-dialog-close"
              type="button"
              onClick={() => setProductDetails(undefined)}
              aria-label="Close details"
              autoFocus
            >
              ×
            </button>
            {productDetails.image && <img src={productDetails.image} alt="" />}
            <div>
              <p className="mc-dialog-kicker">HAND-POURED IN PUNE</p>
              <h2 id="product-dialog-title">{productDetails.name}</h2>
              {productDetails.description && <p>{productDetails.description}</p>}
              {dialogItem && (
                <>
                  <p className="mc-dialog-price">{formatCatalogPrice(dialogItem.priceInr)}</p>
                  <button type="button" className="mc-dialog-action" onClick={() => addToBag(dialogItem)}>
                    Add to Bag
                  </button>
                </>
              )}
              {!dialogItem && (
                <button
                  type="button"
                  className="mc-dialog-action"
                  onClick={() => openWhatsApp(productDetails.name)}
                >
                  Ask about a custom order ↗
                </button>
              )}
            </div>
          </article>
        </div>
      )}

      {feedback && (
        <div className={`mc-feedback mc-feedback--${feedback.kind}`} role={feedback.kind === "error" ? "alert" : "status"}>
          <span className="mc-feedback-mark" aria-hidden="true" />
          <span>{feedback.message}</span>
        </div>
      )}
    </>
  );
}

export default App;
