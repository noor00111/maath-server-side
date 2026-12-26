import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const ownerName = "Kamrul Hasan";

const sampleTurfs = [
  {
    slug: "banyan-arena",
    name: "Banyan Arena",
    area: "Dhanmondi",
    address: "Road 27",
    sports: ["football"],
    surface: "Artificial grass",
    size: "5-a-side",
    pricePerHour: 2000,
    description:
      "A fenced 5-a-side pitch just off Road 27, with short artificial grass that drains quickly after rain. The floodlights cover both goals evenly, so evening games are easy to follow. There is a small changing room, drinking water and parking for a few bikes. Wear turf shoes or flat soles, metal studs are not allowed.",
    descriptionBn:
      "রোড ২৭ এর পাশেই ঘেরা ৫ জনের ফুটবল মাঠ। ছোট করে ছাঁটা কৃত্রিম ঘাস, বৃষ্টির পর পানি দ্রুত নেমে যায়। ফ্লাডলাইটের আলো দুই গোলপোস্টেই সমান পড়ে, তাই রাতের খেলায় বল দেখতে সমস্যা হয় না। ছোট চেঞ্জিং রুম, খাবার পানি আর কয়েকটি বাইক রাখার জায়গা আছে। টার্ফ শু বা সমান সোলের জুতা পরুন, লোহার স্টাড চলবে না।",
    images: ["/images/turfs/banyan-arena.jpg"],
  },
  {
    slug: "long-room-nets",
    name: "Long Room Nets",
    area: "Mirpur",
    address: "Section 10",
    sports: ["cricket"],
    surface: "Matting pitch",
    size: "Box cricket",
    pricePerHour: 1800,
    description:
      "Enclosed cricket nets in Section 10 with a matting pitch that gives steady bounce for both pace and spin. The full-height netting keeps the ball in play, so it works for box cricket as well as batting practice. Bring your own bat and pads. Stumps and a tape-tennis ball are kept at the desk.",
    descriptionBn:
      "সেকশন ১০ এ চারদিক ঘেরা ক্রিকেট নেট। ম্যাটিং পিচে পেস আর স্পিন দুটোতেই বাউন্স সমান থাকে। উঁচু নেটের কারণে বল বাইরে যায় না, তাই ব্যাটিং অনুশীলন আর বক্স ক্রিকেট দুটোই জমে। ব্যাট আর প্যাড সঙ্গে আনুন। স্টাম্প আর টেপ টেনিস বল ডেস্কেই পাবেন।",
    images: ["/images/turfs/long-room-nets.jpg"],
  },
  {
    slug: "shuttle-house",
    name: "Shuttle House",
    area: "Uttara",
    address: "Sector 7",
    sports: ["badminton"],
    surface: "Wooden floor",
    size: "2 courts",
    pricePerHour: 800,
    description:
      "Two indoor badminton courts on a sprung wooden floor in Sector 7. The hall is closed on all sides, so wind never touches the shuttle, and the lights sit to the side instead of straight above you. Non-marking shoes only. Rackets can be borrowed, but bring your own shuttles.",
    descriptionBn:
      "সেক্টর ৭ এ কাঠের মেঝের দুটি ইনডোর ব্যাডমিন্টন কোর্ট। হল চারদিক থেকে বন্ধ, তাই বাতাসে শাটল সরে না। আলো পাশ থেকে আসে, ওপরে তাকালে চোখে লাগে না। শুধু দাগ না পড়া জুতা পরা যাবে। র‍্যাকেট ধার পাওয়া যায়, শাটল নিজেরা আনবেন।",
    images: ["/images/turfs/shuttle-house.jpg"],
  },
  {
    slug: "rooftop-six",
    name: "Rooftop Six",
    area: "Gulshan",
    address: "Gulshan 2",
    sports: ["football"],
    surface: "Artificial grass",
    size: "6-a-side",
    pricePerHour: 2500,
    description:
      "A 6-a-side football pitch above the Gulshan 2 traffic, with high netting on every side and a good breeze after sunset. The grass is thick and soft underfoot, which suits a quick passing game. Take the lift to the top floor and allow ten minutes to get up and change. Bibs are available on request.",
    descriptionBn:
      "গুলশান ২ এর ব্যস্ত রাস্তার ওপরে, ছাদে ৬ জনের ফুটবল মাঠ। চারপাশে উঁচু নেট, সন্ধ্যার পর ভালো বাতাস থাকে। ঘাস ঘন আর নরম, ছোট পাসের খেলায় দারুণ। লিফটে সবার ওপরের তলায় উঠুন, আর তৈরি হতে দশ মিনিট হাতে রাখুন। চাইলে বিব পাওয়া যায়।",
    images: ["/images/turfs/rooftop-six.jpg"],
  },
  {
    slug: "lakeside-kickoff",
    name: "Lakeside Kickoff",
    area: "Banani",
    address: "Road 11",
    sports: ["football"],
    surface: "Artificial grass",
    size: "7-a-side",
    pricePerHour: 3000,
    description:
      "A full 7-a-side pitch near the lake in Banani, one of the roomier places to play in this part of the city. It suits office matches and small tournaments, with a bench area for substitutes along one side. Two changing rooms and a washroom are next to the gate. Road 11 gets busy in the evening, so leave a little early.",
    descriptionBn:
      "বনানীর লেকের কাছে ৭ জনের বড় মাঠ, এই এলাকায় এত খোলা জায়গা কমই আছে। অফিসের ম্যাচ বা ছোট টুর্নামেন্টের জন্য মানানসই, একপাশে বদলি খেলোয়াড়দের বসার বেঞ্চ আছে। গেটের পাশেই দুটি চেঞ্জিং রুম আর ওয়াশরুম। সন্ধ্যায় রোড ১১ এ জ্যাম হয়, একটু আগে বের হবেন।",
    images: ["/images/turfs/lakeside-kickoff.jpg"],
  },
  {
    slug: "half-court-hoops",
    name: "Half Court Hoops",
    area: "Mohammadpur",
    address: "Tajmahal Road",
    sports: ["basketball"],
    surface: "Concrete court",
    size: "Half court",
    pricePerHour: 1000,
    description:
      "An open-air half court on Tajmahal Road with a painted concrete surface and a solid steel hoop. Good for 3-on-3 or an hour of shooting on your own. There are no lights, so the last game ends at 6 PM. The court dries fast after rain, but bring a towel in the monsoon.",
    descriptionBn:
      "তাজমহল রোডে খোলা আকাশের নিচে হাফ কোর্ট, রং করা কংক্রিটের মেঝে আর মজবুত স্টিলের হুপ। ৩ জনের দলে খেলা বা একা শুটিং অনুশীলনের জন্য ভালো। আলো নেই, তাই শেষ খেলা সন্ধ্যা ৬টায় শেষ হয়। বৃষ্টির পর কোর্ট দ্রুত শুকায়, তবু বর্ষায় সঙ্গে তোয়ালে রাখুন।",
    images: ["/images/turfs/half-court-hoops.jpg"],
    hasLights: false,
    closeHour: 18,
  },
  {
    slug: "north-end-box",
    name: "North End Box",
    area: "Uttara",
    address: "Sector 13",
    sports: ["cricket", "football"],
    surface: "Artificial grass",
    size: "Box cricket",
    pricePerHour: 1600,
    description:
      "A netted box in Sector 13 used for cricket and small-sided football. The goals fold away, so the full length is free for a cricket match. The artificial grass is even from end to end and the lights are bright enough for a tape-tennis ball at night. Tell the owner in the booking note which sport you are playing.",
    descriptionBn:
      "সেক্টর ১৩ তে নেটে ঘেরা মাঠ, ক্রিকেট আর ছোট দলের ফুটবল দুটোই হয়। গোলপোস্ট ভাঁজ করে সরানো যায়, তাই ক্রিকেটের সময় পুরো মাঠ খালি থাকে। ঘাস সব জায়গায় সমান, আর রাতে টেপ টেনিস বল দেখার মতো যথেষ্ট আলো আছে। কোন খেলা খেলবেন তা বুকিং নোটে লিখে দিন।",
    images: ["/images/turfs/north-end-box.jpg"],
  },
  {
    slug: "corner-kick-club",
    name: "Corner Kick Club",
    area: "Bashundhara",
    address: "Block C",
    sports: ["football"],
    surface: "Artificial grass",
    size: "5-a-side",
    pricePerHour: 2200,
    description:
      "A tidy 5-a-side pitch in Block C that is popular with students from the nearby universities. The side boards keep the ball moving, so games are fast and tiring in the best way. There is seating for friends who come to watch and a tea stall right outside the gate. Late evening hours usually go first.",
    descriptionBn:
      "ব্লক সি তে গোছানো ৫ জনের মাঠ, আশপাশের বিশ্ববিদ্যালয়ের ছাত্রছাত্রীদের কাছে জনপ্রিয়। পাশের বোর্ডে লেগে বল মাঠেই থাকে, তাই খেলা চলে দ্রুত। বন্ধুদের বসে খেলা দেখার জায়গা আছে, গেটের বাইরেই চায়ের দোকান। রাতের সময়গুলো সাধারণত আগে বুক হয়ে যায়।",
    images: ["/images/turfs/corner-kick-club.jpg"],
  },
  {
    slug: "smash-point",
    name: "Smash Point",
    area: "Mirpur",
    address: "Section 2",
    sports: ["badminton"],
    surface: "Wooden floor",
    size: "3 courts",
    pricePerHour: 700,
    description:
      "Three badminton courts side by side on a wooden floor with a high ceiling, so lobs never hit the roof. Each court has its own lights and enough space behind the baseline for a proper clear. It is a friendly place for beginners and regular doubles groups. Please carry clean indoor shoes and change at the door.",
    descriptionBn:
      "পাশাপাশি তিনটি ব্যাডমিন্টন কোর্ট, কাঠের মেঝে আর উঁচু ছাদ, তাই উঁচু শট ছাদে লাগে না। প্রতিটি কোর্টে আলাদা আলো, আর পেছনে লম্বা শট খেলার মতো যথেষ্ট জায়গা। নতুনদের জন্য যেমন ভালো, নিয়মিত ডাবলস দলের জন্যও তেমন। পরিষ্কার ইনডোর জুতা আনুন, দরজায় বদলে নেবেন।",
    images: ["/images/turfs/smash-point.jpg"],
  },
  {
    slug: "satmasjid-courts",
    name: "Satmasjid Courts",
    area: "Dhanmondi",
    address: "Satmasjid Road",
    sports: ["basketball", "badminton"],
    surface: "Wooden floor",
    size: "Full court",
    pricePerHour: 1500,
    description:
      "An indoor hall on Satmasjid Road marked for full-court basketball and badminton. The wooden floor has a true bounce, and both hoops are at regulation height. Say in the booking note which sport you want so the net can be set up before you arrive. Washrooms and lockers are on the ground floor.",
    descriptionBn:
      "সাতমসজিদ রোডে ইনডোর হল, ফুল কোর্ট বাস্কেটবল আর ব্যাডমিন্টনের দাগ কাটা আছে। কাঠের মেঝেতে বল সমান লাফায়, দুটি হুপই নিয়ম মাপা উচ্চতায়। কোন খেলা খেলবেন বুকিং নোটে লিখুন, আসার আগেই নেট লাগানো থাকবে। নিচতলায় ওয়াশরুম আর লকার আছে।",
    images: ["/images/turfs/satmasjid-courts.jpg"],
  },
  {
    slug: "dohs-five",
    name: "DOHS Five",
    area: "Mohakhali",
    address: "Mohakhali DOHS",
    sports: ["football"],
    surface: "Artificial grass",
    size: "5-a-side",
    pricePerHour: 1800,
    description:
      "A quiet 5-a-side pitch inside Mohakhali DOHS, best for morning and afternoon football. Trees along one side give some shade during the hotter hours. There are no floodlights, so it closes at 6 PM. Visitors need to give their name at the DOHS gate, so share the booking with your whole team.",
    descriptionBn:
      "মহাখালী ডিওএইচএসের ভেতরে নিরিবিলি ৫ জনের মাঠ, সকাল আর বিকেলের ফুটবলের জন্য সবচেয়ে ভালো। একপাশের গাছগুলো গরমের সময় কিছুটা ছায়া দেয়। ফ্লাডলাইট নেই, তাই সন্ধ্যা ৬টায় বন্ধ হয়। ডিওএইচএসের গেটে নাম বলতে হয়, বুকিংয়ের তথ্য দলের সবাইকে জানিয়ে রাখুন।",
    images: ["/images/turfs/dohs-five.jpg"],
    hasLights: false,
    openHour: 7,
    closeHour: 18,
  },
  {
    slug: "link-road-box",
    name: "Link Road Box",
    area: "Badda",
    address: "Link Road",
    sports: ["cricket"],
    surface: "Artificial grass",
    size: "Box cricket",
    pricePerHour: 1400,
    description:
      "A box cricket ground close to Link Road, with nets overhead and on all four sides so big hits stay inside. The artificial grass plays a little quick, which makes for high-scoring short games. Eight players a side fit comfortably. Lights stay on until closing, and there is space to park bikes by the entrance.",
    descriptionBn:
      "লিংক রোডের কাছে বক্স ক্রিকেটের মাঠ। ওপরে আর চারপাশে নেট, তাই বড় শটও ভেতরেই থাকে। কৃত্রিম ঘাসে বল একটু দ্রুত আসে, ছোট ম্যাচে রান ওঠে বেশি। প্রতি দলে আটজন আরামে খেলতে পারেন। বন্ধ হওয়া পর্যন্ত আলো জ্বলে, ঢোকার মুখে বাইক রাখার জায়গা আছে।",
    images: ["/images/turfs/link-road-box.jpg"],
  },
];

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env before seeding");
  }

  const admin = await prisma.user.upsert({
    where: { email },
    update: { role: "ADMIN", status: "ACTIVE" },
    create: {
      name: "Maath Admin",
      email,
      password: await bcrypt.hash(password, 10),
      provider: "PASSWORD",
      role: "ADMIN",
    },
  });

  console.log(`Admin ready: ${admin.email}`);
}

async function seedSampleTurfs() {
  const email = process.env.OWNER_EMAIL;
  const password = process.env.OWNER_PASSWORD;

  if (!email || !password) {
    console.log("Skipped sample turfs: set OWNER_EMAIL and OWNER_PASSWORD to add them");
    return;
  }

  const owner = await prisma.user.upsert({
    where: { email },
    update: { name: ownerName, role: "OWNER", status: "ACTIVE" },
    create: {
      name: ownerName,
      email,
      password: await bcrypt.hash(password, 10),
      provider: "PASSWORD",
      role: "OWNER",
    },
  });

  for (const turf of sampleTurfs) {
    await prisma.turf.upsert({
      where: { slug: turf.slug },
      update: {
        description: turf.description,
        descriptionBn: turf.descriptionBn,
        surface: turf.surface,
        images: turf.images,
      },
      create: { ...turf, ownerId: owner.id },
    });
  }

  console.log(`Owner ready: ${owner.email} with ${sampleTurfs.length} sample turfs`);
}

async function main() {
  await seedAdmin();
  await seedSampleTurfs();
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
