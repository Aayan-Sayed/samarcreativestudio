/* ------------------------------------------------------------------
   EDIT ME. Contact details and project text live here.
   Leave a value as "" and the site hides it.
------------------------------------------------------------------- */
window.SCS = {
  contact: {
    email: "contact@samarcreative.in",
    phone: "",       // e.g. "+91 40 1234 5678"
    whatsapp: "",    // digits only, with country code, e.g. "9140..."
    address: "Hyderabad, India",
    hours: "9 AM to 6 PM",
    instagram: "",   // full link to your profile
    facebook: "",
    x: ""
  },

  /* Where each project appears on the globe: a real place that suits the project.
     at: [latitude, longitude]. view: the direction the camera faces, in degrees from north. */
  places: {
    "we-bank":          { city: "London", country: "United Kingdom", site: "Bank of England", at: [51.51415, -0.08894], view: 20 },
    "blooming-buds":    { city: "Rome", country: "Italy", site: "Opera Nazionale Montessori", at: [41.88935, 12.47315], view: 330 },
    "sky-montessori":   { city: "Amsterdam", country: "Netherlands", site: "Association Montessori Internationale", at: [52.35282, 4.86208], view: 35 },
    "medinfiniti":      { city: "Berlin", country: "Germany", site: "Charit\u00e9 university hospital", at: [52.52656, 13.37969], view: 340 },
    "iqra-schools":     { city: "Cairo", country: "Egypt", site: "The American University in Cairo, Tahrir Square", at: [30.0428, 31.23665], view: 25 },
    "ezmigrate":        { city: "Canberra", country: "Australia", site: "Australian National University", at: [-35.27801, 149.12042], view: 40 },
    "maxcart":          { city: "Washington, D.C.", country: "United States", site: "Eastern Market", at: [38.88659, -76.99647], view: 325 },
    "dizwizz":          { city: "Tokyo", country: "Japan", site: "The National Art Center", at: [35.66528, 139.7264], view: 15 },
    "delhi-montessori": { city: "New Delhi", country: "India", site: "National Council of Educational Research and Training", at: [28.53806, 77.19545], view: 30 }
  },
  studio: { city: "Hyderabad", country: "India", at: [17.3616, 78.4746] },

  projects: {
    "we-bank": {
      name: "We Bank", kind: "Brand identity, screens, print, outdoor",
      intro: "We Bank offers investment banking, wealth management and retail banking to clients worldwide. The identity had to say innovation, security and steady growth in a single mark.",
      parts: [
        ["The mark", "A strong logo carries the philosophy of the business. We set one distinctive W, a tight navy and gold palette and a consistent typeface, so the bank is recognised before its name is read.", ["webank-logos"]],
        ["The no-colour test", "Before any colour is approved, the mark has to hold up in plain black and white. We Bank does, from the letterhead to the branch wall.", ["webank-mono"]],
        ["On screens", "The identity adapts to desktop, laptop, tablet, watch and, most important, the phone.", ["webank-screens"]],
        ["In the hand", "Books, manuals, letterheads, cards and posters all follow the same rules.", ["webank-print", "webank-branches"]],
        ["Out in the world", "Indoor and outdoor advertising keeps the brand in front of the right audience.", ["webank-ads", "webank-timessquare", "webank-campaign1", "webank-campaign2", "webank-campaign3", "webank-campaign4"]]
      ]
    },
    "blooming-buds": {
      name: "Blooming Buds", kind: "Logo, brand identity, website, video channel",
      intro: "In Montessori education every child is nurtured like a budding flower. The logo takes that literally: a bloom at the centre, opening.",
      parts: [
        ["The mark", "The floral icon stands for growth and creativity. Blue brings calm, brown brings reliability, and bright secondary colours carry the energy of the classroom.", ["blooming-board"]],
        ["Dark and light", "Monochrome versions keep the logo clear on any background, in print, on signs and on screen.", ["blooming-mono", "blooming-signage"]],
        ["Things people touch", "Bags, mugs, caps and calendars put the school into everyday life.", ["blooming-goods", "blooming-cap", "blooming-calendar"]],
        ["Online", "One consistent look runs across the website, the video channel and social media at every screen size.", ["blooming-desktop", "blooming-web"]],
        ["Advertising", "Outdoor posters announce admissions in the same voice.", ["blooming-poster"]]
      ]
    },
    "sky-montessori": {
      name: "Sky Montessori", kind: "Logo, website design",
      intro: "Sky Montessori School teaches in Himayathnagar, in the heart of Hyderabad. Its educators share one aim: authentic Montessori education that lets every child reach their full potential.",
      parts: [
        ["The mark", "A tree whose trunk is an open hand: growth and care in one drawing. The deep blue ring gives it stability, the leaves give it energy, and it stays recognisable at any size.", ["sky-board"]],
        ["Bringing learning online", "The website carries the warmth of the classroom. Clear navigation helps parents and teachers find what they need.", ["sky-web", "sky-page"]],
        ["A tribute to Maria Montessori", "A dedicated page honours her philosophy with careful typography and a timeless palette.", ["sky-history"]]
      ]
    },
    "medinfiniti": {
      name: "Medinfiniti", kind: "Logo, brand identity, vehicle graphics",
      intro: "Medinfiniti runs hospitals and clinics. Its identity has to be trusted at a glance, whether it sits on a card or on the side of an ambulance.",
      parts: [
        ["The mark", "A many-pointed star built from solid blocks of colour, with a clean corner cut into it. Navy, yellow, teal and red keep it bright, and it holds just as well in one colour.", ["med-board"]],
        ["On the move", "The same mark scales from a business card to a bus and an ambulance, always with clear space around it.", ["med-fleet"]]
      ]
    },
    "iqra-schools": {
      name: "Iqra Schools", kind: "Brand identity, vehicle graphics, merchandise",
      intro: "Iqra Schools' line is \u201cteaching is our passion\u201d. We gave that commitment a bold, modern identity with a pen nib at its heart.",
      parts: [
        ["The mark", "Logo, palette and icons were designed together, so the website, the app and social media all look like one school.", ["iqra-board", "iqra-guide"]],
        ["On the road", "The brand moves onto buses, banners, bottles and stationery.", ["iqra-bus"]],
        ["Every day", "Shirts, backpacks, mugs and wall clocks carry it through the school day.", ["iqra-goods"]]
      ]
    },
    "ezmigrate": {
      name: "EZmigrate", kind: "Logo, campaign, billboard",
      intro: "EZmigrate is an overseas immigration and visa company. A simple, timeless logo reflects how quick and easy its service is meant to feel.",
      parts: [["The mark", "A globe and a bird in flight, reduced to a handful of curves.", ["ez-board"]], ["The campaign", "Study in Australia, on banners and billboards.", ["ez-billboard", "ez-banner"]]]
    },
    "maxcart": {
      name: "MaxCart", kind: "Logo, brand identity, advertising",
      intro: "MaxCart is an online grocery store. The identity is as fresh as the produce: one confident green, and an X that reaches out of the wordmark.",
      parts: [["The identity", "Wordmark, app icon, palette and uniform.", ["max-board"]], ["Advertising", "Organic, fresh, and always about the food.", ["max-ad", "max-bag"]]]
    },
    "dizwizz": {
      name: "DizWizz", kind: "Logo, brand identity",
      intro: "A linked DW monogram and an elegant wordmark, in a range of blues and teals.",
      parts: [["The identity", "Colour, single-colour and reversed versions, tested across backgrounds.", ["diz-hero", "diz-board"]], ["In use", "On devices, mugs and packaging.", ["diz-dark"]]]
    },
    "delhi-montessori": {
      name: "Delhi Montessori School", kind: "Logo, brand identity",
      intro: "\u201cEvery child is a star.\u201d The school's belief sits right inside its crest.",
      parts: [["The crest", "A shield and a star in navy and warm yellow.", ["delhi-palette", "delhi-hero"]], ["In use", "From the school entrance to the envelope.", ["delhi-board"]]]
    }
  }
};
