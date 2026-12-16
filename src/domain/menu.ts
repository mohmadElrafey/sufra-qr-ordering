import type { Text } from "./text";

export type Choice = { id: string; name: Text; price: number };

/** `one` is a required single choice (the first is the default); `many` is optional extras. */
export type OptionGroup = {
  id: string;
  kind: "one" | "many";
  name: Text;
  choices: readonly Choice[];
};

export type MenuItem = {
  id: string;
  name: Text;
  description: Text;
  price: number;
  options: readonly OptionGroup[];
};

export type Category = { id: string; name: Text; items: readonly MenuItem[] };

/** All money is kept as whole piastres, so sums never drift. */
const egp = (pounds: number) => pounds * 100;
const text = (en: string, ar: string): Text => ({ en, ar });
const choice = (id: string, en: string, ar: string, pounds = 0): Choice => ({
  id,
  name: text(en, ar),
  price: egp(pounds),
});
const extras = (...choices: Choice[]): OptionGroup => ({
  id: "extras",
  kind: "many",
  name: text("Extras", "إضافات"),
  choices,
});
const pickOne = (id: string, name: Text, ...choices: Choice[]): OptionGroup => ({
  id,
  kind: "one",
  name,
  choices,
});

const size = text("Size", "الحجم");
const bread = choice("bread", "Baladi bread", "عيش بلدي", 5);
const tahini = choice("tahini", "Tahini", "طحينة", 15);
const pickles = choice("pickles", "Pickles", "مخلل", 10);
const rice = choice("rice", "Rice with vermicelli", "رز بالشعرية", 35);

export const RESTAURANT: Text = text("Matbakh Safiya", "مطبخ صفية");

