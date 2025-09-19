// data + unlocked flag
let hostelData = [];
let unlocked = false;

const ENC_PWD = "cmFpbmJvd2NvbG91cnM=";

// --- Initialization: load saved data and attach events
document.addEventListener("DOMContentLoaded", () => {
  const saved = localStorage.getItem("hostelData");
  if (saved) {
    try { hostelData = JSON.parse(saved); } catch (e) { hostelData = []; }
  }
  // attach modal close
  document.getElementById("closeModalBtn").addEventListener("click", closeModal);
  document.getElementById("bedModal").addEventListener("click", function(e) {
    if (e.target === this) closeModal();
  });
  refreshButtons();
    showSection("viewRooms");

});

// --- Utility save/load
function saveData() {
  localStorage.setItem("hostelData", JSON.stringify(hostelData));
}

// --- UI navigation
function showSection(sectionId) {
  document.querySelectorAll(".section").forEach(sec => sec.classList.add("hidden"));
  document.getElementById(sectionId).classList.remove("hidden");

  if (sectionId === "viewRooms") displayRooms();
  if (sectionId === "viewPeople") displayPeople();
  if (sectionId === "config") displayConfig();
}

// --- Unlock with password (base64 check)
function unlock() {
  const input = document.getElementById("pwdInput").value || "";
  // compute base64 of input
  try {
    const b64 = btoa(input);
    if (b64 === ENC_PWD) {
      unlocked = true;
      document.getElementById("unlockStatus").innerText = "Unlocked";
      document.getElementById("unlockStatus").classList.remove("muted");
      document.getElementById("unlockStatus").style.color = "#bfffcf";
          document.getElementById("lockBtn").disabled = false;

      refreshButtons();
      alert("Unlocked: Import / Export / Clear enabled.");
    } else {
      unlocked = false;
      alert("Incorrect password.");
    }
  } catch (e) {
    unlocked = false;
    alert("Error checking password.");
  }
}

function lockAdmin() {
  unlocked = false;
//   document.getElementById("importBtn").disabled = true;
//   document.getElementById("exportBtn").disabled = true;
  document.getElementById("lockBtn").disabled = true;

  refreshButtons();
  document.getElementById("pwdInput").value = "";
  alert("🔒 Locked again!");
        document.getElementById("unlockStatus").innerText = "Locked";

}

// enable/disable buttons based on unlocked
function refreshButtons() {
  document.getElementById("exportBtn").disabled = !unlocked;
  document.getElementById("importBtn").disabled = !unlocked;
  document.getElementById("clearBtn").disabled = !unlocked;
}

// --- Add / Edit Room form handling
function submitRoomForm(e) {
  e.preventDefault();
  const editingId = document.getElementById("editingId").value;
  const roomNo = document.getElementById("roomNo").value.trim();
  const type = document.getElementById("roomType").value;
  const ac = document.getElementById("roomAC").value;
  const rent = document.getElementById("rent").value;

  const bedCount = type === "Single" ? 1 : type === "Double" ? 2 : type === "Triple" ? 3 : 4;

  if (editingId) {
    // update existing
    const room = hostelData.find(r => String(r.id) === String(editingId));
    if (!room) return alert("Room not found to edit.");
    room.roomNo = roomNo;
    room.type = type;
    room.ac = ac;
    room.rent = rent;

    // adjust beds
    if (room.beds.length > bedCount) {
      // shrink: drop extra beds (and their occupants)
      room.beds = room.beds.slice(0, bedCount);
    } else if (room.beds.length < bedCount) {
      // grow: add available beds
      for (let i = room.beds.length; i < bedCount; i++) {
        room.beds.push({ bedNo: i + 1, status: "Available", name: "", phone: "" });
      }
    }
  } else {
    // new room
    const beds = [];
    for (let i = 1; i <= bedCount; i++) {
      beds.push({ bedNo: i, status: "Available", name: "", phone: "" });
    }
    const newRoom = { id: Date.now(), roomNo, type, ac, rent, beds };
    hostelData.push(newRoom);
  }

  saveData();
  document.getElementById("roomForm").reset();
  document.getElementById("editingId").value = "";
  document.getElementById("addTitle").innerText = "Add Room";
  document.getElementById("cancelEditBtn").classList.add("hidden");
  showSection("viewRooms");
}

