(() => {
  const STORAGE_KEY = "rirekisho-generator-draft-v1";
  const today = new Date();

  const emptyState = {
    settings: {
      sourceLang: "id",
      translator: "auto",
      libreEndpoint: "",
      libreKey: "",
      myMemoryEmail: "",
    },
    profile: {
      photo: "",
      fullName: "",
      fullNameJa: "",
      furigana: "",
      birthDate: "",
      nationality: "",
      nationalityJa: "",
      address: "",
      addressJa: "",
      phone: "",
      email: "",
      station: "",
      stationJa: "",
      visaStatus: "",
      visaStatusJa: "",
      targetRole: "",
      targetRoleJa: "",
      availability: "",
      availabilityJa: "",
    },
    resume: {
      history: [
        { year: "", month: "", type: "education", title: "", titleJa: "", detail: "", detailJa: "" },
        { year: "", month: "", type: "work", title: "", titleJa: "", detail: "", detailJa: "" },
      ],
      licenses: "",
      licensesJa: "",
      motivation: "",
      motivationJa: "",
      selfPr: "",
      selfPrJa: "",
      requests: "",
      requestsJa: "",
    },
    cv: {
      summary: "",
      summaryJa: "",
      skills: "",
      skillsJa: "",
      languages: "",
      languagesJa: "",
      experiences: [
        {
          period: "",
          company: "",
          companyJa: "",
          role: "",
          roleJa: "",
          tasks: "",
          tasksJa: "",
          achievements: "",
          achievementsJa: "",
          tech: "",
          techJa: "",
        },
      ],
    },
  };

  const app = document.getElementById("app");
  let state = loadState();
  let busy = false;
  let statusMessage = "Draft tersimpan otomatis di browser.";

  const sourceLabels = {
    id: "Indonesia",
    en: "English",
    ja: "日本語 raw",
  };

  const typeLabels = {
    education: "学歴",
    work: "職歴",
    other: "その他",
  };

  const termDictionary = [
    [["software engineer", "programmer", "pengembang perangkat lunak"], "ソフトウェアエンジニア"],
    [["web developer", "pengembang web"], "Webエンジニア"],
    [["frontend", "front end", "antarmuka"], "フロントエンド"],
    [["backend", "back end", "server side", "sisi server"], "バックエンド"],
    [["full stack", "fullstack"], "フルスタック"],
    [["data analyst", "analis data"], "データアナリスト"],
    [["project manager", "manajer proyek"], "プロジェクトマネージャー"],
    [["customer service", "layanan pelanggan"], "カスタマーサポート"],
    [["sales", "penjualan"], "営業"],
    [["accounting", "akuntansi"], "経理"],
    [["internship", "magang"], "インターンシップ"],
    [["fresh graduate", "lulusan baru"], "新卒"],
    [["bachelor", "sarjana", "s1"], "学士"],
    [["master", "magister", "s2"], "修士"],
    [["high school", "sma", "smk"], "高等学校"],
    [["university", "universitas"], "大学"],
    [["japanese language", "bahasa jepang"], "日本語"],
    [["english", "bahasa inggris"], "英語"],
    [["indonesian", "bahasa indonesia"], "インドネシア語"],
    [["team", "tim"], "チーム"],
    [["leadership", "kepemimpinan"], "リーダーシップ"],
    [["communication", "komunikasi"], "コミュニケーション"],
    [["problem solving", "pemecahan masalah"], "課題解決"],
  ];

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return clone(emptyState);
      return mergeDeep(clone(emptyState), JSON.parse(raw));
    } catch {
      return clone(emptyState);
    }
  }

  function mergeDeep(base, patch) {
    Object.keys(patch || {}).forEach((key) => {
      const next = patch[key];
      if (Array.isArray(next)) {
        base[key] = next;
      } else if (next && typeof next === "object") {
        base[key] = mergeDeep(base[key] || {}, next);
      } else {
        base[key] = next;
      }
    });
    return base;
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function attr(value) {
    return escapeHtml(value);
  }

  function getPath(path, root = state) {
    return path.split(".").reduce((obj, key) => {
      if (obj == null) return "";
      return obj[key];
    }, root);
  }

  function setPath(path, value) {
    const parts = path.split(".");
    let cursor = state;
    for (let i = 0; i < parts.length - 1; i += 1) {
      cursor = cursor[parts[i]];
    }
    cursor[parts[parts.length - 1]] = value;
  }

  function renderApp() {
    app.innerHTML = `
      <header class="topbar">
        <div class="brand">
          <h1>Rirekisho Generator</h1>
          <span>履歴書 / 職務経歴書</span>
        </div>
        <div class="toolbar">
          <button type="button" data-action="sample" ${busy ? "disabled" : ""}>Sample</button>
          <button type="button" data-action="translate" class="primary" ${busy ? "disabled" : ""}>Translate JA</button>
          <button type="button" data-action="copy-source-ja" ${busy ? "disabled" : ""}>Copy Raw</button>
          <button type="button" data-action="word" ${busy ? "disabled" : ""}>Word</button>
          <button type="button" data-action="pdf" ${busy ? "disabled" : ""}>PDF</button>
        </div>
      </header>
      <main class="shell">
        <section class="form-panel">
          <div id="statusbar" class="statusbar"></div>
          ${renderSettings()}
          ${renderProfile()}
          ${renderHistory()}
          ${renderResumeText()}
          ${renderCareer()}
        </section>
        <aside class="preview-panel">
          <div class="preview-tools">
            <h2>Preview Jepang</h2>
            <span class="pill">${sourceLabels[state.settings.sourceLang]}</span>
          </div>
          <div id="print-root" class="preview-stack"></div>
        </aside>
      </main>
    `;
    renderPreview();
  }

  function renderStatus() {
    const quality = scanQuality();
    const tone = quality.check > 0 ? "bad" : quality.missing > 0 ? "warn" : "ok";
    const busyText = busy ? "Translator berjalan..." : statusMessage;
    return `
      <span class="pill ${tone}">JA missing: ${quality.missing}</span>
      <span class="pill ${quality.check > 0 ? "bad" : "ok"}">Perlu cek: ${quality.check}</span>
      <span class="pill">${escapeHtml(busyText)}</span>
    `;
  }

  function renderPreview() {
    const status = document.getElementById("statusbar");
    const root = document.getElementById("print-root");
    if (status) status.innerHTML = renderStatus();
    if (root) root.innerHTML = renderDocuments();
  }

  function renderSettings() {
    return `
      <section class="form-section">
        <div class="section-head">
          <div>
            <h2>Bahasa & Translator</h2>
          </div>
        </div>
        <div class="grid">
          ${selectField("settings.sourceLang", "Bahasa input", [
            ["id", "Indonesia"],
            ["en", "English"],
            ["ja", "日本語 raw"],
          ])}
          ${selectField("settings.translator", "Engine", [
            ["auto", "Auto gratis"],
            ["mymemory", "MyMemory"],
            ["libre", "LibreTranslate"],
            ["local", "Local helper"],
          ])}
          ${inputField("settings.myMemoryEmail", "Email MyMemory optional", "email", "name@example.com")}
          ${inputField("settings.libreEndpoint", "LibreTranslate endpoint", "url", "https://libretranslate.example")}
          ${inputField("settings.libreKey", "LibreTranslate API key optional", "password", "")}
        </div>
      </section>
    `;
  }

  function renderProfile() {
    return `
      <section class="form-section">
        <div class="section-head">
          <div>
            <h2>Profil</h2>
          </div>
        </div>
        <div class="grid">
          ${inputField("profile.fullName", "Nama sumber", "text", "Dhimas Satria")}
          ${inputField("profile.fullNameJa", "Nama untuk dokumen Jepang", "text", "ディマス・サトリア")}
          ${inputField("profile.furigana", "フリガナ", "text", "ディマス・サトリア")}
          ${inputField("profile.birthDate", "Tanggal lahir", "date", "")}
          ${inputField("profile.phone", "Telepon", "tel", "+62...")}
          ${inputField("profile.email", "Email", "email", "name@example.com")}
          ${textPair("Kewarganegaraan", "profile.nationality", "profile.nationalityJa", 1)}
          ${textPair("Alamat", "profile.address", "profile.addressJa", 2)}
          ${textPair("Stasiun terdekat", "profile.station", "profile.stationJa", 1)}
          ${textPair("Status visa", "profile.visaStatus", "profile.visaStatusJa", 1)}
          ${textPair("Posisi target", "profile.targetRole", "profile.targetRoleJa", 1)}
          ${textPair("Ketersediaan mulai kerja", "profile.availability", "profile.availabilityJa", 1)}
          <div class="field">
            <label>Foto 3x4</label>
            <input type="file" accept="image/*" data-action="photo" />
          </div>
        </div>
      </section>
    `;
  }

  function renderHistory() {
    const entries = state.resume.history
      .map(
        (item, index) => `
          <div class="entry">
            <div class="entry-head">
              <span class="entry-title">Riwayat ${index + 1}</span>
              <button type="button" class="small danger" data-action="remove-history" data-index="${index}">Hapus</button>
            </div>
            <div class="grid">
              ${inputField(`resume.history.${index}.year`, "Tahun", "number", "2026")}
              ${inputField(`resume.history.${index}.month`, "Bulan", "number", "4")}
              ${selectField(`resume.history.${index}.type`, "Jenis", [
                ["education", "学歴 / Pendidikan"],
                ["work", "職歴 / Kerja"],
                ["other", "その他 / Lainnya"],
              ])}
              ${textPair("Instansi / perusahaan", `resume.history.${index}.title`, `resume.history.${index}.titleJa`, 1)}
              ${textPair("Detail", `resume.history.${index}.detail`, `resume.history.${index}.detailJa`, 2)}
            </div>
          </div>
        `
      )
      .join("");

    return `
      <section class="form-section">
        <div class="section-head">
          <div>
            <h2>学歴・職歴</h2>
          </div>
          <button type="button" class="small" data-action="add-history">Tambah</button>
        </div>
        ${entries}
      </section>
    `;
  }

  function renderResumeText() {
    return `
      <section class="form-section">
        <div class="section-head">
          <div>
            <h2>履歴書 Detail</h2>
          </div>
        </div>
        <div class="grid one">
          ${textPair("免許・資格 / Lisensi", "resume.licenses", "resume.licensesJa", 3)}
          ${textPair("志望動機 / Motivasi", "resume.motivation", "resume.motivationJa", 4)}
          ${textPair("自己PR", "resume.selfPr", "resume.selfPrJa", 4)}
          ${textPair("本人希望欄 / Preferensi", "resume.requests", "resume.requestsJa", 3)}
        </div>
      </section>
    `;
  }

  function renderCareer() {
    const jobs = state.cv.experiences
      .map(
        (item, index) => `
          <div class="entry">
            <div class="entry-head">
              <span class="entry-title">職務経歴 ${index + 1}</span>
              <button type="button" class="small danger" data-action="remove-experience" data-index="${index}">Hapus</button>
            </div>
            <div class="grid">
              ${inputField(`cv.experiences.${index}.period`, "Periode", "text", "2022年4月 - 2025年3月")}
              ${textPair("Perusahaan", `cv.experiences.${index}.company`, `cv.experiences.${index}.companyJa`, 1)}
              ${textPair("Jabatan", `cv.experiences.${index}.role`, `cv.experiences.${index}.roleJa`, 1)}
              ${textPair("Tugas utama", `cv.experiences.${index}.tasks`, `cv.experiences.${index}.tasksJa`, 3)}
              ${textPair("Pencapaian", `cv.experiences.${index}.achievements`, `cv.experiences.${index}.achievementsJa`, 3)}
              ${textPair("Tools / teknologi", `cv.experiences.${index}.tech`, `cv.experiences.${index}.techJa`, 2)}
            </div>
          </div>
        `
      )
      .join("");

    return `
      <section class="form-section">
        <div class="section-head">
          <div>
            <h2>職務経歴書</h2>
          </div>
          <button type="button" class="small" data-action="add-experience">Tambah</button>
        </div>
        <div class="grid one">
          ${textPair("職務要約 / Ringkasan karier", "cv.summary", "cv.summaryJa", 4)}
          ${textPair("活かせる経験・スキル", "cv.skills", "cv.skillsJa", 4)}
          ${textPair("語学", "cv.languages", "cv.languagesJa", 3)}
        </div>
        ${jobs}
      </section>
    `;
  }

  function inputField(path, label, type = "text", placeholder = "") {
    const value = getPath(path) ?? "";
    return `
      <div class="field">
        <label>${escapeHtml(label)}</label>
        <input data-path="${attr(path)}" type="${attr(type)}" value="${attr(value)}" placeholder="${attr(placeholder)}" />
      </div>
    `;
  }

  function textareaField(path, label, rows = 3) {
    const value = getPath(path) ?? "";
    return `
      <div class="field">
        <label>${escapeHtml(label)}</label>
        <textarea data-path="${attr(path)}" rows="${attr(rows)}">${escapeHtml(value)}</textarea>
      </div>
    `;
  }

  function textPair(label, sourcePath, jaPath, rows = 2) {
    return `
      <div class="split-pair">
        ${textareaField(sourcePath, `${label} - source`, rows)}
        ${textareaField(jaPath, `${label} - 日本語`, rows)}
      </div>
    `;
  }

  function selectField(path, label, options) {
    const value = getPath(path) ?? "";
    const opts = options
      .map(([key, text]) => `<option value="${attr(key)}" ${key === value ? "selected" : ""}>${escapeHtml(text)}</option>`)
      .join("");
    return `
      <div class="field">
        <label>${escapeHtml(label)}</label>
        <select data-path="${attr(path)}">${opts}</select>
      </div>
    `;
  }

  app.addEventListener("input", (event) => {
    const target = event.target;
    if (!target.dataset.path) return;
    setPath(target.dataset.path, target.value);
    saveState();
    statusMessage = "Draft tersimpan otomatis di browser.";
    renderPreview();
  });

  app.addEventListener("change", (event) => {
    const target = event.target;
    if (target.dataset.action === "photo" && target.files && target.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        state.profile.photo = String(reader.result || "");
        saveState();
        renderPreview();
      };
      reader.readAsDataURL(target.files[0]);
    }
  });

  app.addEventListener("click", async (event) => {
    const button = event.target.closest("button");
    if (!button || !button.dataset.action) return;
    const action = button.dataset.action;

    if (action === "translate") return translateMissing();
    if (action === "copy-source-ja") return copySourceToJapanese();
    if (action === "word") return downloadWord();
    if (action === "pdf") return window.print();
    if (action === "sample") return loadSample();

    if (action === "add-history") {
      state.resume.history.push({ year: "", month: "", type: "work", title: "", titleJa: "", detail: "", detailJa: "" });
      saveState();
      return renderApp();
    }

    if (action === "remove-history") {
      const index = Number(button.dataset.index);
      state.resume.history.splice(index, 1);
      if (state.resume.history.length === 0) {
        state.resume.history.push({ year: "", month: "", type: "work", title: "", titleJa: "", detail: "", detailJa: "" });
      }
      saveState();
      return renderApp();
    }

    if (action === "add-experience") {
      state.cv.experiences.push({
        period: "",
        company: "",
        companyJa: "",
        role: "",
        roleJa: "",
        tasks: "",
        tasksJa: "",
        achievements: "",
        achievementsJa: "",
        tech: "",
        techJa: "",
      });
      saveState();
      return renderApp();
    }

    if (action === "remove-experience") {
      const index = Number(button.dataset.index);
      state.cv.experiences.splice(index, 1);
      if (state.cv.experiences.length === 0) {
        state.cv.experiences.push({
          period: "",
          company: "",
          companyJa: "",
          role: "",
          roleJa: "",
          tasks: "",
          tasksJa: "",
          achievements: "",
          achievementsJa: "",
          tech: "",
          techJa: "",
        });
      }
      saveState();
      return renderApp();
    }
  });

  function collectTranslatable() {
    const jobs = [
      ["profile.nationality", "profile.nationalityJa"],
      ["profile.address", "profile.addressJa"],
      ["profile.station", "profile.stationJa"],
      ["profile.visaStatus", "profile.visaStatusJa"],
      ["profile.targetRole", "profile.targetRoleJa"],
      ["profile.availability", "profile.availabilityJa"],
      ["resume.licenses", "resume.licensesJa"],
      ["resume.motivation", "resume.motivationJa"],
      ["resume.selfPr", "resume.selfPrJa"],
      ["resume.requests", "resume.requestsJa"],
      ["cv.summary", "cv.summaryJa"],
      ["cv.skills", "cv.skillsJa"],
      ["cv.languages", "cv.languagesJa"],
    ];

    state.resume.history.forEach((_, index) => {
      jobs.push([`resume.history.${index}.title`, `resume.history.${index}.titleJa`]);
      jobs.push([`resume.history.${index}.detail`, `resume.history.${index}.detailJa`]);
    });

    state.cv.experiences.forEach((_, index) => {
      jobs.push([`cv.experiences.${index}.company`, `cv.experiences.${index}.companyJa`]);
      jobs.push([`cv.experiences.${index}.role`, `cv.experiences.${index}.roleJa`]);
      jobs.push([`cv.experiences.${index}.tasks`, `cv.experiences.${index}.tasksJa`]);
      jobs.push([`cv.experiences.${index}.achievements`, `cv.experiences.${index}.achievementsJa`]);
      jobs.push([`cv.experiences.${index}.tech`, `cv.experiences.${index}.techJa`]);
    });

    return jobs.map(([sourcePath, jaPath]) => ({
      sourcePath,
      jaPath,
      source: String(getPath(sourcePath) || "").trim(),
      ja: String(getPath(jaPath) || "").trim(),
    }));
  }

  function scanQuality() {
    if (state.settings.sourceLang === "ja") return { missing: 0, check: 0 };
    return collectTranslatable().reduce(
      (acc, item) => {
        if (item.source && !item.ja) acc.missing += 1;
        if (item.source && item.ja && !hasJapanese(item.ja)) acc.check += 1;
        return acc;
      },
      { missing: 0, check: 0 }
    );
  }

  function hasJapanese(text) {
    return /[\u3040-\u30ff\u3400-\u9fff]/.test(text);
  }

  async function translateMissing() {
    const jobs = collectTranslatable().filter((item) => item.source && !item.ja);
    if (jobs.length === 0) {
      statusMessage = "Tidak ada field Jepang yang kosong.";
      return renderPreview();
    }

    busy = true;
    renderApp();
    for (let i = 0; i < jobs.length; i += 1) {
      const job = jobs[i];
      statusMessage = `Translate ${i + 1}/${jobs.length}: ${job.sourcePath}`;
      renderPreview();
      const translated = await translateText(job.source);
      setPath(job.jaPath, translated);
      const field = app.querySelector(`[data-path="${job.jaPath}"]`);
      if (field) field.value = translated;
      saveState();
      renderPreview();
    }
    busy = false;
    statusMessage = "Translate selesai. Cek ulang field bertanda perlu cek.";
    renderApp();
  }

  function copySourceToJapanese() {
    collectTranslatable().forEach((item) => {
      if (item.source) setPath(item.jaPath, item.source);
    });
    saveState();
    statusMessage = "Source disalin ke field Jepang.";
    renderApp();
  }

  async function translateText(text) {
    const source = state.settings.sourceLang;
    if (source === "ja") return text;
    const provider = state.settings.translator;

    if (provider === "auto" || provider === "mymemory") {
      try {
        return await translateMyMemory(text, source);
      } catch (error) {
        console.warn("MyMemory failed", error);
      }
    }

    if ((provider === "auto" && state.settings.libreEndpoint.trim()) || provider === "libre") {
      try {
        return await translateLibre(text, source);
      } catch (error) {
        console.warn("LibreTranslate failed", error);
      }
    }

    return localDraft(text);
  }

  async function translateMyMemory(text, source) {
    const chunks = splitForMyMemory(text);
    const translated = [];
    for (const chunk of chunks) {
      const url = new URL("https://api.mymemory.translated.net/get");
      url.searchParams.set("q", chunk);
      url.searchParams.set("langpair", `${source}|ja`);
      if (state.settings.myMemoryEmail.trim()) {
        url.searchParams.set("de", state.settings.myMemoryEmail.trim());
      }
      const response = await fetch(url.toString(), { method: "GET" });
      if (!response.ok) throw new Error(`MyMemory HTTP ${response.status}`);
      const data = await response.json();
      if (data.responseStatus && Number(data.responseStatus) >= 400) {
        throw new Error(data.responseDetails || "MyMemory rejected request");
      }
      translated.push(decodeHtml(data.responseData?.translatedText || ""));
    }
    return translated.join("\n").trim() || localDraft(text);
  }

  async function translateLibre(text, source) {
    const endpoint = state.settings.libreEndpoint.trim().replace(/\/+$/, "");
    if (!endpoint) throw new Error("LibreTranslate endpoint kosong");
    const body = {
      q: text,
      source,
      target: "ja",
      format: "text",
    };
    if (state.settings.libreKey.trim()) body.api_key = state.settings.libreKey.trim();
    const response = await fetch(`${endpoint}/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`LibreTranslate HTTP ${response.status}`);
    const data = await response.json();
    return String(data.translatedText || "").trim() || localDraft(text);
  }

  function splitForMyMemory(text) {
    const maxBytes = 450;
    const lines = text.split(/\n+/).flatMap((line) => line.split(/(?<=[.!?。！？])\s+/));
    const chunks = [];
    let current = "";
    lines.forEach((line) => {
      const candidate = current ? `${current}\n${line}` : line;
      if (byteLength(candidate) <= maxBytes) {
        current = candidate;
        return;
      }
      if (current) chunks.push(current);
      if (byteLength(line) <= maxBytes) {
        current = line;
        return;
      }
      for (let i = 0; i < line.length; i += 160) {
        chunks.push(line.slice(i, i + 160));
      }
      current = "";
    });
    if (current) chunks.push(current);
    return chunks.length ? chunks : [text];
  }

  function byteLength(text) {
    return new TextEncoder().encode(text).length;
  }

  function decodeHtml(text) {
    const area = document.createElement("textarea");
    area.innerHTML = text;
    return area.value;
  }

  function localDraft(text) {
    if (hasJapanese(text)) return text;
    const lower = text.toLowerCase();
    const hits = [];
    termDictionary.forEach(([patterns, japanese]) => {
      if (patterns.some((pattern) => lower.includes(pattern)) && !hits.includes(japanese)) {
        hits.push(japanese);
      }
    });
    if (hits.length > 0 && text.length <= 140) {
      return `${hits.join("、")}（内容を確認してください）`;
    }
    return `${text}\n（日本語訳を確認してください）`;
  }

  function renderDocuments() {
    return `${renderRirekisho()}${renderCv()}`;
  }

  function ja(jaPath, sourcePath = "") {
    const jaValue = String(getPath(jaPath) || "").trim();
    if (jaValue) return jaValue;
    return sourcePath ? String(getPath(sourcePath) || "").trim() : "";
  }

  function renderRirekisho() {
    const history = state.resume.history.filter((item) =>
      [item.year, item.month, item.title, item.titleJa, item.detail, item.detailJa].some(Boolean)
    );
    const paddedHistory = history.slice(0, 12);
    while (paddedHistory.length < 10) paddedHistory.push({});

    const name = state.profile.fullNameJa || state.profile.fullName || "";
    const photo = state.profile.photo
      ? `<img src="${attr(state.profile.photo)}" alt="証明写真" />`
      : "<span>証明写真</span>";

    return `
      <section class="a4">
        <div class="doc-top">
          <h2>履歴書</h2>
          <div class="doc-date">作成日 ${formatJapaneseDate(today)}</div>
        </div>
        <table class="resume-table">
          <tbody>
            <tr>
              <th class="resume-label">フリガナ</th>
              <td colspan="3">${escapeHtml(state.profile.furigana)}</td>
              <td rowspan="4" class="photo-cell"><div class="photo-box">${photo}</div></td>
            </tr>
            <tr>
              <th>氏名</th>
              <td colspan="3" class="name-cell">${escapeHtml(name)}</td>
            </tr>
            <tr>
              <th>生年月日</th>
              <td>${escapeHtml(formatJapaneseDateInput(state.profile.birthDate))}</td>
              <th class="resume-label">国籍</th>
              <td>${escapeHtml(ja("profile.nationalityJa", "profile.nationality"))}</td>
            </tr>
            <tr>
              <th>電話</th>
              <td>${escapeHtml(state.profile.phone)}</td>
              <th>Email</th>
              <td>${escapeHtml(state.profile.email)}</td>
            </tr>
            <tr>
              <th>現住所</th>
              <td colspan="4">${escapeHtml(ja("profile.addressJa", "profile.address"))}</td>
            </tr>
            <tr>
              <th>最寄駅</th>
              <td>${escapeHtml(ja("profile.stationJa", "profile.station"))}</td>
              <th>在留資格</th>
              <td colspan="2">${escapeHtml(ja("profile.visaStatusJa", "profile.visaStatus"))}</td>
            </tr>
            <tr>
              <th>希望職種</th>
              <td colspan="2">${escapeHtml(ja("profile.targetRoleJa", "profile.targetRole"))}</td>
              <th>入社可能時期</th>
              <td>${escapeHtml(ja("profile.availabilityJa", "profile.availability"))}</td>
            </tr>
          </tbody>
        </table>

        <div class="doc-block">
          <h3>学歴・職歴</h3>
          <table class="history-table">
            <thead>
              <tr><th class="year-col">年</th><th class="month-col">月</th><th class="type-col">区分</th><th>内容</th></tr>
            </thead>
            <tbody>
              ${paddedHistory
                .map(
                  (item) => `
                    <tr>
                      <td>${escapeHtml(item.year || "")}</td>
                      <td>${escapeHtml(item.month || "")}</td>
                      <td>${escapeHtml(typeLabels[item.type] || "")}</td>
                      <td>${escapeHtml(composeLine(item.titleJa || item.title, item.detailJa || item.detail))}</td>
                    </tr>
                  `
                )
                .join("")}
            </tbody>
          </table>
        </div>

        <div class="doc-block">
          <h3>免許・資格</h3>
          <div class="box-text">${escapeHtml(ja("resume.licensesJa", "resume.licenses"))}</div>
        </div>

        <div class="doc-block">
          <h3>志望動機</h3>
          <div class="box-text">${escapeHtml(ja("resume.motivationJa", "resume.motivation"))}</div>
        </div>

        <div class="doc-block">
          <h3>自己PR</h3>
          <div class="box-text">${escapeHtml(ja("resume.selfPrJa", "resume.selfPr"))}</div>
        </div>

        <div class="doc-block">
          <h3>本人希望欄</h3>
          <div class="box-text">${escapeHtml(ja("resume.requestsJa", "resume.requests"))}</div>
        </div>
      </section>
    `;
  }

  function renderCv() {
    const name = state.profile.fullNameJa || state.profile.fullName || "";
    const jobs = state.cv.experiences.filter((item) =>
      [item.period, item.company, item.companyJa, item.role, item.roleJa, item.tasks, item.tasksJa].some(Boolean)
    );

    return `
      <section class="a4">
        <h2 class="cv-title">職務経歴書</h2>
        <div class="cv-meta">${escapeHtml(formatJapaneseDate(today))}<br />氏名: ${escapeHtml(name)}</div>

        <div class="doc-block">
          <h3>職務要約</h3>
          <div class="box-text">${escapeHtml(ja("cv.summaryJa", "cv.summary"))}</div>
        </div>

        <div class="doc-block">
          <h3>活かせる経験・スキル</h3>
          <div class="box-text">${escapeHtml(ja("cv.skillsJa", "cv.skills"))}</div>
        </div>

        <div class="doc-block">
          <h3>語学</h3>
          <div class="box-text">${escapeHtml(ja("cv.languagesJa", "cv.languages"))}</div>
        </div>

        <div class="doc-block">
          <h3>職務経歴</h3>
          ${
            jobs.length
              ? jobs
                  .map(
                    (job) => `
                      <div class="job">
                        <div class="job-head">
                          <div>${escapeHtml(job.period || "")}</div>
                          <div>${escapeHtml(composeLine(job.companyJa || job.company, job.roleJa || job.role))}</div>
                        </div>
                        <div class="job-body">
                          <div><strong>業務内容</strong><br /><span class="compact-text">${escapeHtml(job.tasksJa || job.tasks || "")}</span></div>
                          <div><strong>実績</strong><br /><span class="compact-text">${escapeHtml(job.achievementsJa || job.achievements || "")}</span></div>
                          <div><strong>使用技術</strong><br /><span class="compact-text">${escapeHtml(job.techJa || job.tech || "")}</span></div>
                        </div>
                      </div>
                    `
                  )
                  .join("")
              : `<div class="box-text"></div>`
          }
        </div>
      </section>
    `;
  }

  function composeLine(primary, secondary) {
    const left = String(primary || "").trim();
    const right = String(secondary || "").trim();
    if (left && right) return `${left} - ${right}`;
    return left || right || "";
  }

  function formatJapaneseDateInput(value) {
    if (!value) return "";
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return formatJapaneseDate(date);
  }

  function formatJapaneseDate(date) {
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
  }

  function downloadWord() {
    const html = `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <style>${wordStyles()}</style>
        </head>
        <body>${renderDocuments()}</body>
      </html>
    `;
    const blob = new Blob(["\ufeff", html], { type: "application/msword;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `rirekisho-${dateSlug()}.doc`;
    document.body.appendChild(link);
    link.click();
    URL.revokeObjectURL(link.href);
    link.remove();
  }

  function dateSlug() {
    return today.toISOString().slice(0, 10);
  }

  function wordStyles() {
    return `
      body { font-family: "Yu Gothic", "Meiryo", sans-serif; color: #111; }
      .a4 { page-break-after: always; width: 180mm; font-size: 10.5pt; line-height: 1.45; }
      .a4:last-child { page-break-after: auto; }
      .doc-top { display: block; text-align: center; }
      .doc-top h2, .cv-title { text-align: center; font-size: 22pt; margin: 0 0 8px; }
      .doc-date, .cv-meta { text-align: right; font-size: 9pt; }
      table { border-collapse: collapse; width: 100%; table-layout: fixed; }
      th, td { border: 1px solid #111; padding: 5px 6px; vertical-align: top; }
      th { background: #f5f5f5; font-weight: bold; text-align: left; }
      .photo-box { width: 28mm; height: 36mm; border: 1px solid #111; text-align: center; overflow: hidden; }
      .photo-box img { width: 28mm; height: 36mm; object-fit: cover; }
      .doc-block { margin-top: 10px; }
      .doc-block h3 { font-size: 11pt; margin: 0 0 4px; }
      .box-text { border: 1px solid #111; min-height: 25mm; padding: 7px; white-space: pre-wrap; }
      .job { border: 1px solid #111; margin-top: 8px; }
      .job-head { border-bottom: 1px solid #111; font-weight: bold; padding: 5px; }
      .job-body { padding: 7px; }
      .compact-text { white-space: pre-wrap; }
    `;
  }

  function loadSample() {
    state = mergeDeep(clone(emptyState), {
      settings: { sourceLang: "id", translator: "auto" },
      profile: {
        fullName: "Dhimas Satria",
        fullNameJa: "ディマス・サトリア",
        furigana: "ディマス・サトリア",
        birthDate: "1998-04-12",
        nationality: "Indonesia",
        nationalityJa: "インドネシア",
        address: "Jakarta Selatan, Indonesia",
        addressJa: "インドネシア ジャカルタ Selatan",
        phone: "+62 812 0000 0000",
        email: "dhimas@example.com",
        station: "Online interview available",
        stationJa: "オンライン面接対応可",
        visaStatus: "Perlu sponsorship visa kerja",
        visaStatusJa: "就労ビザのスポンサーが必要です",
        targetRole: "Backend developer",
        targetRoleJa: "バックエンドエンジニア",
        availability: "Bisa mulai satu bulan setelah penawaran kerja",
        availabilityJa: "内定後1か月で入社可能です",
      },
      resume: {
        history: [
          {
            year: "2016",
            month: "7",
            type: "education",
            title: "Universitas Indonesia",
            titleJa: "インドネシア大学",
            detail: "Sarjana Ilmu Komputer",
            detailJa: "コンピュータサイエンス学士課程 入学",
          },
          {
            year: "2020",
            month: "8",
            type: "education",
            title: "Universitas Indonesia",
            titleJa: "インドネシア大学",
            detail: "Lulus Sarjana Ilmu Komputer",
            detailJa: "コンピュータサイエンス学士課程 卒業",
          },
          {
            year: "2020",
            month: "9",
            type: "work",
            title: "PT Contoh Teknologi",
            titleJa: "PT Contoh Teknologi 入社",
            detail: "Backend Developer",
            detailJa: "バックエンドエンジニアとして勤務",
          },
        ],
        licenses: "JLPT N3, TOEIC 820",
        licensesJa: "日本語能力試験 N3\nTOEIC 820点",
        motivation: "Saya ingin mengembangkan sistem yang stabil untuk pengguna Jepang dan Asia Tenggara.",
        motivationJa: "日本および東南アジアのユーザーに向けて、安定したシステム開発に貢献したいと考えております。",
        selfPr: "Saya kuat dalam pemecahan masalah, komunikasi tim, dan perbaikan performa backend.",
        selfPrJa: "課題解決、チーム内コミュニケーション、バックエンド性能改善を強みとしています。",
        requests: "Saya terbuka untuk kerja hybrid dan relokasi setelah visa selesai.",
        requestsJa: "ビザ取得後の転居およびハイブリッド勤務に対応可能です。",
      },
      cv: {
        summary:
          "Backend developer dengan pengalaman 4 tahun membangun API, sistem pembayaran, dan integrasi data.",
        summaryJa:
          "API、決済システム、データ連携の開発に4年の経験を持つバックエンドエンジニアです。",
        skills: "Node.js, PostgreSQL, Redis, Docker, REST API, monitoring, performance tuning",
        skillsJa: "Node.js / PostgreSQL / Redis / Docker / REST API / 監視 / パフォーマンス改善",
        languages: "Bahasa Indonesia: native\nEnglish: business\nJapanese: JLPT N3",
        languagesJa: "インドネシア語: ネイティブ\n英語: ビジネスレベル\n日本語: JLPT N3",
        experiences: [
          {
            period: "2020年9月 - 2025年4月",
            company: "PT Contoh Teknologi",
            companyJa: "PT Contoh Teknologi",
            role: "Backend Developer",
            roleJa: "バックエンドエンジニア",
            tasks: "Mendesain API, mengelola database PostgreSQL, dan memperbaiki performa layanan transaksi.",
            tasksJa:
              "API設計、PostgreSQLデータベース運用、取引サービスのパフォーマンス改善を担当しました。",
            achievements:
              "Mengurangi waktu respons endpoint utama dari 900 ms menjadi 220 ms dan menurunkan error rate produksi.",
            achievementsJa:
              "主要エンドポイントの応答時間を900msから220msへ短縮し、本番環境のエラー率を低減しました。",
            tech: "Node.js, TypeScript, PostgreSQL, Redis, Docker",
            techJa: "Node.js、TypeScript、PostgreSQL、Redis、Docker",
          },
        ],
      },
    });
    saveState();
    statusMessage = "Sample dimuat.";
    renderApp();
  }

  renderApp();
})();
