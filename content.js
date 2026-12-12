(async function () {
  if (window.__drivePdfRunning) return;

  // ================= CẤU HÌNH =================
  const ZOOM_CLICKS = 4;      // số lần bấm "Phóng to" trước khi quét (0 = không zoom). Càng nhiều càng nét nhưng file càng nặng.
  const JPEG_QUALITY = 0.95;  // 0..1. Đặt USE_PNG = true để không nén mất dữ liệu (file rất nặng).
  const USE_PNG = false;
  const SWEEP_STEP = 1.5;    // mỗi nhịp lăn = bao nhiêu màn hình (giống lăn chuột nhanh)
  const SWEEP_DELAY = 40;    // ms giữa các nhịp lăn (nhỏ = nhanh)
  const SETTLE_QUIET = 500;  // ms không có ảnh mới/đổi độ phân giải thì coi là đã tải xong
  const SETTLE_MAX = 10000;  // ms tối đa chờ tải xong sau khi lăn tới cuối
  const MIN_WAIT = 150;      // (chỉ dùng khi vá trang bị sót)
  const MAX_WAIT = 2500;     // (chỉ dùng khi vá trang bị sót)
  // ============================================

  const BLOB_PREFIX = "blob:https://drive.google.com/";
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const getBlobImgs = () =>
    Array.from(document.getElementsByTagName("img")).filter(
      (img) => img.src && img.src.startsWith(BLOB_PREFIX)
    );

  if (getBlobImgs().length === 0) return;
  window.__drivePdfRunning = true;

  const toast = document.createElement("div");
  toast.style.cssText =
    "position:fixed;top:16px;right:16px;z-index:2147483647;background:#1f2937;color:#fff;" +
    "padding:10px 16px;border-radius:8px;font:14px/1.4 system-ui,sans-serif;" +
    "box-shadow:0 4px 16px rgba(0,0,0,.35);max-width:320px";
  document.documentElement.appendChild(toast);
  const say = (msg) => { toast.textContent = msg; console.log("[Drive→PDF]", msg); };

  const findScroller = () =>
    Array.from(document.querySelectorAll("div"))
      .filter((el) => el.scrollHeight > el.clientHeight + 50 &&
                      /(auto|scroll)/.test(getComputedStyle(el).overflowY))
      .sort((a, b) => b.scrollHeight - a.scrollHeight)[0];

  const clickEl = (el) => {
    for (const t of ["mousedown", "mouseup", "click"]) {
      el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window }));
    }
  };

  const findZoomIn = () =>
    Array.from(document.querySelectorAll("[aria-label],[data-tooltip]")).find((el) => {
      const s = (el.getAttribute("aria-label") || el.getAttribute("data-tooltip") || "").toLowerCase();
      return /^(zoom in|phóng to)/.test(s);
    });

  try {
    const { jsPDF } = window.jspdf;

    // ---------- Bước 1: phóng to để Drive render ảnh độ phân giải cao ----------
    if (ZOOM_CLICKS > 0) {
      const btn = findZoomIn();
      if (btn) {
        say("Đang phóng to để lấy ảnh nét hơn ...");
        for (let i = 0; i < ZOOM_CLICKS; i++) { clickEl(btn); await sleep(250); }
        await sleep(800);
      } else {
        say("Không tìm thấy nút Phóng to – hãy tự zoom rồi bấm lại nếu ảnh bị mờ.");
        await sleep(2000);
      }
    }

    // ---------- Bước 2: cuộn + thu ảnh ngay khi xuất hiện ----------
    // Lưu theo vị trí trang, giữ bản có độ phân giải cao nhất.
    const pages = new Map(); // key = vị trí trang -> {top, w, h, data}
    const scroller = findScroller();
    const scrollerTop = () => (scroller ? scroller.getBoundingClientRect().top : 0);
    const scrollPos = () => (scroller ? scroller.scrollTop : 0);

    const capture = () => {
      for (const img of getBlobImgs()) {
        if (!img.complete || img.naturalWidth === 0) continue;
        const top = img.getBoundingClientRect().top - scrollerTop() + scrollPos();
        const key = Math.round(top / 20);
        const old = pages.get(key);
        if (old && old.w >= img.naturalWidth) continue;
        const c = document.createElement("canvas");
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext("2d").drawImage(img, 0, 0);
        pages.set(key, {
          top, w: c.width, h: c.height,
          data: USE_PNG ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", JPEG_QUALITY),
        });
      }
    };

    const visibleSig = () => {
      const r = scroller ? scroller.getBoundingClientRect()
                         : { top: 0, bottom: window.innerHeight };
      let n = 0, sum = 0, allDone = true;
      for (const img of getBlobImgs()) {
        const b = img.getBoundingClientRect();
        if (b.bottom < r.top || b.top > r.bottom) continue;
        n++;
        if (!img.complete || img.naturalWidth === 0) allDone = false;
        sum += img.naturalWidth;
      }
      return { n, sum, allDone };
    };
    const waitVisibleReady = async () => {
      const t0 = Date.now();
      await sleep(MIN_WAIT);
      let last = "", same = 0;
      while (Date.now() - t0 < MAX_WAIT) {
        const v = visibleSig();
        const sig = v.n + ":" + v.sum;
        if (v.n > 0 && v.allDone && sig === last) { if (++same >= 2) return; }
        else same = 0;
        last = sig;
        await sleep(70);
      }
    };
    // Chữ ký toàn cục: số ảnh đã tải + tổng độ rộng. Hết thay đổi = đã tải xong.
    const globalSig = () => {
      let n = 0, sum = 0;
      for (const img of getBlobImgs()) if (img.complete && img.naturalWidth > 0) { n++; sum += img.naturalWidth; }
      return n + ":" + sum;
    };
    const settle = async () => {
      const t0 = Date.now();
      let last = globalSig(), since = Date.now();
      while (Date.now() - t0 < SETTLE_MAX) {
        await sleep(100);
        const sig = globalSig();
        if (sig !== last) { last = sig; since = Date.now(); }
        else if (Date.now() - since >= SETTLE_QUIET) return;
      }
    };

    // ---------- Lăn nhanh như lăn chuột 1 mạch tới cuối ----------
    say("Đang lăn nhanh tới cuối ...");
    if (scroller) {
      scroller.scrollTop = 0;
      await sleep(200);
      for (let round = 0; round < 6; round++) {
        for (let guard = 0; guard < 5000; guard++) {
          const before = scroller.scrollTop;
          scroller.scrollTop += scroller.clientHeight * SWEEP_STEP;
          await sleep(SWEEP_DELAY);
          if (scroller.scrollTop === before ||
              scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 5) break;
        }
        say(`Đang chờ các trang tải xong ... (${getBlobImgs().length} trang)`);
        await settle();
        // Nếu trang dài thêm trong lúc tải thì lăn tiếp
        if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 5) break;
      }
    }

    // ---------- Thu tất cả ảnh một lượt (như script gốc) ----------
    say("Đang thu ảnh ...");
    capture();

    // ---------- Kiểm tra sót trang: nếu có "lỗ hổng" thì quay lại vá ----------
    const findMissing = () => {
      const tops = Array.from(pages.values()).map((p) => p.top).sort((x, y) => x - y);
      if (tops.length < 2) return [];
      const diffs = tops.slice(1).map((t, i) => t - tops[i]).sort((x, y) => x - y);
      const med = diffs[Math.floor(diffs.length / 2)];
      if (!med || med < 50) return [];
      const miss = [];
      for (let i = 0; i < tops.length - 1; i++) {
        const d = tops[i + 1] - tops[i];
        if (d > med * 1.5) {
          const n = Math.round(d / med) - 1;
          for (let k = 1; k <= n; k++) miss.push(tops[i] + k * med);
        }
      }
      if (scroller && scroller.scrollHeight - (tops[tops.length - 1] + med) > med * 0.7) {
        miss.push(tops[tops.length - 1] + med);
      }
      if (tops[0] > med * 0.7) miss.push(tops[0] - med);
      return miss;
    };

    if (scroller) {
      for (let r = 0; r < 3; r++) {
        const miss = findMissing();
        if (miss.length === 0) break;
        say(`Đang vá ${miss.length} trang bị sót ...`);
        for (const pos of miss) {
          scroller.scrollTop = Math.max(0, pos - scroller.clientHeight * 0.1);
          await waitVisibleReady();
          capture();
        }
      }
      scroller.scrollTop = 0;
    }

    if (pages.size === 0) throw new Error("Không tìm thấy ảnh nào.");
    const list = Array.from(pages.values()).sort((a, b) => a.top - b.top);
    say(`Thu được ${list.length} trang. Đang tạo PDF ...`);

    // ---------- Bước 3: tạo PDF ----------
    let pdf = null;
    for (let i = 0; i < list.length; i++) {
      const { w, h, data } = list[i];
      const orientation = w > h ? "l" : "p";
      if (i === 0) pdf = new jsPDF({ orientation, unit: "px", format: [w, h], compress: true });
      else pdf.addPage([w, h], orientation);
      pdf.addImage(data, USE_PNG ? "PNG" : "JPEG", 0, 0, w, h, "", "FAST");
      say(`Đang xử lý ${Math.floor(((i + 1) / list.length) * 100)}% (${i + 1}/${list.length})`);
      await sleep(0);
    }

    // ---------- Bước 4: đặt tên & tải ----------
    let title =
      document.querySelector('meta[itemprop="name"]')?.content ||
      (window.top === window ? document.title : "") || "download";
    title = title.replace(/\s*-\s*Google Drive\s*$/i, "").replace(/[\\/:*?"<>|]+/g, "_").trim() || "download";
    if (!/\.pdf$/i.test(title)) title += ".pdf";

    say("Đang tải file PDF ...");
    await pdf.save(title, { returnPromise: true });
    say("✅ Đã tải xong: " + title);
  } catch (e) {
    console.error(e);
    say("❌ Lỗi: " + e.message);
  } finally {
    window.__drivePdfRunning = false;
    setTimeout(() => toast.remove(), 4000);
  }
})();
