/** @import { BigNumber, Character, Store, Video } from "../types/game.js" */
/** @type {Record<string, string>} */
export const STATES = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California",
  CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia",
  HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa",
  KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri",
  MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey",
  NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio",
  OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina",
  SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont",
  VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};

/** @type {Record<string, { label: string, emoji: string, blurb: string }>} */
export const KINDS = {
  grocery: { label: "Grocery store", emoji: "🛒", blurb: "a place to buy food" },
  gas: { label: "Gas station", emoji: "⛽", blurb: "gas for the car, plus snacks" },
  restaurant: { label: "Restaurant", emoji: "🍔", blurb: "a place to eat" },
  superstore: { label: "Big store", emoji: "🏬", blurb: "it sells food, toys, clothes, and lots more" },
  home: { label: "Home improvement store", emoji: "🔨", blurb: "tools, wood, paint, and plants for fixing up a house" },
  craft: { label: "Craft store", emoji: "🎨", blurb: "art supplies, yarn, and decorations" },
  furniture: { label: "Furniture store", emoji: "🛋️", blurb: "beds, couches, tables, and Swedish meatballs" },
  warehouse: { label: "Warehouse club", emoji: "📦", blurb: "a giant store that sells big packs of everything" },
  hotel: { label: "Hotel", emoji: "🏨", blurb: "a place to sleep when you go on a trip" },
};

const ALL = Object.keys(STATES);
/** @param {string[]} codes */
const allExcept = (...codes) => ALL.filter((c) => !codes.includes(c));

