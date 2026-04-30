const key = "fishingLogOfflineV1";

const $ = id => document.getElementById(id);

function loadRecords() {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
}

function saveRecords(records) {
  localStorage.setItem(key, JSON.stringify(records));
}

function nowString() {
  return new Date().toLocaleString("zh-TW", { hour12: false });
}

function weightToGrams(weight, unit) {
  const n = parseFloat(String(weight).replace(",", "."));
  if (!Number.isFinite(n)) return 0;
  if (unit === "公斤") return n * 1000;
  if (unit === "台斤") return n * 600;
  if (unit === "兩") return n * 37.5;
  if (unit === "公克") return n;
  return n;
}

function save() {
  try {
    const records = loadRecords();

    const record = {
      id: String(Date.now()),
      date: nowString(),
      spot: $("spot").value.trim(),
      fish: $("fish").value.trim(),
      count: Number($("count").value || 1),
      weight: $("weight").value.trim(),
      unit: $("unit").value,
      weightGrams: weightToGrams($("weight").value.trim(), $("unit").value),
      tide: $("tide").value,
      method: $("method").value,
      note: $("note").value.trim()
    };

    if (!record.spot && !record.fish) {
      alert("至少填釣點或魚種");
      return;
    }

    records.unshift(record);
    saveRecords(records);

    resetForm();

    const status = $("saveStatus");
    status.textContent = `✅ 已儲存，目前共有 ${records.length} 筆紀錄。`;
    status.classList.remove("hidden");

    render();
  } catch (error) {
    alert("儲存失敗，請確認手機儲存空間或 Safari 網站資料。");
    console.error(error);
  }
}

function resetForm() {
  $("spot").value = "";
  $("fish").value = "";
  $("count").value = 1;
  $("weight").value = "";
  $("unit").value = "台斤";
  $("tide").value = "尚未填寫";
  $("method").value = "尚未填寫";
  $("note").value = "";
}

function filteredRecords() {
  let records = loadRecords();
  const spot = $("searchSpot").value.trim();
  const fish = $("searchFish").value.trim();

  if (spot) records = records.filter(r => (r.spot || "").includes(spot));
  if (fish) records = records.filter(r => (r.fish || "").includes(fish));
  return records;
}

function render() {
  renderList();
  renderStats();
}

function renderList() {
  const records = filteredRecords();
  const list = $("list");

  if (!records.length) {
    list.innerHTML = `<div class="empty">目前沒有符合的紀錄</div>`;
    return;
  }

  list.innerHTML = records.map(r => `
    <div class="record">
      <div class="record-title">${escapeHtml(r.spot || "未填釣點")}｜${escapeHtml(r.fish || "未填魚種")}</div>
      <div class="meta">
        ${escapeHtml(r.date)}<br>
        ${escapeHtml(r.count || 1)} 尾 / ${escapeHtml(r.weight || "未填")} ${escapeHtml(r.unit || "")}<br>
        潮汐：${escapeHtml(r.tide || "尚未填寫")}｜釣法：${escapeHtml(r.method || "尚未填寫")}<br>
        ${r.note ? "備註：" + escapeHtml(r.note) : ""}
      </div>
      <button class="delete" type="button" onclick="deleteRecord('${r.id}')">刪除此筆</button>
    </div>
  `).join("");
}

function renderStats() {
  const records = loadRecords();
  const totalCount = records.reduce((sum, r) => sum + Number(r.count || 1), 0);
  const biggest = [...records].filter(r => Number(r.weightGrams || 0) > 0).sort((a,b) => b.weightGrams - a.weightGrams)[0];

  $("stats").innerHTML = `
    <div class="stat-item"><b>總紀錄數</b><br>${records.length} 筆</div>
    <div class="stat-item"><b>漁獲總數量</b><br>${totalCount} 尾／份</div>
    <div class="stat-item"><b>最大魚</b><br>${biggest ? `${escapeHtml(biggest.fish || "未填魚種")}｜${escapeHtml(biggest.weight)} ${escapeHtml(biggest.unit)}｜${escapeHtml(biggest.spot || "未填釣點")}` : "尚無重量資料"}</div>
    <div class="stat-item"><b>釣點排行</b><br>${rankLines(records, "spot")}</div>
    <div class="stat-item"><b>魚種排行</b><br>${rankLines(records, "fish")}</div>
  `;
}

function rankLines(records, field) {
  const map = {};
  records.forEach(r => {
    const name = r[field] || "未填寫";
    map[name] = (map[name] || 0) + Number(r.count || 1);
  });

  return Object.entries(map)
    .sort((a,b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, count], i) => `${i + 1}. ${escapeHtml(name)}：${count}`)
    .join("<br>") || "尚無資料";
}

window.deleteRecord = function(id) {
  if (!confirm("確定刪除這筆紀錄？")) return;
  saveRecords(loadRecords().filter(r => r.id !== id));
  render();
};

function clearSearch() {
  $("searchSpot").value = "";
  $("searchFish").value = "";
  render();
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

$("saveBtn").addEventListener("click", save);
$("clearSearchBtn").addEventListener("click", clearSearch);
$("searchSpot").addEventListener("input", render);
$("searchFish").addEventListener("input", render);

render();
