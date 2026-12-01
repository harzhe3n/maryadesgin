/* =====================================================================
   MARYA DESIGN - EDIT YOUR SHOP HERE
   Open this file to change prices, names, descriptions, sizes, photos
   or the Instagram link. Save the file, then refresh the page.
   (Buttons and other page text are in language.js.)
   ===================================================================== */

const SHOP = {
  instagram: "https://www.instagram.com/maryadesign6", // your Instagram page
  instagramName: "@maryadesign6",
  currency: "IQD",
  currencyKu: "دینار",
  sizes: ["S", "M", "L", "XL"],
  defaultSize: "M",
  defaultLanguage: "ku", // language new visitors see first: "ku" Kurdish, "en" English
  featured: "folk",      // the hoodie that turns as people scroll (use an id from below)
};

/* PRICE: change the number only, without a comma.  10000 shows as 10,000 IQD
   FIRSTVIEW: the side people see first, "front" or "back"
   KU: the Kurdish name and text for the same hoodie
   PHOTOS: put a new photo in the images folder and write its name below.
           Portrait photos (4:5, for example 800 x 1000) fit best.          */

const PRODUCTS = [
  {
    id: "aerial",
    name: "Aerial Dancers",
    title: ["Aerial", "Dancers"],
    price: 25000,
    firstView: "back",
    description:
      "Two aerialists share a single rope. One is still climbing, the other lets go into a long, falling arch.",
    frontNote: "A small version of the scene on the chest.",
    backNote: "The full rope and both figures, down the spine.",
    ku: {
      name: "سەماکارانی ئاسمان",
      title: ["سەماکارانی", "ئاسمان"],
      description:
        "دوو سەماکار بە یەک پەتەوە. یەکێکیان هێشتا سەردەکەوێت، ئەوی تریان خۆی بەرداوەتەوە و جەستەی وەک کەوان چەماوەتەوە.",
      frontNote: "وێنەیەکی بچووکی دیزاینەکە لەسەر سنگ.",
      backNote: "پەتەکە و هەردوو سەماکارەکە بە درێژایی پشت.",
    },
    colors: [
      { id: "black", name: "Black", ku: "ڕەش", front: "images/aerial-black-front.webp", back: "images/aerial-black-back.webp" },
    ],
  },
  {
    id: "folk",
    name: "Folk Motif",
    title: ["Folk", "Motif"],
    price: 30000,
    firstView: "front",
    description:
      "A cross-stitch pattern in red and black, built from small blocks like a piece of traditional needlework.",
    frontNote: "The centre of the motif on the chest.",
    backNote: "The full motif inside a diamond frame.",
    ku: {
      name: "نەخشی کەلەپووری",
      title: ["نەخشی", "کەلەپووری"],
      description:
        "نەخشێکی سوور و ڕەش کە لە چوارگۆشەی بچووک پێکهاتووە، وەک کاری دەستی کەلەپووری.",
      frontNote: "ناوەڕاستی نەخشەکە لەسەر سنگ.",
      backNote: "هەموو نەخشەکە لەناو چوارچێوەیەکدا لەسەر پشت.",
    },
    colors: [
      { id: "white", name: "White", ku: "سپی", front: "images/folk-white-front.webp", back: "images/folk-white-back.webp" },
    ],
  },
  {
    id: "kurdistan",
    name: "Kurdistan",
    title: ["Kurdistan"],
    price: 25000,
    firstView: "front",
    description:
      "A finely detailed portrait beside the flag of Kurdistan, with the mountains running underneath.",
    frontNote: "Portrait, flag and mountains on the chest.",
    backNote: "The same artwork, larger, across the back.",
    ku: {
      name: "کوردستان",
      title: ["کوردستان"],
      description:
        "پۆرترێتێکی پڕ وردەکاری لەتەنیشت ئاڵای کوردستان، شاخەکانیش لە خوارەوەیان.",
      frontNote: "پۆرترێت، ئاڵا و شاخەکان لەسەر سنگ.",
      backNote: "هەمان دیزاین بە قەبارەی گەورەتر لەسەر پشت.",
    },
    colors: [
      { id: "black", name: "Black", ku: "ڕەش", front: "images/kurdistan-black-front.webp", back: "images/kurdistan-black-back.webp" },
      { id: "white", name: "White", ku: "سپی", front: "images/kurdistan-white-front.webp", back: "images/kurdistan-white-back.webp" },
    ],
  },
  {
    id: "trail",
    name: "North Trail",
    title: ["North", "Trail"],
    price: 25000,
    firstView: "back",
    description:
      "One line that starts at a pine tree, turns into a mountain ridge, then runs through the sun.",
    frontNote: "A small version of the line on the chest.",
    backNote: "The full line, down the spine.",
    ku: {
      name: "ڕێگای شاخ",
      title: ["ڕێگای", "شاخ"],
      description:
        "یەک هێڵ لە دار سنەوبەرێکەوە دەست پێ دەکات، دەبێتە شاخ و دواتر بەناو خۆردا تێدەپەڕێت.",
      frontNote: "وێنەیەکی بچووکی هێڵەکە لەسەر سنگ.",
      backNote: "هێڵەکە بە تەواوی، بە درێژایی پشت.",
    },
    colors: [
      { id: "white", name: "White", ku: "سپی", front: "images/trail-white-front.webp", back: "images/trail-white-back.webp" },
    ],
  },
  {
    id: "sunrise",
    name: "Sunrise Peaks",
    title: ["Sunrise", "Peaks"],
    price: 25000,
    firstView: "back",
    description:
      "The sun coming up behind a mountain range, drawn in clean black lines.",
    frontNote: "A small sunrise on the chest.",
    backNote: "The full range, just below the hood.",
    ku: {
      name: "هەڵاتنی خۆر",
      title: ["هەڵاتنی", "خۆر"],
      description:
        "خۆر لە پشت زنجیرە شاخێکەوە هەڵدێت و بە هێڵی ڕەشی سادە کێشراوە.",
      frontNote: "وێنەیەکی بچووکی خۆر و شاخەکان لەسەر سنگ.",
      backNote: "هەموو زنجیرە شاخەکە، ڕێک لەژێر کڵاوی هودییەکە.",
    },
    colors: [
      { id: "white", name: "White", ku: "سپی", front: "images/sunrise-white-front.webp", back: "images/sunrise-white-back.webp" },
    ],
  },
];