// Footprints are approximate (chains open and close stores); researched Oct 2026.
/** @type {Store[]} */
export const STORES = [
  { name: "Publix", wiki: "Publix", emoji: "🛒", color: "#3d8b37", kind: "grocery", states: ["FL", "GA", "AL", "SC", "TN", "NC", "VA", "KY"] },
  { name: "H-E-B", wiki: "H-E-B", emoji: "🛒", color: "#e31837", kind: "grocery", states: ["TX"] },
  { name: "Wegmans", wiki: "Wegmans", emoji: "🛒", color: "#6b2c3e", kind: "grocery", states: ["NY", "PA", "NJ", "MA", "MD", "VA", "NC", "DE"] },
  { name: "Winn-Dixie", wiki: "Winn-Dixie", emoji: "🛒", color: "#d2232a", kind: "grocery", states: ["FL", "AL", "GA", "LA", "MS"] },
  { name: "Food Lion", wiki: "Food_Lion", emoji: "🦁", color: "#0067a5", kind: "grocery", states: ["NC", "SC", "VA", "GA", "TN", "MD", "DE", "WV", "PA"] },
  { name: "Harris Teeter", wiki: "Harris_Teeter", emoji: "🛒", color: "#00703c", kind: "grocery", states: ["NC", "SC", "VA", "MD", "DE", "GA", "FL"] },
  { name: "Ingles", wiki: "Ingles", emoji: "🛒", color: "#c8102e", kind: "grocery", states: ["NC", "SC", "GA", "TN", "VA", "AL"] },
  { name: "Meijer", wiki: "Meijer", emoji: "🛒", color: "#d52b1e", kind: "grocery", states: ["MI", "OH", "IN", "IL", "KY", "WI"] },
  { name: "Hy-Vee", wiki: "Hy-Vee", emoji: "🛒", color: "#e21836", kind: "grocery", states: ["IA", "IL", "KS", "MN", "MO", "NE", "SD", "WI"] },
  { name: "Giant Eagle", wiki: "Giant_Eagle", emoji: "🦅", color: "#e2231a", kind: "grocery", states: ["PA", "OH", "WV", "IN", "MD"] },
  { name: "ShopRite", wiki: "ShopRite", emoji: "🛒", color: "#e31b23", kind: "grocery", states: ["NJ", "NY", "PA", "CT", "DE", "MD"] },
  { name: "Stop & Shop", wiki: "Stop_&_Shop", emoji: "🛒", color: "#ed1c24", kind: "grocery", states: ["MA", "CT", "RI", "NY", "NJ"] },
  { name: "Market Basket", wiki: "Market_Basket_(New_England)", emoji: "🧺", color: "#c4122f", kind: "grocery", states: ["MA", "NH", "ME"] },
  { name: "Hannaford", wiki: "Hannaford_Brothers_Company", emoji: "🛒", color: "#d6001c", kind: "grocery", states: ["ME", "NH", "VT", "MA", "NY"] },
  { name: "Fred Meyer", wiki: "Fred_Meyer", emoji: "🛒", color: "#0054a6", kind: "grocery", states: ["AK", "ID", "OR", "WA"] },
  { name: "Smith's", wiki: "Smith's_Food_and_Drug", emoji: "🛒", color: "#d71920", kind: "grocery", states: ["UT", "NV", "NM", "ID", "MT", "WY"] },
  { name: "Wawa", wiki: "Wawa_(company)", emoji: "🪿", color: "#9d2235", kind: "gas", states: ["PA", "NJ", "DE", "MD", "VA", "FL", "NC"] },
  { name: "Sheetz", wiki: "Sheetz", emoji: "⛽", color: "#d71920", kind: "gas", states: ["PA", "WV", "VA", "MD", "OH", "NC", "MI"] },
  { name: "Buc-ee's", wiki: "Buc-ee's", emoji: "🦫", color: "#f5c400", kind: "gas", states: ["TX", "AL", "FL", "GA", "SC", "TN", "KY", "CO", "MO"] },
  { name: "Whataburger", wiki: "Whataburger", emoji: "🍔", color: "#ff6b00", kind: "restaurant", states: ["TX", "AL", "AZ", "AR", "FL", "LA", "MS", "NM", "OK", "GA", "TN", "KS", "MO", "CO"] },
  { name: "In-N-Out", wiki: "In-N-Out_Burger", emoji: "🍔", color: "#c8102e", kind: "restaurant", states: ["CA", "NV", "AZ", "UT", "TX", "OR", "CO", "ID", "NM"] },
  { name: "Bojangles", wiki: "Bojangles_(restaurant)", emoji: "🍗", color: "#f47b20", kind: "restaurant", states: ["NC", "SC", "VA", "GA", "TN", "KY", "AL", "FL", "MD", "DE", "PA", "WV"] },

  { name: "Walmart", wiki: "Walmart", emoji: "🏬", color: "#0071ce", kind: "superstore", states: ALL },
  { name: "Target", wiki: "Target_Corporation", emoji: "🎯", color: "#cc0000", kind: "superstore", states: ALL },
  { name: "Home Depot", wiki: "The_Home_Depot", emoji: "🔨", color: "#f96302", kind: "home", states: ALL },
  { name: "Lowe's", wiki: "Lowe's", emoji: "🔧", color: "#004990", kind: "home", states: ALL },
  { name: "Hobby Lobby", wiki: "Hobby_Lobby", emoji: "🎨", color: "#f26522", kind: "craft", states: allExcept("AK", "HI") },
  { name: "Costco", wiki: "Costco", emoji: "📦", color: "#e31837", kind: "warehouse", states: allExcept("RI", "WV", "WY") },
  { name: "Trader Joe's", wiki: "Trader_Joe's", emoji: "🌺", color: "#ba0c2f", kind: "grocery", states: allExcept("AK", "HI", "MS", "MT", "ND", "SD", "WV", "WY") },
  { name: "IKEA", wiki: "IKEA", emoji: "🛋️", color: "#0058a3", kind: "furniture", states: ["AL", "AZ", "CA", "CO", "CT", "FL", "GA", "IL", "IN", "KS", "MD", "MA", "MI", "MN", "MO", "NV", "NJ", "NY", "NC", "OH", "OK", "OR", "PA", "TX", "UT", "VA", "WA", "WI"] },
  { name: "Stater Bros", wiki: "Stater_Bros.", emoji: "🛒", color: "#e21a23", kind: "grocery", states: ["CA"] },
  { name: "Busy Bee", emoji: "🐝", color: "#ffc20e", kind: "gas", states: ["FL"] },

  { name: "Cava", wiki: "Cava_Group", emoji: "🥙", color: "#1b4332", kind: "restaurant", states: ["AL", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA", "IL", "IN", "KS", "LA", "MD", "MA", "MI", "MN", "MO", "NH", "NJ", "NY", "NC", "OH", "OK", "PA", "RI", "SC", "TN", "TX", "VA"] },
  { name: "Zupa's", emoji: "🍲", color: "#b5121b", kind: "restaurant", states: ["UT", "AZ", "MN", "WI", "ID", "OH", "NV", "IL", "TX"] },
  { name: "Vale", emoji: "🥗", color: "#2e7d32", kind: "restaurant", states: ["FL"] },
  { name: "4 Rivers BBQ", emoji: "🍖", color: "#8b4513", kind: "restaurant", states: ["FL"] },
  { name: "Mission BBQ", wiki: "Mission_BBQ", emoji: "🇺🇸", color: "#b22234", kind: "restaurant", states: ["AZ", "CO", "CT", "DE", "FL", "IL", "IN", "IA", "KY", "MD", "MI", "NV", "NJ", "NY", "NC", "OH", "OK", "PA", "SC", "TN", "UT", "VA", "WV", "WI"] },
  { name: "R&R BBQ", emoji: "🍖", color: "#5d2e0c", kind: "restaurant", states: ["UT", "ID"] },
  { name: "Cafe Rio", wiki: "Cafe_Rio", emoji: "🌯", color: "#c8102e", kind: "restaurant", states: ["UT", "AZ", "CA", "CO", "ID", "MD", "MT", "NV", "VA", "WA", "WY"] },
  // Hyatt brands: ScrapeHero location reports (Oct 16 2026); Alila from its Wikipedia property table.
  // hotels = US hotel count (DC/PR hotels count, so it can exceed what the map shows).
  { name: "Hyatt Place", hotels: 352, emoji: "🏨", color: "#00838f", kind: "hotel", states: allExcept("VT", "ND", "NH", "WV") },
  { name: "Hyatt House", hotels: 130, emoji: "🏡", color: "#5a8f29", kind: "hotel", states: ["AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA", "HI", "IL", "IN", "KY", "LA", "MD", "MA", "MI", "MN", "MT", "NJ", "NM", "NY", "NC", "ND", "OH", "OR", "PA", "SC", "TN", "TX", "UT", "VA", "WA"] },
  { name: "Hyatt Regency", hotels: 104, emoji: "🏨", color: "#c8102e", kind: "hotel", states: ["AL", "AK", "AZ", "CA", "CO", "CT", "FL", "GA", "HI", "IL", "IN", "IA", "KS", "KY", "LA", "MD", "MA", "MN", "MO", "NV", "NJ", "NM", "NY", "OH", "OK", "OR", "PA", "SC", "TX", "UT", "VA", "WA", "WI"] },
  { name: "Grand Hyatt", hotels: 18, emoji: "🏰", color: "#b8860b", kind: "hotel", states: ["AZ", "CA", "CO", "FL", "GA", "HI", "TN", "TX", "UT", "WA"] },
  { name: "Alila", hotels: 3, wiki: "Alila_Hotels_and_Resorts", emoji: "🌴", color: "#7a6a4f", kind: "hotel", states: ["CA"] },
  { name: "Hyatt Centric", hotels: 35, emoji: "🏙️", color: "#e05a2b", kind: "hotel", states: ["CA", "CO", "FL", "GA", "HI", "IL", "LA", "MA", "MN", "MO", "NY", "NC", "OR", "PA", "TN", "TX", "UT", "VA"] },
  { name: "Andaz", hotels: 8, emoji: "🌺", color: "#9c2a6b", kind: "hotel", states: ["AZ", "CA", "FL", "GA", "HI", "NY"] },
  { name: "Park Hyatt", hotels: 5, emoji: "🌳", color: "#4a7c59", kind: "hotel", states: ["CA", "CO", "IL", "NY"] },
  { name: "Thompson", hotels: 14, emoji: "🎩", color: "#5b6b8c", kind: "hotel", states: ["CA", "CO", "GA", "IL", "NY", "TN", "TX", "WA"] },
  { name: "Hyatt Vacation Club", hotels: 20, emoji: "🏖️", color: "#1e88c8", kind: "hotel", states: ["AZ", "CA", "CO", "FL", "HI", "MO", "NV", "TX"] },
  { name: "Caption", hotels: 2, emoji: "💬", color: "#d4a017", kind: "hotel", states: ["TN"] },
  { name: "Miraval", hotels: 3, emoji: "🧘", color: "#8a7a5c", kind: "hotel", states: ["AZ", "MA", "TX"] },
  { name: "Dream Hotels", hotels: 4, emoji: "💤", color: "#6a4fb3", kind: "hotel", states: ["CA", "FL", "NY", "TN"] },
  { name: "Culver's", wiki: "Culver's", emoji: "🍦", color: "#005daa", kind: "restaurant", states: ["AL", "AZ", "AR", "CO", "FL", "GA", "ID", "IL", "IN", "IA", "KS", "KY", "MI", "MN", "MO", "NE", "NC", "ND", "OH", "SC", "SD", "TN", "TX", "UT", "WI", "WY"] },
];

/** @type {Record<string, string[]>} */
export const WORDS = {
  stores: [
    "Ace Hardware", "Academy Sports", "Acme", "Albertsons", "Aldi", "Amazon", "American Eagle", "AutoZone",
    "Barnes & Noble", "Bass Pro Shops", "Bath & Body Works", "Belk", "Best Buy", "Big Lots", "BJ's",
    "Boot Barn", "Build-A-Bear", "Burlington", "Busy Bee", "Buc-ee's",
    "Cabela's", "Carter's", "Casey's", "Circle K", "Claire's", "Costco", "Cub Foods", "CVS",
    "Dick's", "Dillard's", "Dollar General", "Dollar Tree", "DSW", "Dunham's",
    "Earth Fare", "Eddie Bauer", "Express", "Exxon",
    "Family Dollar", "Five Below", "Floor & Decor", "Food City", "Food Lion", "Foot Locker", "Fred Meyer", "Fresh Market", "Fry's",
    "GameStop", "Gap", "Giant", "Giant Eagle", "Goodwill", "Grocery Outlet", "Guitar Center",
    "H-E-B", "H&M", "Hallmark", "Hannaford", "Harbor Freight", "Harris Teeter", "Hobby Lobby", "Home Depot", "HomeGoods", "Hy-Vee",
    "IGA", "IKEA", "Ingles", "It'Sugar",
    "JCPenney", "JD Sports", "Jewel-Osco", "Joann", "Journeys",
    "King Soopers", "Kirkland's", "Kmart", "Kohl's", "Kroger", "Kwik Trip",
    "Lego Store", "Lidl", "Love's", "Lowe's", "Lucky", "Lululemon", "Lush",
    "Macy's", "Market Basket", "Marshalls", "Mattress Firm", "Maverik", "Meijer", "Menards", "Michaels",
    "Natural Grocers", "Nike", "Nordstrom", "Northern Tool",
    "Office Depot", "OfficeMax", "Old Navy", "Ollie's", "O'Reilly",
    "PacSun", "Party City", "Petco", "PetSmart", "Piggly Wiggly", "Pottery Barn", "Price Chopper", "Publix",
    "QFC", "QuikTrip",
    "Raley's", "Ralphs", "REI", "Rite Aid", "Rooms To Go", "Ross",
    "Safeway", "Sam's Club", "Save A Lot", "Sephora", "Sheetz", "ShopRite", "Smith's", "Speedway", "Sprouts", "Staples", "Stater Bros",
    "Target", "TJ Maxx", "Tom Thumb", "Toys R Us", "Tractor Supply", "Trader Joe's",
    "U-Haul", "Ulta", "Uniqlo", "United Supermarkets", "Urban Outfitters",
    "Valero", "Victoria's Secret", "Vitamin Shoppe", "Vons",
    "Walgreens", "Walmart", "Wawa", "Wegmans", "Weis", "Whole Foods", "Williams-Sonoma", "WinCo", "Winn-Dixie",
    "Yankee Candle",
    "Zales", "Zara", "Zumiez",
  ],
  restaurants: [
    "A&W", "Andy's Frozen Custard", "Applebee's", "Arby's", "Auntie Anne's",
    "Bahama Buck's", "Baskin-Robbins", "Bob Evans", "Bojangles", "Bonefish Grill", "Boston Market", "Buffalo Wild Wings", "Burger King",
    "Carl's Jr.", "Cava", "Checkers", "Cheesecake Factory", "Chick-fil-A", "Chili's", "Chipotle", "Chuck E. Cheese",
    "Church's Chicken", "Cinnabon", "Cold Stone", "Cook Out", "Cracker Barrel", "Culver's",
    "Dairy Queen", "Dave & Buster's", "Dave's Hot Chicken", "Del Taco", "Denny's", "Dickey's", "Domino's", "Dunkin'", "Dutch Bros",
    "Earl of Sandwich", "Einstein Bros", "El Pollo Loco",
    "Fazoli's", "Firehouse Subs", "First Watch", "Five Guys", "Freddy's", "Friendly's", "Fuddruckers",
    "Godfather's Pizza", "Golden Chick", "Golden Corral", "Great American Cookies",
    "Habit Burger", "Hardee's", "Huddle House", "Hungry Howie's",
    "IHOP", "In-N-Out", "Insomnia Cookies",
    "Jack in the Box", "Jamba", "Jason's Deli", "Jersey Mike's", "Jet's Pizza", "Jimmy John's",
    "KFC", "Kona Ice", "Krispy Kreme", "Krystal",
    "Little Caesars", "Logan's Roadhouse", "Long John Silver's", "LongHorn Steakhouse",
    "Marco's Pizza", "McAlister's", "McDonald's", "Mellow Mushroom", "Miller's Ale House", "Mission BBQ", "Mod Pizza", "Moe's",
    "Nathan's", "Newk's", "Noodles & Company",
    "O'Charley's", "Olive Garden", "Orange Julius", "Outback",
    "Panda Express", "Panera", "Papa John's", "Pei Wei", "PF Chang's", "Pizza Hut", "Pollo Tropical", "Popeyes", "Portillo's", "Potbelly",
    "Qdoba", "Quiznos",
    "R&R BBQ", "Raising Cane's", "Rally's", "Red Lobster", "Red Robin", "Ruby Tuesday", "Rubio's",
    "Sbarro", "Shake Shack", "Shipley Do-Nuts", "Sonic", "Starbucks", "Steak 'n Shake", "Subway", "Sweet Frog",
    "Taco Bell", "Taco Bueno", "Taco John's", "Texas Roadhouse", "TGI Fridays", "Tijuana Flats", "Tim Hortons", "Tropical Smoothie",
    "Uno Pizza", "Upper Crust",
    "Vale", "Velvet Taco", "Village Inn",
    "Waffle House", "Wahlburgers", "Wendy's", "Whataburger", "Which Wich", "White Castle", "Wienerschnitzel", "Wingstop",
    "Yogurtland", "Yoshinoya",
    "Zaxby's", "Zippy's", "Zupa's",
  ],
  snacks: [
    "Airheads", "Almonds", "Animal Crackers", "Apple Slices", "Applesauce",
    "Baby Carrots", "Bagel Bites", "Bananas", "Belvita", "Blueberries", "Brownies", "Bugles",
    "Carrots", "Cheerios", "Cheese Sticks", "Cheetos", "Cheez-It", "Chips Ahoy", "Combos", "Cookies", "Crackers", "Cupcakes",
    "Ding Dongs", "Donuts", "Doritos", "Dum Dums", "Dunkaroos",
    "Edamame", "Eggo Waffles", "Eggs",
    "Fig Newtons", "French Fries", "Fritos", "Fruit Snacks", "Fudge Rounds", "Funyuns",
    "Go-Gurt", "Goldfish", "Graham Crackers", "Granola Bars", "Grapes", "Gummy Bears", "Gushers",
    "Hershey's", "Hi-Chew", "Honey Buns", "Hot Pockets", "Hummus",
    "Ice Cream", "Ice Pops", "Icee",
    "Jell-O", "Jelly Beans", "Jolly Ranchers", "Juice Box",
    "Kettle Corn", "Kind Bars", "Kit Kat", "Kiwi",
    "Lay's", "Lemonheads", "Life Savers", "Little Debbie", "Lunchables",
    "M&M's", "Mac and Cheese", "Mango", "Milano Cookies", "Mini Muffins", "Mott's",
    "Nachos", "Nerds", "Nilla Wafers", "Nutri-Grain", "Nutter Butter",
    "Oatmeal Creme Pies", "Oranges", "Oreos",
    "Peanut Butter Crackers", "Peanuts", "Pickles", "Pirate's Booty", "Pop-Tarts", "Popcorn", "Pretzels", "Pringles", "Pudding",
    "Quaker Chewy Bars", "Quesadilla",
    "Raisins", "Reese's", "Rice Cakes", "Rice Krispies Treats", "Ritz", "Ruffles",
    "Skittles", "Smarties", "Snickers", "Sour Patch Kids", "Starburst", "Strawberries", "String Cheese", "Sun Chips", "Swedish Fish",
    "Takis", "Teddy Grahams", "Tootsie Pops", "Tostitos", "Trail Mix", "Twinkies", "Twizzlers",
    "Uncrustables", "Utz",
    "Vanilla Wafers", "Veggie Chips", "Veggie Straws",
    "Warheads", "Watermelon", "Welch's Fruit Snacks", "Wheat Thins", "Whoppers",
    "Yogurt", "Yogurt Melts", "York Peppermint Patty",
    "Zebra Cakes", "Zingers",
  ],
  states: Object.values(STATES),
};

// Every chain on the map is also a Letter Train answer.
for (const s of STORES) {
  const list = WORDS[s.kind === "restaurant" ? "restaurants" : "stores"];
  if (/^[a-z]/i.test(s.name) && !list.includes(s.name)) list.push(s.name);
}

/** @type {Record<string, { label: string, emoji: string }>} */
export const CATEGORY_INFO = {
  stores: { label: "Stores", emoji: "🏬" },
  restaurants: { label: "Restaurants", emoji: "🍟" },
  snacks: { label: "Snacks", emoji: "🍪" },
  states: { label: "States", emoji: "🗺️" },
};

export const VIDEO_QUESTIONS = [
  "What was your favorite part? Why?",
  "What happened FIRST in the video?",
  "What happened at the END?",
  "How do you think the characters felt? How could you tell?",
  "What letters did you see or hear?",
  "If you were in the video, what would you do?",
  "What do you think will happen next?",
  "Was there a problem? How did they fix it?",
  "Can you sing or say one part you remember?",
  "What colors did you see?",
  "Where did the video happen? A store? Outside? A house?",
  "Who was your favorite character? Why?",
];

// Seed shelf the parent can extend. Search links avoid hard-coding video IDs that may go away.
// Official uploads (Movieclips, Illumination, Universal, Netflix), checked via YouTube oEmbed Oct 2026.
// Dead ones get hidden at runtime by isDeadThumb.
/** @type {(clip: string[]) => Video} */
const singClip = ([id, title]) => ({ id, title, questions: [] });
export const SING_VIDEOS = [
  ["WDAlAqy9WUM", "Sing: Open the Doors"],
  ["10khF4-1rbU", "Sing: Auditions"],
  ["ukl9qBvRXfc", "Sing: The $100,000 Prize"],
  ["cUT0WQ9cTrg", "Sing: Squid Power"],
  ["bCOc7VCSox4", "Sing: Buster's Car Wash"],
  ["Z2xooz6844k", "Sing: Shake It Off"],
  ["ETC85CgzTHM", "Sing: Johnny's Still Standing"],
  ["engSFG20kaA", "Sing: Ash Sets It All Free"],
  ["UK-vT8iapA8", "Sing: Mike Does It His Way"],
  ["lzJV7k-LiC4", "Sing: Meena Starts Singing"],
  ["FmhSgk_yTeE", "Sing 2: Tryouts"],
  ["hEKDk3lkd7s", "Sing 2: Singing in the Restaurant"],
  ["B7Q3l4ts4HE", "Sing 2: Johnny Meets Nooshy"],
  ["By2FHeLg_HU", "Sing 2: Porsha Sings Girl on Fire"],
  ["bjIoucRCrZA", "Sing 2: Let's Get Crazy"],
  ["Zd0wqGgXH7Q", "Sing 2: Janitor Disguises"],
  ["PV6q2G2dnH8", "Sing 2: Secret Agent Gunter"],
  ["xROzpq3KXWY", "Sing 2: You Can Run, But You Can't Hide"],
  ["cN2IuhhXitA", "Sing 2: Could Have Been Me"],
  ["_htRK1tXEwo", "Sing 2: Miss Crawley vs. Clay Calloway"],
  ["fTTi1_XPQ4A", "Sing 2: I Say a Little Prayer"],
  ["PwNAeCZArew", "Sing 2: Clay Sings Again"],
  ["YynZr3VB6Dw", "Sing 2: A Sky Full of Stars"],
  ["cusA8wYBZKU", "Sing 2: Sing Along, Sky Full of Stars"],
  ["RiRiTEhiyP4", "Sing: Thriller (trailer)"],
  ["2yvEKMjPi0g", "Sing: Thriller (sneak peek)"],
].map(singClip);

export const VIDEO_CHANNELS = [
  { name: "The Learning Station", emoji: "🎵", search: "The Learning Station songs" },
  { name: "Blippi", emoji: "🧢", search: "Blippi" },
  { name: "Little Baby Bum", emoji: "⭐", search: "Little Baby Bum" },
  { name: "Sing Movie Songs", emoji: "🎤", search: "Sing movie songs" },
];

// Little Baby Bum friends. Only facts found in official listings (Moonbug, Disney+/Prime episode
// titles, Little Tikes toy line) as of Oct 2026. Timberly left out (role unconfirmed).
// Jacus, Pig, Daisy (the cow) confirmed by official LBB video titles; William the chicken's name came
// from the user's son (no official source found), picture from the official Rooster Song video.
// Pictures: `video` = official LBB YouTube video whose thumbnail shows the character (oEmbed-checked,
// Oct 2026); `x` = where the character sits across the thumbnail, in %, for the round crop.
/** @type {Character[]} */
export const LBB_CHARACTERS = [
  { id: "mia", video: "ah4fw2u0Wdc", x: 50, name: "Mia", emoji: "👧", color: "#ff5ca8", what: "a girl who loves to sing",
    facts: ["Mia is the star of Little Baby Bum.", "She is Baby Max's big sister.", "She wears a striped shirt and headphones.", "She turns everyday things into songs!"],
    clues: ["I am the star of the show!", "I am a big sister.", "I wear a striped shirt and headphones."] },
  { id: "max", video: "IQud98pehEs", x: 62, name: "Baby Max", emoji: "👶", color: "#3fa9f5", what: "Mia's baby brother",
    facts: ["Baby Max is Mia's little brother.", "He loves big hugs with Twinkle.", "He has his own nursery rhyme channel."],
    clues: ["I am Mia's little brother.", "I love big hugs with a star.", "I am the littlest one in the family."] },
  { id: "twinkle", video: "xs7rW19sbIc", x: 5, name: "Twinkle", emoji: "⭐", color: "#ffb800", what: "a friendly star",
    facts: ["Twinkle is a little star with a smiley face.", "Twinkle comes from the song Twinkle Twinkle Little Star.", "Twinkle tells sleepy stories at bedtime."],
    clues: ["I am a little star with a smiley face.", "I shine up in the sky at night.", "I tell sleepy stories at bedtime."] },
  { id: "baabaa", video: "i0bW1SfkOvc", x: 28, name: "Baa Baa", emoji: "🐑", color: "#8f6bff", what: "a fluffy sheep",
    facts: ["Baa Baa is a sheep.", "Baa Baa comes from the song Baa Baa Black Sheep.", "Sheep say baa!"],
    clues: ["I am a fluffy sheep.", "I have three bags full of wool!", "I say baa!"] },
  { id: "buster", video: "dDwZ9k23ZwU", x: 76, name: "Buster the Bus", emoji: "🚌", color: "#ff8a3d", what: "a big bus",
    facts: ["Buster is a bus.", "His wheels go round and round!", "He drives friends all around town."],
    clues: ["I am a big bus.", "My wheels go round and round!", "I drive friends all around town."] },
  { id: "incy", video: "Q1tsPkWAKpo", x: 8, name: "Incy Wincy", emoji: "🕷️", color: "#36c275", what: "a little spider",
    facts: ["Incy Wincy is a spider.", "Americans call him the Itsy Bitsy Spider.", "He climbs up the water spout!"],
    clues: ["I am a little spider.", "I climb up the water spout!", "The rain washes me out!"] },
  { id: "tootson", video: "QYd0Hez_Obg", x: 80, name: "Tootson", emoji: "🚂", color: "#00b8a9", what: "a choo-choo train",
    facts: ["Tootson is a train.", "Trains go choo choo!", "Tootson rides along the train tracks."],
    clues: ["I am a train.", "I go choo choo!", "I ride along the train tracks."] },
  { id: "baobao", video: "OU5hbMAZWRE", x: 38, name: "Bao Bao", emoji: "🐼", color: "#7a8ca8", what: "a baby panda",
    facts: ["Bao Bao is a baby panda.", "Pandas are black and white.", "Pandas love to eat bamboo."],
    clues: ["I am a baby panda.", "I am black and white.", "I love to eat bamboo."] },
  { id: "family", video: "DmBPFrm2nJE", x: 22, name: "Mommy & Daddy", emoji: "👨‍👩‍👧‍👦", color: "#e05a5a", what: "Mia and Max's parents",
    facts: ["Mommy and Daddy take care of Mia and Max.", "Daddy has a music box for bedtime.", "They sing songs with the kids!"],
    clues: ["We take care of Mia and Max.", "We are the mom and dad.", "We have a music box for bedtime."] },
  { id: "jacus", video: "Z_LKzpeO8_4", x: 100, name: "Jacus", emoji: "👦", color: "#c9a227", what: "Mia's friend",
    facts: ["Jacus is a boy.", "He is one of Mia's friends.", "He plays soccer with Mia.", "He sings 10 Little Babies with Mia."],
    clues: ["I am a boy who is Mia's friend.", "I play soccer with Mia.", "I sing 10 Little Babies with Mia."] },
  { id: "pig", video: "UdRKxGL7VGg", x: 62, name: "Pig", emoji: "🐷", color: "#ff7eb6", what: "a pink pig",
    facts: ["Pig is a pink pig.", "Pig eats an apple. Crunch!", "Pigs say oink oink!"],
    clues: ["I am a pink pig.", "I eat a red apple. Crunch!", "I say oink oink!"] },
  { id: "daisy", video: "ZyowYHG1oVk", x: 15, name: "Daisy", emoji: "🐮", color: "#d46bff", what: "a cow",
    facts: ["Daisy is a cow.", "She wears a flower crown.", "There is a song that spells her name: D, A, I, S, Y!", "Cows say moo!"],
    clues: ["I am a cow.", "I wear a flower crown.", "I say moo!"] },
  { id: "william", video: "WPIyYWUTqXs", x: 88, name: "William", emoji: "🐔", color: "#e8743b", what: "a chicken",
    facts: ["William is a chicken.", "He has a bright red comb on his head.", "He says cock-a-doodle-doo!"],
    clues: ["I am a chicken.", "I have a red comb on my head.", "I say cock-a-doodle-doo!"] },
];

// Sing / Sing 2 characters. Pictures reuse SING_VIDEOS thumbnails (already oEmbed-checked); `x` = crop focus %.
/** @type {Character[]} */
export const SING_CHARACTERS = [
  { id: "buster", video: "ukl9qBvRXfc", x: 58, name: "Buster Moon", emoji: "🐨", color: "#3fa9f5", what: "a koala who runs a theater",
    facts: ["Buster Moon is a koala.", "He owns the Moon Theater.", "He puts on a big singing contest!", "Buster never gives up."],
    clues: ["I am a koala.", "I run a big theater.", "I put on a singing contest!", "I washed cars to pay the bills."] },
  { id: "rosita", video: "Z2xooz6844k", x: 70, name: "Rosita", emoji: "🐷", color: "#ff5ca8", what: "a pig who loves to sing",
    facts: ["Rosita is a pig.", "She is a mom with 25 piglets!", "She sings and dances with Gunter.", "She sings Shake It Off."],
    clues: ["I am a pig with 25 piglets!", "I am a busy mom who loves to sing.", "I built a machine to do my chores."] },
  { id: "gunter", video: "WDAlAqy9WUM", x: 60, name: "Gunter", emoji: "🐷", color: "#ffb800", what: "a pig who loves to dance",
    facts: ["Gunter is a pig.", "He loves to dance!", "He wears shiny, sparkly clothes.", "He dances with Rosita."],
    clues: ["I am a pig who loves to dance!", "I wear shiny, sparkly clothes.", "I dance with a mom pig."] },
  { id: "johnny", video: "10khF4-1rbU", x: 52, name: "Johnny", emoji: "🦍", color: "#36c275", what: "a gorilla who sings and plays piano",
    facts: ["Johnny is a gorilla.", "He plays the piano.", "He sings I'm Still Standing.", "In Sing 2, Nooshy teaches him to dance."],
    clues: ["I am a gorilla.", "I play the piano.", "I sing I'm Still Standing.", "A lynx teaches me to dance."] },
  { id: "ash", video: "engSFG20kaA", x: 62, name: "Ash", emoji: "🦔", color: "#e05a5a", what: "a porcupine who plays rock music",
    facts: ["Ash is a porcupine.", "She plays the guitar.", "She writes her own song, Set It All Free.", "She helps Clay sing again."],
    clues: ["I am a porcupine.", "I play rock music on my guitar.", "I wrote a song called Set It All Free.", "I helped a lion sing again."] },
  { id: "meena", video: "lzJV7k-LiC4", x: 48, name: "Meena", emoji: "🐘", color: "#8f6bff", what: "a shy elephant with a big voice",
    facts: ["Meena is an elephant.", "She is very shy.", "She has a big, beautiful voice!", "She learns to be brave and sing."],
    clues: ["I am an elephant.", "I am very shy, but I have a big voice!", "I sing Don't You Worry 'Bout a Thing."] },
  { id: "mike", video: "UK-vT8iapA8", x: 35, name: "Mike", emoji: "🐭", color: "#7a8ca8", what: "a little mouse with a big voice",
    facts: ["Mike is a mouse.", "He plays the saxophone.", "He sings My Way.", "He is small, but very proud!"],
    clues: ["I am a little mouse.", "I play the saxophone.", "I sing My Way."] },
  { id: "crawly", video: "_htRK1tXEwo", x: 45, name: "Miss Crawly", emoji: "🦎", color: "#00b8a9", what: "Buster's helper",
    facts: ["Miss Crawly is an iguana.", "She works for Buster at the theater.", "She has a glass eye.", "She is old, but she is tough!"],
    clues: ["I am an iguana.", "I have a glass eye.", "I help the koala at the theater."] },
  { id: "porsha", video: "By2FHeLg_HU", x: 50, name: "Porsha", emoji: "🐺", color: "#ff8a3d", what: "a wolf who wants to be a star",
    facts: ["Porsha is a wolf.", "She is in Sing 2.", "Her dad is Jimmy Crystal.", "She sings Girl on Fire."],
    clues: ["I am a wolf.", "My dad is Jimmy Crystal.", "I sing Girl on Fire."] },
  { id: "clay", video: "PwNAeCZArew", x: 85, name: "Clay Calloway", emoji: "🦁", color: "#c9a227", what: "a lion rock star",
    facts: ["Clay Calloway is a lion.", "He is a famous rock star.", "He stopped singing for a long time.", "Ash helps him sing again!"],
    clues: ["I am a lion.", "I am a famous rock star.", "I stopped singing for a long time."] },
  { id: "nooshy", video: "hEKDk3lkd7s", x: 35, name: "Nooshy", emoji: "🐱", color: "#d46bff", what: "a lynx who loves to dance",
    facts: ["Nooshy is a lynx.", "She is in Sing 2.", "She is a great street dancer.", "She teaches Johnny to dance."],
    clues: ["I am a lynx.", "I am a great street dancer.", "I teach a gorilla to dance."] },
];

// The Learning Station (Melbourne, FL kids' band). Facts from Wikipedia and learningstationmusic.com (Oct 2026).
// Picture: official "Tony Chestnut" cartoon thumbnail; their hats are labeled DON, LAURIE, JAN.
/** @type {Character[]} */
export const LEARNING_STATION_CHARACTERS = [
  { id: "don", video: "9tD68-MC5ZI", x: 4, zoom: 1.8, name: "Don", emoji: "🎸", color: "#3fa9f5", what: "a singer in The Learning Station",
    facts: ["Don sings songs in The Learning Station.", "Don and Laurie started the band in Connecticut.", "The band moved to Melbourne, Florida!", "Don and Laurie are married."],
    clues: ["I am married to Laurie.", "My wife and I started a kids' band.", "I made music in a recording studio with Jan."] },
  { id: "laurie", video: "9tD68-MC5ZI", x: 30, zoom: 1.8, name: "Laurie", emoji: "🎤", color: "#ff5ca8", what: "a singer in The Learning Station",
    facts: ["Laurie sings songs in The Learning Station.", "Laurie went to school to learn how to teach little kids.", "Laurie helps make songs that teach.", "Laurie is married to Don."],
    clues: ["I am married to Don.", "My husband and I started a kids' band.", "I went to school to learn how to teach little kids."] },
  { id: "jan", video: "9tD68-MC5ZI", x: 70, zoom: 1.8, name: "Jan", emoji: "🎶", color: "#36c275", what: "a singer in The Learning Station",
    facts: ["Jan sings songs in The Learning Station.", "Jan is Don and Laurie's friend.", "Jan joined the band in Florida.", "Jan and Don made music in a recording studio."],
    clues: ["I am Don and Laurie's friend.", "I joined Don and Laurie's band in Florida.", "I made music in a recording studio with Don."] },
];

// GoNoodle friends. Facts only from official GoNoodle sources (Dec 2026): "The Champs" page
// (support.gonoodle.com/article/494-the-champs) and titles/descriptions on the "GoNoodle | Get Moving" YouTube channel.
// Pictures: official video thumbnails, oEmbed-checked.
// Left out: Maximo and Koo Koo Kanga Roo (no video found on GoNoodle's own channel), Squeaky Laroo, Van Go and
// Nova Stemsteen (official, but no official video found that names them, so no sure picture), Tangy Bodangy, Freckles
// Sinclair and the other old app Champs (found only on fan sites). The first Blazer Fresh trio was Xavier, Rasheem and
// Arnstar; the names here are the 2.0 trio in the picture.
/** @type {Character[]} */
export const GONOODLE_CHARACTERS = [
  { id: "mcpufferson", video: "07K64_CjWSI", x: 92, zoom: 1.2, name: "McPufferson", emoji: "🐰", color: "#8f6bff", what: "a bouncy purple Champ",
    facts: ["McPufferson is part bouncy ball and part bunny rabbit!", "McPufferson has the most energy of all the Champs.", "McPufferson lives in the Purple Palace.", "The Purple Palace has a library inside."],
    clues: ["I am part bouncy ball and part bunny rabbit!", "I live in the Purple Palace.", "I have the most energy of all the Champs."] },
  { id: "flash", video: "fLE9Je4g-Ug", x: 68, name: "Flash Bolton", emoji: "⚡", color: "#3fa9f5", what: "a Champ who loves to race",
    facts: ["Flash Bolton lives on Lightning Lake.", "He races around a track called Apple Sauce Speedway.", "He fixes things up in his garage.", "When Flash is happy, the sun shines at his lake."],
    clues: ["I live on Lightning Lake.", "I race around Apple Sauce Speedway.", "When I am happy, the sun shines at my lake."] },
  { id: "squatchy", video: "BkmvME81ahs", x: 18, name: "Squatchy Berger", emoji: "🦶", color: "#ff8a3d", what: "a friendly young Sasquatch",
    facts: ["Squatchy is a young Sasquatch. That's a Bigfoot!", "He lives in the Cave of Question Marks.", "He is very curious and asks big questions.", "He likes the beach, rocks, and chickens."],
    clues: ["I am a Bigfoot, and I am still growing.", "I live in the Cave of Question Marks.", "I like the beach, rocks, and chickens."] },
  { id: "paz", video: "70ZBXfd_Vg4", x: 100, zoom: 1.4, name: "Paz Petalhead", emoji: "🌸", color: "#ff5ca8", what: "a kind, stretchy Champ",
    facts: ["Paz Petalhead is the most flexible Champ.", "She grows flowers in her Gratitude Garden.", "She says every hug is a group hug!", "She is a good listener."],
    clues: ["I am the most flexible Champ.", "I grow flowers in my Gratitude Garden.", "In my garden, every hug is a group hug!"] },
  { id: "zapp", video: "_CYmvQCNI8A", x: 47, zoom: 1.7, name: "Zapp Von Doubler", emoji: "🚀", color: "#00b8a9", what: "an inventor in space",
    facts: ["Zapp Von Doubler is an inventor.", "He works with his sister, Nova Stemsteen.", "Their space station is called the Collaboratory.", "He has a star collecting machine, the Starmatic 6000!"],
    clues: ["I invent things on a space station with my sister.", "My sister is Nova Stemsteen.", "I collect stars with my Starmatic 6000!"] },
  { id: "floyo", video: "JdBlXPWM8AI", x: 60, name: "Flo Yo", emoji: "🐟", color: "#ffb800", what: "a sporty fish",
    facts: ["Flo Yo is a fish with tentacles.", "She takes photos on her shell phone!", "She is great at water skiing and water polo.", "She pops bubbles in the song Poppin' Bubbles."],
    clues: ["I am a fish with tentacles.", "I take photos on my shell phone!", "I am great at water skiing and water polo."] },
  { id: "fabio", video: "XJkWonRSYAs", x: 57, name: "Moose Fabio", emoji: "🫎", color: "#e05a5a", what: "the great big moose from Moose Tube",
    facts: ["Moose Fabio is a great big moose.", "He sings silly songs with the Moose Tube crew.", "He delivers meatballs!", "He drinks his juice and gets all sticky."],
    clues: ["I am a great big animal with antlers.", "I deliver meatballs!", "I drink my juice and get all sticky."] },
  { id: "smevin", video: "I7UCyP1fV24", x: 100, name: "Smevin", emoji: "👽", color: "#36c275", what: "a friendly green alien",
    facts: ["Smevin is a green alien.", "He came to Earth to be your friend.", "He comes in peace.", "He has a song about his first day of school."],
    clues: ["I am a green alien.", "I came to Earth to be your friend.", "I come in peace."] },
  { id: "blazer", video: "fPHk6Uo1Gz0", x: 50, name: "Blazer Fresh", emoji: "👓", color: "#c9a227", what: "a group of three rappers",
    facts: ["Blazer Fresh is a group of three rappers.", "Their names are Taj, Marquise, and Boox.", "They say they are nerdy by nature!", "They sing Banana Banana Meatball."],
    clues: ["We are three rappers.", "Our names are Taj, Marquise, and Boox.", "We sing Banana Banana Meatball."] },
];

// Facts are rounded on purpose; each was checked (seconds math, ant/atom/bacteria estimates from published studies).
const ILLIONS = ["Thousand", "Million", "Billion", "Trillion", "Quadrillion", "Quintillion", "Sextillion", "Septillion",
  "Octillion", "Nonillion", "Decillion", "Undecillion", "Duodecillion", "Tredecillion", "Quattuordecillion", "Quindecillion",
  "Sexdecillion", "Septendecillion", "Octodecillion", "Novemdecillion", "Vigintillion", "Unvigintillion", "Duovigintillion",
  "Trevigintillion", "Quattuorvigintillion", "Quinvigintillion", "Sexvigintillion", "Septenvigintillion", "Octovigintillion",
  "Novemvigintillion", "Trigintillion", "Untrigintillion", "Duotrigintillion"];
const STEP_EMOJI = ["⬆️", "🪜", "🎈"];
/** @type {Record<number, string[]>} */
const BIG_FACTS = {
  0: ["👃", "You have one nose!"],
  1: ["🖐️", "You have ten fingers. Count them!"],
  2: ["🪙", "One hundred pennies make one dollar."],
  3: ["⏱️", "One thousand seconds is about 17 minutes."],
  4: ["🕒", "Ten thousand seconds is almost 3 hours."],
  5: ["📅", "One hundred thousand seconds is more than a whole day!"],
  6: ["🗓️", "One million seconds is about 11 and a half days."],
  7: ["🍂", "Ten million seconds is almost 4 months."],
  8: ["🎒", "One hundred million seconds is more than 3 years."],
  9: ["🎂", "One billion seconds is about 32 years. A billion is a thousand millions!"],
  10: ["🏰", "Ten billion seconds is about 317 years."],
  11: ["🏛️", "One hundred billion seconds is about 3 thousand years."],
  12: ["🦕", "One trillion seconds is about 32 thousand years!"],
  15: ["🐜", "Scientists think there are about 20 quadrillion ants on Earth!"],
  18: ["🤯", "A quintillion is a billion billions!"],
  21: ["💧", "One drop of water has more than a sextillion tiny water molecules!"],
  24: ["✨", "There might be a septillion stars in the whole universe!"],
  27: ["🧍", "Your body is made of about 7 octillion tiny atoms!"],
  30: ["🦠", "There are about 5 nonillion tiny bacteria on Earth!"],
  33: ["🔟", "A decillion is a one with 33 zeros!"],
};
/** @param {number} zeros */
const stepFact = (zeros) => {
  const unit = ILLIONS[Math.floor(zeros / 3) - 1];
  const unitPlural = unit.toLowerCase() + "s";
  if (zeros % 3 === 1) return `Ten ${unitPlural}! That's ten times bigger than one ${unit.toLowerCase()}.`;
  if (zeros % 3 === 2) return `One hundred ${unitPlural}! That's ten times bigger than ten ${unitPlural}.`;
  return `One ${unit.toLowerCase()} is a thousand ${ILLIONS[zeros / 3 - 2].toLowerCase()}s!`;
};
/** @param {number} zeros */
const bigName = (zeros) => {
  if (zeros < 3) return ["One", "Ten", "One Hundred"][zeros];
  const unit = ILLIONS[Math.floor(zeros / 3) - 1];
  return `${["One", "Ten", "One Hundred"][zeros % 3]} ${unit}`;
};
/** @type {BigNumber[]} */
export const BIG_NUMBERS = [
  ...Array.from({ length: 100 }, (_, zeros) => {
    const [emoji, fact] = BIG_FACTS[zeros] ?? [STEP_EMOJI[zeros % 3], stepFact(zeros)];
    return { name: bigName(zeros), zeros, emoji, fact };
  }),
  { name: "A Googol", zeros: 100, emoji: "🚀", fact: "A googol is a one with 100 zeros! Google is named after it. That's more than all the atoms in the universe!" },
];

// Real land borders. Corners don't count: AZ/CO, UT/NM.
const BORDERS = `
AL:FL GA MS TN|AK:|AZ:CA NV UT NM|AR:LA MS MO OK TN TX|CA:AZ NV OR|CO:KS NE NM OK UT WY|CT:MA NY RI|DE:MD NJ PA
FL:AL GA|GA:AL FL NC SC TN|HI:|ID:MT NV OR UT WA WY|IL:IN IA KY MO WI|IN:IL KY MI OH|IA:IL MN MO NE SD WI|KS:CO MO NE OK
KY:IL IN MO OH TN VA WV|LA:AR MS TX|ME:NH|MD:DE PA VA WV|MA:CT NH NY RI VT|MI:IN OH WI|MN:IA ND SD WI|MS:AL AR LA TN
MO:AR IL IA KS KY NE OK TN|MT:ID ND SD WY|NE:CO IA KS MO SD WY|NV:AZ CA ID OR UT|NH:ME MA VT|NJ:DE NY PA|NM:AZ CO OK TX
NY:CT MA NJ PA VT|NC:GA SC TN VA|ND:MN MT SD|OH:IN KY MI PA WV|OK:AR CO KS MO NM TX|OR:CA ID NV WA|PA:DE MD NJ NY OH WV
RI:CT MA|SC:GA NC|SD:IA MN MT NE ND WY|TN:AL AR GA KY MS MO NC VA|TX:AR LA NM OK|UT:AZ CO ID NV WY|VT:MA NH NY
VA:KY MD NC TN WV|WA:ID OR|WV:KY MD OH PA VA|WI:IL IA MI MN|WY:CO ID MT NE SD UT`;
/** @type {Record<string, string[]>} */
export const STATE_NEIGHBORS = Object.fromEntries(BORDERS.trim().split(/[|\n]/).map((e) => {
  const [code, list] = e.split(":");
  return [code, list ? list.split(" ") : []];
}));
