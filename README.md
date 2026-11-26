**Project Title:** Design and Development of an Interactive Ordering and Promotional Website for Milk & Tea Coffee Antique<br>
**Designer:** Precy Leandra B. Sicang BSIT3B<br>

**Short Overview Description:** This project focuses on the design and development of an interactive website for Milk & Tea Coffee Antique, aimed at promoting its drinks and products. The system allows users to explore the menu, search and filter items, and place orders through a user-friendly interface. It features a responsive layout, smooth animations, and a dynamic cart system to enhance the overall customer experience and support digital engagement for the café.


**URL/DOMAIN:** https://sicangws101finalproject.netlify.app/

## NOTE: TO RUN THE CODE ON VISUAL STUDIO

* *1:* install Node.js to access npm (Node Package Manager), then used the terminal/command prompt to install project dependencies using "npm install" in the command prompt. After setup, ran the development server using "npm run dev" in the command prompt for the vite to start the local host and view the React application in the browser.
* *2:* If error persist in react open the command prompt terminal and use "npm install -D @types/react @types/react-dom"
--------

## FRAMEWORK USED
* React - for building a component (export default function Menu) with hooks like useState and useEffect, which are core React features.
* Tailwind CSS - for class names like px-6 py-3 rounded-full text-sm font-bold come from Tailwind.
* Framer Motion - for importing motion and AnimatePresence from "motion/react" for animations.
* React Router - for using useNavigate() to move between pages like /order.
* Lucide (via lucide-react) - Icons like ShoppingBag, Plus, Search, ArrowUp.
* TypeScript (TSX) – for adding type safety and structuring components with JSX syntax

--------
## 1. Animation Setup
* AI Tool Used: ChatGPT
* My Prompt: "How do I create scroll-based animations using GSAP and ScrollTrigger in React TSX?"
* How I used it: I used the provided structure to implement useLayoutEffect, gsap.timeline, and ScrollTrigger to control animations based on scroll.

## 2. Debugging Animation Position
* AI Tool Used: ChatGPT
* My Prompt: "My GSAP elements are not centered properly. How do I fix positioning using xPercent and yPercent?"
* How I used it: The AI suggested using xPercent, yPercent, left, and top. I applied these and it correctly centered the product packs.

## 3. Animation Styling Discovery
* AI Tool Used: ChatGPT
* My Prompt: "How to create smooth and realistic motion using GSAP easing and stagger?"
* How I used it: I applied stagger, easing (power1.out), and duration adjustments to make the coffee beans fall smoothly.

## 4. Coffee Bean Animation
* AI Tool Used: ChatGPT
* My Prompt: "How to create falling particle effects with random motion in GSAP?"
* How I used it: I created multiple bean-particle divs and animated them with random x values and long y movement to simulate falling coffee beans.

## 5. Pouring Effect
* AI Tool Used: ChatGPT
* My Prompt: "How to simulate a pouring effect using rotation and transform origin?"
* How I used it: I rotated the coffee pack and adjusted transformOrigin to make it look like it is pouring beans.

## 6. Timeline Sequencing
* AI Tool Used: ChatGPT
* My Prompt: "How to sequence multiple animations step by step using GSAP timeline?"
* How I used it: I structured the animation into steps (focus, spread, pour, fall) using a timeline for smooth transitions.

## 7. Bean Position Adjustment
* AI Tool Used: ChatGPT
* My Prompt: "How to position particles so they come from a specific point?"
* How I used it: I used gsap.set() with left and top values so the beans appear to come from the tilted cup.

## 8. Fade Out Effect
* AI Tool Used: ChatGPT
* My Prompt: "How to smoothly fade out staggered animations?"
* How I used it: I added an opacity animation with slight overlap to create a smooth fade-out effect.

## 9. Image Generation
* AI Tool Used: Gemini
* My Prompt: "Generate modern packaging designs for coffee, matcha, and taro powder drinks."
* How I used it: I used the generated images as the product packs displayed in the animation.

## 10. Development Setup
* AI Tool Used: ChatGPT
* My Prompt: "How to run and manage a React TSX project using Node.js?"
* How I used it: I used Node.js to install dependencies, run the development server, and manage the React project environment.

