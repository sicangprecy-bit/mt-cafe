import { MenuItem, Category } from "../types";

export const categories: (Category | "All")[] = [
  "All",
  "Frappe",
  "Milk Tea",
  "Fruit Tea",
  "Ice Blended",
  "Milk Series",
  "Lemon Series",
  "Food"
];

export const menuItems: MenuItem[] = [
 
  {
    id: 1,
    name: "Rocky Road Frappe",
    description: "A creamy blend of chocolate, marshmallows, and crunchy nuts in every sip.",
    prices: { Medium: 99, Large: 109 },
    category: "Frappe",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541858/rocky_axvrxh.webp"
  },
  {
    id: 2,
    name: "Mocha Frappe",
    description: "Rich chocolate meets bold espresso, blended into a frosty delight.",
    prices: { Medium: 99, Large: 109 },
    category: "Frappe",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541858/mocha_ocncuq.webp"
  },
  {
    id: 3,
    name: "Caramel Macchiato Frappe",
    description: "Espresso with vanilla syrup, steamed milk, and caramel drizzled frappe.",
    prices: { Medium: 99, Large: 109 },
    category: "Frappe",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541859/caramel_xyi1ob.webp"
  },
  // Frappe
  {
    id: 4,
    name: "Oreo Swiss Chocolate",
    description: "Blended coffee with chocolate chips and whipped cream.",
    prices: { Medium: 135, Large: 150 },
    category: "Frappe",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541859/swiss_tbv9g2.webp"
  },
  {
    id: 5,
    name: "Uji Matcha Frappe",
    description: "Premium matcha blended with milk and ice.",
    prices: { Medium: 105, Large: 115 },
    category: "Frappe",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541859/uji_jrzmgv.webp"
  },
  // Milktea
  {
    id: 6,
    name: "Chocolate Java Chip",
    description: "Rich chocolate, crunchy java chips frappe, pure bliss in every sip.",
    prices: { Medium: 99, Large: 109 },
    category: "Frappe",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541859/java_asuulf.webp"
  },
  {
    id: 7,
    name: "Coffee Frappe",
    description: "Chilled, creamy, and caffeinated — your perfect coffee escape.",
    prices: { Medium: 99, Large: 109 },
    category: "Frappe",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541859/coffee_f_x2egrd.webp"
  },
  // Fruit Tea
  {
    id: 8,
    name: "Belgian Dark Choco Frappe",
    description: "Decadent Belgian chocolate blended with ice and creamy coffee.",
    prices: { Medium: 99, Large: 109 },
    category: "Frappe",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541858/belgian_zkatdk.webp"
  },
  // Ice Blended
  {
    id: 9,
    name: "Red Velvet Frappe",
    description: "Rich red velvet flavor blended with creamy milk and ice.",
    prices: { Medium: 99, Large: 109 },
    category: "Frappe",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541859/velvet_zyrrup.webp"
  },
  // Milk Series
  {
    id: 10,
    name: "Dark Chocolate Frappe",
    description: "Intense dark chocolate blended with milk and ice for a decadent treat.",
    prices: { Medium: 99, Large: 109 },
    category: "Frappe",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541859/dark_aqejz1.webp"
  },
  // Lemon Series
  {
    id: 11,
    name: "Cookies & Cream Frappe",
    description: "Creamy blend of chocolate cookies and milk, topped with whipped delight.",
    prices: { Medium: 99, Large: 109 },
    category: "Frappe",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541858/cookies_aph46h.webp"
  },
  // Food
  {
    id: 12,
    name: "Black Forest Frappe",
    description: "Rich chocolate and cherry layers blended with creamy milk for a decadent treat.",
    prices: { Medium: 99, Large: 109 },
    category: "Frappe",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541858/forest_vx88e2.webp"
  },
  {
    id: 13,
    name: "Cappuccino Frappe",
    description: "Smooth espresso and creamy milk blended over ice for the perfect frothy kick.",
    prices: { Medium: 99, Large: 109 },
    category: "Frappe",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541858/cappuccino_w0fkic.webp"
  },
  {
    id: 14,
    name: "Vanilla Frappe",
    description: "Smooth and sweet vanilla goodness, perfectly blended with ice and milk.",
    prices: { Medium: 99, Large: 109 },
    category: "Frappe",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541858/vanilla_tvfy2y.webp"
  },
  {
    id: 15,
    name: "Taro Frappe",
    description: "Creamy taro root blended with milk and ice for a sweet, nutty delight.",
    prices: { Medium: 99, Large: 109 },
    category: "Frappe",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541858/taro_f_fmwnwx.webp"
  },
  {
    id: 16,
    name: "Strawberry Frappe",
    description: "Fresh strawberries blended with milk and ice for a fruity, creamy treat.",
    prices: { Medium: 99, Large: 109 },
    category: "Frappe",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541858/strawberry_rbxxvq.webp"
  },
  {
    id: 17,
    name: "Uji Matcha MilkTea",
    description: "Premium Uji matcha whisked with milk for a smooth and earthy delight.",
    prices: { Medium: 99, Large: 109 },
    category: "Milk Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541857/uji_t_p9guu3.webp"
  },
  {
    id: 18,
    name: "Okinawa MilkTea",
    description: "Rich Okinawa brown sugar blended with milk for a creamy, caramel-kissed treat.",
    prices: { Medium: 95, Large: 105 },
    category: "Milk Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541857/okinawa_tqsklw.webp"
  },
  {
    id: 19,
    name: "Belgian Choco MilkTea",
    description: "Decadent Belgian chocolate combined with creamy milk for a smooth, indulgent sip.",
    prices: { Medium: 95, Large: 105 },
    category: "Milk Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541857/belgian_t_dlxqvj.webp"
  },
  {
    id: 20,
    name: "Thai MilkTea",
    description: "Bold Thai tea swirled with creamy milk and a touch of sweetness.",
    prices: { Medium: 89, Large: 105 },
    category: "Milk Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541857/thai_rh6jz0.webp"
  },
  {
    id: 21,
    name: "Milo MilkTea",
    description: "Chocolatey Milo goodness blended with creamy milk tea.",
    prices: { Medium: 89, Large: 99 },
    category: "Milk Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541857/milo_rxuog8.webp"
  },
  {
    id: 22,
    name: "Oreo MilkTea",
    description: "Creamy milk tea blended with crushed Oreo cookies",
    prices: { Medium: 89, Large: 99 },
    category: "Milk Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541857/oreo_t_wct1v0.webp"
  },
  {
    id: 23,
    name: "Dark Choco MilkTea",
    description: "Deep, rich dark chocolate blended with silky milk tea.",
    prices: { Medium: 89, Large: 99 },
    category: "Milk Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541856/dark_t_iw4eou.webp"
  },
  {
    id: 24,
    name: "Wintermelon MilkTea",
    description: "Sweet, caramel-like wintermelon blended with smooth milk tea.",
    prices: { Medium: 89, Large: 99 },
    category: "Milk Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541856/wintermelon_t_yt4flo.webp"
  },
  {
    id: 25,
    name: "Milk Chocolate MilkTea",
    description: "Smooth milk chocolate blended with creamy milk tea.",
    prices: { Medium: 89, Large: 99 },
    category: "Milk Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541856/milkchoc_t_dhlger.webp"
  },
  {
    id: 26,
    name: "Red Velvet MilkTea",
    description: "Red velvet flavor swirled with creamy milk tea.",
    prices: { Medium: 89, Large: 99 },
    category: "Milk Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541856/red_t_egk6kb.webp"
  },
  {
    id: 27,
    name: "Classic MilkTea",
    description: "Timeless black tea blended with creamy milk.",
    prices: { Medium: 89, Large: 99 },
    category: "Milk Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541856/classic_t_n0cugn.webp"
  },
  {
    id: 28,
    name: "Salted Caramel MilkTea",
    description: "Rich caramel blended with creamy milk tea and a hint of sea salt.",
    prices: { Medium: 89, Large: 99 },
    category: "Milk Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541856/stc_nufsrz.webp"
  },
  {
    id: 29,
    name: "Strawberrry MilkTea",
    description: "Sweet, juicy strawberries blended with creamy milk tea.",
    prices: { Medium: 89, Large: 99 },
    category: "Milk Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541856/strawberry_t_wzfrvw.webp"
  },
  {
    id: 30,
    name: "Taro MilkTea",
    description: "Earthy and sweet taro perfectly blended with creamy milk.",
    prices: { Medium: 89, Large: 99 },
    category: "Milk Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541856/taro_t_wdhsql.webp"
  },
  {
    id: 31,
    name: "Hokkaido MilkTea",
    description: "Rich Hokkaido milk blended with black tea for a creamy, velvety indulgence in every sip.",
    prices: { Medium: 89, Large: 99 },
    category: "Milk Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541856/hokkaido_t_i3p8ab.webp"
  },
  {
    id: 32,
    name: "Banana Caramel MilkTea",
    description: "Sweet banana and luscious caramel swirled into creamy milk tea bliss.",
    prices: { Medium: 89, Large: 99 },
    category: "Milk Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541855/banana_caramel_q2wpr5.webp"
  },
  {
    id: 33,
    name: "Mixed Berries Fruit Tea",
    description: "A refreshing burst of strawberries, blueberries, and raspberries in every sip.",
    prices: { Medium: 69, Large: 79 },
    category: "Fruit Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541855/mixed_sxarjh.webp"
  },
  {
    id: 34,
    name: "Passion Fruit Tea",
    description: "Tropical passion fruit blended with fragrant tea for a zesty, refreshing sip.",
    prices: { Medium: 69, Large: 79 },
    category: "Fruit Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541855/passion_yehbcn.webp"
  },
  {
    id: 35,
    name: "Green Apple Fruit Tea",
    description: "Crisp green apple infused with refreshing tea for a sweet-tart burst of flavor.",
    prices: { Medium: 69, Large: 79 },
    category: "Fruit Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541855/green_apple_fhkh2h.webp"
  },
  {
    id: 36,
    name: "Pineapple Fruit Tea",
    description: "Tropical pineapple meets refreshing tea for a sunny, zesty sip.",
    prices: { Medium: 69, Large: 79 },
    category: "Fruit Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541855/pineapple_ck4rzl.webp"
  },
  {
    id: 37,
    name: "Blueberry Fruit Tea",
    description: "Bursting with juicy blueberries, a sweet and tangy tea experience.",
    prices: { Medium: 69, Large: 79 },
    category: "Fruit Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541855/blueberry_owzs63.webp"
  },
  {
    id: 38,
    name: "Strawberry Fruit Tea",
    description: "Fresh strawberries blended into a refreshing, fruity delight.",
    prices: { Medium: 69, Large: 79 },
    category: "Fruit Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541855/strawberry_f_k0sxvl.webp"
  },
  {
    id: 39,
    name: "Mango Fruit Tea",
    description: "Sweet, juicy mangoes in every sip — a tropical refreshment.",
    prices: { Medium: 69, Large: 79 },
    category: "Fruit Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541854/mango_x18ei5.webp"
  },
  {
    id: 40,
    name: "Kiwi Fruit Tea",
    description: "Tangy kiwi blended with refreshing tea — a zesty burst in every sip.",
    prices: { Medium: 69, Large: 79 },
    category: "Fruit Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541854/kiwi_ktgr9b.webp"
  },
  {
    id: 41,
    name: "Lychee Fruit Tea",
    description: "Sweet and floral lychee paired with chilled tea for a refreshing delight.",
    prices: { Medium: 69, Large: 79 },
    category: "Fruit Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541854/lychee_jirvxv.webp"
  },
  {
    id: 42,
    name: "Watermelon Fruit Tea",
    description: "Juicy watermelon blended with refreshing tea — a perfect summer sip.",
    prices: { Medium: 69, Large: 79 },
    category: "Fruit Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541854/watermelon_ylzbeb.webp"
  },
  {
    id: 43,
    name: "Peach Fruit Tea",
    description: "Sweet, ripe peaches meet refreshing tea for a fruity delight in every sip.",
    prices: { Medium: 69, Large: 79 },
    category: "Fruit Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541854/peach_munzxt.webp"
  },
  {
    id: 44,
    name: "Grapes Fruit Tea",
    description: "Juicy grapes blended with refreshing tea for a naturally sweet and fruity escape.",
    prices: { Medium: 69, Large: 79 },
    category: "Fruit Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541854/grapes_fyxrqa.webp"
  },
  {
    id: 45,
    name: "Peppermint Fruit Tea",
    description: "Cool and refreshing peppermint leaves steeped to perfection for a crisp, soothing sip.",
    prices: { Medium: 69, Large: 79 },
    category: "Fruit Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541852/peppermintt_lykqqm.webp"
  },
  {
    id: 46,
    name: "Lemon Fruit Tea",
    description: "Zesty lemon infused in smooth tea for a bright and refreshing flavor.",
    prices: { Medium: 69, Large: 79 },
    category: "Fruit Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541853/lemon_vrjfzp.webp"
  },
  {
    id: 47,
    name: "Melon Fruit Tea",
    description: "Sweet, juicy melon blended perfectly with refreshing tea.",
    prices: { Medium: 69, Large: 79 },
    category: "Fruit Tea",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541852/melon_jq1yy5.webp"
  },
  {
    id: 48,
    name: "Coffee Jelly Frappucino",
    description: "Creamy coffee frappe with chewy coffee jelly.",
    prices: 160,
    category: "Ice Blended",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541852/coffeej_e9gi8w.webp"
  },
  {
    id: 49,
    name: "Swiss Chocolates with Oreo",
    description: "Rich Swiss chocolate blended with crunchy Oreo bits.",
    prices: 160,
    category: "Ice Blended",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541852/swiss_c_nfdom3.webp"
  },
  {
    id: 50,
    name: "Double Chocolate Chip",
    description: "Double chocolate chip frappe with rich cocoa and chocolate chips.",
    prices: 160,
    category: "Ice Blended",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541852/double_c_szwsl8.webp"
  },
  {
    id: 51,
    name: "Vanilla Almond Crème",
    description: "Smooth vanilla crème blended with a hint of almond.",
    prices: 160,
    category: "Ice Blended",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541852/vanilla_alm_olzw9z.webp"
  },
  {
    id: 52,
    name: "Strawberries & Cream",
    description: "Sweet strawberries blended with smooth cream.",
    prices: 160,
    category: "Ice Blended",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541851/stcc_qee1lc.webp"
  },
  {
    id: 53,
    name: "Blueberry Cheesecake",
    description: "Creamy cheesecake blended with sweet blueberry.",
    prices: 160,
    category: "Ice Blended",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541851/bcbc_aq3o4c.webp"
  },
  {
    id: 54,
    name: "Crème Frappe",
    description: "Smooth, creamy blended frappe with a rich, refreshing taste.",
    prices: 160,
    category: "Ice Blended",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541851/cremef_civqeq.webp"
  },
  {
    id: 55,
    name: "Mango Cheesecake Crème",
    description: "Creamy mango blended with rich cheesecake flavor.",
    prices: 160,
    category: "Ice Blended",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541851/mango_c_s7kycs.webp"
  },
  {
    id: 56,
    name: "Dark Mocha Frappucino",
    description: "Bold dark mocha blended into a rich, creamy frappe.",
    prices: 160,
    category: "Ice Blended",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541851/darkmoch_j9etku.webp"
  },
  {
    id: 57,
    name: "Oreo Cheesecake Crème",
    description: "Creamy cheesecake frappe with crunchy Oreo bits.",
    prices: 160,
    category: "Ice Blended",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541851/oreo_ice_b6kqws.webp"
  },
  {
    id: 58,
    name: "Ube Crème",
    description: "Sweet and creamy ube-flavored frappe.",
    prices: 160,
    category: "Ice Blended",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541851/ube_c_avfo2w.webp"
  },
  {
    id: 59,
    name: "French Vanilla",
    description: "Smooth and rich French vanilla frappe.",
    prices: 160,
    category: "Ice Blended",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541851/fv_qcm9dz.webp"
  },
  {
    id: 60,
    name: "Kiwi Lemon",
    description: "Refreshing kiwi and zesty lemon blend.",
    prices: 105,
    category: "Lemon Series",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541850/kiwi_l_putlyc.webp"
  },
  {
    id: 61,
    name: "Honey Citron & Ginger",
    description: "Sweet honey, zesty citron, and spicy ginger blend.",
    prices: 99,
    category: "Lemon Series",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541850/hon_c_zm4inx.webp"
  },
  {
    id: 62,
    name: "Houseblend Lemon Iced Tea",
    description: "Refreshing houseblend iced tea with a twist of lemon.",
    prices: 99,
    category: "Lemon Series",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541850/housebb_bibtht.webp"
  },
  {
    id: 63,
    name: "Honey Lemon",
    description: "Sweet honey blended with tangy lemon.",
    prices: 95,
    category: "Lemon Series",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541850/hlem_d2v4ed.webp"
  },
  {
    id: 64,
    name: "Lemon Yakult",
    description: "Tangy lemon blended with refreshing Yakult.",
    prices: 79,
    category: "Lemon Series",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541850/yak_nabdfh.webp"
  },
  {
    id: 65,
    name: "Lemon Calamansi",
    description: "Zesty lemon and tangy calamansi refreshment.",
    prices: 70,
    category: "Lemon Series",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541850/kal_tmqkjo.webp"
  },
  {
    id: 66,
    name: "Lemonade",
    description: "Tangy and sweet lemonade refresher.",
    prices: 65,
    category: "Lemon Series",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541849/lem_cuwh0p.webp"
  },
  {
    id: 67,
    name: "M&T Boba Milk",
    description: "Creamy milk with chewy boba pearls.",
    prices: 110,
    category: "Milk Series",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541849/bobm_pnkri7.webp"
  },
  {
    id: 68,
    name: "Matcha Milk",
    description: "Smooth, creamy milk with rich matcha flavor.",
    prices: 119,
    category: "Milk Series",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541849/mats_ikr22m.webp"
  },
  {
    id: 69,
    name: "Belgian Milk Choco",
    description: "Rich and creamy Belgian milk chocolate drink.",
    prices: 119,
    category: "Milk Series",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541849/belgianmm_hl0ext.webp"
  },
  {
    id: 70,
    name: "Strawberry Milk",
    description: "Sweet and creamy strawberry milk.",
    prices: 119,
    category: "Milk Series",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541849/straw_jm7jn0.webp"
  },
  {
    id: 71,
    name: "Taro Milk",
    description: "Creamy milk blended with sweet taro flavor.",
    prices: 119,
    category: "Milk Series",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541849/tar_c156vk.webp"
  },
  {
    id: 72,
    name: "Milo Dinosaur",
    description: "Rich Milo topped with extra chocolatey goodness.",
    prices: 119,
    category: "Milk Series",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541848/milow_cclndh.webp"
  },
  {
    id: 73,
    name: "Flavored Fries",
    description: "Crispy fries tossed in your choice of flavor.",
    prices: 60,
    category: "Food",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541848/ffries_qcxoib.webp"
  },
  {
    id: 74,
    name: "Beef Nachos",
    description: "Crispy nachos topped with savory beef and melted cheese.",
    prices: 109,
    category: "Food",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541848/beef_n4eykb.webp"
  },
  {
    id: 75,
    name: "Hungarian Sausage",
    description: "Crispy nachos topped with savory beef and melted cheese.",
    prices: 95,
    category: "Food",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541848/hungarian_xvfbub.webp"
  },
  {
    id: 76,
    name: "Lumpia Shanghai",
    description: "Crispy golden spring rolls filled with savory meat.",
    prices: 59,
    category: "Food",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541848/lumpia_gdej5y.webp"
  },
  {
    id: 77,
    name: "Pork Siomai",
    description: "Crispy and golden-fried to perfection.",
    prices: 49,
    category: "Food",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541848/siomai_mrkfuq.webp"
  },
  {
    id: 78,
    name: "Fries Overload",
    description: "Crispy fries piled high with tasty toppings.",
    prices: 99,
    category: "Food",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541848/frieso_abhg6c.webp"
  },
  {
    id: 79,
    name: "Cheesy Jalapeños",
    description: "Spicy jalapeños topped with melted cheese.",
    prices: 69,
    category: "Food",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541848/jal_wlipyo.webp"
  },
  {
    id: 80,
    name: "Sausage & Fries",
    description: "Spicy jalapeños topped with melted cheese.",
    prices: 145,
    category: "Food",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541847/sf_fa1rrr.webp"
  },
  {
    id: 81,
    name: "French Fries",
    description: "Crispy golden French fries.",
    prices: 55,
    category: "Food",
    image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541847/classic_qng2ci.webp"
  },
  {
  id: 82,
  name: "Chicken Burger",
  description: "Juicy chicken patty served in a soft bun.",
  category: "Food",
  image: "https://res.cloudinary.com/dvhx82t8x/image/upload/v1777541848/chickbur_r9gayu.webp",
  prices: {
    "Ala Carte": 80,
    "With Fries": 110
  }
  
}
  
  
  
  
  
  
  
  
  

  
  
];


