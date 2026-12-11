"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import type { EventItem, PageSection, TemplateContent } from "@/lib/types";
import { parseTemplateContent } from "@/lib/types";
import { todaysSky, type SkyBody } from "@/lib/ephemeris";
import { cn } from "@/lib/utils";

const A = (name: string) => `/landing-template/assets/${name}`;

function useReveal<T extends HTMLElement>(deps: unknown[] = []) {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const els = root.querySelectorAll<HTMLElement>("[data-tpl-rv]");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

function CtaButton({
  label,
  href,
  dark,
  onRegister,
  interactive,
}: {
  label?: string;
  href?: string;
  dark?: boolean;
  onRegister?: () => void;
  interactive: boolean;
}) {
  if (!label) return null;
  const cls = cn("tpl-btn", dark ? "tpl-btn-dark" : "tpl-btn-ghost");
  const inner = (
    <>
      <span className={cn("tpl-btn-ico", !dark && "ghost")}>+</span>
      {label}
    </>
  );
  if (!interactive) return <span className={cls}>{inner}</span>;
  if (href === "#register" && onRegister)
    return (
      <button type="button" className={cls} onClick={onRegister}>
        {inner}
      </button>
    );
  return (
    <a className={cls} href={href || "#register"}>
      {inner}
    </a>
  );
}

function Heading({ content }: { content: TemplateContent }) {
  return (
    <h2 className="tpl-h">
      {content.heading}
      {content.accent ? (
        <>
          {" "}
          <span className="accent">{content.accent}</span>
        </>
      ) : null}
    </h2>
  );
}

export function TemplateSection({
  section,
  event,
  onRegister,
  onShare,
  onReport,
  interactive = true,
}: {
  section: PageSection;
  event?: Pick<EventItem, "organizerName" | "name">;
  onRegister?: () => void;
  onShare?: () => void;
  onReport?: () => void;
  interactive?: boolean;
}) {
  const c = parseTemplateContent(section.content);
  const body = c.body || c.sub || "";
  const rootRef = useReveal<HTMLElement>([section.id]);
  const heroRef = useRef<HTMLElement | null>(null);
  const sunRef = useRef<HTMLDivElement | null>(null);
  const cloudsRef = useRef<HTMLDivElement | null>(null);
  const copyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (section.type !== "hero" || !interactive) return;
    const onScroll = () => {
      const el = heroRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const progress = Math.min(
        1,
        Math.max(0, -rect.top / Math.max(1, rect.height - window.innerHeight * 0.4)),
      );
      if (sunRef.current)
        sunRef.current.style.transform = `translateX(-50%) translateY(${-progress * 120}px) scale(${1 + progress * 0.25})`;
      if (cloudsRef.current)
        cloudsRef.current.style.transform = `translateY(${progress * 60}px)`;
      if (copyRef.current) {
        copyRef.current.style.opacity = String(1 - progress * 0.85);
        copyRef.current.style.transform = `translateY(${-progress * 70}px)`;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [section.type, interactive]);

  switch (section.type) {
    case "hero":
      return (
        <section className="tpl-hero" id="hero" ref={(el) => { heroRef.current = el; rootRef.current = el; }}>
          <div className="tpl-topnav">
            <span className="brand">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
                <circle cx="12" cy="12" r="3.2" />
                <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-24 12 12)" />
                <circle cx="20.3" cy="8.4" r="1.1" fill="currentColor" />
              </svg>
              {event?.organizerName || "Gatherly"}
            </span>
            <nav className="tpl-navpill" aria-label="Sections">
              <a href="#features">Features</a>
              <a href="#steps">Steps</a>
              <a href="#sky">Sky</a>
              <a href="#faq">FAQ</a>
            </nav>
            {interactive ? (
              <span style={{ justifySelf: "end", display: "flex", alignItems: "center", gap: 14 }}>
                {onShare && (
                  <button type="button" onClick={onShare} style={{ background: "none", border: 0, cursor: "pointer", font: "inherit", fontSize: 13, fontWeight: 500, color: "var(--tpl-ink)" }}>
                    Share
                  </button>
                )}
                {onReport && (
                  <button type="button" onClick={onReport} style={{ background: "none", border: 0, cursor: "pointer", font: "inherit", fontSize: 13, color: "var(--tpl-ink2)" }}>
                    Report
                  </button>
                )}
                {onRegister && (
                  <button type="button" className="nav-cta" onClick={onRegister}>
                    Register
                    <span className="tpl-dot-ico">↗</span>
                  </button>
                )}
              </span>
            ) : (
              <span className="nav-cta" style={{ justifySelf: "end" }}>
                Register <span className="tpl-dot-ico">↗</span>
              </span>
            )}
          </div>
          <div className="tpl-sun" ref={sunRef} aria-hidden />
          <div className="tpl-clouds" ref={cloudsRef} aria-hidden style={{ position: "absolute", inset: 0 }}>
            <img className="tpl-cloud tpl-cloud-back" style={{ left: "-16%", bottom: "14%", width: "56vw", opacity: 0.75 }} src={c.image || A("cloud-9.webp")} alt="" />
            <img className="tpl-cloud tpl-cloud-back" style={{ right: "-14%", bottom: "18%", width: "50vw", opacity: 0.7 }} src={A("cloud-2.webp")} alt="" />
            <img className="tpl-cloud tpl-cloud-mid" style={{ left: "-4%", bottom: "0%", width: "46vw" }} src={A("cloud-4.webp")} alt="" />
            <img className="tpl-cloud tpl-cloud-mid" style={{ right: "-4%", bottom: "-2%", width: "46vw", transform: "scaleX(-1)" }} src={A("cloud-9.webp")} alt="" />
            <img className="tpl-cloud" style={{ left: "-18%", bottom: "-14%", width: "62vw" }} src={A("cloud-2.webp")} alt="" />
          </div>
          <div className="tpl-hero-copy" ref={copyRef}>
            {c.kicker && <p className="tpl-kicker">{c.kicker}</p>}
            <h1 className="tpl-h tpl-hero-h">{c.heading}</h1>
            {body && <p className="tpl-sub" style={{ textAlign: "center" }}>{body}</p>}
            <div className="tpl-pills center">
              <CtaButton label={c.ctaPrimary || "Save your seat"} href={c.ctaPrimaryHref} dark onRegister={onRegister} interactive={interactive} />
              <CtaButton label={c.ctaSecondary} href={c.ctaSecondaryHref} onRegister={onRegister} interactive={interactive} />
            </div>
          </div>
        </section>
      );

    case "engine":
      return (
        <section className="tpl-engine" id="engine" ref={rootRef}>
          <motion.div
            className="tpl-engine-img"
            initial={{ opacity: 0, scale: 0.94 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <img src={c.image || A("council.webp")} alt="" />
          </motion.div>
          <div style={{ display: "grid", gap: 18 }} data-tpl-rv="" className="tpl-reveal">
            <Heading content={c} />
            {body && <p className="tpl-sub">{body}</p>}
            <div className="tpl-pills">
              <CtaButton label={c.ctaPrimary} href={c.ctaPrimaryHref} dark onRegister={onRegister} interactive={interactive} />
            </div>
            {!!c.stats?.length && (
              <div className="tpl-stats">
                {c.stats.map((s, i) => (
                  <p className="tpl-stat" key={i}>
                    <b>{s.value}</b>
                    <span>{s.label}</span>
                  </p>
                ))}
              </div>
            )}
          </div>
        </section>
      );

    case "bento": {
      const defaults = [
        { num: "5", title: "", body: "traditions read the same sky", tag: "mint" },
        { num: "", title: "Ask in plain words", body: "", tag: "lilac" },
        { num: "27", title: "", body: "lunar mansions tracked daily", tag: "coral" },
        { num: "±1°", title: "", body: "live ephemeris, no guesswork", tag: "sage" },
        { num: "", title: "Five voices, weighed into one", body: "#one verdict", tag: "tall" },
        { num: "", title: "The answer, in your pocket", body: "Built around one question", tag: "wide" },
      ];
      const items = defaults.map((d, i) => ({ ...d, ...(c.items?.[i] || {}) }));
      const tones = ["tpl-b-mint", "tpl-b-lilac", "tpl-b-coral", "tpl-b-sage"];
      return (
        <section className="tpl-bento-wrap" id="why" ref={rootRef}>
          <Heading content={c} />
          <div className="tpl-bento" style={{ gridTemplateColumns: "repeat(12,1fr)", gridTemplateRows: "repeat(2,minmax(150px,auto))" }}>
            <article className="tpl-b tpl-b-mint tpl-reveal" data-tpl-rv="" style={{ gridColumn: "1/5", gridRow: "1/3" }}>
              <div className="tpl-orbit" aria-hidden>
                <div className="tpl-ring r1"><img src={A("moon.webp")} alt="" /></div>
                <div className="tpl-ring r2"><img src={A("mars.webp")} alt="" /><img src={A("venus.webp")} alt="" style={{ left: "auto", right: "-8%", top: "60%" }} /></div>
                <div className="tpl-ring r3"><img src={A("jupiter.webp")} alt="" /><img src={A("saturn.webp")} alt="" style={{ left: "auto", right: "-6%", top: "70%" }} /></div>
                <img src={A("sun.webp")} alt="" style={{ position: "absolute", inset: "36%", width: "28%" }} />
              </div>
              <p className="tpl-b-num" style={{ position: "relative" }}>{items[0].num}</p>
              <p className="tpl-b-label" style={{ position: "relative", maxWidth: "55%" }}>{items[0].body}</p>
            </article>
            <article className="tpl-b tpl-b-lilac tpl-reveal" data-tpl-rv="" style={{ gridColumn: "5/8", gridRow: "1/3", display: "grid", placeItems: "center" }}>
              <img src={A("crystal.webp")} alt="" style={{ width: "62%", filter: "drop-shadow(0 24px 30px rgba(80,60,140,.25))" }} />
              <p className="tpl-b-tag" style={{ position: "absolute", left: 16, bottom: 16 }}>{items[1].title || "Ask in plain words"}</p>
            </article>
            <article className="tpl-b tpl-b-coral tpl-reveal" data-tpl-rv="" style={{ gridColumn: "8/13", gridRow: "1/3" }}>
              <p className="tpl-b-num" style={{ color: "#fff" }}>{items[2].num}</p>
              <p className="tpl-b-label" style={{ color: "#fff" }}>{items[2].body}</p>
              <p className="tpl-b-title" style={{ color: "#fff", marginTop: 10 }}>{items[2].title}</p>
              <img className="tpl-b-img" src={A("moon-obsidian.webp")} alt="" />
            </article>
            <article className="tpl-b tpl-b-sage tpl-reveal" data-tpl-rv="" style={{ gridColumn: "1/7" }}>
              <p className="tpl-b-num">{items[3].num}</p>
              <p className="tpl-b-label">{items[3].body}</p>
              {items[3].title && <p className="tpl-b-title" style={{ marginTop: 6, fontSize: 17 }}>{items[3].title}</p>}
            </article>
            <article className="tpl-b tpl-reveal" data-tpl-rv="" style={{ gridColumn: "7/13", background: "linear-gradient(170deg,#f6b2ad,var(--tpl-coral-a))", color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, textAlign: "center" }}>
              <span className="tpl-b-tag" style={{ background: "rgba(255,255,255,.25)", color: "#fff" }}>{items[4].body || "#one verdict"}</span>
              <div style={{ display: "flex", gap: 8 }} aria-hidden>
                <img src={A("vedic.webp")} alt="" style={{ width: 44, height: 44, borderRadius: 14, objectFit: "cover" }} />
                <img src={A("western.webp")} alt="" style={{ width: 44, height: 44, borderRadius: 14, objectFit: "cover" }} />
                <img src={A("chinese.webp")} alt="" style={{ width: 44, height: 44, borderRadius: 14, objectFit: "cover" }} />
              </div>
              <p className="tpl-b-title" style={{ color: "#fff" }}>{items[4].title}</p>
            </article>
          </div>
          {tones.length > 0 && c.items && c.items.length > 6 && (
            <div className="tpl-grid-cards" style={{ padding: 0, marginTop: 12 }}>
              {c.items.slice(6).map((item, i) => (
                <article key={i} className="tpl-fcard">
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      );
    }

    case "features":
      return (
        <section style={{ padding: "clamp(50px,8vw,110px) 0" }} id="features" ref={rootRef}>
          <div className="tpl-sec-head tpl-reveal" data-tpl-rv="">
            <Heading content={c} />
            {body && <p className="tpl-sub">{body}</p>}
          </div>
          <div className="tpl-grid-cards">
            {(c.items || []).map((item, i) => (
              <article key={i} className="tpl-fcard tpl-reveal" data-tpl-rv="" style={{ transitionDelay: `${i * 60}ms` }}>
                {item.tag && <span className="tpl-b-tag">{item.tag}</span>}
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </section>
      );

    case "showcase":
      return (
        <section style={{ padding: "clamp(50px,8vw,110px) 0", background: "linear-gradient(180deg,#fff,#f6f1ea)" }} id="showcase" ref={rootRef}>
          <div className="tpl-sec-head tpl-reveal" data-tpl-rv="">
            <Heading content={c} />
            {body && <p className="tpl-sub">{body}</p>}
          </div>
          <div className="tpl-rail">
            {(c.items || []).map((item, i) => (
              <article key={i} className="tpl-seer tpl-reveal" data-tpl-rv="">
                {item.tag && item.tag.startsWith("/") ? (
                  <img src={item.tag} alt="" style={{ width: "100%", height: 130, objectFit: "cover", borderRadius: 18 }} />
                ) : (
                  <span className="tpl-b-tag">{item.tag || `0${i + 1}`}</span>
                )}
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </section>
      );

    case "stack":
      return (
        <section style={{ padding: "clamp(50px,8vw,110px) 0" }} id="stack" ref={rootRef}>
          <div className="tpl-sec-head tpl-reveal" data-tpl-rv="">
            <Heading content={c} />
            {body && <p className="tpl-sub">{body}</p>}
          </div>
          <div className="tpl-stack">
            {(c.items || []).map((item, i) => (
              <article key={i} className="tpl-stack-row">
                <span className="n">{item.num || String(i + 1).padStart(2, "0")}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </section>
      );

    case "rituals":
      return (
        <section className="tpl-rituals" id="rituals" ref={rootRef}>
          <img className="tpl-float" style={{ left: "8%", top: "16%" }} src={A("candle.webp")} alt="" aria-hidden />
          <img className="tpl-float" style={{ right: "10%", top: "22%", animationDelay: "1.2s" }} src={A("bowl.webp")} alt="" aria-hidden />
          <img className="tpl-float" style={{ left: "14%", bottom: "14%", animationDelay: "2s" }} src={A("stones.webp")} alt="" aria-hidden />
          <img className="tpl-float" style={{ right: "16%", bottom: "18%", animationDelay: "0.6s" }} src={A("crystal.webp")} alt="" aria-hidden />
          <div className="tpl-reveal" data-tpl-rv="" style={{ position: "relative", display: "grid", justifyItems: "center", gap: 18 }}>
            {c.kicker && <p className="tpl-kicker">{c.kicker}</p>}
            <Heading content={c} />
            <div className="tpl-pills center">
              <CtaButton label={c.ctaPrimary} href={c.ctaPrimaryHref} dark onRegister={onRegister} interactive={interactive} />
              <CtaButton label={c.ctaSecondary} href={c.ctaSecondaryHref} onRegister={onRegister} interactive={interactive} />
            </div>
            {c.note && <p className="tpl-sub" style={{ textAlign: "center" }}>{c.note}</p>}
          </div>
        </section>
      );

    case "sky":
      return <SkySection content={c} body={body} onRegister={onRegister} interactive={interactive} />;

    case "steps":
      return (
        <section className="tpl-steps" id="steps" ref={rootRef}>
          <div className="tpl-steps-art" aria-hidden>
            <img src={A("arch-1.webp")} alt="" style={{ position: "absolute", left: 0, top: 0, width: "54%", borderRadius: "140px 140px 24px 24px", filter: "drop-shadow(0 20px 30px rgba(18,18,18,.18))" }} />
            <img src={A("arch-3.webp")} alt="" style={{ position: "absolute", right: "4%", top: "22%", width: "40%", borderRadius: "120px 120px 24px 24px", filter: "drop-shadow(0 20px 30px rgba(18,18,18,.18))" }} />
            <div className="tpl-step-ui" style={{ left: "38%", bottom: "4%" }}>
              <p className="t">Your details</p>
              <div className="f"><span>Date</span><b>Today</b></div>
              <div className="f"><span>Seat</span><b>Reserved</b></div>
              <div className="f"><span>Ticket</span><b>Free</b></div>
            </div>
            <div className="tpl-step-ui" style={{ left: "4%", bottom: "-4%" }}>
              <p className="t">Ask anything</p>
              <p className="tpl-bub me">Is this for me?</p>
              <p className="tpl-bub them"><b>Absolutely.</b> Two minutes and you’re in.</p>
            </div>
          </div>
          <div className="tpl-reveal" data-tpl-rv="">
            {c.kicker && <p className="tpl-kicker">{c.kicker}</p>}
            <div style={{ marginTop: 8 }}>
              <Heading content={c} />
            </div>
            <ol className="tpl-step-list">
              {(c.items || []).map((item, i) => (
                <li key={i} className={i === 0 ? "on" : undefined}>
                  <span className="no">{i + 1}</span>
                  <span>
                    <b style={{ fontWeight: 500 }}>{item.title}</b>
                    {item.body ? <span style={{ display: "block", fontSize: 12, color: "var(--tpl-ink2)" }}>{item.body}</span> : null}
                  </span>
                </li>
              ))}
            </ol>
            <div className="tpl-pills">
              <CtaButton label={c.ctaPrimary} href={c.ctaPrimaryHref} dark onRegister={onRegister} interactive={interactive} />
            </div>
          </div>
        </section>
      );

    case "cta": {
      const moon = todaysSky().find((b) => b.name === "Moon");
      const tiles = c.items || [];
      return (
        <section style={{ padding: "clamp(40px,7vw,90px) 4vw" }} id="cta" ref={rootRef}>
          <div className="tpl-collage tpl-reveal" data-tpl-rv="">
            <div className="tpl-cg">
              <p className="t">Today</p>
              <p className="big">{moon ? `Moon in ${moon.sign}` : "Today"}</p>
              <p className="s">computed live in your browser</p>
            </div>
            <div className="tpl-cg"><img src={A("i-moon.webp")} alt="" /></div>
            <div className="tpl-cg">
              <p className="t">Compatibility</p>
              <p className="big">81<small style={{ fontSize: "0.45em" }}>/100</small></p>
              <p className="s" style={{ color: "#3f8f5c" }}>Supportive</p>
            </div>
            <div className="tpl-cg grad">
              <p className="t" style={{ color: "#fff" }}>Ask once</p>
              <p className="big" style={{ color: "#fff" }}>Five voices,<br />one verdict</p>
            </div>
            <div className="tpl-cg wide">
              <p className="t">{tiles[0]?.tag || "Your chart"}</p>
              <p className="big" style={{ fontSize: 24 }}>{tiles[0]?.title || c.heading}</p>
              <p className="s">{tiles[0]?.body || body}</p>
            </div>
            <div className="tpl-cg"><img src={A("i-planet.webp")} alt="" /></div>
            <div className="tpl-cg">
              <img src={A("i-hourglass.webp")} alt="" style={{ width: "44%" }} />
              <p className="s">4-7-8 breath · 2 min</p>
            </div>
          </div>
          <div style={{ textAlign: "center", marginTop: 44, display: "grid", justifyItems: "center", gap: 18 }} className="tpl-reveal" data-tpl-rv="">
            <h2 className="tpl-h">
              {c.heading}
              {c.accent ? <span className="accent"> {c.accent}</span> : null}
            </h2>
            {body && <p className="tpl-sub" style={{ textAlign: "center" }}>{body}</p>}
            <CtaButton label={c.ctaPrimary || "Save your seat"} href={c.ctaPrimaryHref} dark onRegister={onRegister} interactive={interactive} />
          </div>
        </section>
      );
    }

    case "ask":
      return (
        <section className="tpl-ask" id="ask" ref={rootRef}>
          <h2 className="tpl-giant" aria-label={section.title}>
            <span>{c.heading || "Ask"}</span>
            <span className="tpl-ask-card">
              <b>{c.kicker || "Gatherly"}</b>
              <span>{c.sub || "Your first seat is free"}</span>
              <span>{c.accent || "One form · instant confirmation"}</span>
            </span>
            <span>{c.ctaPrimary || "the sky"}</span>
          </h2>
          {interactive ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onRegister?.();
              }}
              style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", marginTop: 30 }}
            >
              <input
                required
                placeholder={body || "Your name or question…"}
                style={{ minHeight: 48, borderRadius: 999, border: "1px solid rgba(18,18,18,.15)", padding: "0 20px", minWidth: 240, background: "#fff", font: "inherit", fontSize: 13 }}
              />
              <input
                type="date"
                style={{ minHeight: 48, borderRadius: 999, border: "1px solid rgba(18,18,18,.15)", padding: "0 18px", background: "#fff", font: "inherit", fontSize: 13 }}
              />
              <button type="submit" className="tpl-btn tpl-btn-dark">
                <span className="tpl-btn-ico">+</span>
                {c.ctaSecondary || "Save your seat"}
              </button>
            </form>
          ) : (
            <div className="tpl-pills center" style={{ marginTop: 28 }}>
              <CtaButton label={c.ctaSecondary || "Save your seat"} href={c.ctaSecondaryHref || "#register"} dark onRegister={onRegister} interactive={interactive} />
            </div>
          )}
          {body && interactive && (
            <p className="tpl-sub" style={{ margin: "14px auto 0", textAlign: "center" }}>{body}</p>
          )}
        </section>
      );

    default:
      return (
        <section style={{ padding: "clamp(50px,8vw,100px) 4vw" }} ref={rootRef}>
          <Heading content={c} />
          {body && <p className="tpl-sub" style={{ marginTop: 12 }}>{body}</p>}
        </section>
      );
  }
}

function SkySection({
  content,
  body,
  onRegister,
  interactive,
}: {
  content: TemplateContent;
  body: string;
  onRegister?: () => void;
  interactive: boolean;
}) {
  const ref = useReveal<HTMLElement>([]);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);
  const computed: SkyBody[] = todaysSky();
  const items =
    content.items?.length
      ? content.items.map((item) => ({
          name: item.title,
          image: item.tag && item.tag.startsWith("/") ? item.tag : A(item.tag || "sun.webp"),
          position: item.body,
          note: "",
        }))
      : computed.map((b) => ({
          name: b.name,
          image: A(b.image),
          position: `${b.sign} · ${b.degree}°`,
          note: b.note,
        }));

  function onScroll() {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setProgress(max > 0 ? el.scrollLeft / max : 0);
  }
  function step(dir: 1 | -1) {
    trackRef.current?.scrollBy({ left: dir * 460, behavior: "smooth" });
  }

  return (
    <section className="tpl-sky" id="sky" ref={ref}>
      {content.kicker && <p className="tpl-kicker">{content.kicker}</p>}
      <div style={{ marginTop: 8 }} className="tpl-reveal" data-tpl-rv="">
        <Heading content={content} />
      </div>
      {body && <p className="tpl-sub" style={{ marginTop: 10 }}>{body}</p>}
      <div className="tpl-sky-viewport" ref={trackRef} onScroll={onScroll} tabIndex={0} aria-label="Planets today">
        <div className="tpl-sky-track">
          {items.map((item, i) => (
            <article key={`${item.name}-${i}`} className="tpl-planet-lg">
              <img src={item.image} alt="" />
              <b>{item.name}</b>
              <span className="pos">{item.position}</span>
              {item.note && <p>{item.note}</p>}
            </article>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 6 }}>
        <button type="button" className="tpl-btn tpl-btn-ghost" style={{ padding: 0, minHeight: 0 }} aria-label="Previous" onClick={() => step(-1)}>
          <span className="tpl-btn-ico ghost">←</span>
        </button>
        <button type="button" className="tpl-btn tpl-btn-ghost" style={{ padding: 0, minHeight: 0 }} aria-label="Next" onClick={() => step(1)}>
          <span className="tpl-btn-ico ghost">→</span>
        </button>
        <span className="tpl-car-bar">
          <i style={{ width: `${Math.max(8, progress * 100)}%` }} />
        </span>
        <span style={{ fontSize: 11, color: "var(--tpl-ink2)" }}>
          Positions computed live in your browser (approximate)
        </span>
        {interactive && onRegister && (
          <button type="button" className="tpl-btn tpl-btn-dark" style={{ marginLeft: "auto" }} onClick={onRegister}>
            <span className="tpl-btn-ico">+</span> Register
          </button>
        )}
      </div>
    </section>
  );
}
