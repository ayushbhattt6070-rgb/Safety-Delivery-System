const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 5000;

/*
 🔴 Danger Zones (CIRCULAR)
 You can add multiple zones here
*/
let dangerZones = [
  { lat: 30.33, lng: 78.05, radius: 1000 },
  // { lat: 30.34, lng: 78.06, radius: 800 }, // example extra zone
];

/*
 ✅ GET all danger zones
*/
app.get("/danger-zones", (req, res) => {
  res.json(dangerZones);
});

/*
 ➕ ADD new danger zone (optional feature)
*/
app.post("/danger-zones", (req, res) => {
  const { lat, lng, radius } = req.body;

  if (!lat || !lng || !radius) {
    return res.status(400).json({ error: "Missing fields" });
  }

  const newZone = { lat, lng, radius };
  dangerZones.push(newZone);

  res.json({
    message: "Danger zone added",
    data: newZone,
  });
});

/*
 ❌ DELETE danger zone (optional)
*/
app.delete("/danger-zones/:index", (req, res) => {
  const index = parseInt(req.params.index);

  if (index < 0 || index >= dangerZones.length) {
    return res.status(400).json({ error: "Invalid index" });
  }

  const removed = dangerZones.splice(index, 1);

  res.json({
    message: "Danger zone removed",
    data: removed,
  });
});

/*
 🟢 START SERVER
*/
app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
});