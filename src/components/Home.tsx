
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Typewriter } from 'react-simple-typewriter';
import useIsMobile from './useIsMobile';
import MobileHome from './MobileHome';

const drinks = [
  {
    id: 1,
    name: 'Signature Latte',
    image: 'https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541516/coffee_brzv25.webp'
  },
  {
    id: 2,
    name: 'Iced Matcha',
    image: 'https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541516/matcha_eaoagu.webp'
  },
  {
    id: 3,
    name: 'Berry Smoothie',
    image: 'https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541516/taro_qfwjfl.webp'
  },
];

function HomeDesktop() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % drinks.length);
    }, 4000);

    return () => clearInterval(timer);
  }, []);

  return (
    <section
      id="home"
      className="min-h-screen flex flex-col md:flex-row items-center justify-center px-4 py-20 overflow-hidden bg-white"
    >

      {/* Left */}
      <div className="flex-1 max-w-2xl space-y-8 z-10">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-sm font-bold tracking-widest text-gray-400 uppercase"
        >
          Est. 2023
        </motion.h2>

        <h1 className="text-6xl md:text-8xl font-black text-black leading-tight">
          Welcome to <br />
          <span className="text-gray-400">
            <Typewriter
              words={['M&T Cafe', 'Your Daily Brew', 'Quality Coffee']}
              loop={0}
              cursor
              cursorStyle="_"
              typeSpeed={70}
              deleteSpeed={50}
              delaySpeed={2000}
            />
          </span>
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="text-lg text-gray-500 max-w-lg leading-relaxed"
        >
          Experience the art of coffee making with our premium selection of beans and handcrafted beverages. Every cup tells a story of passion and quality.
        </motion.p>
      </div>

      {/* Right (floating drinks with dynamic sizes) */}
      <div className="flex-1 relative h-[600px] w-full flex items-center justify-center mt-20 md:mt-0">
        <div className="absolute inset-0 bg-gray-50 rounded-full blur-3xl opacity-50 scale-150" />

        <div className="relative w-full h-full flex items-center justify-center">
          <AnimatePresence mode="popLayout">
            {drinks.map((drink, index) => {
              const isActive = index === currentIndex;
              const isNext = index === (currentIndex + 1) % drinks.length;
              const isPrev = index === (currentIndex - 1 + drinks.length) % drinks.length;

              if (!isActive && !isNext && !isPrev) return null;

              // Dynamic sizes for active vs side drinks
              const containerClasses = isActive
                ? "absolute w-64 md:w-100 h-96 md:h-[450px] flex items-center justify-center"
                : "absolute w-44 md:w-56 h-64 md:h-80 flex items-center justify-center";

              return (
                <motion.div
                  key={drink.id}
                  initial={{ opacity: 0, scale: 0.8, x: 100, zIndex: 0 }}
                  animate={{
                    opacity: isActive ? 1 : 0.4,
                    scale: isActive ? 1.1 : 0.9,
                    x: isActive ? 0 : isNext ? 150 : -150,
                    zIndex: isActive ? 20 : 10,
                    filter: isActive ? 'blur(0px)' : 'blur(4px)',
                  }}
                  exit={{ opacity: 0, scale: 0.5, x: -100 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  className={containerClasses}
                >
                  <img
                    src={drink.image}
                    alt={drink.name}
                    className="w-full h-full object-contain drop-shadow-2xl"
                    referrerPolicy="no-referrer"
                  />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Decorative Elements */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 80, repeat: Infinity, ease: 'linear' }}
          className="absolute -top-10 -right-10 w-32 h-32 border-2 border-dashed border-gray-200 rounded-full"
        />

        <motion.div
          animate={{ y: [0, -20, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-10 -left-10 w-20 h-20 bg-black/5 rounded-2xl rotate-12"
        />
      </div>

    </section>
  );
}

// Phones get their own layout; computers keep the original design.
export default function Home() {
  const isMobile = useIsMobile();

  return isMobile ? <MobileHome /> : <HomeDesktop />;
}
