import { motion } from 'motion/react';
import { Coffee, Users, Clock } from 'lucide-react';
import useIsMobile from './useIsMobile';

const stats = [
  { icon: Coffee, label: 'Cups Served', value: '10K+' },
  { icon: Users, label: 'Happy Customers', value: '7K+' },
  { icon: Clock, label: 'Years Experience', value: '3' },
];

function AboutDesktop() {
  return (
    <section id="about" className="py-24 bg-gray-50 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row items-center gap-16">
          {/* Left Side - Image Grid */}
          <div className="flex-1 relative grid grid-cols-2 gap-4">
            <motion.div 
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-4"
            >
              <div className="h-64 rounded-3xl overflow-hidden shadow-xl">
                <img 
  src="https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541860/drinks_mdnnoq.webp"
  alt="Cafe Interior 1"
  className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
  referrerPolicy="no-referrer"
/>
              </div>
              <div className="h-48 rounded-3xl overflow-hidden shadow-xl">
                <img 
  src="https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541860/fries_mbc0yf.webp"
  alt="Cafe Interior 2"
  className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
  referrerPolicy="no-referrer"
/>
              </div>
            </motion.div>
            <motion.div 
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-4 pt-12"
            >
              <div className="h-48 rounded-3xl overflow-hidden shadow-xl">
                <img 
  src="https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541860/venue_xjsmrb.webp"
  alt="Cafe Interior 3"
  className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
  referrerPolicy="no-referrer"
/>
              </div>
              <div className="h-64 rounded-3xl overflow-hidden shadow-xl">
                <img 
  src="https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541860/burger_lku0px.webp"
  alt="Cafe Interior 4"
  className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
  referrerPolicy="no-referrer"
/>
              </div>
            </motion.div>

            {/* Decorative Badge */}
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-black rounded-full flex items-center justify-center border-8 border-white shadow-2xl z-20"
            >
              <div className="text-center">
                <span className="block text-white font-black text-2xl leading-none">3</span>
                <span className="block text-gray-400 text-[10px] uppercase font-bold tracking-widest">Years</span>
              </div>
            </motion.div>
          </div>

          {/* Right Side - Content */}
          <div className="flex-1 space-y-8">
            <div className="space-y-4">
              <motion.h2 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="text-sm font-bold tracking-widest text-gray-400 uppercase"
              >
                Our Story
              </motion.h2>
              <motion.h3 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="text-4xl md:text-5xl font-black text-black leading-tight"
              >
                Serving Excellence <br />
                <span className="text-gray-400">Since 2023</span>
              </motion.h3>
              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 }}
                className="text-lg text-gray-500 leading-relaxed"
              >
                M&T Cafe started with a simple mission: to bring the finest coffee culture to our community. We believe that every cup of coffee is an opportunity to create a moment of joy.
              </motion.p>
              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 }}
                className="text-lg text-gray-500 leading-relaxed"
              >
                Our drinks are made from carefully selected ingredients and crafted to deliver rich, satisfying flavors. Whether you're grabbing a quick refreshment or enjoying a relaxing time with friends, we have the perfect drink for you.
              </motion.p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-8 pt-8 border-t border-gray-200">
              {stats.map((stat, index) => (
                <motion.div 
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 + 0.4 }}
                  className="flex items-center gap-4"
                >
                  <div className="p-3 bg-white rounded-2xl shadow-sm border border-gray-100">
                    <stat.icon className="text-black w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-2xl font-black text-black">{stat.value}</h4>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{stat.label}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


const ABOUT_PHOTOS = [
  { src: 'https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541860/drinks_mdnnoq.webp', alt: 'Our drinks' },
  { src: 'https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541860/fries_mbc0yf.webp', alt: 'Our fries' },
  { src: 'https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541860/venue_xjsmrb.webp', alt: 'Our cafe' },
  { src: 'https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541860/burger_lku0px.webp', alt: 'Our burger' },
];

// Phone version: story first, swipeable photos, compact stats.
function AboutMobile() {
  return (
    <section id="about" className="bg-gray-50 pt-24 pb-12 overflow-hidden">
      <div className="px-5">
        <p className="text-xs font-bold tracking-widest text-gray-400 uppercase">
          Our Story
        </p>

        <h2 className="text-3xl font-black text-black mt-2 leading-tight">
          Serving Excellence
          <br />
          <span className="text-gray-400">Since 2023</span>
        </h2>
      </div>

      {/* SWIPEABLE PHOTOS */}
      <div className="mt-6 flex gap-3 overflow-x-auto snap-x snap-mandatory px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {ABOUT_PHOTOS.map((photo) => (
          <div
            key={photo.src}
            className="snap-center shrink-0 w-[70%] h-64 rounded-[2rem] overflow-hidden shadow-lg"
          >
            <img
              src={photo.src}
              alt={photo.alt}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        ))}
      </div>

      {/* STORY */}
      <div className="px-5 mt-7 space-y-4 text-[15px] text-gray-500 leading-relaxed">
        <p>
          M&T Cafe started with a simple mission: to bring the finest coffee
          culture to our community. We believe that every cup of coffee is an
          opportunity to create a moment of joy.
        </p>

        <p>
          Our drinks are made from carefully selected ingredients and crafted to
          deliver rich, satisfying flavors. Whether you're grabbing a quick
          refreshment or enjoying a relaxing time with friends, we have the
          perfect drink for you.
        </p>
      </div>

      {/* STATS */}
      <div className="px-5 mt-8 grid grid-cols-3 gap-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm py-4 px-2 flex flex-col items-center text-center"
          >
            <stat.icon className="w-5 h-5 text-black" />
            <h4 className="text-xl font-black text-black mt-2">{stat.value}</h4>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">
              {stat.label}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

// Phones get their own layout; computers keep the original design.
export default function About() {
  const isMobile = useIsMobile();

  return isMobile ? <AboutMobile /> : <AboutDesktop />;
}
