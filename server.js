import express from "express";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const PAGE_ACCESS_TOKEN = process.env.PAGE_ACCESS_TOKEN;
const GRAPH_VERSION = process.env.GRAPH_API_VERSION || "v25.0";
const ADMIN_USER = process.env.ADMIN_USER || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const RULES_FILE = path.join(process.cwd(), "rules.json");

app.use(express.json({ limit: "1mb" }));

const defaultRules = [
  { keyword: "hi", reply: "Hello! Welcome to our page. How can we help you?" },
  { keyword: "hello", reply: "Hi there! Thanks for messaging us." },
  { keyword: "price", reply: "Please tell us which product you want the price for." },
  { keyword: "help", reply: "How can we help? Send your question here." }
];

function loadRules() {
  try {
    if (fs.existsSync(RULES_FILE)) return JSON.parse(fs.readFileSync(RULES_FILE, "utf8"));
  } catch (err) { console.error("Could not read rules.json:", err.message); }
  return defaultRules;
}
let rules = loadRules();

function saveRules() {
  fs.writeFileSync(RULES_FILE, JSON.stringify(rules, null, 2));
}

// Protect the web dashboard and its management API with HTTP Basic Auth.
// The Meta webhook stays public so Meta can reach it.
function requireAdmin(req, res, next) {
  if (!ADMIN_PASSWORD) return res.status(503).send("Set ADMIN_PASSWORD in your hosting environment first.");
  const header = req.headers.authorization || "";
  const [scheme, encoded] = header.split(" ");
  if (scheme !== "Basic" || !encoded) {
    res.set("WWW-Authenticate", 'Basic realm="Ayesha Bot Admin"');
    return res.status(401).send("Authentication required");
  }
  let decoded = "";
  try { decoded = Buffer.from(encoded, "base64").toString("utf8"); } catch {}
  const splitAt = decoded.indexOf(":");
  const user = splitAt >= 0 ? decoded.slice(0, splitAt) : "";
  const pass = splitAt >= 0 ? decoded.slice(splitAt + 1) : "";
  const safeEq = (a, b) => {
    const aa = Buffer.from(String(a));
    const bb = Buffer.from(String(b));
    return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
  };
  if (!safeEq(user, ADMIN_USER) || !safeEq(pass, ADMIN_PASSWORD)) {
    res.set("WWW-Authenticate", 'Basic realm="Ayesha Bot Admin"');
    return res.status(401).send("Invalid login");
  }
  next();
}

app.get("/health", (_req, res) => res.json({ ok: true, service: "Ayesha Messenger Bot" }));

app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
  if (mode === "subscribe" && token === VERIFY_TOKEN && challenge) return res.status(200).send(challenge);
  return res.sendStatus(403);
});

app.post("/webhook", (req, res) => {
  if (req.body?.object !== "page") return res.sendStatus(404);
  // Acknowledge promptly; process events asynchronously.
  res.status(200).send("EVENT_RECEIVED");
  for (const entry of (req.body.entry || [])) {
    for (const event of (entry.messaging || [])) {
      if (event.message && !event.message.is_echo && event.sender?.id) {
        handleIncoming(event.sender.id, event.message).catch(err => console.error("Reply failed:", err.message));
      }
    }
  }
});

async function handleIncoming(psid, message) {
  const text = (message.text || "").trim().toLowerCase();
  if (!text) return;
  const matched = rules.find(rule => rule.keyword && text.includes(rule.keyword.toLowerCase()));
  const reply = matched?.reply || "Thanks for your message! Our team will get back to you soon.";
  await sendText(psid, reply);
}

async function sendText(psid, text) {
  if (!PAGE_ACCESS_TOKEN) throw new Error("PAGE_ACCESS_TOKEN is not configured");
  const endpoint = new URL(`https://graph.facebook.com/${GRAPH_VERSION}/me/messages`);
  endpoint.searchParams.set("access_token", PAGE_ACCESS_TOKEN);
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      recipient: { id: psid },
      messaging_type: "RESPONSE",
      message: { text }
    })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(JSON.stringify(data));
  return data;
}

app.use("/api", requireAdmin);
app.get("/api/rules", (_req, res) => res.json(rules));
app.post("/api/rules", (req, res) => {
  const incoming = req.body?.rules;
  if (!Array.isArray(incoming) || incoming.length > 100) {
    return res.status(400).json({ error: "rules must be an array (maximum 100)" });
  }
  const cleaned = [];
  for (const item of incoming) {
    const keyword = String(item?.keyword || "").trim().slice(0, 80);
    const reply = String(item?.reply || "").trim().slice(0, 2000);
    if (keyword && reply) cleaned.push({ keyword, reply });
  }
  rules = cleaned;
  saveRules();
  res.json({ ok: true, count: rules.length });
});

app.use("/", requireAdmin, express.static(path.join(process.cwd(), "public")));

app.listen(PORT, () => console.log(`Ayesha Bot listening on port ${PORT}`));
