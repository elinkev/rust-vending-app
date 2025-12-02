const RustPlus = require("@liamcottle/rustplus.js");
const fs = require("fs");
const path = require("path");

let manualScanRequested = false;

// Watch trigger-scan.txt
fs.watch("./trigger-scan.txt", () => {
  console.log("Manual scan trigger detected!");
  manualScanRequested = true;
});

// Load item list + build ID lookup map
const items = JSON.parse(fs.readFileSync("./item-list.json", "utf8"));
const itemsMap = {};
items.forEach(item => {
    itemsMap[item.id] = item;
});

// Load server list
const serverListPath = path.join(__dirname, "./server-list.json");
if (!fs.existsSync(serverListPath)) {
  console.error("❌ server-list.json not found");
  process.exit(1);
}
const serverList = JSON.parse(fs.readFileSync(serverListPath, "utf8")).servers;

// Store all RustPlus instances
const rustplusInstances = [];

// Helper: setup RustPlus for a server
function setupRustPlusServer(server) {
  const { name, host, port, playerId, playerToken } = server;
  const rp = new RustPlus(host, port, playerId, playerToken);

  rp.on("connected", () => {
    console.log(`[${name}] Connected to Rust+ API`);
    rp.getMapMarkers();

    setInterval(() => {
      if (manualScanRequested) {
        console.log(`[${name}] Manual scan activated!`);
      } else {
        console.log(`[${name}] Auto-scan (10 min)...`);
      }
      rp.getMapMarkers();
    }, 600_000); // 10 minutes
  });

  setInterval(() => {
    if (manualScanRequested) {
      console.log(`[${name}] Running manual scan now!`);
      rp.getMapMarkers();
      manualScanRequested = false;
    }
  }, 1000); // check every 1 sec

  rp.on("message", msg => {
    if (!msg.response?.mapMarkers) return;

    const vendingMachines = msg.response.mapMarkers.markers
      .filter(m => m.type === 3 || m.type === 4);

    const formattedVMs = vendingMachines.map(vm => ({
      id: vm.id,
      name: vm.name || "N/A",
      sellOrders: vm.sellOrders?.map(order => {
        const soldItem = itemsMap[order.itemId];
        const currencyItem = itemsMap[order.currencyId];

        return {
          itemId: order.itemId,
          name: soldItem ? soldItem.displayName : `Unknown (${order.itemId})`,
          quantity: order.quantity,
          cost: order.costPerItem,
          currencyId: order.currencyId,
          currencyName: currencyItem ? currencyItem.displayName : `Unknown (${order.currencyId})`,
          currencyIcon: currencyItem?.iconUrl || null,
          inStock: order.amountInStock ?? "N/A",
          isBlueprint: order.itemIsBlueprint ?? "N/A",
          icon: soldItem?.iconUrl || null
        };
      }) || []
    }));

    // Save each server’s data separately
    const outPath = `./vending-data-${name.replace(/[^a-z0-9]/gi, "_")}.json`;
    fs.writeFileSync(outPath, JSON.stringify(formattedVMs, null, 2));
    console.log(`[${name}] Saved ${formattedVMs.length} vending machines to ${outPath}`);
  });

  rp.on("error", err => console.error(`[${name}] Rust+ Error:`, err));
  rp.connect();

  return rp;
}

// Setup all servers
serverList.forEach(server => {
  rustplusInstances.push(setupRustPlusServer(server));
});

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\nGracefully shutting down...");
  rustplusInstances.forEach(rp => {
    try { rp.disconnect(); } catch (e) {}
  });
  process.exit(0);
});