export const MENU: readonly Category[] = [
  {
    id: "starters",
    name: text("To start", "مقبلات"),
    items: [
      {
        id: "taameya",
        name: text("Ta'ameya", "طعمية"),
        description: text(
          "Five fava bean fritters fried to order, sesame crust, tahini.",
          "خمس حبات بالسمسم، بتتقلي وقت الطلب، ومعاها طحينة.",
        ),
        price: egp(60),
        options: [extras(tahini, pickles, bread)],
      },
      {
        id: "lentil-soup",
        name: text("Lentil soup", "شوربة عدس"),
        description: text(
          "Yellow lentils, cumin and lemon, with toasted bread.",
          "عدس أصفر بالكمون والليمون، ومعاها عيش محمص.",
        ),
        price: egp(70),
        options: [extras(choice("toast", "More toasted bread", "عيش محمص زيادة", 10))],
      },
      {
        id: "baba-ghanoug",
        name: text("Baba ghanoug", "بابا غنوج"),
        description: text(
          "Charred aubergine, tahini, garlic, olive oil.",
          "باذنجان مشوي على النار، طحينة، توم وزيت زيتون.",
        ),
        price: egp(65),
        options: [extras(bread, pickles)],
      },
      {
        id: "salad",
        name: text("Baladi salad", "سلطة بلدي"),
        description: text(
          "Tomato, cucumber, onion and parsley, cut small.",
          "طماطم وخيار وبصل وبقدونس، متقطعين صغير.",
        ),
        price: egp(45),
        options: [],
      },
    ],
  },
  {
    id: "mains",
    name: text("From the pot", "من الحلة"),
    items: [
      {
        id: "koshari",
        name: text("Koshari", "كشري"),
        description: text(
          "Rice, lentils, pasta and chickpeas under tomato sauce and crisp onions.",
          "رز وعدس ومكرونة وحمص، وفوقهم الصلصة والتقلية.",
        ),
        price: egp(75),
        options: [
          pickOne(
            "size",
            size,
            choice("regular", "Regular", "وسط"),
            choice("large", "Large", "كبير", 25),
          ),
          extras(
            choice("onions", "More crisp onions", "تقلية زيادة", 10),
            choice("chickpeas", "More chickpeas", "حمص زيادة", 10),
            choice("shatta", "Hot sauce", "شطة"),
          ),
        ],
      },
      {
        id: "molokhia",
        name: text("Molokhia with chicken", "ملوخية بالفراخ"),
        description: text(
          "Green molokhia with fried garlic, roast chicken and rice.",
          "ملوخية بالطشة، وربع فرخة محمرة، ورز.",
        ),
        price: egp(210),
        options: [
          pickOne(
            "cut",
            text("Chicken", "الفراخ"),
            choice("leg", "Leg", "ورك"),
            choice("breast", "Breast", "صدر", 20),
          ),
          extras(rice, bread),
        ],
      },
      {
        id: "fattah",
        name: text("Beef fattah", "فتة باللحمة"),
        description: text(
          "Crisp bread and rice, vinegar garlic tomato sauce, slow-cooked beef.",
          "عيش محمص ورز، صلصة بالخل والتوم، ولحمة مسلوقة على مهلها.",
        ),
        price: egp(265),
        options: [extras(choice("meat", "More beef", "لحمة زيادة", 110), rice)],
      },
      {
        id: "bechamel",
        name: text("Macarona béchamel", "مكرونة بشاميل"),
        description: text(
          "Baked penne and minced beef, browned on top.",
          "مكرونة باللحمة المفرومة، ووشها محمر في الفرن.",
        ),
        price: egp(145),
        options: [],
      },
      {
        id: "mahshi",
        name: text("Mixed mahshi", "محشي مشكل"),
        description: text(
          "Vine leaves, courgettes and peppers stuffed with herbed rice.",
          "ورق عنب وكوسة وفلفل، محشيين رز بالخضرة.",
        ),
        price: egp(155),
        options: [extras(choice("yoghurt", "Garlic yoghurt", "زبادي بالتوم", 15))],
      },
    ],
  },
  {
    id: "grill",
    name: text("From the charcoal", "من على الفحم"),
    items: [
      {
        id: "kofta",
        name: text("Kofta", "كفتة"),
        description: text(
          "Minced beef and lamb on skewers, parsley, grilled tomato.",
          "لحمة بلدي مفرومة على السيخ، بقدونس وطماطم مشوية.",
        ),
        price: egp(195),
        options: [
          pickOne(
            "weight",
            text("Weight", "الوزن"),
            choice("quarter", "Quarter kilo", "ربع كيلو"),
            choice("half", "Half kilo", "نص كيلو", 175),
          ),
          extras(tahini, rice, bread),
        ],
      },
      {
        id: "shish",
        name: text("Shish tawook", "شيش طاووق"),
        description: text(
          "Chicken in yoghurt and lemon, peppers, garlic dip.",
          "فراخ متبلة بالزبادي والليمون، فلفل ألوان وتومية.",
        ),
        price: egp(185),
        options: [extras(choice("toumeya", "Garlic dip", "تومية", 15), rice, bread)],
      },
      {
        id: "hawawshi",
        name: text("Hawawshi", "حواوشي"),
        description: text(
          "Spiced minced beef baked inside baladi bread.",
          "لحمة مفرومة متبلة جوه رغيف بلدي، في الفرن.",
        ),
        price: egp(110),
        options: [
          pickOne(
            "heat",
            text("Heat", "الشطة"),
            choice("mild", "Mild", "من غير شطة"),
            choice("hot", "Hot", "حراق"),
          ),
          extras(choice("cheese", "Cheese", "جبنة", 20), pickles),
        ],
      },
    ],
  },
  {
    id: "sweets",
    name: text("Sweet", "الحلو"),
    items: [
      {
        id: "om-ali",
        name: text("Om Ali", "أم علي"),
        description: text(
          "Warm pastry in milk with nuts and raisins.",
          "رقاق باللبن والمكسرات والزبيب، سخنة من الفرن.",
        ),
        price: egp(95),
        options: [extras(choice("cream", "Clotted cream", "قشطة", 20))],
      },
      {
        id: "rice-pudding",
        name: text("Rice pudding", "رز بلبن"),
        description: text("Served cold, with cinnamon.", "بارد، وعليه قرفة."),
        price: egp(60),
        options: [extras(choice("nuts", "Nuts", "مكسرات", 20))],
      },
    ],
  },
  {
    id: "drinks",
    name: text("Drinks", "مشروبات"),
    items: [
      {
        id: "lemon-mint",
        name: text("Lemon and mint", "ليمون بالنعناع"),
        description: text("Blended with ice.", "مضروب بالتلج."),
        price: egp(55),
        options: [
          pickOne(
            "sugar",
            text("Sugar", "السكر"),
            choice("normal", "Normal sugar", "سكر مظبوط"),
            choice("less", "Less sugar", "سكر خفيف"),
            choice("none", "No sugar", "من غير سكر"),
          ),
        ],
      },
      {
        id: "karkadeh",
        name: text("Karkadeh", "كركديه"),
        description: text("Hibiscus from Aswan.", "كركديه أسواني."),
        price: egp(45),
        options: [
          pickOne(
            "serve",
            text("Served", "التقديم"),
            choice("cold", "Cold", "ساقع"),
            choice("warm", "Hot", "سخن"),
          ),
        ],
      },
      {
        id: "mango",
        name: text("Mango juice", "عصير مانجو"),
        description: text("Thick, nothing added.", "مانجو تقيلة من غير إضافات."),
        price: egp(80),
        options: [],
      },
      {
        id: "tea",
        name: text("Mint tea", "شاي بالنعناع"),
        description: text("By the glass.", "بالكوباية."),
        price: egp(25),
        options: [],
      },
    ],
  },
];

const ITEMS = new Map(MENU.flatMap((c) => c.items).map((item) => [item.id, item]));

export function findItem(id: string): MenuItem | undefined {
  return ITEMS.get(id);
}

/** For ids that already passed validation, such as the lines of a stored order. */
export function getItem(id: string): MenuItem {
  const item = ITEMS.get(id);
  if (!item) throw new Error(`Unknown menu item: ${id}`);
  return item;
}

export function chosenOptions(item: MenuItem, choiceIds: readonly string[]): Choice[] {
  return item.options.flatMap((g) => g.choices).filter((c) => choiceIds.includes(c.id));
}

/** What an item is ordered with if the guest touches nothing. */
export function defaultChoices(item: MenuItem): string[] {
  return item.options.flatMap((g) => (g.kind === "one" && g.choices[0] ? [g.choices[0].id] : []));
}
