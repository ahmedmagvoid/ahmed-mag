(() => {
  const $ = (id) => document.getElementById(id);

  // إيميل أحمد مجدي لاستقبال إشعارات البريف عبر FormSubmit (بعد تفعيله من البريد لأول مرة)
  const BRIEF_NOTIFY_EMAIL = "ahmed.magdy.elghandour@gmail.com";

  const topbar = $("topbar");
  const navToggle = $("navToggle");
  const mainNav = $("mainNav");
  const watchShowreelBtn = $("watchShowreelBtn");
  const heroMedia = $("heroMedia");
  const heroTitleEl = $("heroTitle");
  const heroSubtitleEl = $("heroSubtitle");
  const heroDescEl = $("heroDescription");
  const aboutTextEl = $("aboutText");

  const projectGrid = $("projectGrid");
  const workStatus = $("workStatus");
  const filterButtons = Array.from(document.querySelectorAll(".filter-btn"));

  const briefForm = $("briefForm");
  const briefStatus = $("briefStatus");

  const modal = $("mediaModal");
  const modalStage = $("modalStage");
  const modalClose = $("modalClose");

  const yearEl = $("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  function syncTopbar() {
    if (!topbar) return;
    topbar.classList.toggle("scrolled", window.scrollY > 24);
  }
  window.addEventListener("scroll", syncTopbar, { passive: true });
  syncTopbar();

  if (navToggle && mainNav) {
    navToggle.addEventListener("click", () => {
      const open = mainNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.textContent = open ? "CLOSE ✕" : "MENU +";
    });
    mainNav.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        mainNav.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.textContent = "MENU +";
      });
    });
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

  function getYouTubeEmbedUrl(url) {
    const id = getYouTubeId(url);
    if (!id) return "";
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
  }

  function getWorkThumbnail(w) {
    if (w.thumbnail_url && isValidUrl(w.thumbnail_url)) return w.thumbnail_url.trim();
    const ytId = getYouTubeId(w.media_url || "");
    if (ytId) return `https://img.youtube.com/vi/${encodeURIComponent(ytId)}/hqdefault.jpg`;
    if (w.media_type === "image" && w.media_url && isValidUrl(w.media_url)) {
      return w.media_url.trim();
    }
    return "";
  }

  function setHeroTitleFormatted(rawTitle) {
    if (!heroTitleEl) return;
    const clean = String(rawTitle || "AHMED MAG").trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    heroTitleEl.replaceChildren();
    if (parts.length >= 2) {
      const first = parts.slice(0, -1).join(" ");
      const last = parts[parts.length - 1];
      heroTitleEl.append(document.createTextNode(first + " "));
      const span = document.createElement("span");
      span.textContent = last;
      heroTitleEl.appendChild(span);
    } else {
      heroTitleEl.textContent = clean;
    }
  }

  let currentShowreelUrl = "";

  function applyHeroBackdrop(showreelUrl) {
    if (!heroMedia) return;
    heroMedia.replaceChildren();
    const ytId = getYouTubeId(showreelUrl || "");
    if (ytId) {
      const img = document.createElement("img");
      img.src = `https://img.youtube.com/vi/${encodeURIComponent(ytId)}/maxresdefault.jpg`;
      img.alt = "";
      img.loading = "eager";
      img.addEventListener(
        "error",
        () => {
          img.src = `https://img.youtube.com/vi/${encodeURIComponent(ytId)}/hqdefault.jpg`;
        },
        { once: true }
      );
      heroMedia.appendChild(img);
    } else if (showreelUrl && isValidUrl(showreelUrl)) {
      const vid = document.createElement("video");
      vid.src = showreelUrl.trim();
      vid.muted = true;
      vid.loop = true;
      vid.autoplay = true;
      vid.playsInline = true;
      heroMedia.appendChild(vid);
    }
  }

  function openMediaModal(item) {
    if (!modal || !modalStage) return;
    modalStage.replaceChildren();

    const mediaType = item.media_type || (getYouTubeId(item.media_url) ? "youtube" : "image");
    const url = (item.media_url || "").trim();

    if (mediaType === "youtube") {
      const embedUrl = getYouTubeEmbedUrl(url);
      if (!embedUrl) return;
      const iframe = document.createElement("iframe");
      iframe.src = embedUrl;
      iframe.title = item.title || "Showreel / Project video";
      iframe.allow =
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      modalStage.appendChild(iframe);
    } else if (mediaType === "video") {
      if (!isValidUrl(url)) return;
      const video = document.createElement("video");
      video.src = url;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      modalStage.appendChild(video);
    } else {
      if (!isValidUrl(url)) return;
      const img = document.createElement("img");
      img.src = url;
      img.alt = item.title || "Project frame";
      modalStage.appendChild(img);
    }

    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    modalClose?.focus();
  }

  function closeMediaModal() {
    if (!modal || !modalStage) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    modalStage.replaceChildren();
    document.body.style.overflow = "";
  }

  if (modalClose) modalClose.addEventListener("click", closeMediaModal);
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeMediaModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal?.classList.contains("open")) {
      closeMediaModal();
    }
  });

  let allWorks = [];
  let activeFilter = "all";

  function renderWorks() {
    if (!projectGrid) return;
    projectGrid.replaceChildren();

    const list =
      activeFilter === "all"
        ? allWorks
        : allWorks.filter((w) => String(w.category || "").toLowerCase() === activeFilter);

    if (!list.length) {
      if (workStatus) {
        workStatus.textContent =
          activeFilter === "all"
            ? "No published works yet. Add projects from the Admin Control Room."
            : `No published works in "${activeFilter}" yet.`;
      }
      return;
    }

    if (workStatus) {
      workStatus.textContent =
        activeFilter === "all"
          ? `Showing ${list.length} published project(s).`
          : `Showing ${list.length} project(s) in ${activeFilter}.`;
    }

    list.forEach((w) => {
      const card = document.createElement("article");
      card.className = "project-card";
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `Preview ${w.title || "project"}`);

      const thumbWrap = document.createElement("div");
      thumbWrap.className = "project-thumb";

      const thumbUrl = getWorkThumbnail(w);
      if (thumbUrl) {
        const img = document.createElement("img");
        img.src = thumbUrl;
        img.alt = w.title || "Project thumbnail";
        img.loading = "lazy";
        thumbWrap.appendChild(img);
      } else {
        const fallback = document.createElement("div");
        fallback.className = "thumb-fallback";
        fallback.textContent = String(w.media_type || "MEDIA").toUpperCase();
        thumbWrap.appendChild(fallback);
      }

      const sig = document.createElement("span");
      sig.className = "thumb-signature";
      sig.textContent = "Creative Director · Ahmed Mag";
      thumbWrap.appendChild(sig);

      const playBadge = document.createElement("span");
      playBadge.className = "play-badge";
      playBadge.textContent = w.media_type === "image" ? "VIEW ↗" : "PLAY ▶";
      thumbWrap.appendChild(playBadge);

      const body = document.createElement("div");
      body.className = "project-body";

      const cat = document.createElement("span");
      cat.className = "project-cat";
      cat.textContent = String(w.category || "work").toUpperCase();

      const title = document.createElement("h3");
      title.className = "project-title";
      title.textContent = w.title || "Untitled Project";

      body.append(cat, title);
      card.append(thumbWrap, body);

      const triggerOpen = () => openMediaModal(w);
      card.addEventListener("click", triggerOpen);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          triggerOpen();
        }
      });

      projectGrid.appendChild(card);
    });
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeFilter = btn.dataset.filter || "all";
      filterButtons.forEach((b) => {
        b.setAttribute("aria-pressed", String(b === btn));
      });
      renderWorks();
    });
  });

  const cfg = window.HASEEB_CONFIG || {};
  const SUPABASE_URL = cfg.SUPABASE_URL || "";
  const SUPABASE_ANON_KEY = cfg.SUPABASE_ANON_KEY || "";

  let db = null;
  if (window.supabase && SUPABASE_URL && SUPABASE_ANON_KEY) {
    db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }

  async function loadSiteSettings() {
    if (!db) return;
    try {
      const { data, error } = await db
        .from("site_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle();
      if (error || !data) return;

      if (data.hero_title) setHeroTitleFormatted(data.hero_title);
      if (data.hero_subtitle && heroSubtitleEl) heroSubtitleEl.textContent = data.hero_subtitle;
      if (data.hero_description && heroDescEl) heroDescEl.textContent = data.hero_description;
      if (data.about_text && aboutTextEl) aboutTextEl.textContent = data.about_text;
      if (data.showreel_url) {
        currentShowreelUrl = data.showreel_url.trim();
        applyHeroBackdrop(currentShowreelUrl);
      }
    } catch {
      // Fallback to default static hero/about copy
    }
  }

  async function loadPublishedWorks() {
    if (!db) {
      if (workStatus) {
        workStatus.textContent = "Configure Supabase in config.js to load portfolio works.";
      }
      return;
    }
    try {
      const { data, error } = await db
        .from("works")
        .select("*")
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      allWorks = data || [];
      renderWorks();
    } catch (err) {
      if (workStatus) {
        workStatus.textContent = err?.message || "Could not load published works.";
      }
    }
  }

  if (watchShowreelBtn) {
    watchShowreelBtn.addEventListener("click", () => {
      if (currentShowreelUrl) {
        const isYt = Boolean(getYouTubeId(currentShowreelUrl));
        openMediaModal({
          title: "AHMED MAG — Showreel",
          media_type: isYt ? "youtube" : "video",
          media_url: currentShowreelUrl
        });
        return;
      }
      const firstVideo = allWorks.find((w) => w.media_type === "youtube" || w.media_type === "video");
      if (firstVideo) {
        openMediaModal(firstVideo);
      } else if (briefStatus) {
        document.getElementById("work")?.scrollIntoView({ behavior: "smooth" });
      }
    });
  }

  async function sendEmailNotification(payload) {
    if (!BRIEF_NOTIFY_EMAIL) return false;
    try {
      const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(BRIEF_NOTIFY_EMAIL)}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          _subject: `New Project Brief (AHMED MAG) — ${payload.client_name} (${payload.project_type})`,
          Name: payload.client_name,
          Company_or_Agency: payload.company_or_agency || "—",
          Contact: payload.contact_info,
          Production_Type: payload.project_type,
          Timeline: payload.shoot_dates || "—",
          Budget: payload.budget_range || "To be discussed",
          Brief_Details: payload.brief_details
        })
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  if (briefForm) {
    briefForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!briefStatus) return;

      const submitBtn = briefForm.querySelector('button[type="submit"]');
      const clientName = $("briefName")?.value.trim() || "";
      const company = $("briefCompany")?.value.trim() || "";
      const contactInfo = $("briefContact")?.value.trim() || "";
      const projectType = $("briefType")?.value || "Creative Direction";
      const shootDates = $("briefTimeline")?.value.trim() || "";
      const budgetRange = $("briefBudget")?.value || "";
      const briefDetails = $("briefDetails")?.value.trim() || "";

      if (!clientName || !contactInfo || !briefDetails) {
        briefStatus.textContent = "Please fill in your name, contact info, and project brief.";
        briefStatus.className = "brief-status err";
        return;
      }

      if (!db) {
        briefStatus.textContent = "Brief submission is unavailable until Supabase is configured.";
        briefStatus.className = "brief-status err";
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      briefStatus.textContent = "Submitting project brief...";
      briefStatus.className = "brief-status";

      const payload = {
        client_name: clientName,
        company_or_agency: company || null,
        contact_info: contactInfo,
        project_type: projectType,
        shoot_dates: shootDates || null,
        budget_range: budgetRange || null,
        brief_details: briefDetails
      };

      try {
        const { error } = await db.from("briefs").insert(payload);
        if (error) throw error;

        await sendEmailNotification(payload);

        briefForm.reset();
        briefStatus.textContent =
          "Project brief received. AHMED MAG will review your details and reach out.";
        briefStatus.className = "brief-status ok";
      } catch (err) {
        briefStatus.textContent = err?.message || "Could not submit brief. Please try again.";
        briefStatus.className = "brief-status err";
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  Promise.all([loadSiteSettings(), loadPublishedWorks()]);
})();