// cancel edit
function cancelEdit() {
  document.getElementById("editingId").value = "";
  document.getElementById("roomForm").reset();
  document.getElementById("addTitle").innerText = "Add Room";
  document.getElementById("cancelEditBtn").classList.add("hidden");
}

// --- Display Rooms (with filters)
function displayRooms(filteredData = null) {
  const container = document.getElementById("roomsContainer");
  container.innerHTML = "";
  if (!filteredData) filteredData = hostelData;

  if (filteredData.length === 0) {
    container.innerHTML = "<p>No rooms found.</p>";
    return;
  }

  filteredData.forEach(room => {
    const availableBeds = room.beds.filter(b => b.status === "Available").length;
    const div = document.createElement("div");
    div.className = "room-card";
    div.innerHTML = `
      <h4>Room ${room.roomNo} (${room.type}, ${room.ac === "Yes" ? "AC Room" : "Non-AC Room"})</h4>
      <p>Rent: ₹${room.rent}</p>
      <p>Available Beds: ${availableBeds}/${room.beds.length}</p>
      <div class="card-actions">
        <button onclick="manageBeds(${room.id})">Manage Beds</button>
        <button class="editRoomBtn" onclick="beginEditRoom(${room.id})">Edit Room</button>
        <button class="deleteRoomBtn" onclick="deleteRoom(${room.id})">Delete Room</button>
      </div>
    `;
    container.appendChild(div);
  });
}

// begin editing a room (fills form)
function beginEditRoom(id) {
  const room = hostelData.find(r => r.id === id);
  if (!room) return alert("Room not found.");
  document.getElementById("editingId").value = room.id;
  document.getElementById("roomNo").value = room.roomNo;
  document.getElementById("roomType").value = room.type;
  document.getElementById("roomAC").value = room.ac;
  document.getElementById("rent").value = room.rent;
  document.getElementById("addTitle").innerText = "Edit Room";
  document.getElementById("cancelEditBtn").classList.remove("hidden");
  showSection("addRoom");
}

// delete room (requires unlock)
function deleteRoom(id) {
  if (!unlocked) return alert("Delete room requires admin unlock.");
  if (!confirm("Delete this room? This cannot be undone.")) return;
  hostelData = hostelData.filter(r => r.id !== id);
  saveData();
  displayRooms();
  displayConfig();
}

// --- Filters
function applyFilters() {
  const roomSearch = (document.getElementById("searchRoom").value || "").toLowerCase();
  const nameSearch = (document.getElementById("searchName").value || "").toLowerCase();
  const statusFilter = document.getElementById("filterStatus").value;

  const filtered = hostelData.filter(room => {
    const matchRoom = room.roomNo.toLowerCase().includes(roomSearch);
    const matchName = nameSearch === "" ? true : room.beds.some(b => (b.name || "").toLowerCase().includes(nameSearch));
    let matchStatus = true;
    if (statusFilter === "available") matchStatus = room.beds.some(b => b.status === "Available");
    if (statusFilter === "occupied") matchStatus = room.beds.every(b => b.status === "Occupied");
    return matchRoom && matchName && matchStatus;
  });

  displayRooms(filtered);
}

// --- Manage Beds Modal
function manageBeds(id) {
  const room = hostelData.find(r => r.id === id);
  if (!room) return;
  document.getElementById("modalRoomNo").innerText = room.roomNo;

  const bedList = document.getElementById("bedList");
  bedList.innerHTML = "";

  room.beds.forEach((b, idx) => {
    const div = document.createElement("div");
    div.className = "bed-card";
    div.innerHTML = `
      <strong>Bed ${b.bedNo}</strong> - ${b.status} <br>
      <input type="text" placeholder="Name" value="${escapeHtml(b.name)}" onchange="updateBed(${id}, ${idx}, 'name', this.value)">
      <input type="text" placeholder="Phone" value="${escapeHtml(b.phone)}" onchange="updateBed(${id}, ${idx}, 'phone', this.value)">
      <button onclick="toggleBed(${id}, ${idx})">Mark ${b.status === "Available" ? "Occupied" : "Available"}</button>
    `;
    bedList.appendChild(div);
  });

  document.getElementById("bedModal").classList.remove("hidden");
}

