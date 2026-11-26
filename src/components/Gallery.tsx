import { useCallback, useEffect, useRef, useState } from 'react';
import {
  motion,
  AnimatePresence,
  useReducedMotion,
  type PanInfo,
} from 'motion/react';
import { GALLERY_IMAGES } from '../constants';
import {
  ZoomIn,
  Facebook,
  ArrowUp,
  X,
  ChevronLeft,
  ChevronRight,
  Images,
} from 'lucide-react';

// ==========================================
// SETTINGS
// ==========================================

const FACEBOOK_URL = 'https://www.facebook.com/milkandteaantique';

// Tiles repeat these shapes so the collage looks uneven and lively.
const SHAPES = [
  'aspect-[4/5]',
  'aspect-square',
  'aspect-[3/4]',
  'aspect-[4/3]',
  'aspect-[3/4]',
  'aspect-[5/4]',
];

const MARQUEE_WORDS = [
  'Freshly Brewed',
  'Premium Quality',
  'Signature Blends',
  'Artisan Coffee',
];

const pad = (n: number) => String(n).padStart(2, '0');

// ==========================================
// LIGHTBOX (tap a photo to see it big)
// ==========================================

function Lightbox({
  images,
  index,
  onChange,
  onClose,
}: {
  images: string[];
  index: number;
  onChange: (next: number) => void;
  onClose: () => void;
}) {
  const total = images.length;
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const go = useCallback(
    (step: number) => onChange((index + step + total) % total),
    [index, total, onChange]
  );

  // keyboard: Esc closes, arrows move
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onClose]);

  // stop the page behind from scrolling
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  // keep the current thumbnail in view
  useEffect(() => {
    thumbRefs.current[index]?.scrollIntoView({
      inline: 'center',
      block: 'nearest',
      behavior: 'smooth',
    });
  }, [index]);

  // warm up the neighbours so arrows feel instant
  useEffect(() => {
    [index + 1, index - 1].forEach((i) => {
      const img = new Image();
      img.src = images[(i + total) % total];
    });
  }, [index, images, total]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -70) go(1);
    else if (info.offset.x > 70) go(-1);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[90] flex flex-col bg-black/90 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* TOP BAR */}
      <div
        className="flex items-center justify-between px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))] text-white md:px-8"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="rounded-full bg-white/10 px-4 py-1.5 text-sm font-bold tracking-widest">
          {pad(index + 1)} <span className="text-white/40">/ {pad(total)}</span>
        </span>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded-full bg-white/10 p-2.5 transition hover:bg-white/20"
        >
          <X size={22} />
        </button>
      </div>

      {/* PHOTO */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 md:px-20">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            go(-1);
          }}
          aria-label="Previous photo"
          className="absolute left-3 z-10 hidden rounded-full bg-white/10 p-3 text-white transition hover:bg-white/25 md:block"
        >
          <ChevronLeft size={26} />
        </button>

        <AnimatePresence mode="wait">
          <motion.img
            key={index}
            src={images[index]}
            alt={`M&T Cafe photo ${index + 1}`}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.5}
            onDragEnd={handleDragEnd}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            draggable={false}
            className="max-h-full max-w-full cursor-grab select-none rounded-2xl object-contain shadow-2xl active:cursor-grabbing md:rounded-3xl"
          />
        </AnimatePresence>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            go(1);
          }}
          aria-label="Next photo"
          className="absolute right-3 z-10 hidden rounded-full bg-white/10 p-3 text-white transition hover:bg-white/25 md:block"
        >
          <ChevronRight size={26} />
        </button>
      </div>

      {/* THUMBNAILS */}
      <div
        className="flex gap-2 overflow-x-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {images.map((image, i) => (
          <button
            key={`${image}-${i}`}
            type="button"
            ref={(el) => {
              thumbRefs.current[i] = el;
            }}
            onClick={() => onChange(i)}
            aria-label={`Show photo ${i + 1}`}
            className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition md:h-16 md:w-16 ${
              i === index
                ? 'border-white opacity-100'
                : 'border-transparent opacity-50 hover:opacity-80'
            }`}
          >
            <img
              src={image}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </button>
        ))}
      </div>
    </motion.div>
  );
}

// ==========================================
// GALLERY PAGE
// ==========================================

export default function Gallery() {
  const images = GALLERY_IMAGES as string[];
  const reduceMotion = useReducedMotion();

  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 400);

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <section
      id="gallery"
      className="relative overflow-hidden bg-gray-50 pb-16 pt-24 md:pb-24 md:pt-28"
    >
      {/* soft dotted backdrop + glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            'radial-gradient(#e5e7eb 1px, transparent 1.2px)',
          backgroundSize: '22px 22px',
        }}
      />
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white blur-3xl md:h-96 md:w-96" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* ================= HEADER ================= */}
        <div className="mb-10 flex flex-col gap-6 md:mb-14 md:flex-row md:items-end md:justify-between">
          <div>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-gray-400 md:text-sm"
            >
              <span className="h-px w-8 bg-gray-300" />
              Visual Experience
            </motion.p>

            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="mt-3 text-5xl font-black leading-[0.95] tracking-tight text-black md:text-7xl"
            >
              Our <span className="text-gray-400">Atmosphere</span>
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="mt-4 max-w-md text-sm leading-relaxed text-gray-500 md:text-base"
            >
              A peek inside M&T Cafe: the drinks, the corners and the good
              moments. Tap any photo to see it up close.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-700 shadow-sm"
            >
              <Images size={15} />
              {images.length} photo{images.length === 1 ? '' : 's'}
            </motion.div>
          </div>

          <motion.a
            href={FACEBOOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-black px-8 py-4 font-bold text-white shadow-lg hover:bg-gray-800 md:w-auto"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Facebook size={20} />
            Follow Us
          </motion.a>
        </div>

        {/* ================= COLLAGE ================= */}
        {images.length === 0 ? (
          <div className="rounded-[2rem] border border-dashed border-gray-300 bg-white/70 p-14 text-center">
            <Images size={40} className="mx-auto mb-3 text-gray-300" />
            <p className="font-bold text-gray-700">No photos yet</p>
            <p className="mt-1 text-sm text-gray-500">
              Check back soon, or visit us on Facebook.
            </p>
          </div>
        ) : (
          <div className="columns-2 gap-3 md:gap-6 lg:columns-3">
            {images.map((image, index) => (
              <motion.button
                key={`${image}-${index}`}
                type="button"
                onClick={() => setOpenIndex(index)}
                aria-label={`Open photo ${index + 1}`}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '0px 0px -40px 0px' }}
                transition={{ delay: (index % 6) * 0.06 }}
                whileTap={{ scale: 0.97 }}
                className={`group relative mb-3 block w-full break-inside-avoid overflow-hidden rounded-[1.5rem] bg-gray-200 shadow-md transition-shadow duration-500 hover:shadow-2xl md:mb-6 md:rounded-[2.25rem] ${
                  SHAPES[index % SHAPES.length]
                }`}
              >
                <img
                  src={image}
                  alt={`M&T Cafe photo ${index + 1}`}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />

                {/* darkening on hover */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

                {/* photo number */}
                <span className="absolute left-3 top-3 rounded-full bg-white/80 px-3 py-1 text-[11px] font-black tracking-widest text-black backdrop-blur md:left-4 md:top-4">
                  {pad(index + 1)}
                </span>

                {/* zoom badge */}
                <span className="absolute bottom-3 right-3 flex h-10 w-10 translate-y-2 items-center justify-center rounded-full bg-white text-black opacity-0 shadow-lg transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 md:bottom-4 md:right-4 md:h-11 md:w-11">
                  <ZoomIn size={18} />
                </span>
              </motion.button>
            ))}
          </div>
        )}

        {/* ================= MARQUEE ================= */}
        <div
          className="mt-14 overflow-hidden whitespace-nowrap md:mt-20"
          aria-hidden="true"
        >
          <motion.div
            className="flex w-max"
            animate={reduceMotion ? undefined : { x: ['0%', '-50%'] }}
            transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
          >
            {[0, 1].map((copy) => (
              <div
                key={copy}
                className="flex shrink-0 items-center gap-6 pr-6 md:gap-10 md:pr-10"
              >
                {MARQUEE_WORDS.map((word) => (
                  <span
                    key={`${copy}-${word}`}
                    className="flex select-none items-center gap-6 text-5xl font-black uppercase md:gap-10 md:text-8xl"
                    style={{
                      WebkitTextStroke: '1.5px #d1d5db',
                      color: 'transparent',
                    }}
                  >
                    {word}
                    <span
                      className="text-2xl md:text-4xl"
                      style={{ WebkitTextStroke: '0', color: '#d1d5db' }}
                    >
                      {'\u2726'}
                    </span>
                  </span>
                ))}
              </div>
            ))}
          </motion.div>
        </div>

        {/* ================= FACEBOOK BAND ================= */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative mt-12 overflow-hidden rounded-[2rem] bg-[#171717] p-7 text-white md:mt-16 md:rounded-[3rem] md:p-12"
        >
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border-[30px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full border-[26px] border-white/5" />

          <div className="relative flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
                Stay in the loop
              </p>
              <h3 className="mt-2 text-3xl font-black leading-tight md:text-4xl">
                Fresh moments,
                <br />
                <span className="text-gray-400">posted all the time.</span>
              </h3>
            </div>

            <a
              href={FACEBOOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-8 py-4 font-bold text-black transition hover:bg-gray-200 active:scale-[0.98] md:w-auto"
            >
              <Facebook size={20} />
              Follow us on Facebook
            </a>
          </div>
        </motion.div>
      </div>

      {/* ================= LIGHTBOX ================= */}
      <AnimatePresence>
        {openIndex !== null && (
          <Lightbox
            images={images}
            index={openIndex}
            onChange={setOpenIndex}
            onClose={() => setOpenIndex(null)}
          />
        )}
      </AnimatePresence>

      {/* ================= SCROLL TO TOP ================= */}
      <AnimatePresence>
        {showScrollTop && openIndex === null && (
          <motion.button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            aria-label="Scroll to top"
            className="fixed bottom-5 right-4 z-50 rounded-full bg-black p-3 text-white shadow-lg transition hover:scale-110 md:bottom-8 md:right-8 md:p-4"
          >
            <ArrowUp size={20} />
          </motion.button>
        )}
      </AnimatePresence>
    </section>
  );
}
