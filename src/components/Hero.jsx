import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { getCompanyStats } from "../content/stats";
import ContourField from "./motion/ContourField";
import { Magnetic, RevealText, easeOut } from "./motion/primitives";

/** Products per area as horizontal bars, from the live product data. */
function AreaBars({ areas }) {
  const max = Math.max(1, ...areas.map((a) => a.count));
  return (
    <ul className="space-y-2" aria-label="Live products by area">
      {areas.map((a, i) => (
        <li key={a.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
          <span className="truncate text-[11.5px] text-slate-600 dark:text-slate-300">{a.name}</span>
          <span className="tabular text-[11.5px] font-semibold text-slate-900 dark:text-white">{a.count}</span>
          <span className="col-span-2 h-1.5 overflow-hidden rounded-full bg-slate-900/[0.06] dark:bg-white/[0.08]">
            <motion.span
              className="block h-full rounded-full bg-brand-gradient"
              initial={{ width: 0 }}
              animate={{ width: `${(a.count / max) * 100}%` }}
              transition={{ duration: 1, ease: easeOut, delay: 0.9 + i * 0.08 }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

function Hero({ onNavigate }) {
  const stats = getCompanyStats();
  const indicators = [
    { title: "Apps on Google Play", value: stats.androidPublished, note: stats.androidTesting ? `+${stats.androidTesting} in testing` : "Published" },
    { title: "Web platforms", value: stats.webPlatforms, note: "Live in the browser" },
    { title: "Apps on the App Store", value: stats.iosApps, note: "iOS" },
    { title: "Product areas", value: stats.productAreas, note: "With live products" },
  ].filter((i) => i.value > 0);
  const trustStats = [
    { title: `${stats.liveProducts} live products`, subtitle: `Across ${stats.productAreas} product areas` },
    { title: "AI powered", subtitle: "Smart decision workflows" },
    { title: "Enterprise ready", subtitle: "Secure, scalable architecture" },
  ];
  const sectionRef = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });
  const panelY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -60]);
  const mapScale = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 1.12]);
  const mapOpacity = useTransform(scrollYProgress, [0, 0.9], [1, 0.25]);
  const heroTitle = "Engineering AI for climate, infrastructure and national resilience";


  return (
    <section ref={sectionRef} id="top" className="relative isolate -mt-20 overflow-hidden pt-28 sm:pt-32">
      <motion.div style={{ scale: mapScale, opacity: mapOpacity }} className="absolute inset-0 -z-10">
        <ContourField draw interactive />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[var(--page)]" />
      </motion.div>

      <div className="mx-auto grid w-full max-w-[83rem] gap-14 px-5 pb-16 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-10 lg:pb-24">
        <div className="lg:col-span-7">
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: easeOut, delay: 0.1 }}
            className="inline-flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-300"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-signal-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-signal-500" />
            </span>
            AI-powered sustainability intelligence, built in Islamabad
          </motion.p>

          <RevealText
            text={heroTitle}
            delay={0.2}
            className="mt-6 max-w-[15ch] text-[clamp(40px,6.4vw,84px)] font-semibold leading-[0.98] tracking-[-0.035em] text-slate-900 dark:text-white"
          />

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: easeOut, delay: 0.75 }}
            className="mt-7 max-w-[54ch] text-[clamp(16px,1.5vw,19px)] leading-relaxed text-slate-600 dark:text-slate-300"
          >
            We build platforms that help governments, enterprises, humanitarian organisations and communities see risk earlier and act on it: disaster resilience,
            infrastructure intelligence, sustainability, education and digital transformation.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: easeOut, delay: 0.9 }}
            className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <Magnetic>
              <button
                type="button"
                onClick={() => onNavigate("/products")}
                className="btn-premium inline-flex h-12 w-full items-center justify-center rounded-full bg-brand-gradient px-7 font-medium text-white shadow-glow transition-transform active:scale-[0.97] sm:w-auto"
              >
                Explore products
              </button>
            </Magnetic>
            <button
              type="button"
              onClick={() => onNavigate("/contact")}
              className="inline-flex h-12 items-center justify-center rounded-full border border-slate-900/15 px-7 font-medium text-slate-800 transition-colors duration-300 hover:border-slate-900/40 hover:bg-slate-900/[0.03] dark:border-white/20 dark:text-white dark:hover:border-white/50 dark:hover:bg-white/[0.04]"
            >
              Talk to the team
            </button>
          </motion.div>
        </div>

        {/* Instrument panel */}
        <motion.div style={{ y: panelY }} className="[perspective:1200px] lg:col-span-5">
          <motion.div
            initial={{ opacity: 0, y: 40, rotateX: 8 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ duration: 1.1, ease: easeOut, delay: 0.55 }}
            className="rounded-[22px] border border-slate-900/10 bg-white/85 p-1.5 shadow-lift backdrop-blur-xl dark:border-white/10 dark:bg-[#0f2440]/80 dark:shadow-[0_30px_80px_-30px_rgba(0,0,0,0.7)]">
            <div className="rounded-[17px] border border-slate-900/[0.06] bg-white p-5 dark:border-white/[0.06] dark:bg-[#11294a]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">RTL at a glance</h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Our live products, by platform and area</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-signal-500/10 px-2.5 py-1 text-[11px] font-medium text-signal-700 dark:text-signal-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-signal-500" />
                  {stats.liveProducts} live
                </span>
              </div>

              <div className="mt-4 rounded-xl bg-slate-50 px-3 py-3 dark:bg-white/[0.03]">
                <AreaBars areas={stats.areas} />
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-slate-900/[0.07] dark:bg-white/[0.07]">
                {indicators.map((item, index) => (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.5, delay: 1.1 + index * 0.06 }}
                    className="bg-white p-3 dark:bg-[#11294a]"
                  >
                    <dt className="truncate text-[11.5px] leading-tight text-slate-500 dark:text-slate-400">{item.title}</dt>
                    <dd className="tabular mt-1.5 text-[20px] font-semibold leading-6 text-slate-900 dark:text-white">{item.value}</dd>
                    <dd className="mt-1 text-[10.5px] text-slate-400 dark:text-slate-500">{item.note}</dd>
                  </motion.div>
                ))}
              </dl>
              <p className="mt-3 text-[11px] text-slate-400 dark:text-slate-500">Counted automatically from our current product list.</p>
            </div>
          </motion.div>
        </motion.div>
      </div>

      <div className="mx-auto w-full max-w-[83rem] px-5 sm:px-6">
        <motion.ul
          initial="hidden"
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 1.1 } } }}
          className="grid grid-cols-1 border-t border-slate-900/10 dark:border-white/10 sm:grid-cols-3"
        >
          {trustStats.map((item) => (
            <motion.li
              key={item.title}
              variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: easeOut } } }}
              className="border-b border-slate-900/10 py-5 dark:border-white/10 sm:border-b-0 sm:border-r sm:px-6 sm:first:pl-0 sm:last:border-r-0"
            >
              <p className="font-medium text-slate-900 dark:text-white">{item.title}</p>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{item.subtitle}</p>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}

export default Hero;
