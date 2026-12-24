import { addDays, dhakaToday } from "../src/shared/utils/dhakaTime.ts";

const api = process.env.API_URL ?? "http://localhost:5000/api";

type Reply = {
  status: number;
  body: { message?: string; data?: unknown };
  cookie: string;
};

type Slot = { hour: number; status: string };

async function call(path: string, { method = "GET", body, cookie }: { method?: string; body?: unknown; cookie?: string } = {}) {
  const res = await fetch(`${api}${path}`, {
    method,
    headers: { "content-type": "application/json", ...(cookie && { cookie }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const reply: Reply = {
    status: res.status,
    body: (await res.json()) as Reply["body"],
    cookie: res.headers.get("set-cookie")?.split(";")[0] ?? "",
  };
  return reply;
}

async function newPlayer(name: string) {
  const email = `race-${name.toLowerCase()}-${Date.now()}@example.com`;
  const reply = await call("/auth/register", { method: "POST", body: { name, email, password: "race2026x" } });
  if (!reply.cookie) throw new Error(`Could not register ${name}: ${reply.body.message}`);
  return reply.cookie;
}

const turfs = await call("/turfs?limit=1");
const turf = (turfs.body.data as { id: string; name: string }[] | undefined)?.[0];
if (!turf) throw new Error("No listed turf found. Run npm run db:seed first.");

const date = addDays(dhakaToday(), 1);
const slots = await call(`/bookings/slots?turfId=${turf.id}&date=${date}`);
const free = (slots.body.data as { slots: Slot[] }).slots.find((slot) => slot.status === "free");
if (!free) throw new Error(`${turf.name} has no free hour on ${date}`);

const [rafi, nadia] = await Promise.all([newPlayer("Rafi"), newPlayer("Nadia")]);
const booking = { turfId: turf.id, date, startHour: free.hour };

console.log(`Rafi and Nadia both book ${turf.name} on ${date} at ${free.hour}:00, at the same moment\n`);

const results = await Promise.allSettled([
  call("/bookings", { method: "POST", body: booking, cookie: rafi }),
  call("/bookings", { method: "POST", body: booking, cookie: nadia }),
]);

const replies = results.map((result, index) => {
  const name = index === 0 ? "Rafi" : "Nadia";
  if (result.status === "rejected") {
    console.log(`${name}: request failed (${result.reason})`);
    return null;
  }
  console.log(`${name}: ${result.value.status} ${result.value.body.message ?? "booked"}`);
  return { name, cookie: index === 0 ? rafi : nadia, reply: result.value };
});

const winner = replies.find((entry) => entry?.reply.status === 201);
const loser = replies.find((entry) => entry?.reply.status === 409);

if (winner) {
  const { id } = winner.reply.body.data as { id: string };
  await call(`/bookings/${id}`, { method: "DELETE", cookie: winner.cookie });
  console.log(`\n${winner.name}'s hold was cancelled, so the hour is free again`);
}

if (!winner || !loser) {
  console.log("Expected one 201 and one 409");
  process.exit(1);
}
