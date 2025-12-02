import { useEffect, useState } from "react";

// Remove default body margin
const bodyStyle = document.body.style;
bodyStyle.margin = "0";
bodyStyle.padding = "0";
bodyStyle.boxSizing = "border-box";

export default function App() {
  const [vending, setVending] = useState([]);
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState("name");
  const [sortDirection, setSortDirection] = useState("asc");
  const [loading, setLoading] = useState(false);

  // Filters
  const [filterServer, setFilterServer] = useState("all");
  const [filterItem, setFilterItem] = useState("all");
  const [filterVM, setFilterVM] = useState("all");
  const [filterFav, setFilterFav] = useState([]);
  const [hideSoldOut, setHideSoldOut] = useState(false);

  const [lastUpdated, setLastUpdated] = useState(null);

  const markUpdated = () => setLastUpdated(new Date());

  const fetchVending = () => {
    setLoading(true);
    fetch("http://localhost:4000/api/vending?" + Date.now())
      .then(res => res.json())
      .then(data => {
        setVending(data);
        markUpdated();
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  const fullRefresh = () => {
    setLoading(true);
    fetch("http://localhost:4000/api/update-vending")
      .then(() => new Promise(res => setTimeout(res, 1000)))
      .then(fetchVending)
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchVending();
    const interval = setInterval(fetchVending, 600_000);
    return () => clearInterval(interval);
  }, []);

  // Flatten + search + include server name
  let allOrders = vending.flatMap(vm =>
    vm.sellOrders
      .filter(order =>
        order.name.toLowerCase().includes(search.toLowerCase())
      )
      .map(order => ({
        ...order,
        vmName: vm.name,
        serverName: vm.serverName || "Unknown Server",
      }))
  );

  // Favorite items
  const favoriteItems = [
    "Cloth",
    "5.56 Rifle Ammo",
    "Pistol Bullet",
    "Pure Ore Tea",
    "Pure Wood Tea",
    "Crude Oil",
    "Sulfure Ore"
  ];

  // Apply filters
  if (filterServer !== "all") allOrders = allOrders.filter(o => o.serverName === filterServer);
  if (filterItem !== "all") allOrders = allOrders.filter(o => o.name === filterItem);
  if (filterVM !== "all") allOrders = allOrders.filter(o => o.vmName === filterVM);
  if (filterFav.length > 0) allOrders = allOrders.filter(o => filterFav.includes(o.name));
  if (hideSoldOut) allOrders = allOrders.filter(o => o.inStock > 0);

  // Sorting
  const sortedOrders = [...allOrders].sort((a, b) => {
    let valA = a[sortField];
    let valB = b[sortField];

    if (typeof valA === "string") valA = valA.toLowerCase();
    if (typeof valB === "string") valB = valB.toLowerCase();

    if (valA < valB) return sortDirection === "asc" ? -1 : 1;
    if (valA > valB) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });

  const handleSort = field => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Unique lists for dropdowns
  const serverNames = [...new Set(vending.map(v => v.serverName || "Unknown Server"))].sort();
  const vmNames = [...new Set(vending.map(v => v.name))].sort();
  const itemNames = [...new Set(allOrders.map(o => o.name))].sort();

  return (
    <div
      style={{
        minHeight: "100vh",
        padding: "20px",
        backgroundColor: "#121212",
        backgroundImage: 'url("https://www.transparenttextures.com/patterns/fake-brick.png")',
        backgroundRepeat: "repeat",
        color: "#E0E0E0",
        fontFamily: "sans-serif",
        boxSizing: "border-box"
      }}
    >
      {/* Wrapper */}
      <div
        style={{
          width: "100%",
          maxWidth: 1200,
          margin: "0 auto",
          display: "flex",
          gap: 20,
          padding: "0 20px",
        }}
      >
        {/* Filters */}
        <div style={{
          width: 200,
          padding: 15,
          borderRadius: 10,
          background: "#1E1E1E",
          height: "fit-content",
        }}>
          <h3 style={{ marginTop: 0 }}>Filters</h3>

          <label><b>Server</b></label>
          <select value={filterServer} onChange={e => setFilterServer(e.target.value)} style={filterSelect}>
            <option value="all">All</option>
            {serverNames.map(s => <option key={s} value={s}>{s}</option>)}
          </select>

          <label><b>Item</b></label>
          <select value={filterItem} onChange={e => setFilterItem(e.target.value)} style={filterSelect}>
            <option value="all">All</option>
            {itemNames.map(item => <option key={item} value={item}>{item}</option>)}
          </select>

          <label><b>Favorite Item</b></label>
          <select
            multiple
            value={filterFav}
            onChange={e => setFilterFav(Array.from(e.target.selectedOptions, option => option.value))}
            style={{ ...filterSelect, height: 120 }}
          >
            {favoriteItems.map(item => <option key={item} value={item}>{item}</option>)}
          </select>

          <label><b>Vending Machine</b></label>
          <select value={filterVM} onChange={e => setFilterVM(e.target.value)} style={filterSelect}>
            <option value="all">All</option>
            {vmNames.map(vm => <option key={vm} value={vm}>{vm}</option>)}
          </select>

          <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <input type="checkbox" checked={hideSoldOut} onChange={() => setHideSoldOut(!hideSoldOut)} />
            Hide sold out
          </label>

          <button
            onClick={fullRefresh}
            style={{
              marginTop: 15,
              width: "100%",
              padding: "8px 12px",
              cursor: "pointer",
              background: "#28a745",
              color: "white",
              border: "none",
              borderRadius: 5
            }}
          >
            {loading ? "Refreshing..." : "🔄 Refresh Rust+"}
          </button>

          {lastUpdated && (
            <div style={{ marginTop: 10, fontSize: 12, color: "#ccc" }}>
              Last update:<br />
              <b>{lastUpdated.toLocaleTimeString()}</b>
            </div>
          )}
        </div>

        {/* Table */}
        <div style={{ flex: 1 }}>
          <div style={{ borderRadius: 8, padding: 12, background: "#1F1F1F" }}>
            <input
              type="text"
              placeholder="Search items..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                marginBottom: 12,
                padding: 8,
                width: "100%",
                boxSizing: "border-box",
                background: "#262626",
                color: "#E0E0E0",
                border: "1px solid #333"
              }}
            />

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead style={{ position: "sticky", top: 0, background: "#2C2C2C", zIndex: 2 }}>
                  <tr>
                    <th style={thStyle} onClick={() => handleSort("serverName")}>Server {sortField === "serverName" ? (sortDirection === "asc" ? "▲" : "▼") : ""}</th>
                    <th style={thStyle} onClick={() => handleSort("vmName")}>VM Name {sortField === "vmName" ? (sortDirection === "asc" ? "▲" : "▼") : ""}</th>
                    <th style={thStyle} onClick={() => handleSort("name")}>Item {sortField === "name" ? (sortDirection === "asc" ? "▲" : "▼") : ""}</th>
                    <th style={thStyle} onClick={() => handleSort("quantity")}>Quantity {sortField === "quantity" ? (sortDirection === "asc" ? "▲" : "▼") : ""}</th>
                    <th style={thStyle} onClick={() => handleSort("cost")}>Cost {sortField === "cost" ? (sortDirection === "asc" ? "▲" : "▼") : ""}</th>
                    <th style={thStyle} onClick={() => handleSort("currencyName")}>Currency {sortField === "currencyName" ? (sortDirection === "asc" ? "▲" : "▼") : ""}</th>
                    <th style={thStyle} onClick={() => handleSort("inStock")}>In Stock {sortField === "inStock" ? (sortDirection === "asc" ? "▲" : "▼") : ""}</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedOrders.map((order, idx) => (
                    <tr
                      key={`${order.itemId}-${order.currencyId}-${idx}`}
                      style={{
                        ...trStyle,
                        background: order.inStock === 0 ? "rgba(136, 34, 34, 0.3)" : idx % 2 === 0 ? "#1E1E1E" : "#262626",
                      }}
                    >
                      <td style={{ ...tdStyle, color: "#E0E0E0" }}>{order.serverName}</td>
                      <td style={{ ...tdStyle, color: "#E0E0E0" }}>{order.vmName}</td>
                      <td style={{ ...tdStyle, color: "#E0E0E0" }}>{order.icon && <img src={order.icon} alt="" width={24} style={{ verticalAlign: "middle", marginRight: 6 }} />}{order.name}</td>
                      <td style={{ ...tdStyle, color: "#E0E0E0" }}>{order.quantity}</td>
                      <td style={{ ...tdStyle, color: "#E0E0E0" }}>{order.cost}</td>
                      <td style={{ ...tdStyle, color: "#E0E0E0" }}>{order.currencyIcon && <img src={order.currencyIcon} alt="" width={20} style={{ verticalAlign: "middle", marginRight: 6 }} />}{order.currencyName}</td>
                      <td style={{ ...tdStyle, color: "#E0E0E0" }}>{order.inStock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Table styles
const thStyle = {
  borderBottom: "1px solid #333",
  cursor: "pointer",
  textAlign: "left",
  padding: "8px",
  color: "#E0E0E0",
  background: "#2C2C2C"
};

const tdStyle = {
  borderBottom: "1px solid #333",
  padding: "8px",
};

const trStyle = {
  transition: "background 0.2s",
  cursor: "pointer"
};

const filterSelect = {
  width: "100%",
  padding: 6,
  marginBottom: 12,
  background: "#262626",
  color: "#E0E0E0",
  border: "1px solid #333"
};