## 11. Content Writing Assistance
* AI Tool Used: ChatGPT
* My Prompt: "Help me improve phrases and sentences for my project documentation."
* How I used it: I used ChatGPT to refine wording, improve clarity, and make my explanations more formal and organized.

## 12. Home Page UI Animation (React Carousel)
* AI Tool Used: ChatGPT
* My Prompt: "How do I create a floating animated drink carousel using React, Framer Motion, and Typewriter effect?"
* How I used it: I implemented a rotating drink slider using useState and useEffect, animated transitions using Framer Motion, and added a typewriter effect for dynamic text.

## 13. UI Enhancement & Styling Ideas
* AI Tool Used: Google Studio
* My Prompt: "Suggest modern UI layout improvements for a coffee shop landing page with animations and floating elements."
* How I used it: I used Google Studio suggestions to improve spacing, floating effects, blur backgrounds, and overall visual hierarchy of the homepage design.


## 14. Navbar Layout Structure (React Router Setup)
* AI Tool Used: ChatGPT
* My Prompt: "How do I structure a responsive navbar using React Router and conditional styling?"
* How I used it: I used React Router (useNavigate and useLocation) to handle page navigation and highlight the active link in the navbar.

## 15. Scroll-Based Navbar Effect
* AI Tool Used: ChatGPT
* My Prompt: "How do I change navbar style when scrolling in React?"
* How I used it: I used useEffect with window scroll listener to detect scroll position and dynamically change navbar background and padding.

## 16. Mobile Menu Toggle System
* AI Tool Used: ChatGPT
* My Prompt: "How do I create a mobile hamburger menu in React?"
* How I used it: I implemented a state-based toggle (isMobileMenuOpen) to show and hide the mobile navigation menu.

## 17. Cart System Integration
* AI Tool Used: ChatGPT
* My Prompt: "How do I connect a cart system to a navbar and display item count?"
* How I used it: I used useCart() context to display the current item count and update the cart badge dynamically.

## 18. Animations & UI Enhancements
* AI Tool Used: ChatGPT
* My Prompt: "How do I add smooth animations to navbar elements using Framer Motion?"
* How I used it: I applied Framer Motion for fade-in, slide, and hover animations on logo, buttons, and menu transitions.

## 19. Footer Layout Structure (Grid System)
* AI Tool Used: ChatGPT
* My Prompt: "How do I create a multi-column footer layout using Tailwind CSS grid?"
* How I used it: I used a 4-column responsive grid system (grid-cols-1 md:grid-cols-4) to organize footer content into Logo/About, Quick Links, Contact Info, and Opening Hours.

## 20. Social Media Icon Integration
* AI Tool Used: ChatGPT
* My Prompt: "How do I add social media icons in React using Lucide React?"
* How I used it: I imported icons (Instagram, Facebook, Twitter) from lucide-react and styled them with hover effects for better UI interaction.

## 21. Navigation Links with React Router
* AI Tool Used: ChatGPT
* My Prompt: "How do I create footer navigation links using React Router?"
* How I used it: I used the Link component from react-router-dom to create internal navigation links for pages like Home, About, Menu, and Gallery.

## 22. Contact Section Layout Design
* AI Tool Used: ChatGPT
* My Prompt: "How do I structure a contact info section with icons and text in Tailwind?"
* How I used it: I aligned icons with text using flex layouts and spacing utilities to create a clean contact information section.

## 23. Footer Styling & Responsive Design
* AI Tool Used: ChatGPT
* My Prompt: "How do I make a responsive footer with Tailwind CSS?"
* How I used it: I applied responsive spacing, typography, and border utilities to ensure the footer adapts well on both mobile and desktop screens.

## 24. Contact Page Form Validation System
* AI Tool Used: ChatGPT
* My Prompt: "How do I validate a React form with name, email, and message fields?"
* How I used it: I implemented a validation function using useState to check if all fields are filled before allowing form submission and displaying error messages.

## 25. Form State Management in React
* AI Tool Used: ChatGPT
* My Prompt: "How do I manage multiple form inputs using a single state object in React?"
* How I used it: I used a single useState object for name, email, and message and updated values dynamically using the input name attribute.

## 26. Success Modal with Animation
* AI Tool Used: ChatGPT
* My Prompt: "How do I create a success popup modal using Framer Motion and AnimatePresence?"
* How I used it: I used AnimatePresence and motion.div to create a smooth animated success message that appears after form submission.

