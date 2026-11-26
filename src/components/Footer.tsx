// Footer.tsx
import { Link } from 'react-router-dom';
import { Instagram, Facebook, Twitter, Mail, Phone, MapPin } from 'lucide-react';
import useIsMobile from './useIsMobile';

function FooterDesktop() {
  return (
    <footer className="bg-white border-t border-gray-100 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          {/* Logo & About */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <img 
  src="https://res.cloudinary.com/dvhx82t8x/image/upload/v1777540886/logz_bikk8k.webp"
  alt="M&T Cafe Logo"
  className="w-10 h-10 object-cover rounded-lg"
/>
              <span className="text-xl font-bold tracking-tighter text-black">M&T CAFE</span>
            </div>
            <p className="text-gray-500 text-sm leading-relaxed">
              Crafting premium coffee experiences since 2023. Our passion for quality beans and exceptional service defines every cup we serve.
            </p>
            <div className="flex gap-4">
              <a href="#" className="p-2 bg-gray-50 rounded-full text-gray-400 hover:text-black hover:bg-gray-100 transition-all">
                <Instagram size={18} />
              </a>
              <a href="#" className="p-2 bg-gray-50 rounded-full text-gray-400 hover:text-black hover:bg-gray-100 transition-all">
                <Facebook size={18} />
              </a>
              <a href="#" className="p-2 bg-gray-50 rounded-full text-gray-400 hover:text-black hover:bg-gray-100 transition-all">
                <Twitter size={18} />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-bold text-black mb-6">Quick Links</h4>
            <ul className="space-y-3">
              <li>
                <Link to="/" className="text-gray-500 hover:text-black text-sm transition-colors">Home</Link>
              </li>
              <li>
                <Link to="/about" className="text-gray-500 hover:text-black text-sm transition-colors">About Us</Link>
              </li>
              <li>
                <Link to="/menu" className="text-gray-500 hover:text-black text-sm transition-colors">Our Menu</Link>
              </li>
              <li>
                <Link to="/gallery" className="text-gray-500 hover:text-black text-sm transition-colors">Gallery</Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="font-bold text-black mb-6">Contact Info</h4>
            <ul className="space-y-4">
              <li className="flex items-start gap-3 text-sm text-gray-500">
                <MapPin size={18} className="text-black shrink-0" />
                <span>Brgy. 8, Tejares Bldg., Bagumbayan, San Jose, Antique</span>
              </li>
              <li className="flex items-center gap-3 text-sm text-gray-500">
                <Phone size={18} className="text-black shrink-0" />
                <span>0908 202 6472</span>
              </li>
              <li className="flex items-center gap-3 text-sm text-gray-500">
                <Mail size={18} className="text-black shrink-0" />
                <span>https://facebook.com/milkandteaantique</span>
              </li>
            </ul>
          </div>

          {/* Opening Hours */}
          <div>
            <h4 className="font-bold text-black mb-6">Opening Hours</h4>
            <ul className="space-y-3 text-sm text-gray-500">
              <li className="flex justify-between">
                <span>Mon - Fri</span>
                <span className="text-black font-medium">7:00 AM - 8:00 PM</span>
              </li>
              <li className="flex justify-between">
                <span>Saturday</span>
                <span className="text-black font-medium">8:00 AM - 9:00 PM</span>
              </li>
              <li className="flex justify-between">
                <span>Sunday</span>
                <span className="text-black font-medium">9:00 AM - 6:00 PM</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="border-t border-gray-100 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-gray-400 text-xs">
            © 2026 M&T CAFE. All rights reserved.
          </p>
          <div className="flex gap-6">
            <Link to="/privacy" className="text-gray-400 hover:text-black text-xs transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="text-gray-400 hover:text-black text-xs transition-colors">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

// Phone version: compact, one column, tap-to-call and tap-to-open links.
function FooterMobile() {
  const hours = [
    ['Mon - Fri', '7:00 AM - 8:00 PM'],
    ['Saturday', '8:00 AM - 9:00 PM'],
    ['Sunday', '9:00 AM - 6:00 PM'],
  ];

  const links = [
    { label: 'Home', to: '/' },
    { label: 'About Us', to: '/about' },
    { label: 'Our Menu', to: '/menu' },
    { label: 'Gallery', to: '/gallery' },
  ];

  return (
    <footer className="bg-white border-t border-gray-100 px-5 pt-10 pb-8">
      <div className="flex items-center gap-3">
        <img
          src="https://res.cloudinary.com/dvhx82t8x/image/upload/v1777540886/logz_bikk8k.webp"
          alt="M&T Cafe Logo"
          className="w-11 h-11 object-cover rounded-xl"
        />
        <span className="text-xl font-bold tracking-tighter text-black">M&T CAFE</span>
      </div>

      <p className="text-gray-500 text-sm leading-relaxed mt-4">
        Crafting premium coffee experiences since 2023. Our passion for quality
        beans and exceptional service defines every cup we serve.
      </p>

      <div className="flex flex-wrap gap-2 mt-6">
        {links.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="px-4 py-2 rounded-full bg-gray-50 border border-gray-100 text-sm font-semibold text-gray-600 active:bg-gray-100"
          >
            {link.label}
          </Link>
        ))}
      </div>

      <div className="mt-7 space-y-3">
        <div className="flex items-start gap-3 text-sm text-gray-600">
          <MapPin size={18} className="text-black shrink-0 mt-0.5" />
          <span>Brgy. 8, Tejares Bldg., Bagumbayan, San Jose, Antique</span>
        </div>

        <a href="tel:09082026472" className="flex items-center gap-3 text-sm text-gray-600">
          <Phone size={18} className="text-black shrink-0" />
          <span>0908 202 6472</span>
        </a>

        <a
          href="https://facebook.com/milkandteaantique"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 text-sm text-gray-600 break-all"
        >
          <Facebook size={18} className="text-black shrink-0" />
          <span>facebook.com/milkandteaantique</span>
        </a>
      </div>

      <div className="mt-7 rounded-3xl bg-[#171717] text-white p-5">
        <h4 className="font-black">Opening Hours</h4>

        <div className="mt-3 space-y-2 text-sm">
          {hours.map(([day, time]) => (
            <div key={day} className="flex justify-between gap-3 text-gray-300">
              <span>{day}</span>
              <span className="text-white font-medium">{time}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 pt-6 border-t border-gray-100 flex flex-col items-center gap-3">
        <div className="flex gap-6">
          <Link to="/privacy" className="text-gray-400 text-xs">Privacy Policy</Link>
          <Link to="/terms" className="text-gray-400 text-xs">Terms of Service</Link>
        </div>

        <p className="text-gray-400 text-xs">© 2026 M&T CAFE. All rights reserved.</p>
      </div>
    </footer>
  );
}

// Phones get their own layout; computers keep the original design.
export default function Footer() {
  const isMobile = useIsMobile();

  return isMobile ? <FooterMobile /> : <FooterDesktop />;
}