// escape for input value rendering safety
function escapeHtml(text) {
  if (!text) return "";
  return String(text).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

// Update bed field + save
function updateBed(roomId, bedIdx, field, value) {
  const room = hostelData.find(r => r.id === roomId);
  if (!room) return;
  room.beds[bedIdx][field] = value;
  saveData();
}

// Toggle bed status
function toggleBed(roomId, bedIdx) {
  const room = hostelData.find(r => r.id === roomId);
  if (!room) return;
  const bed = room.beds[bedIdx];
  bed.status = bed.status === "Available" ? "Occupied" : "Available";
  saveData();
  manageBeds(roomId); // refresh modal view
}

// Close modal
function closeModal() {
  document.getElementById("bedModal").classList.add("hidden");
  displayRooms();
  displayConfig();
}

// --- People Info
function displayPeople() {
  const container = document.getElementById("peopleContainer");
  container.innerHTML = "";

  hostelData.forEach(room => {
    room.beds.forEach(bed => {
      if (bed.name && bed.name.trim() !== "") {
        const div = document.createElement("div");
        div.className = "person-card";
        div.innerHTML = `
          <strong>${escapeHtml(bed.name)}</strong>
          ${bed.phone && bed.phone.trim() !== "" ? ` (${escapeHtml(bed.phone)})` : ""}
          <br>Room ${room.roomNo} (${room.type}, ${room.ac === "Yes" ? "AC Room" : "Non-AC Room"}) - Bed ${bed.bedNo}
          <br>Status: ${bed.status}
        `;
        container.appendChild(div);
      }
    });
  });

  if (container.innerHTML === "") container.innerHTML = "<p>No people added yet.</p>";
}

// --- Room Config list (quick edit/delete)
function displayConfig() {
  const container = document.getElementById("configList");
  container.innerHTML = "";
  if (hostelData.length === 0) { container.innerHTML = "<p>No rooms yet.</p>"; return; }

  hostelData.forEach(room => {
    const row = document.createElement("div");
    row.className = "config-row";
    row.innerHTML = `
      <div class="meta">
        <strong>Room ${room.roomNo}</strong> — ${room.type} — ${room.ac === "Yes" ? "AC" : "Non-AC"} — ₹${room.rent}
        <div style="font-size:13px;color:#444">Beds: ${room.beds.length} | Available: ${room.beds.filter(b=>b.status==="Available").length}</div>
      </div>
      <div>
        <button onclick="beginEditRoom(${room.id})">Edit</button>
        <button onclick="manageBeds(${room.id})">Beds</button>
        <button onclick="deleteRoom(${room.id})" style="margin-left:6px; background:#dc3545;">Delete</button>
      </div>
    `;
    container.appendChild(row);
  });
}

// --- Export / Import (protected)
function exportData() {
  if (!unlocked) return alert("Unlock admin first.");
  const dataStr = JSON.stringify(hostelData, null, 2);
  const blob = new Blob([dataStr], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `hostelData_${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// Import data from file (requires unlocked)
function importData(event) {
  if (!unlocked) return alert("Unlock admin first.");
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!Array.isArray(parsed)) return alert("Invalid structure: expected array of rooms.");
      // basic validation can be extended
      hostelData = parsed;
      saveData();
      showSection("viewRooms");
      alert("Imported successfully.");
    } catch (err) {
      alert("Invalid JSON file.");
    }
  };
  reader.readAsText(file);
}

// Clear all data (protected)
function clearAll() {
  if (!unlocked) return alert("Unlock admin first.");
  if (!confirm("This will erase ALL data permanently from this browser. Continue?")) return;
  hostelData = [];
  saveData();
  displayRooms();
  displayPeople();
  displayConfig();
}

// helper: delete all localStorage (not used automatically)
function resetLocal() {
  localStorage.removeItem("hostelData");
}

// -------------------- end --------------------