## 27. Contact Page Layout Design
* AI Tool Used: ChatGPT
* My Prompt: "How do I design a responsive two-column contact page using Tailwind CSS?"
* How I used it: I structured the page into left (contact info + map) and right (form) sections using flex and responsive layout utilities.

## 28. Map Integration & UI Enhancement
* AI Tool Used: ChatGPT
* My Prompt: "How do I embed a Google Maps iframe and style it in a modern UI"
* How I used it: I embedded a Google Maps iframe and applied rounded corners, grayscale hover effects, and shadow styling for a modern design.

## 29. Gallery Page Grid Layout System
* AI Tool Used: ChatGPT
* My Prompt: "How do I create a responsive image gallery using Tailwind CSS grid?"
* How I used it: I used a responsive grid system (grid-cols-1 sm:grid-cols-2 lg:grid-cols-3) to display gallery images in a clean, structured layout.

## 30. Scroll-Based Animation Effects
* AI Tool Used: ChatGPT
* My Prompt: "How do I animate elements when they enter the viewport in React"
* How I used it: I used Framer Motion with whileInView and viewport settings to trigger smooth fade-up animations as images appear.

## 31. Hover Zoom Image Interaction
* AI Tool Used: ChatGPT
* My Prompt: "How do I add a zoom-in effect on hover for gallery images?"
* How I used it: I applied scale transform with transition duration to create a smooth zoom effect when hovering over images.

## 32. Scroll-to-Top Button Feature
* AI Tool Used: ChatGPT
* My Prompt: "How do I create a scroll-to-top button in React that appears on scroll?"
* How I used it: I used useEffect with scroll event listener and state management to show a button when scrolling down, and smooth scrollTo behavior when clicked.

## 33. Marquee Text Animation
* AI Tool Used: ChatGPT
* My Prompt: "How do I create an infinite scrolling text animation in React?"
* How I used it: I used Framer Motion to animate x position continuously, creating a looping marquee effect for decorative text.

## 34. Gallery UI Enhancement & Interaction Design
* AI Tool Used: ChatGPT
* My Prompt: "How do I improve UI/UX for a modern coffee shop gallery page?"
* How I used it: I added hover overlays, zoom icons, shadow effects, and spacing improvements to make the gallery more interactive and visually appealing.

## 35. Menu Page Data Filtering System
* AI Tool Used: ChatGPT
* My Prompt: "How do I filter items by category and search query in a React menu system?"
* How I used it: I implemented filtering logic using useState and array filter method to dynamically show menu items based on category selection and search input.

## 36. Dynamic Price Selection System
* AI Tool Used: ChatGPT
* My Prompt: "How do I handle multiple price options (sizes) in a React product menu?"
* How I used it: I used a selectedSizes state object to track user-selected item sizes and dynamically update the displayed price.

## 37. Add to Cart Integration
* AI Tool Used: ChatGPT
* My Prompt: "How do I connect a menu page to a cart system in React?"
* How I used it: I used a CartContext to add selected items into the cart with proper product details, quantity, and selected options.

## 38. Flying Add-to-Cart Animation
* AI Tool Used: ChatGPT
* My Prompt: "How do I create a flying animation effect when adding items to cart in React?"
* How I used it: I calculated element positions using getBoundingClientRect and animated the product image from the menu card to the cart icon.

## 39. Image Asset Generation (Product Visuals)
* AI Tool Used: Gemini
* My Prompt: "Generate modern and realistic product images for coffee, matcha, and taro drinks."
* How I used it: I used AI-generated images from Gemini as the product visuals displayed in the menu cards.

## 40. UI Interaction & Animation Enhancement
* AI Tool Used: Google AI Studio
* My Prompt: "How can I improve user experience and animations for a modern food ordering menu?"
* How I used it: I used suggestions to improve hover effects, transitions, and layout responsiveness for a more modern UI experience.

## 41. Development Environment Setup
* AI Tool Used: Node.js + ChatGPT
* My Prompt: "How do I run and manage a React TSX project with dependencies and development server?"
* How I used it: Node.js was used to install packages and run the React development environment, while ChatGPT helped guide setup and debugging processes.

