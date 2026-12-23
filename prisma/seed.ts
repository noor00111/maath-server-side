import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const note = "Sample listing for trying Maath. It is not a real turf.";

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
  },
  {
    slug: "smash-point",
    name: "Smash Point",
    area: "Mirpur",
    address: "Section 2",
    sports: ["badminton"],
    surface: "Synthetic mat",
    size: "3 courts",
    pricePerHour: 700,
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
    update: { role: "OWNER", status: "ACTIVE" },
    create: {
      name: "Sample Owner",
      email,
      password: await bcrypt.hash(password, 10),
      provider: "PASSWORD",
      role: "OWNER",
    },
  });

  for (const turf of sampleTurfs) {
    await prisma.turf.upsert({
      where: { slug: turf.slug },
      update: {},
      create: { ...turf, description: note, ownerId: owner.id },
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
