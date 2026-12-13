(() => {
  const $ = (id) => document.getElementById(id);

  const cfg = window.HASEEB_CONFIG || {};
  const SUPABASE_URL = cfg.SUPABASE_URL || "";
  const SUPABASE_ANON_KEY = cfg.SUPABASE_ANON_KEY || "";
  const STORAGE_BUCKET = cfg.STORAGE_BUCKET || "media";

  let db = null;
  if (window.supabase && SUPABASE_URL && SUPABASE_ANON_KEY) {
    db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }

  const loginView = $("loginView");
  const dashboardView = $("dashboardView");
  const logoutBtn = $("logoutBtn");

  const loginForm = $("loginForm");
  const loginStatus = $("loginStatus");

  const settingsForm = $("settingsForm");
  const settingsStatus = $("settingsStatus");
  const heroPortraitFileInput = $("heroPortraitFile");
  const heroPortraitPreview = $("heroPortraitPreview");
  const heroPortraitUrlInput = $("heroPortraitUrlInput");

  const workForm = $("workForm");
  const formHeading = $("formHeading");
  const cancelEditBtn = $("cancelEditBtn");
  const saveWorkBtn = $("saveWorkBtn");
  const resetWorkBtn = $("resetWorkBtn");
  const formStatus = $("formStatus");

  const mediaTypeSelect = $("mediaType");
  const youtubeGroup = $("youtubeGroup");
  const videoUploadGroup = $("videoUploadGroup");
  const imageGroup = $("imageGroup");

  const imageFileInput = $("imageFile");
  const imagePreview = $("imagePreview");
  const thumbFileInput = $("thumbFile");
  const thumbPreview = $("thumbPreview");

  const filterCategory = $("filterCategory");
  const filterStatus = $("filterStatus");
  const refreshWorksBtn = $("refreshWorksBtn");
  const listStatus = $("listStatus");
  const workList = $("workList");

  const refreshBriefsBtn = $("refreshBriefsBtn");
  const briefsStatus = $("briefsStatus");
  const briefsList = $("briefsList");

  let allWorks = [];
  let editingId = null;

  function setStatus(el, msg, type = "") {
    if (!el) return;
    el.textContent = msg;
    el.className = type ? `status ${type}` : "status";
  }

  function isValidUrl(val) {
    if (!val || typeof val !== "string") return false;
    try {
      const u = new URL(val.trim());
      return u.protocol === "https:" || u.protocol === "http:";
    } catch {
      return false;
    }
  }

  function getYouTubeId(url) {
    if (!url || typeof url !== "string") return "";
    try {
      const u = new URL(url.trim());
      const host = u.hostname.toLowerCase();
      if (host === "youtu.be" || host === "www.youtu.be") {
        return u.pathname.split("/").filter(Boolean)[0] || "";
      }
      if (host.includes("youtube.com") || host.includes("youtube-nocookie.com")) {
        if (u.pathname === "/watch") return u.searchParams.get("v") || "";
        const parts = u.pathname.split("/").filter(Boolean);
        if (["embed", "shorts", "live"].includes(parts[0])) return parts[1] || "";
      }
      return "";
    } catch {
      return "";
    }
  }

  function getPreviewThumb(w) {
    if (w.thumbnail_url && isValidUrl(w.thumbnail_url)) return w.thumbnail_url.trim();
    const ytId = getYouTubeId(w.media_url || "");
    if (ytId) return `https://img.youtube.com/vi/${encodeURIComponent(ytId)}/hqdefault.jpg`;
    if (w.media_type === "image" && w.media_url && isValidUrl(w.media_url)) return w.media_url.trim();
    return "";
  }

  function toggleMediaFields() {
    const type = mediaTypeSelect?.value || "youtube";
    youtubeGroup?.classList.toggle("hidden", type !== "youtube");
    videoUploadGroup?.classList.toggle("hidden", type !== "video");
    imageGroup?.classList.toggle("hidden", type !== "image");
  }

  mediaTypeSelect?.addEventListener("change", toggleMediaFields);
  toggleMediaFields();

  function bindFilePreview(inputEl, imgEl) {
    inputEl?.addEventListener("change", () => {
      const file = inputEl.files?.[0];
      if (!file || !imgEl) {
        imgEl?.classList.add("hidden");
        return;
      }
      imgEl.src = URL.createObjectURL(file);
      imgEl.classList.remove("hidden");
    });
  }

  bindFilePreview(heroPortraitFileInput, heroPortraitPreview);
  bindFilePreview(imageFileInput, imagePreview);
  bindFilePreview(thumbFileInput, thumbPreview);

  async function uploadToStorage(file, folder) {
    if (!db) throw new Error("Supabase is not configured.");
    const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await db.storage.from(STORAGE_BUCKET).upload(path, file, {
      cacheControl: "3600",
      upsert: false
    });
    if (error) throw error;
    const { data } = db.storage.from(STORAGE_BUCKET).getPublicUrl(path);
    return data.publicUrl;
  }

  async function loadSettings() {
    if (!db) return;
    try {
      const { data, error } = await db.from("site_settings").select("*").eq("id", 1).maybeSingle();
      if (error) throw error;
      if (!data) return;
      if (data.hero_title && $("heroTitleInput")) $("heroTitleInput").value = data.hero_title;
      if (data.hero_subtitle && $("heroSubtitleInput")) $("heroSubtitleInput").value = data.hero_subtitle;
      if (data.hero_description && $("heroDescInput")) $("heroDescInput").value = data.hero_description;
      if (data.about_text && $("aboutTextInput")) $("aboutTextInput").value = data.about_text;

      const existingPortrait = data.hero_image_url || data.showreel_url || "";
      if (existingPortrait && heroPortraitUrlInput) {
        heroPortraitUrlInput.value = existingPortrait;
        if (heroPortraitPreview && isValidUrl(existingPortrait)) {
          heroPortraitPreview.src = existingPortrait;
          heroPortraitPreview.classList.remove("hidden");
        }
      }
    } catch (err) {
      setStatus(settingsStatus, err?.message || "Could not load site settings.", "err");
    }
  }

  settingsForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!db) return;
    setStatus(settingsStatus, "Saving settings...");
    try {
      let portraitUrl = heroPortraitUrlInput?.value.trim() || "";
      const portraitFile = heroPortraitFileInput?.files?.[0];
      if (portraitFile) {
        portraitUrl = await uploadToStorage(portraitFile, "hero");
        if (heroPortraitUrlInput) heroPortraitUrlInput.value = portraitUrl;
        if (heroPortraitPreview) {
          heroPortraitPreview.src = portraitUrl;
          heroPortraitPreview.classList.remove("hidden");
        }
      }

      const basePayload = {
        id: 1,
        hero_title: $("heroTitleInput")?.value.trim() || "AHMED MAG",
        hero_subtitle: $("heroSubtitleInput")?.value.trim() || "CREATIVE DIRECTOR & EVENT MANAGER — PORTFOLIO 2026",
        hero_description: $("heroDescInput")?.value.trim() || "",
        about_text: $("aboutTextInput")?.value.trim() || "",
        updated_at: new Date().toISOString()
      };

      const { error } = await db
        .from("site_settings")
        .upsert({ ...basePayload, hero_image_url: portraitUrl || null }, { onConflict: "id" });

      if (error) {
        const { error: fallbackErr } = await db
          .from("site_settings")
          .upsert({ ...basePayload, showreel_url: portraitUrl }, { onConflict: "id" });
        if (fallbackErr) throw fallbackErr;
      }

      if (heroPortraitFileInput) heroPortraitFileInput.value = "";
      setStatus(settingsStatus, "Settings & portrait saved successfully.", "ok");
    } catch (err) {
      setStatus(settingsStatus, err?.message || "Failed to save settings.", "err");
    }
  });

  function resetWorkForm() {
    editingId = null;
    workForm?.reset();
    if (formHeading) formHeading.textContent = "ADD NEW WORK";
    if (saveWorkBtn) saveWorkBtn.textContent = "Save Work ↗";
    cancelEditBtn?.classList.add("hidden");
    imagePreview?.classList.add("hidden");
    thumbPreview?.classList.add("hidden");
    toggleMediaFields();
  }

  cancelEditBtn?.addEventListener("click", () => {
    resetWorkForm();
    setStatus(formStatus, "");
  });

  resetWorkBtn?.addEventListener("click", () => {
    resetWorkForm();
    setStatus(formStatus, "");
  });

  function startEditWork(w) {
    editingId = w.id;
    if (formHeading) formHeading.textContent = "EDIT WORK";
    if (saveWorkBtn) saveWorkBtn.textContent = "Update Work ↗";
    cancelEditBtn?.classList.remove("hidden");

    if ($("workTitle")) $("workTitle").value = w.title || "";
    if ($("workCategory")) $("workCategory").value = w.category || "commercials";
    if ($("mediaType")) $("mediaType").value = w.media_type || "youtube";
    if ($("sortOrder")) $("sortOrder").value = String(w.sort_order ?? 0);
    if ($("workDescription")) $("workDescription").value = w.description || "";
    if ($("isPublished")) $("isPublished").checked = Boolean(w.is_published);
    if ($("thumbUrl")) $("thumbUrl").value = w.thumbnail_url || "";

    toggleMediaFields();

    if (w.media_type === "youtube" && $("youtubeUrl")) {
      $("youtubeUrl").value = w.media_url || "";
    } else if (w.media_type === "video" && $("videoUrlFallback")) {
      $("videoUrlFallback").value = w.media_url || "";
    } else if (w.media_type === "image" && $("imageUrlFallback")) {
      $("imageUrlFallback").value = w.media_url || "";
    }

    workForm?.scrollIntoView({ behavior: "smooth" });
  }

  workForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!db) return;

    const title = $("workTitle")?.value.trim() || "";
    const category = $("workCategory")?.value || "commercials";
    const mediaType = $("mediaType")?.value || "youtube";
    const sortOrder = Number.parseInt($("sortOrder")?.value || "0", 10) || 0;
    const description = $("workDescription")?.value.trim() || null;
    const isPublished = Boolean($("isPublished")?.checked);

    if (!title) {
      setStatus(formStatus, "Project title is required.", "err");
      return;
    }

    if (saveWorkBtn) saveWorkBtn.disabled = true;
    setStatus(formStatus, "Saving work...");

    try {
      let mediaUrl = "";
      if (mediaType === "youtube") {
        mediaUrl = $("youtubeUrl")?.value.trim() || "";
        if (!mediaUrl || !getYouTubeId(mediaUrl)) {
          throw new Error("Please enter a valid YouTube video or Shorts URL.");
        }
      } else if (mediaType === "video") {
        const videoFile = $("videoFile")?.files?.[0];
        const fallbackVideoUrl = $("videoUrlFallback")?.value.trim() || "";
        if (videoFile) {
          mediaUrl = await uploadToStorage(videoFile, "videos");
        } else if (isValidUrl(fallbackVideoUrl)) {
          mediaUrl = fallbackVideoUrl;
        } else {
          throw new Error("Upload a video file or provide a valid video URL.");
        }
      } else if (mediaType === "image") {
        const imageFile = imageFileInput?.files?.[0];
        const fallbackImageUrl = $("imageUrlFallback")?.value.trim() || "";
        if (imageFile) {
          mediaUrl = await uploadToStorage(imageFile, "images");
        } else if (isValidUrl(fallbackImageUrl)) {
          mediaUrl = fallbackImageUrl;
        } else {
          throw new Error("Upload an image file or provide a valid image URL.");
        }
      }

      let thumbnailUrl = $("thumbUrl")?.value.trim() || "";
      const thumbFile = thumbFileInput?.files?.[0];
      if (thumbFile) {
        thumbnailUrl = await uploadToStorage(thumbFile, "thumbnails");
      }

      const payload = {
        title,
        category,
        media_type: mediaType,
        media_url: mediaUrl,
        thumbnail_url: thumbnailUrl || null,
        description,
        sort_order: sortOrder,
        is_published: isPublished
      };

      if (editingId) {
        const { error } = await db.from("works").update(payload).eq("id", editingId);
        if (error) throw error;
        setStatus(formStatus, "Work updated successfully.", "ok");
      } else {
        const { error } = await db.from("works").insert(payload);
        if (error) throw error;
        setStatus(formStatus, "Work published to portfolio.", "ok");
      }

      resetWorkForm();
      await loadWorks();
    } catch (err) {
      setStatus(formStatus, err?.message || "Failed to save work.", "err");
    } finally {
      if (saveWorkBtn) saveWorkBtn.disabled = false;
    }
  });

  function renderWorksList() {
    if (!workList) return;
    workList.replaceChildren();

    const catFilter = filterCategory?.value || "all";
    const pubFilter = filterStatus?.value || "all";

    const filtered = allWorks.filter((w) => {
      if (catFilter !== "all" && w.category !== catFilter) return false;
      if (pubFilter === "published" && !w.is_published) return false;
      if (pubFilter === "hidden" && w.is_published) return false;
      return true;
    });

    setStatus(listStatus, `Showing ${filtered.length} of ${allWorks.length} work(s).`);

    filtered.forEach((w) => {
      const item = document.createElement("div");
      item.className = "work-item";

      const left = document.createElement("div");
      left.className = "work-item-left";

      const thumbSrc = getPreviewThumb(w);
      if (thumbSrc) {
        const img = document.createElement("img");
        img.className = "work-thumb";
        img.src = thumbSrc;
        img.alt = w.title || "Thumbnail";
        left.appendChild(img);
      }

      const meta = document.createElement("div");
      meta.className = "work-meta";

      const badges = document.createElement("div");
      const catBadge = document.createElement("span");
      catBadge.className = "badge";
      catBadge.textContent = String(w.category || "work").toUpperCase();
      badges.appendChild(catBadge);

      if (!w.is_published) {
        const hidBadge = document.createElement("span");
        hidBadge.className = "badge hidden-badge";
        hidBadge.textContent = "HIDDEN";
        badges.appendChild(hidBadge);
      }

      const title = document.createElement("h3");
      title.textContent = w.title || "Untitled";

      meta.append(badges, title);
      left.appendChild(meta);

      const actions = document.createElement("div");
      actions.className = "work-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn secondary small";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => startEditWork(w));

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "btn secondary small";
      toggleBtn.textContent = w.is_published ? "Hide" : "Publish";
      toggleBtn.addEventListener("click", async () => {
        try {
          const { error } = await db
            .from("works")
            .update({ is_published: !w.is_published })
            .eq("id", w.id);
          if (error) throw error;
          await loadWorks();
        } catch (err) {
          setStatus(listStatus, err?.message || "Could not update status.", "err");
        }
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn danger small";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", async () => {
        if (!window.confirm(`Delete "${w.title}" permanently?`)) return;
        try {
          const { error } = await db.from("works").delete().eq("id", w.id);
          if (error) throw error;
          await loadWorks();
        } catch (err) {
          setStatus(listStatus, err?.message || "Could not delete work.", "err");
        }
      });

      actions.append(editBtn, toggleBtn, delBtn);
      item.append(left, actions);
      workList.appendChild(item);
    });
  }

  filterCategory?.addEventListener("change", renderWorksList);
  filterStatus?.addEventListener("change", renderWorksList);
  refreshWorksBtn?.addEventListener("click", loadWorks);

  async function loadWorks() {
    if (!db) return;
    setStatus(listStatus, "Loading works...");
    try {
      const { data, error } = await db
        .from("works")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      allWorks = data || [];
      renderWorksList();
    } catch (err) {
      setStatus(listStatus, err?.message || "Could not load works.", "err");
    }
  }

  async function loadBriefs() {
    if (!db || !briefsList) return;
    setStatus(briefsStatus, "Loading project briefs...");
    try {
      const { data, error } = await db
        .from("briefs")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;

      const list = data || [];
      briefsList.replaceChildren();
      setStatus(briefsStatus, list.length ? `${list.length} brief(s) received.` : "No project briefs yet.");

      list.forEach((b) => {
        const card = document.createElement("div");
        card.className = "brief-item";

        const info = document.createElement("div");
        const title = document.createElement("h3");
        title.textContent = `${b.client_name} — ${b.project_type}`;

        const sub = document.createElement("p");
        sub.style.color = "var(--muted)";
        sub.style.fontSize = "13px";
        sub.textContent = [
          b.company_or_agency,
          b.contact_info,
          b.shoot_dates ? `Timeline: ${b.shoot_dates}` : "",
          b.budget_range ? `Budget: ${b.budget_range}` : ""
        ]
          .filter(Boolean)
          .join(" · ");

        info.append(title, sub);

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn danger small";
        delBtn.textContent = "Delete";
        delBtn.addEventListener("click", async () => {
          if (!window.confirm(`Delete brief from "${b.client_name}"?`)) return;
          try {
            const { error: delErr } = await db.from("briefs").delete().eq("id", b.id);
            if (delErr) throw delErr;
            await loadBriefs();
          } catch (err) {
            setStatus(briefsStatus, err?.message || "Could not delete brief.", "err");
          }
        });

        const body = document.createElement("div");
        body.className = "brief-details";
        body.textContent = b.brief_details || "";

        card.append(info, delBtn, body);
        briefsList.appendChild(card);
      });
    } catch (err) {
      setStatus(briefsStatus, err?.message || "Could not load briefs.", "err");
    }
  }

  refreshBriefsBtn?.addEventListener("click", loadBriefs);

  function showDashboard(session) {
    const signedIn = Boolean(session);
    loginView?.classList.toggle("hidden", signedIn);
    dashboardView?.classList.toggle("hidden", !signedIn);
    logoutBtn?.classList.toggle("hidden", !signedIn);
    if (signedIn) {
      Promise.all([loadSettings(), loadWorks(), loadBriefs()]);
    }
  }

  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!db) {
      setStatus(loginStatus, "Configure Supabase in config.js first.", "err");
      return;
    }
    const email = $("loginEmail")?.value.trim() || "";
    const password = $("loginPassword")?.value || "";
    const submitBtn = loginForm.querySelector('button[type="submit"]');

    if (submitBtn) submitBtn.disabled = true;
    setStatus(loginStatus, "Signing in...");

    try {
      const { data, error } = await db.auth.signInWithPassword({ email, password });
      if (error) throw error;
      setStatus(loginStatus, "");
      showDashboard(data.session);
    } catch (err) {
      setStatus(loginStatus, err?.message || "Invalid email or password.", "err");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  logoutBtn?.addEventListener("click", async () => {
    if (!db) return;
    await db.auth.signOut();
    showDashboard(null);
  });

  if (db) {
    db.auth.getSession().then(({ data }) => {
      showDashboard(data?.session || null);
    });
    db.auth.onAuthStateChange((_event, session) => {
      showDashboard(session);
    });
  } else {
    setStatus(loginStatus, "Supabase is not configured in config.js.", "err");
  }
})();