## 42. Order Page System (Checkout & Cart Logic)
* AI Tool Used: Google AI Studio
* My Prompt: "How do I build a full checkout system in React with subtotal, delivery fee, and promo codes?"
* How I used it: It implemented a complete order system with cart summary, subtotal calculation, delivery/pickup toggle, and promo code discounts.

## 43. Order State Management (Cart Integration)
* AI Tool Used: ChatGPT
* My Prompt: "How do I manage cart items with quantity increase/decrease and total updates in React?"
* How I used it: I used a CartContext system to handle item quantity updates, remove items, and dynamically update totals in real time.

## 44. Order Type Selection (Delivery / Pickup)
* AI Tool Used: ChatGPT
* My Prompt: "How do I toggle between delivery and pickup options in a checkout UI?"
* How I used it: I implemented a state-based toggle system that updates delivery fees dynamically depending on the selected order type."


## 45. Checkout UI Feedback System
* AI Tool Used: Node.js + ChatGPT
* My Prompt: "How do I create a global cart system using React Context with TypeScript?"
* How I used it: I implemented a CartContext using createContext and useContext to manage cart state globally across the application, allowing all components to access cart data.

## 46.Add to Cart Merge Logic (Duplicate Item Handling)
* AI Tool Used: ChatGPT
* My Prompt: "How do I merge same product items in a React cart instead of duplicating them?"
* How I used it: I implemented a check using find() to detect existing items with the same id and selectedOption, then increased quantity instead of adding a duplicate entry.


## 47. Cart Quantity Management System
* AI Tool Used: Chatgpt
* My Prompt: "How do I increase and decrease item quantity in a React cart system?"
* How I used it: I created increaseQty and decreaseQty functions using map() to update item quantities dynamically, and automatically removed items when quantity reached zero.

## 48.Add to Cart Merge Logic (Duplicate Item Handling)
* AI Tool Used: ChatGPT
* My Prompt: "How do I merge same product items in a React cart instead of duplicating them?"
* How I used it: I implemented a check using find() to detect existing items with the same id and selectedOption, then increased quantity instead of adding a duplicate entry.


## 49. Cart Quantity Management System
* AI Tool Used: Chatgpt
* My Prompt: "How do I calculate total item count and subtotal in a React cart system?"
* How I used it: I used reduce() to compute itemCount by summing quantities and subtotal by multiplying price and quantity for all cart items.


## 50.Custom Cart Hook with Context Safety
* AI Tool Used: ChatGPT
* My Prompt: "How do I safely create a custom hook for React Context?"
* How I used it: I built a useCart hook that checks if the context is undefined and throws an error if used outside CartProvider, ensuring safe and proper usage across the app.

## 51.React TypeScript Dependency Setup & Error Fixing
* AI Tool Used: ChatGPT
* My Prompt: "Why am I getting TypeScript errors in React and how do I fix missing type definitions?"
* How I used it: I fixed TypeScript-related React errors by installing the required type definitions using npm install -D @types/react @types/react-dom. This resolved missing module type issues and ensured proper TypeScript support for React components and DOM rendering during development.

## 52. Chat Widget Page Development Using React and ChatGPT
* AI Tool Used: ChatGPT
* Framework Used: React (TSX)
* My Prompt: "Create a chat widget with options, simulated typing, and image support."

* How I used it: I used ChatGPT to help build my ChatWidget page in React using TSX. It included interactive message handling, option buttons, and a simulated typing effect. I used React hooks like useState and useEffect to manage chat behavior and state updates. Motion/react was used for animations, and Lucide icons were used for the UI. I also added a Cloudinary image to show the store location inside the chat widget when users click the location option.


## Reflection
AI really helped me a lot while working on this project. It made things easier whenever I got stuck, especially when something wasn’t working in my code. Instead of being confused for a long time, I could quickly get help and fix the problem right away. <br>

What helped me the most is how AI helped me turn my ideas into something real. I already had a picture in my mind of how I wanted the website to look, and AI helped me build that step by step. A good example is the interactive intro part like the animation of the package pouring coffee beans. I imagined something like that, and AI helped me figure out how to actually make it happen. <br>

It also helped me organize my pages better, like the intro, home, about, gallery, menu, and order page. Sometimes I know what I want, but I don’t know how to put it properly, and AI helped me fix that. <br>


Overall, AI felt like a helper that guided me while I was building the project. It didn’t do everything for me, but it helped me understand things and create what I had in mind. <br>