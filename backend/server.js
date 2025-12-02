const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 4000;

// Enable CORS for frontend
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));

// Helper: get all vending files and merge
function getAllVendingData() {
  const files = fs.readdirSync(__dirname)
    .filter(f => f.startsWith("vending-data-") && f.endsWith(".json"));

  const allData = [];

  files.forEach(file => {
    try {
      const filePath = path.join(__dirname, file);
      const data = JSON.parse(fs.readFileSync(filePath, "utf8"));

      // Add server name (from file) to each VM
      const serverName = file
        .replace("vending-data-", "")
        .replace(".json", "")
        .replace(/_/g, " "); // optional: recover original name

      data.forEach(vm => vm.serverName = serverName);

      allData.push(...data);
    } catch (e) {
      console.error(`Failed to read ${file}:`, e.message);
    }
  });

  return allData;
}

// GET /api/vending
app.get("/api/vending", (req, res) => {
  const data = getAllVendingData();
  res.json(data);
});

// FORCE scanner.js to fetch new Rust+ data immediately
app.get("/api/update-vending", (req, res) => {
  console.log("Manual refresh requested.");
  fs.writeFileSync("./trigger-scan.txt", Date.now().toString());
  res.json({ ok: true, msg: "Rust+ scan triggered" });
});

app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`));
