import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const ownerName = "Kamrul Hasan";

const sampleTurfs = [
  {
    slug: "port-city-arena",
    name: "Port City Arena",
    area: "Agrabad",
    address: "Sheikh Mujib Road, Chittagong",
    sports: ["football"],
    surface: "Artificial grass",
    size: "5-a-side",
    pricePerHour: 1800,
    description:
      "A floodlit 5-a-side pitch near the offices of Agrabad, busiest after work. High fencing keeps the ball inside and the striped grass makes the lines easy to see at night. Teams can change next to the gate. Sheikh Mujib Road is slow around 6 PM, so plan a few extra minutes.",
    descriptionBn:
      "আগ্রাবাদের অফিসপাড়ার কাছে আলো ঝলমলে ৫ জনের মাঠ, অফিস ছুটির পর সবচেয়ে ব্যস্ত থাকে। উঁচু বেড়ার কারণে বল বাইরে যায় না, আর ডোরাকাটা ঘাসে রাতেও দাগ পরিষ্কার দেখা যায়। গেটের পাশেই জামা বদলানোর জায়গা। সন্ধ্যা ৬টার দিকে শেখ মুজিব রোডে জ্যাম থাকে, কয়েক মিনিট হাতে রাখুন।",
    images: ["/images/turfs/port-city-arena.jpg"],
  },
  {
    slug: "khulshi-hill-turf",
    name: "Khulshi Hill Turf",
    area: "Khulshi",
    address: "Zakir Hossain Road, Chittagong",
    sports: ["football"],
    surface: "Artificial grass",
    size: "6-a-side",
    pricePerHour: 2200,
    description:
      "A fenced 6-a-side turf set into the slope in Khulshi, with green hills on one side. It is cooler here than on the main road, even in the afternoon. Steps lead down from the gate to the pitch, so carry your boots and change at the bottom.",
    descriptionBn:
      "খুলশীর ঢালে ঘেরা ৬ জনের মাঠ, একপাশে সবুজ পাহাড়। বিকেলেও বড় রাস্তার চেয়ে এখানে গরম কম লাগে। গেট থেকে সিঁড়ি বেয়ে মাঠে নামতে হয়, তাই বুট হাতে নিয়ে নিচে গিয়ে বদলান।",
    images: ["/images/turfs/khulshi-hill-turf.jpg"],
  },
  {
    slug: "halishahar-sports-field",
    name: "Halishahar Sports Field",
    area: "Halishahar",
    address: "Block K, Chittagong",
    sports: ["football"],
    surface: "Artificial grass",
    size: "7-a-side",
    pricePerHour: 2500,
    description:
      "A wide 7-a-side field in Halishahar with room to spread the play and full-size run-offs behind both goals. Several goals are kept on site, so small groups can train at one end. Good for weekend matches between neighbourhood teams.",
    descriptionBn:
      "হালিশহরে ৭ জনের বড় মাঠ, খেলা ছড়িয়ে খেলার মতো জায়গা আছে আর দুই গোলের পেছনেও অনেকটা খালি। কয়েকটি গোলপোস্ট রাখা থাকে, তাই ছোট দল একপাশে অনুশীলন করতে পারে। পাড়ার দলগুলোর ছুটির দিনের ম্যাচের জন্য ভালো।",
    images: ["/images/turfs/halishahar-sports-field.jpg"],
  },
  {
    slug: "patenga-sea-breeze",
    name: "Patenga Sea Breeze",
    area: "Patenga",
    address: "Beach Road, Chittagong",
    sports: ["football", "cricket"],
    surface: "Artificial grass",
    size: "7-a-side",
    pricePerHour: 1500,
    description:
      "An open field on the way to Patenga beach, used for football and tape-tennis cricket. The wind picks up in the afternoon, so keep passes low. There are no floodlights and it closes at 6 PM. Write in the booking note which sport you are playing.",
    descriptionBn:
      "পতেঙ্গা সৈকতে যাওয়ার পথে খোলা মাঠ, ফুটবল আর টেপ টেনিস ক্রিকেট দুটোই হয়। বিকেলে বাতাস বাড়ে, তাই পাস নিচু রাখুন। ফ্লাডলাইট নেই, সন্ধ্যা ৬টায় বন্ধ হয়। কোন খেলা খেলবেন বুকিং নোটে লিখে দিন।",
    images: ["/images/turfs/patenga-sea-breeze.jpg"],
    hasLights: false,
    closeHour: 18,
  },
  {
    slug: "cda-avenue-nets",
    name: "CDA Avenue Nets",
    area: "Muradpur",
    address: "CDA Avenue, Chittagong",
    sports: ["cricket"],
    surface: "Matting pitch",
    size: "Box cricket",
    pricePerHour: 1600,
    description:
      "Enclosed cricket nets off CDA Avenue with a matting pitch and steady bounce for pace and spin. The netting is tall, so it works for box cricket as well as batting practice. Bring your own bat and pads. Stumps and a tape-tennis ball are kept at the desk.",
    descriptionBn:
      "সিডিএ এভিনিউয়ের পাশে চারদিক ঘেরা ক্রিকেট নেট, ম্যাটিং পিচে পেস আর স্পিন দুটোতেই বাউন্স সমান। নেট উঁচু, তাই ব্যাটিং অনুশীলনের সঙ্গে বক্স ক্রিকেটও জমে। ব্যাট আর প্যাড সঙ্গে আনুন। স্টাম্প আর টেপ টেনিস বল ডেস্কেই পাবেন।",
    images: ["/images/turfs/cda-avenue-nets.jpg"],
  },
  {
    slug: "panchlaish-shuttle-hall",
    name: "Panchlaish Shuttle Hall",
    area: "Panchlaish",
    address: "O.R. Nizam Road, Chittagong",
    sports: ["badminton"],
    surface: "Wooden floor",
    size: "2 courts",
    pricePerHour: 800,
    description:
      "Indoor badminton courts on a wooden floor in Panchlaish. The hall is closed on all sides, so wind never touches the shuttle. Non-marking shoes only. Rackets can be borrowed, but bring your own shuttles.",
    descriptionBn:
      "পাঁচলাইশে কাঠের মেঝের ইনডোর ব্যাডমিন্টন কোর্ট। হল চারদিক থেকে বন্ধ, তাই বাতাসে শাটল সরে না। শুধু দাগ না পড়া জুতা পরা যাবে। র‍্যাকেট ধার পাওয়া যায়, শাটল নিজেরা আনবেন।",
    images: ["/images/turfs/panchlaish-shuttle-hall.jpg"],
  },
  {
    slug: "nasirabad-hoops",
    name: "Nasirabad Hoops",
    area: "Nasirabad",
    address: "Nasirabad Housing Society, Chittagong",
    sports: ["basketball"],
    surface: "Concrete court",
    size: "Half court",
    pricePerHour: 900,
    description:
      "An open-air basketball court in Nasirabad with a painted concrete surface. Good for 3-on-3 or an hour of shooting on your own. There are no lights, so the last game ends at 6 PM. Bring a towel in the monsoon.",
    descriptionBn:
      "নাসিরাবাদে খোলা আকাশের নিচে রং করা কংক্রিটের বাস্কেটবল কোর্ট। ৩ জনের দলে খেলা বা একা শুটিং অনুশীলনের জন্য ভালো। আলো নেই, তাই শেষ খেলা সন্ধ্যা ৬টায় শেষ হয়। বর্ষায় সঙ্গে তোয়ালে রাখুন।",
    images: ["/images/turfs/nasirabad-hoops.jpg"],
    hasLights: false,
    closeHour: 18,
  },
  {
    slug: "jamal-khan-courts",
    name: "Jamal Khan Courts",
    area: "Jamal Khan",
    address: "Jamal Khan Road, Chittagong",
    sports: ["basketball", "badminton"],
    surface: "Wooden floor",
    size: "Full court",
    pricePerHour: 1400,
    description:
      "An indoor hall on Jamal Khan Road marked for full-court basketball and badminton. The wooden floor has a true bounce. Say in the booking note which sport you want, so the net can be set up before you arrive.",
    descriptionBn:
      "জামালখান রোডে ইনডোর হল, ফুল কোর্ট বাস্কেটবল আর ব্যাডমিন্টনের দাগ কাটা আছে। কাঠের মেঝেতে বল সমান লাফায়। কোন খেলা খেলবেন বুকিং নোটে লিখুন, আসার আগেই নেট লাগানো থাকবে।",
    images: ["/images/turfs/jamal-khan-courts.jpg"],
  },
  {
    slug: "chandgaon-kickoff",
    name: "Chandgaon Kickoff",
    area: "Chandgaon",
    address: "Chandgaon Residential Area, Chittagong",
    sports: ["football"],
    surface: "Artificial grass",
    size: "5-a-side",
    pricePerHour: 1700,
    description:
      "A tidy 5-a-side pitch in the Chandgaon residential area, lit for night games. Matches are quick and the late evening hours usually go first. There is a tea stall just outside the gate.",
    descriptionBn:
      "চান্দগাঁও আবাসিক এলাকায় গোছানো ৫ জনের মাঠ, রাতের খেলার জন্য আলো আছে। খেলা চলে দ্রুত, আর রাতের সময়গুলো সাধারণত আগে বুক হয়ে যায়। গেটের বাইরেই চায়ের দোকান।",
    images: ["/images/turfs/chandgaon-kickoff.jpg"],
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
