import { useMemo } from "react";
import { motion } from "motion/react";
import { ChevronDown } from "lucide-react";

const PACKS = {
  matcha:
    "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541235/matcha_pack_a5qx65.webp",
  taro: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541248/taro_pack_huk9js.webp",
  coffee:
    "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541247/coffee_pack_pw5gzm.webp",
};

// Phone version of the intro: a short welcome screen instead of the long
// scroll animation.
export default function MobileIntro() {
  const beans = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        left: 8 + ((i * 37) % 84),
        delay: (i * 0.45) % 5,
        duration: 4 + ((i * 7) % 4),
        rotate: (i * 53) % 360,
      })),
    []
  );

  return (
    <section className="relative min-h-[100svh] overflow-hidden bg-white flex flex-col items-center justify-center px-6 pt-20 pb-24">
      {/* BIG BACKGROUND LETTERS */}
      <h1 className="absolute top-24 left-1/2 -translate-x-1/2 text-[34vw] leading-none font-black text-gray-50 select-none pointer-events-none">
        M&T
      </h1>

      {/* FALLING BEANS */}
      <div className="absolute inset-0 pointer-events-none">
        {beans.map((bean, index) => (
          <motion.div
            key={index}
            className="absolute -top-6 w-2.5 h-4 rounded-full bg-[#3d2b1f]"
            style={{ left: `${bean.left}%`, rotate: bean.rotate }}
            animate={{ y: ["0vh", "105vh"], opacity: [0, 0.8, 0.8, 0] }}
            transition={{
              duration: bean.duration,
              delay: bean.delay,
              repeat: Infinity,
              ease: "easeIn",
            }}
          />
        ))}
      </div>

      {/* PACKS */}
      <div className="relative w-full max-w-xs h-64">
        <motion.img
          src={PACKS.matcha}
          alt="Matcha Pack"
          initial={{ opacity: 0, x: 30, rotate: 0 }}
          animate={{ opacity: 1, x: 0, rotate: -14 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="absolute left-0 top-10 w-36 h-36 object-contain drop-shadow-2xl"
        />

        <motion.img
          src={PACKS.taro}
          alt="Taro Pack"
          initial={{ opacity: 0, x: -30, rotate: 0 }}
          animate={{ opacity: 1, x: 0, rotate: 14 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="absolute right-0 top-10 w-36 h-36 object-contain drop-shadow-2xl"
        />

        <motion.img
          src={PACKS.coffee}
          alt="Coffee Pack"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: [0, -10, 0] }}
          transition={{
            opacity: { duration: 0.6 },
            y: { duration: 4, repeat: Infinity, ease: "easeInOut" },
          }}
          className="absolute left-1/2 -translate-x-1/2 top-0 w-60 h-52 object-contain drop-shadow-2xl z-10"
        />
      </div>

      {/* TEXT */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.5 }}
        className="relative z-10 text-center mt-6"
      >
        <p className="text-xs font-bold tracking-[0.3em] text-gray-400 uppercase">
          Est. 2023
        </p>

        <h2 className="text-4xl font-black text-black mt-3 leading-tight">
          Freshly brewed,
          <br />
          <span className="text-gray-400">every cup.</span>
        </h2>
      </motion.div>

      {/* SCROLL HINT */}
      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 1.6, repeat: Infinity }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center text-gray-400"
      >
        <span className="text-[10px] font-bold uppercase tracking-widest">
          Swipe up
        </span>
        <ChevronDown size={22} />
      </motion.div>
    </section>
  );
}
