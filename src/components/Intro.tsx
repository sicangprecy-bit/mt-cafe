import { useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import useIsMobile from './useIsMobile';
import MobileIntro from './MobileIntro';

gsap.registerPlugin(ScrollTrigger);

function IntroDesktop() {
  const containerRef = useRef<HTMLDivElement>(null);
  const cup1Ref = useRef<HTMLDivElement>(null);
  const cup2Ref = useRef<HTMLDivElement>(null);
  const cup3Ref = useRef<HTMLDivElement>(null);
  const beansRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 1,
        },
      });

      // CENTER CUPS
      gsap.set([cup1Ref.current, cup2Ref.current, cup3Ref.current], {
        xPercent: -35, // middle cup slightly right
        yPercent: -60,
        left: '50%',
        top: '50%',
        position: 'absolute',
      });

      // STEP 1: focus middle cup
      tl.to(cup1Ref.current, {
        scale: 1.5,
        zIndex: 10,
        duration: 1,
      })

      // STEP 2: side cups move to sides
      .to(cup2Ref.current, {
        x: '-150%',
        rotate: -15,
        opacity: 0.5,
        scale: 0.8,
        duration: 1,
      }, 0)
      .to(cup3Ref.current, {
        x: '150%',
        rotate: 15,
        opacity: 0.5,
        scale: 0.8,
        duration: 1,
      }, 0)

      // STEP 3: show beans
      .to(beansRef.current, {
        opacity: 1,
        duration: 0.3,
      })

      // STEP 4: tilt middle cup to pour
      .to(cup1Ref.current, {
        rotate: 18,
        x: '15%',
        transformOrigin: '80% 20%',
        duration: 1,
      })

      // STEP 5: continuous fall of beans + fade out
      .to('.bean-particle', {
        x: () => gsap.utils.random(-25, 25),
        y: '250vh', // fall through home
        opacity: 1,
        stagger: {
          each: 0.02,
          from: 'start',
        },
        duration: 3,
        ease: 'power1.out',
      })
      .to('.bean-particle', {
        opacity: 0, // fade out at the end
        duration: 0.5,
        stagger: {
          each: 0.02,
          from: 'start',
        },
      }, '-=0.5'); // slight overlap for smooth fade

      // START POSITION FOR BEANS
      gsap.set('.bean-particle', {
        position: 'absolute',
        left: '70%',
        top: '42%',
      });

    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div className="relative w-full overflow-visible bg-white">
      {/* Scroll Container */}
      <div ref={containerRef} className="relative h-[150vh] w-full">

        {/* Background Text */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <h1 className="text-[20vw] font-black text-gray-50 opacity-50 select-none">
            M&T
          </h1>
        </div>

        {/* Cups */}
        <div ref={cup2Ref} className="w-64 h-64 z-0">
                     <img 
  src="https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541235/matcha_pack_a5qx65.webp"
  className="w-full h-full object-contain drop-shadow-2xl"
  alt="Matcha Pack"
/>
        </div>

        <div ref={cup3Ref} className="w-64 h-64 z-0">
          <img 
  src="https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541248/taro_pack_huk9js.webp"
  className="w-full h-full object-contain drop-shadow-2xl"
  alt="Taro Pack"
/>
        </div>

        <div ref={cup1Ref} className="w-115 h-80 z-10">
          <img 
  src="https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541247/coffee_pack_pw5gzm.webp"
  className="w-full h-full object-contain drop-shadow-2xl"
  alt="Coffee Pack"
/>
        </div>

        {/* Coffee Beans */}
        <div ref={beansRef} className="absolute inset-0 opacity-0 pointer-events-none">
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              className="bean-particle w-3 h-5 bg-[#3d2b1f] rounded-full"
              style={{
                transform: `rotate(${Math.random() * 360}deg)`,
              }}
            />
          ))}
        </div>

      </div>
    </div>
  );
}

// Phones get their own layout; computers keep the original scroll animation.
export default function Intro() {
  const isMobile = useIsMobile();

  return isMobile ? <MobileIntro /> : <IntroDesktop />;
}
