import { useRef, useState } from "react";
import { motion } from "motion/react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Camera,
  Clock,
  Coffee,
  Image as ImageIcon,
  MapPin,
  ShoppingBag,
} from "lucide-react";

const DRINKS = [
  {
    id: 1,
    name: "Signature Latte",
    image:
      "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541516/coffee_brzv25.webp",
  },
  {
    id: 2,
    name: "Iced Matcha",
    image:
      "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541516/matcha_eaoagu.webp",
  },
  {
    id: 3,
    name: "Berry Smoothie",
    image:
      "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541516/taro_qfwjfl.webp",
  },
];

// Opening hours by day (0 = Sunday), in 24-hour time.
const HOURS: Record<number, [number, number]> = {
  0: [9, 18],
  1: [7, 20],
  2: [7, 20],
  3: [7, 20],
  4: [7, 20],
  5: [7, 20],
  6: [8, 21],
};

const formatHour = (hour: number) => {
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 === 0 ? 12 : hour % 12}:00 ${suffix}`;
};

// Phone version of the home page: an app-style screen with a swipeable
// drink carousel and big shortcut buttons.
export default function MobileHome() {
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const now = new Date();
  const [openHour, closeHour] = HOURS[now.getDay()];
  const currentHour = now.getHours() + now.getMinutes() / 60;
  const isOpen = currentHour >= openHour && currentHour < closeHour;

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;

    const card = el.firstElementChild as HTMLElement | null;
    const step = card ? card.offsetWidth + 16 : el.clientWidth;

    setActiveIndex(
      Math.min(DRINKS.length - 1, Math.max(0, Math.round(el.scrollLeft / step)))
    );
  };

  const shortcuts = [
    { label: "Our Menu", icon: Coffee, path: "/menu" },
    { label: "Order Now", icon: ShoppingBag, path: "/order" },
    { label: "Gallery", icon: ImageIcon, path: "/gallery" },
    { label: "Memories", icon: Camera, path: "/memories" },
  ];

  return (
    <section id="home" className="bg-white px-5 pt-6 pb-14 overflow-hidden">
      {/* GREETING */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <p className="text-xs font-bold tracking-widest text-gray-400 uppercase">
          Welcome to M&T Cafe
        </p>

        <h2 className="text-3xl font-black text-black mt-2 leading-tight">
          What are you
          <br />
          <span className="text-gray-400">craving today?</span>
        </h2>
      </motion.div>

      {/* SWIPEABLE DRINKS */}
      <div className="-mx-5 mt-6">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex gap-4 overflow-x-auto snap-x snap-mandatory px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {DRINKS.map((drink) => (
            <div
              key={drink.id}
              className="snap-center shrink-0 w-[72%] rounded-[2rem] bg-gray-50 border border-gray-100 p-5 flex flex-col items-center"
            >
              <img
                src={drink.image}
                alt={drink.name}
                referrerPolicy="no-referrer"
                className="h-52 w-full object-contain drop-shadow-xl"
              />

              <h3 className="font-black text-lg text-black mt-4">
                {drink.name}
              </h3>

              <button
                onClick={() => navigate("/menu")}
                className="mt-3 flex items-center gap-2 bg-black text-white text-sm font-bold px-5 py-2.5 rounded-full active:scale-95 transition"
              >
                Order
                <ArrowRight size={15} />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-center gap-2 mt-4">
          {DRINKS.map((drink, index) => (
            <span
              key={drink.id}
              className={`h-2 rounded-full transition-all ${
                index === activeIndex ? "w-6 bg-black" : "w-2 bg-gray-200"
              }`}
            />
          ))}
        </div>
      </div>

      {/* SHORTCUTS */}
      <div className="grid grid-cols-2 gap-3 mt-8">
        {shortcuts.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.label}
              onClick={() => navigate(item.path)}
              className="flex items-center gap-3 bg-gray-50 border border-gray-100 rounded-2xl p-4 text-left active:scale-95 transition"
            >
              <span className="w-10 h-10 rounded-xl bg-black text-white flex items-center justify-center shrink-0">
                <Icon size={19} />
              </span>

              <span className="font-bold text-sm text-black">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* VISIT US */}
      <div className="mt-8 rounded-[2rem] bg-[#171717] text-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-lg">Visit Us</h3>

          <span
            className={`text-[11px] font-bold px-3 py-1 rounded-full ${
              isOpen
                ? "bg-green-500/20 text-green-300"
                : "bg-red-500/20 text-red-300"
            }`}
          >
            {isOpen ? "Open now" : "Closed now"}
          </span>
        </div>

        <div className="flex items-start gap-3 text-sm text-gray-300">
          <Clock size={18} className="shrink-0 mt-0.5" />
          <span>
            Today: {formatHour(openHour)} - {formatHour(closeHour)}
          </span>
        </div>

        <div className="flex items-start gap-3 text-sm text-gray-300">
          <MapPin size={18} className="shrink-0 mt-0.5" />
          <span>Brgy. 8, Tejares Bldg., Bagumbayan, San Jose, Antique</span>
        </div>
      </div>
    </section>
  );
}
