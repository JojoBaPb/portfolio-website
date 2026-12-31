document.addEventListener("DOMContentLoaded", () => {
  /* --- Theme Toggling --- */
  const themeToggle = document.getElementById("dark-mode-btn");

  if (themeToggle) {
    const updateButtonState = () => {
      const isDarkMode = document.documentElement.classList.contains("dark-mode") || document.body.classList.contains("dark-mode");
      themeToggle.textContent = isDarkMode ? "Light Mode" : "Dark Mode";
      themeToggle.setAttribute("aria-label", isDarkMode ? "Switch to light mode" : "Switch to dark mode");
    };

    if (localStorage.getItem("dark-mode") === "enabled" || (!("dark-mode" in localStorage) && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
      document.documentElement.classList.add("dark-mode");
      document.body.classList.add("dark-mode");
    }
    updateButtonState();

    themeToggle.addEventListener("click", () => {
      const isDarkMode = document.documentElement.classList.toggle("dark-mode");
      document.body.classList.toggle("dark-mode", isDarkMode);
      localStorage.setItem("dark-mode", isDarkMode ? "enabled" : "disabled");
      updateButtonState();
    });
  }

  /* --- Hero Command-Wall Spotlight (decorative, aria-hidden) --- */
  const hero = document.querySelector(".hero");
  const cmdBg = document.querySelector(".cmd-spotlight-bg");
  const cmdBase = cmdBg && cmdBg.querySelector(".cmd-layer--base");
  const cmdGlow = cmdBg && cmdBg.querySelector(".cmd-layer--glow");

  if (hero && cmdBg && cmdBase && cmdGlow) {
    const commands = [
      "ss -tulpn | grep :8000",
      "docker compose up -d --build",
      "alembic upgrade head",
      "EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM urls;",
      "git rebase -i HEAD~3",
      "cmake -B build -DCMAKE_BUILD_TYPE=Release",
      "ctest --test-dir build --output-on-failure",
      "perf top -p $(pgrep -f uvicorn)",
      "journalctl -u nginx -f",
      "redis-cli INFO memory",
      "strace -e trace=network -p 1420",
      "systemctl status postgresql",
      "git bisect start",
      "uvicorn app.main:app --reload --port 8000",
      "psql -h localhost -U postgres -d appdb",
      "docker logs -f --tail 100 api",
      "git log --oneline --graph --decorate",
      "pytest -x -q --maxfail=1",
      "valgrind --leak-check=full ./build/engine",
      "gdb -batch -ex bt ./build/engine core",
      "lsof -i :5432",
      "VACUUM (ANALYZE, VERBOSE) orders;",
      "git stash push -m wip",
      "curl -sS -i localhost:8000/health",
      "tail -f /var/log/postgresql/postgresql.log",
      "docker exec -it db psql -U postgres",
      "celery -A config worker -l info",
      "python manage.py migrate --plan",
      "htop -p $(pgrep -d, -f gunicorn)",
      "iostat -x 1 3"
    ];

    const escapeHtml = (str) =>
      str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    const sqlKeywords = /^(EXPLAIN|SELECT|FROM|WHERE|VACUUM|INSERT|UPDATE|DELETE|\(?ANALYZE,?|BUFFERS\)?|VERBOSE\)?)$/;

    // Wrap each command in color-only Catppuccin Mocha spans while keeping
    // the exact same character sequence and spacing as the plain base layer.
    const highlightCommand = (cmd) => {
      const tokens = cmd.split(/(\s+)/);
      let expectBin = true;
      const rendered = tokens.map((tok) => {
        if (!tok || /^\s+$/.test(tok)) return tok;
        const safe = escapeHtml(tok);
        if (tok === "|") {
          expectBin = true;
          return '<span class="cmd-text">|</span>';
        }
        if (sqlKeywords.test(tok)) {
          expectBin = false;
          return '<span class="cmd-arg">' + safe + "</span>";
        }
        if (expectBin) {
          expectBin = false;
          return '<span class="cmd-bin">' + safe + "</span>";
        }
        if (tok.startsWith("-")) {
          return '<span class="cmd-flag">' + safe + "</span>";
        }
        if (/[/.:~]/.test(tok) || /^[A-Z0-9_]+;?$/.test(tok)) {
          return '<span class="cmd-arg">' + safe + "</span>";
        }
        return '<span class="cmd-text">' + safe + "</span>";
      });
      return '<span class="cmd-prompt">$</span> ' + rendered.join("") + "   ";
    };

    // Deterministic shuffle so the wall looks the same on every load and resize.
    const buildWall = (charCount) => {
      let seed = 42;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      const htmlParts = [];
      let length = 0;
      let deck = [];
      while (length < charCount) {
        if (deck.length === 0) {
          deck = commands.slice();
          for (let i = deck.length - 1; i > 0; i--) {
            const j = Math.floor(rand() * (i + 1));
            [deck[i], deck[j]] = [deck[j], deck[i]];
          }
        }
        const raw = deck.pop();
        htmlParts.push(highlightCommand(raw));
        length += raw.length + 5; // "$ " + raw + "   "
      }
      return htmlParts.join("");
    };

    const fillWall = () => {
      const rect = cmdBg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      // Measure one monospace glyph and one line in the actual rendered style.
      const probe = document.createElement("span");
      probe.textContent = "0".repeat(100);
      probe.style.visibility = "hidden";
      probe.style.whiteSpace = "pre";
      cmdBase.textContent = "";
      cmdBase.appendChild(probe);
      const charWidth = probe.getBoundingClientRect().width / 100 || 7;
      const lineHeight = parseFloat(getComputedStyle(cmdBase).lineHeight) || 20;

      const cols = Math.ceil(rect.width / charWidth);
      const rows = Math.ceil(rect.height / lineHeight) + 2; // overfill so no bottom gap
      const wallHtml = buildWall(cols * rows);

      cmdBase.innerHTML = wallHtml;
      cmdGlow.innerHTML = wallHtml;
    };

    fillWall();

    let resizeFrame = null;
    const scheduleFill = () => {
      if (resizeFrame) cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = null;
        fillWall();
      });
    };
    if ("ResizeObserver" in window) {
      new ResizeObserver(scheduleFill).observe(cmdBg);
    } else {
      window.addEventListener("resize", scheduleFill);
    }

    // Pointer tracking (batched to one write per animation frame).
    let pointerFrame = null;
    let nextX = -999;
    let nextY = -999;
    const applyPointer = () => {
      pointerFrame = null;
      cmdBg.style.setProperty("--x", nextX + "px");
      cmdBg.style.setProperty("--y", nextY + "px");
    };
    const queuePointer = (x, y) => {
      nextX = x;
      nextY = y;
      if (!pointerFrame) pointerFrame = requestAnimationFrame(applyPointer);
    };

    hero.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const rect = cmdBg.getBoundingClientRect();
      queuePointer(event.clientX - rect.left, event.clientY - rect.top);
    });
    hero.addEventListener("pointerleave", () => queuePointer(-999, -999));
  }

  /* --- Tagline Typing Effect (respecting prefers-reduced-motion) --- */
  const tagline = document.getElementById("tagline");
  if (tagline) {
    const textToType = "Backend & Systems Engineer \u2014 Python APIs, data pipelines, & C/C++20 systems.";
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      tagline.textContent = textToType;
    } else {
      let i = 0;
      tagline.textContent = "";
      const typing = setInterval(() => {
        if (i < textToType.length) {
          tagline.textContent += textToType.charAt(i);
          i++;
        } else {
          clearInterval(typing);
        }
      }, 50);
    }
  }
 
  /* --- Dynamic Project Cards, Filter & Modal --- */
  const projects = [
    {
      name: "Kwacha Pay Gateway",
      track: "backend",
      pitch: "Async mobile-money payment gateway built with FastAPI and PostgreSQL 16, featuring an append-only double-entry ledger, idempotency keys, signed outbox webhooks, and k6 load-tested reliability (110.6 ms p95, 0 double charges).",
      demonstrates: [
        "Append-only double-entry ledger in PostgreSQL 16 with idempotency keys preventing duplicate charges",
        "Transactional outbox pattern delivering signed webhooks reliably",
        "k6 load-tested reliability achieving 110.6 ms p95 latency with 0 double charges",
        "204 pytest tests alongside Prometheus alerting rules and Kustomize Kubernetes manifests"
      ],
      decision: "Paired an append-only double-entry ledger with database-backed idempotency keys and a transactional outbox so retries and webhook delivery remain atomic without risking double charges.",
      technologies: ["FastAPI", "Python", "PostgreSQL 16", "k6", "pytest", "Prometheus", "Kubernetes", "Kustomize"],
      github: "https://github.com/JojoBaPb/kwacha-pay-gateway",
      liveDemo: null,
      image: null
    },
    {
      name: "Zambia Data Pipeline",
      track: "backend",
      pitch: "Automated economic data pipeline ingesting Bank of Zambia exchange rates, ZamStats CPI PDF bulletins, and World Bank Data360 indicators into DuckDB, modeled with dbt, orchestrated with Dagster, and served on Streamlit.",
      demonstrates: [
        "20,808 daily BoZ rows (2006–2026, ZMK/ZMW rebased) with deterministic MD5 idempotency checks",
        "19 unique ZamStats CPI PDF bulletins parsed with COICOP validation and quarantine routing",
        "38 dbt build checks (PASS=37 WARN=1 ERROR=0) with daily_refresh completing in 57.69s",
        "133 passing pytest tests alongside 2 PySpark vs. DuckDB parity tests in Java 17 CI"
      ],
      decision: "Paired deterministic MD5 idempotency checks with COICOP validation and quarantine routing so malformed PDF rows never corrupt downstream DuckDB and dbt models during daily_refresh.",
      technologies: ["Python", "DuckDB", "dbt", "Dagster", "Streamlit", "PySpark", "Docker Compose", "GitHub Actions"],
      github: "https://github.com/JojoBaPb/zambia-data-pipeline",
      liveDemo: null,
      image: null
    },
    {
      name: "Zambia Data Agent",
      track: "backend",
      pitch: "Safe, auditable plain-English Q&A over Zambian economic data\u20144-layer SQL guardrails, page-cited ZamStats retrieval, and a repeatable 30-question evaluation (live Claude Opus 5.5 eval pending).",
      demonstrates: [
        "0/7 SQL exploits (down from 5/7 on read-only DuckDB) enforced by 4-layer SQL guardrails",
        "146 offline tests and a 12/30 no-AI baseline on a repeatable 30-question evaluation (live Claude Opus 5.5 eval pending)",
        "~25.6k isolated rows across 8 tables paired with page-cited ZamStats BM25 retrieval",
        "Hand-written tool loop with Decimal precision and p95 JSONL tracing"
      ],
      decision: "Paired a hand-written tool loop with 4-layer SQL guardrails over read-only DuckDB and Decimal-safe JSONL tracing so queries stay auditable and safe without relying on framework magic.",
      technologies: ["Python 3.14", "DuckDB", "sqlglot", "Anthropic SDK", "BM25", "Docker", "GitHub Actions"],
      github: "https://github.com/JojoBaPb/zambia-data-agent",
      liveDemo: null,
      image: null
    },
    {
      name: "Async URL Shortener",
      track: "backend",
      pitch: "High-throughput asynchronous URL shortening and redirection service engineered with FastAPI, SQLAlchemy 2.0, asyncpg, and PostgreSQL.",
      demonstrates: [
        "Non-blocking asynchronous database operations using asyncpg connection pooling",
        "GDPR secret-key deletion flow enabling secure link removal without user registration",
        "Strict request validation and settings management using Pydantic v2",
        "Automated integration test suites with pytest and transactional rollback fixtures"
      ],
      decision: "Replaced synchronous ORM queries with SQLAlchemy 2.0 async sessions and asyncpg connection pooling to maximize non-blocking concurrency under heavy redirect traffic.",
      technologies: ["FastAPI", "Python", "SQLAlchemy 2.0", "asyncpg", "PostgreSQL", "Pydantic v2", "Docker", "pytest"],
      github: "https://github.com/JojoBaPb/url-shortener",
      liveDemo: null,
      image: null
    },
    {
      name: "Nexus Job Board API",
      track: "backend",
      pitch: "Production-ready job board REST API built with Django REST Framework and PostgreSQL, featuring JWT refresh-token blacklisting and role-based access control.",
      demonstrates: [
        "JWT refresh-token blacklisting and secure session invalidation via SimpleJWT",
        "Granular Role-Based Access Control (RBAC) separating employer and candidate permissions",
        "Relational schema modeling in PostgreSQL with optimized queryset indexing",
        "Comprehensive interactive OpenAPI/Swagger API documentation"
      ],
      decision: "Implemented server-side refresh token rotation and blacklisting in PostgreSQL to immediately revoke compromised sessions without sacrificing stateless access token performance.",
      technologies: ["Python", "Django REST Framework", "PostgreSQL", "SimpleJWT", "RBAC", "OpenAPI"],
      github: "https://github.com/JojoBaPb/nexus-jobboard-backend",
      liveDemo: null,
      image: null
    },
    {
      name: "C++20 Card Battle Engine",
      track: "systems",
      pitch: "Turn-based tactical card battle engine developed in modern C++20 with strict RAII, State pattern architecture, and CMake build automation.",
      demonstrates: [
        "Finite State Machine (FSM) governing turn phases (Draw, Main, Battle, End) via the State pattern",
        "Strict memory safety and exclusive ownership semantics using std::unique_ptr and std::move",
        "Flexible card ability callbacks using std::function lambdas and event observers",
        "Modular CMake build architecture with automated unit testing suites"
      ],
      decision: "Modeled turn phases as concrete State objects with zero raw pointer allocations, ensuring deterministic state transitions and complete absence of memory leaks through RAII.",
      technologies: ["C++20", "State Pattern", "RAII", "std::unique_ptr", "CMake", "OOP"],
      github: "https://github.com/JojoBaPb/cpp-card-battle-architecture",
      liveDemo: null,
      image: null
    },
    {
      name: "UE5 Cinematic Camera State Machine",
      track: "systems",
      pitch: "Unreal Engine 5 cinematic camera control system powered by a C++ Finite State Machine (EMenuStates) and Blueprint dynamic mapping.",
      demonstrates: [
        "C++ enum-driven FSM managing menu and inspection states (EMenuStates)",
        "Blueprint TMap data structures mapping states directly to scene camera transform targets",
        "Frame-rate independent smooth interpolations using VInterpTo and RInterpTo",
        "Clean separation between core C++ transition logic and designer-exposed Blueprint bindings"
      ],
      decision: "Encapsulated camera transition interpolation math in native C++ while exposing target transforms to Blueprints via TMap, enabling instant designer iteration without recompilation.",
      technologies: ["Unreal Engine 5", "C++", "FSM", "Vector Interpolation", "Blueprints"],
      github: "https://github.com/JojoBaPb/UE5-Cinematic-State-Machine",
      liveDemo: null,
      image: null
    },
    {
      name: "C Systems Projects",
      track: "systems",
      pitch: "Low-level UNIX systems utilities implemented from scratch in POSIX C, including a custom UNIX shell, a Monty bytecode interpreter, and a formatted output library.",
      demonstrates: [
        "Custom UNIX command line interpreter (simple_shell) with fork(), execve(), path resolution, and signal handling",
        "Bytecode interpreter (monty) implementing LIFO/FIFO opcode stacks and memory buffers",
        "Custom printf engine handling specifiers, buffer management, and variable argument lists (va_list)",
        "Defensive dynamic memory management and clean error recovery routines"
      ],
      decision: "Implemented strict token parsing, dynamic allocation tracking, and custom memory cleanup routines to survive edge-case command executions and prevent leaks across all system calls.",
      technologies: ["C", "POSIX", "UNIX Shell", "Bytecode Interpreter", "Memory Management", "Linux"],
      github: "https://github.com/JojoBaPb/simple_shell",
      liveDemo: null,
      image: null
    }
  ];

  const projectsContainer = document.getElementById("projects-container");
  const modal = document.getElementById("project-modal");
  const filterBtns = document.querySelectorAll(".filter-btn");

  let currentTrack = "all";
  let lastFocusedElement = null;

  function openModal(project, triggerBtn) {
    if (!modal) return;
    lastFocusedElement = triggerBtn || document.activeElement;

    modal.querySelector("#modal-title").textContent = project.name;
    modal.querySelector("#modal-pitch").textContent = project.pitch;

    const demonstratesList = modal.querySelector("#modal-demonstrates-list");
    demonstratesList.innerHTML = "";
    project.demonstrates.forEach(item => {
      const li = document.createElement("li");
      li.textContent = item;
      demonstratesList.appendChild(li);
    });

    modal.querySelector("#modal-decision").textContent = project.decision;

    const techList = modal.querySelector("#modal-tech-list");
    techList.innerHTML = "";
    project.technologies.forEach(tech => {
      const li = document.createElement("li");
      li.textContent = tech;
      techList.appendChild(li);
    });

    const githubLink = modal.querySelector("#modal-github-link");
    githubLink.href = project.github;

    const liveLink = modal.querySelector("#modal-live-link");
    if (project.liveDemo) {
      liveLink.href = project.liveDemo;
      liveLink.style.display = "inline-block";
    } else {
      liveLink.style.display = "none";
    }

    modal.setAttribute("aria-hidden", "false");
    modal.classList.add("active");
    document.body.style.overflow = "hidden";

    // Shift focus to close button for keyboard/screen-reader users
    const closeBtn = modal.querySelector(".modal-close-btn");
    if (closeBtn) {
      closeBtn.focus();
    }
  }

  function closeModal() {
    if (!modal) return;
    modal.setAttribute("aria-hidden", "true");
    modal.classList.remove("active");
    document.body.style.overflow = "";

    // Restore focus to the element that triggered the modal
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  }

  function renderProjects(filterTrack = "all") {
    if (!projectsContainer) return;
    projectsContainer.innerHTML = "";

    const filtered = filterTrack === "all"
      ? projects
      : projects.filter(p => p.track === filterTrack);

    filtered.forEach((project, index) => {
      const card = document.createElement("div");
      card.classList.add("project-card");
      card.style.animationDelay = `${index * 0.08}s`;

      const trackBadge = project.track === "backend" ? "BACKEND" : "C++ / SYSTEMS";

      const thumbnailHtml = project.image
        ? `<img src="${project.image}" alt="Screenshot of the ${project.name} project">`
        : `<div class="project-placeholder" aria-hidden="true">
             <span class="placeholder-tag">&gt;_ ${trackBadge}</span>
             <span class="placeholder-title">${project.name}</span>
           </div>`;

      card.innerHTML = `
        ${thumbnailHtml}
        <div class="project-info">
          <span class="project-track-badge">${trackBadge}</span>
          <h3>${project.name}</h3>
          <p>${project.pitch}</p>
          <button class="details-btn">View Details</button>
        </div>
      `;

      const detailsBtn = card.querySelector(".details-btn");
      detailsBtn.addEventListener("click", () => {
        openModal(project, detailsBtn);
      });

      projectsContainer.appendChild(card);
    });
  }

  // Initialize filter button click listeners
  if (filterBtns.length > 0) {
    filterBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        filterBtns.forEach(b => {
          b.classList.remove("active");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-pressed", "true");
        currentTrack = btn.getAttribute("data-track") || "all";
        renderProjects(currentTrack);
      });
    });
  }

  // Initial render of all projects
  renderProjects("all");

  // Modal event bindings & Focus Trapping
  if (modal) {
    const closeModalBtn = modal.querySelector(".modal-close-btn");
    if (closeModalBtn) {
      closeModalBtn.addEventListener("click", closeModal);
    }
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("active")) {
        closeModal();
      }
    });

    // Keyboard Tab Trap inside open modal
    modal.addEventListener("keydown", (e) => {
      if (e.key === "Tab" && modal.classList.contains("active")) {
        const focusables = modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        const visibleFocusables = Array.from(focusables).filter(el => el.offsetParent !== null);
        if (visibleFocusables.length === 0) return;
        const first = visibleFocusables[0];
        const last = visibleFocusables[visibleFocusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    });
  }

  /* --- Full-Page Aerospace Background & Zone-Aware Orbital Defense Mini-Game --- */
  const cosmosCanvas = document.getElementById("cosmos-canvas");
  if (cosmosCanvas) {
    const ctx = cosmosCanvas.getContext("2d");
    if (ctx) {
      const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
      let width = window.innerWidth;
      let height = window.innerHeight;
      let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      const PI2 = Math.PI * 2;
      let cachedFill = "";
      let cachedStroke = "";
      const setFill = (color) => {
        if (cachedFill !== color) {
          cachedFill = color;
          ctx.fillStyle = color;
        }
      };
      const setStroke = (color) => {
        if (cachedStroke !== color) {
          cachedStroke = color;
          ctx.strokeStyle = color;
        }
      };
      const resetStyleCache = () => {
        cachedFill = "";
        cachedStroke = "";
      };

      const isDarkTheme = () =>
        document.documentElement.classList.contains("dark-mode") ||
        document.body.classList.contains("dark-mode");

      let pilotEnabled = true;
      try {
        if (localStorage.getItem("spacePilotEnabled") === "false") {
          pilotEnabled = false;
        }
      } catch (e) {}

      const isPilotCapable = () =>
        finePointerQuery.matches && !reducedMotionQuery.matches;

      const isPilotSupported = () =>
        isPilotCapable() && pilotEnabled;

      // Deterministic PRNG for balanced initial star/satellite/asteroid layout
      let prngState = 20260416;
      const rand = () => {
        prngState = (prngState * 1664525 + 1013904223) >>> 0;
        return prngState / 4294967296;
      };

      // Smooth alpha attenuation across the center text column (outer 28% margins stay full strength)
      const marginAlpha = (x) => {
        const nx = width > 0 ? x / width : 0.5;
        const distFromEdge = Math.min(nx, 1 - nx);
        if (distFromEdge <= 0.24) return 1;
        if (distFromEdge >= 0.42) return 0.22;
        const t = (distFromEdge - 0.24) / (0.42 - 0.24);
        return 1 - t * 0.78;
      };

      const pickMarginX = (side, rng = rand) =>
        side === "left"
          ? (0.04 + rng() * 0.20) * width
          : (0.76 + rng() * 0.20) * width;

      // ~130 multi-depth twinkling stars (Dark Mode) pre-grouped by color bucket for batched passes
      const STAR_COLORS = ["#cdd6f4", "#89b4fa", "#f9e2af"];
      const STAR_ALPHA_TIERS = [0.24, 0.44, 0.66, 0.88];
      const starBuckets = [[], [], []];
      const starTierScratch = [[], [], [], []];
      const starSpikeScratch = [];

      for (let idx = 0; idx < 130; idx++) {
        const isHeroStar = idx < 5;
        let nx = rand();
        if (isHeroStar) {
          nx = idx % 2 === 0 ? 0.05 + rand() * 0.19 : 0.76 + rand() * 0.19;
        }
        const bucketIdx = idx % STAR_COLORS.length;
        starBuckets[bucketIdx].push({
          nx,
          ny: isHeroStar ? 0.10 + rand() * 0.80 : rand(),
          r: isHeroStar ? 1.8 + rand() * 0.4 : 0.5 + rand() * 1.5,
          baseAlpha: isHeroStar ? 0.78 : 0.24 + rand() * 0.54,
          amp: isHeroStar ? 0.14 : 0.12 + rand() * 0.22,
          speed: 0.45 + rand() * 1.45,
          phase: rand() * PI2,
          spikes: isHeroStar
        });
      }

      // 4 minimal vector satellites framing outer margins
      const satellites = Array.from({ length: 4 }, (_, idx) => {
        const side = idx % 2 === 0 ? "left" : "right";
        const dir = idx < 2 ? 1 : -1;
        const angle = (side === "left" ? -1 : 1) * (0.14 + rand() * 0.12);
        const speed = 6.5 + rand() * 4.5;
        return {
          side,
          x: pickMarginX(side),
          y: (0.16 + idx * 0.22) * height,
          vx: Math.sin(angle) * speed * 0.45,
          vy: Math.cos(angle) * speed * dir,
          angle,
          scale: 0.86 + rand() * 0.30,
          offlineTimer: 0,
          invulnTimer: 0,
          hitFlash: 0
        };
      });

      // Build faceted polyhedral asteroid geometry (medium & small)
      const buildAsteroidGeometry = (isSmall, rng = Math.random) => {
        const sides = isSmall ? 6 + Math.floor(rng() * 2) : 7 + Math.floor(rng() * 3);
        const radius = isSmall ? 8.5 + rng() * 4.5 : 14 + rng() * 6.5;
        const verts = [];
        for (let i = 0; i < sides; i++) {
          const a = (i / sides) * Math.PI * 2;
          const dist = radius * (0.75 + rng() * 0.28);
          verts.push({ x: Math.cos(a) * dist, y: Math.sin(a) * dist });
        }
        return {
          isSmall,
          radius,
          verts,
          ridgeX: (rng() - 0.5) * radius * 0.35,
          ridgeY: (rng() - 0.5) * radius * 0.35
        };
      };

      const aimAsteroidAtSatellite = (x, y, side, isSmall, rng = Math.random) => {
        const candidates = satellites.filter(s => s.side === side && s.offlineTimer <= 0);
        const pool = candidates.length > 0 ? candidates : satellites.filter(s => s.side === side);
        const targetSat = pool[Math.floor(rng() * pool.length)] || satellites[0];

        const speed = isSmall ? 18 + rng() * 11 : 12 + rng() * 8;
        const estDist = Math.hypot(targetSat.x - x, targetSat.y - y);
        const leadTime = Math.min(estDist / Math.max(speed, 1), 6);

        let tx = targetSat.x + targetSat.vx * leadTime * 0.35 + (rng() - 0.5) * 140;
        let ty = targetSat.y + targetSat.vy * leadTime * 0.3 + (rng() - 0.5) * 185;

        // Keep trajectories biased to the outer margins and open space
        if (side === "left") {
          tx = Math.max(22, Math.min(width * 0.27, tx));
        } else {
          tx = Math.max(width * 0.73, Math.min(width - 22, tx));
        }
        ty = Math.max(36, Math.min(height - 36, ty));

        const ang = Math.atan2(ty - y, tx - x);
        return {
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed
        };
      };

      const spawnEdgeAsteroid = (preferredSide, rng = Math.random) => {
        const side = preferredSide || (rng() < 0.5 ? "left" : "right");
        const isSmall = rng() < 0.48;
        const geom = buildAsteroidGeometry(isSmall, rng);
        const marginPad = geom.radius + 10;
        let x;
        let y;

        if (rng() < 0.72) {
          // Spawn from left or right outer viewport edge
          x = side === "left" ? -marginPad : width + marginPad;
          y = (0.08 + rng() * 0.84) * height;
        } else {
          // Spawn from top or bottom outer margin lane
          x = pickMarginX(side, rng);
          y = rng() < 0.5 ? -marginPad : height + marginPad;
        }

        const vel = aimAsteroidAtSatellite(x, y, side, isSmall, rng);
        return {
          side,
          x,
          y,
          vx: vel.vx,
          vy: vel.vy,
          rot: rng() * Math.PI * 2,
          rotSpeed: (rng() > 0.5 ? 1 : -1) * (0.22 + rng() * 0.45),
          enteredViewport: false,
          age: 0,
          ...geom
        };
      };

      const MAX_ASTEROIDS = 7;
      // Initial seeded placement near outer margin edges (clear of satellites on load & static frame)
      const asteroids = Array.from({ length: MAX_ASTEROIDS }, (_, idx) => {
        const side = idx % 2 === 0 ? "left" : "right";
        const isSmall = idx % 3 === 1;
        const geom = buildAsteroidGeometry(isSmall, rand);
        let x = side === "left" ? (0.015 + rand() * 0.08) * width : (0.905 + rand() * 0.08) * width;
        let y = (0.06 + ((idx + 0.35) / MAX_ASTEROIDS) * 0.88) * height;
        for (let attempt = 0; attempt < 6; attempt++) {
          const tooClose = satellites.some(s => Math.hypot(s.x - x, s.y - y) < 150);
          if (!tooClose) break;
          x = side === "left" ? (0.01 + rand() * 0.14) * width : (0.85 + rand() * 0.14) * width;
          y = (0.05 + rand() * 0.90) * height;
        }
        const vel = aimAsteroidAtSatellite(x, y, side, isSmall, rand);
        return {
          side,
          x,
          y,
          vx: vel.vx,
          vy: vel.vy,
          rot: rand() * Math.PI * 2,
          rotSpeed: (rand() > 0.5 ? 1 : -1) * (0.18 + rand() * 0.34),
          enteredViewport: true,
          age: 0,
          ...geom
        };
      });

      // Coordinate reticles (+) placed in the outer left/right 28% margins
      const crosshairs = Array.from({ length: 12 }, (_, idx) => ({
        nx: idx % 2 === 0 ? 0.04 + rand() * 0.21 : 0.75 + rand() * 0.21,
        ny: 0.08 + rand() * 0.84
      }));

      /* --- Orbital Defense Gameplay & Zone-Aware Mecha State --- */
      const UI_EXCLUSION_SELECTOR =
        ".hero, .section-panel, .project-card, .modal-content, .modal-overlay.active, footer, a, button, input, textarea, select, label, .filter-btn, .orbital-hud-toggle";
      const VFIN_OFFSET = 12.5; // Distance from torso pivot (0,0) to forward V-fin tip (+12.5, 0)
      const FIRE_INTERVAL = 0.13; // ~7.7 shots/sec while held
      const BOLT_SPEED = 700;

      let spacePilotActive = false;
      let hasPointer = false;
      let mouseX = width * 0.12;
      let mouseY = height * 0.5;
      let mechaX = mouseX - Math.cos(-Math.PI * 0.75) * VFIN_OFFSET;
      let mechaY = mouseY - Math.sin(-Math.PI * 0.75) * VFIN_OFFSET;
      let lastRenderMechaX = mechaX;
      let lastRenderMechaY = mechaY;
      let mechaAngle = -Math.PI * 0.75; // Top-left cursor resting orientation
      let targetAngle = -Math.PI * 0.75;
      let mechaAlpha = 0;
      let moveVecX = 0;
      let moveVecY = 0;
      let thrusterEmitAcc = 0;

      let isAnchored = false;
      let anchorX = 0;
      let anchorY = 0;

      let isFiring = false;
      let fireCooldown = 0;
      let hasFiredFirstShot = false;
      let clearedCount = 0;

      const bolts = [];
      const particles = [];
      const ripples = [];
      const respawnQueue = [];

      // Minimal bottom-right HUD pill with non-interactive stats + interactive PILOT: ON/OFF toggle
      const hudEl = document.createElement("div");
      hudEl.className = "orbital-hud";

      const hudStatsEl = document.createElement("span");
      hudStatsEl.className = "orbital-hud-stats";
      hudStatsEl.setAttribute("aria-hidden", "true");

      const pilotToggleBtn = document.createElement("button");
      pilotToggleBtn.type = "button";
      pilotToggleBtn.id = "space-pilot-toggle";
      pilotToggleBtn.className = "orbital-hud-toggle";
      pilotToggleBtn.setAttribute("aria-pressed", String(pilotEnabled));
      pilotToggleBtn.setAttribute("title", "Toggle orbital defense cursor");
      pilotToggleBtn.textContent = pilotEnabled ? "PILOT: ON" : "PILOT: OFF";

      hudEl.appendChild(hudStatsEl);
      hudEl.appendChild(pilotToggleBtn);
      document.body.appendChild(hudEl);
      let lastHudText = "";

      const updateHud = () => {
        const capable = isPilotCapable();
        hudEl.style.display = capable ? "" : "none";
        hudEl.classList.toggle("orbital-hud--off", !pilotEnabled);
        pilotToggleBtn.setAttribute("aria-pressed", String(pilotEnabled));
        pilotToggleBtn.textContent = pilotEnabled ? "PILOT: ON" : "PILOT: OFF";

        if (!pilotEnabled) return;

        const totalSats = satellites.length;
        let onlineSats = 0;
        for (const s of satellites) {
          if (s.offlineTimer <= 0) onlineSats++;
        }
        const base = `SATS: ${onlineSats}/${totalSats} \u00b7 DEBRIS: ${clearedCount}`;
        const nextText = hasFiredFirstShot
          ? base
          : `${base} \u00b7 LMB: FIRE \u00b7 RMB: LOCK`;
        if (nextText !== lastHudText) {
          lastHudText = nextText;
          hudStatsEl.textContent = nextText;
        }
      };
      updateHud();

      pilotToggleBtn.addEventListener("click", () => {
        pilotEnabled = !pilotEnabled;
        try {
          localStorage.setItem("spacePilotEnabled", String(pilotEnabled));
        } catch (e) {}

        if (!pilotEnabled) {
          isFiring = false;
          isAnchored = false;
          bolts.length = 0;
          mechaAlpha = 0;
          document.body.classList.remove("space-pilot-firing");
          setSpacePilotActive(false);
        }
        updateHud();
      });

      const isOpenSpaceTarget = (target) => {
        if (!isPilotSupported() || !target || typeof target.closest !== "function") {
          return false;
        }
        if (modal && modal.classList.contains("active")) {
          return false;
        }
        return !target.closest(UI_EXCLUSION_SELECTOR);
      };

      const setSpacePilotActive = (active, cx, cy) => {
        const next = Boolean(active && isPilotSupported());
        if (next === spacePilotActive) return;
        spacePilotActive = next;
        document.body.classList.toggle("space-pilot-active", spacePilotActive);

        if (spacePilotActive) {
          if (!isAnchored && typeof cx === "number") {
            mechaX = cx - Math.cos(mechaAngle) * VFIN_OFFSET;
            mechaY = cy - Math.sin(mechaAngle) * VFIN_OFFSET;
          }
        } else {
          isFiring = false;
          document.body.classList.remove("space-pilot-firing");
        }
      };

      const fireBeamBolt = () => {
        if (!spacePilotActive && !isAnchored) return;
        fireCooldown = FIRE_INTERVAL;

        if (!hasFiredFirstShot) {
          hasFiredFirstShot = true;
          updateHud();
        }

        const cosA = Math.cos(mechaAngle);
        const sinA = Math.sin(mechaAngle);
        // Starboard beam-rifle muzzle at local (+17.5, +5.6)
        const localMuzzleX = 17.5;
        const localMuzzleY = 5.6;
        const muzzleX = mechaX + cosA * localMuzzleX - sinA * localMuzzleY;
        const muzzleY = mechaY + sinA * localMuzzleX + cosA * localMuzzleY;

        let shotAngle = mechaAngle;
        if (isAnchored) {
          const distToCursor = Math.hypot(mouseX - anchorX, mouseY - anchorY);
          if (distToCursor > 34) {
            const directAngle = Math.atan2(mouseY - muzzleY, mouseX - muzzleX);
            let diff = directAngle - mechaAngle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            shotAngle = mechaAngle + Math.max(-0.12, Math.min(0.12, diff));
          }
        }

        bolts.push({
          x: muzzleX,
          y: muzzleY,
          prevX: muzzleX,
          prevY: muzzleY,
          vx: Math.cos(shotAngle) * BOLT_SPEED,
          vy: Math.sin(shotAngle) * BOLT_SPEED,
          angle: shotAngle,
          life: 1.55
        });

        // Subtle muzzle spark
        particles.push({
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(shotAngle) * 70,
          vy: Math.sin(shotAngle) * 70,
          r: 2.6,
          life: 0.09,
          maxLife: 0.09,
          kind: "muzzle"
        });
      };

      const spawnDebrisBurst = (x, y, baseVx, baseVy, count, kind = "debris") => {
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.65;
          const spd = 28 + Math.random() * 68;
          const maxLife = 0.42 + Math.random() * 0.34;
          particles.push({
            x: x + (Math.random() - 0.5) * 6,
            y: y + (Math.random() - 0.5) * 6,
            vx: baseVx * 0.25 + Math.cos(ang) * spd,
            vy: baseVy * 0.25 + Math.sin(ang) * spd,
            r: 1.6 + Math.random() * 2.4,
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 8,
            life: maxLife,
            maxLife,
            kind
          });
        }
      };

      // Zone-aware pointer & mouse listeners (e.target directly on move; rAF-throttled elementFromPoint on scroll)
      window.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch") return;
        const dx = hasPointer ? e.clientX - mouseX : 0;
        const dy = hasPointer ? e.clientY - mouseY : 0;
        mouseX = e.clientX;
        mouseY = e.clientY;
        hasPointer = true;

        const inOpenSpace = isOpenSpaceTarget(e.target);
        setSpacePilotActive(inOpenSpace, e.clientX, e.clientY);

        if (!isAnchored && spacePilotActive) {
          moveVecX = moveVecX * 0.55 + dx;
          moveVecY = moveVecY * 0.55 + dy;
          // 1:1 immediate position snap so V-fin hotspot tracks hardware pointer with zero lag
          mechaX = mouseX - Math.cos(mechaAngle) * VFIN_OFFSET;
          mechaY = mouseY - Math.sin(mechaAngle) * VFIN_OFFSET;
        }
      });

      let scrollCheckRaf = null;
      window.addEventListener("scroll", () => {
        if (!hasPointer || !isPilotSupported() || scrollCheckRaf !== null) return;
        scrollCheckRaf = requestAnimationFrame(() => {
          scrollCheckRaf = null;
          if (!hasPointer || !isPilotSupported()) return;
          const el = document.elementFromPoint(mouseX, mouseY);
          setSpacePilotActive(isOpenSpaceTarget(el), mouseX, mouseY);
        });
      }, { passive: true });

      window.addEventListener("mousedown", (e) => {
        if (!isPilotSupported()) return;
        mouseX = e.clientX;
        mouseY = e.clientY;
        hasPointer = true;

        const inOpenSpace = isOpenSpaceTarget(e.target);
        setSpacePilotActive(inOpenSpace, e.clientX, e.clientY);
        if (!inOpenSpace) return;

        if (e.button === 2) {
          isAnchored = true;
          anchorX = e.clientX;
          anchorY = e.clientY;
          mechaX = anchorX;
          mechaY = anchorY;
        } else if (e.button === 0) {
          isFiring = true;
          document.body.classList.add("space-pilot-firing");
          if (fireCooldown <= 0.04) {
            fireBeamBolt();
          }
        }
      });

      window.addEventListener("mouseup", (e) => {
        if (e.button === 2 && isAnchored) {
          isAnchored = false;
          mechaX = mouseX - Math.cos(mechaAngle) * VFIN_OFFSET;
          mechaY = mouseY - Math.sin(mechaAngle) * VFIN_OFFSET;
          const el = document.elementFromPoint(e.clientX, e.clientY);
          setSpacePilotActive(isOpenSpaceTarget(el), e.clientX, e.clientY);
        } else if (e.button === 0 && isFiring) {
          isFiring = false;
          document.body.classList.remove("space-pilot-firing");
        }
      });

      window.addEventListener("contextmenu", (e) => {
        if (document.body.classList.contains("space-pilot-active")) {
          e.preventDefault();
        }
      });

      const resetInputState = () => {
        isFiring = false;
        isAnchored = false;
        document.body.classList.remove("space-pilot-firing");
        setSpacePilotActive(false);
      };

      document.addEventListener("mouseleave", resetInputState);

      const resizeCanvas = () => {
        const prevW = width || 1;
        const prevH = height || 1;
        width = window.innerWidth;
        height = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        cosmosCanvas.width = Math.floor(width * dpr);
        cosmosCanvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        resetStyleCache();

        const sx = width / prevW;
        const sy = height / prevH;
        for (const a of asteroids) {
          a.x *= sx;
          a.y *= sy;
        }
        for (const s of satellites) {
          s.x *= sx;
          s.y *= sy;
        }
      };

      const pointToSegmentDistSq = (px, py, x1, y1, x2, y2) => {
        const vx = x2 - x1;
        const vy = y2 - y1;
        const lenSq = vx * vx + vy * vy;
        if (lenSq <= 0.0001) {
          const dx = px - x1;
          const dy = py - y1;
          return dx * dx + dy * dy;
        }
        const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq));
        const projX = x1 + t * vx;
        const projY = y1 + t * vy;
        const dx = px - projX;
        const dy = py - projY;
        return dx * dx + dy * dy;
      };

      const lerpAngle = (current, target, factor) => {
        let diff = target - current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        return current + diff * factor;
      };

      const ASTEROID_LIT_DARK = "rgba(148, 163, 184, 0.36)";
      const ASTEROID_SHADOW_DARK = "rgba(71, 85, 105, 0.42)";
      const ASTEROID_RIM_DARK = "rgba(203, 213, 225, 0.28)";
      const ASTEROID_WIRE_LIGHT = "rgba(30, 64, 175, 0.28)";

      const drawAsteroid = (a, dark) => {
        const alphaScale = marginAlpha(a.x);
        if (alphaScale <= 0.02) return;

        ctx.globalAlpha = alphaScale;
        ctx.translate(a.x, a.y);
        ctx.rotate(a.rot);

        const v = a.verts;
        if (dark) {
          const half = Math.ceil(v.length / 2);

          // Batched lit facets (1 path + 1 fill)
          setFill(ASTEROID_LIT_DARK);
          ctx.beginPath();
          for (let i = 0; i < half; i++) {
            const next = v[(i + 1) % v.length];
            ctx.moveTo(a.ridgeX, a.ridgeY);
            ctx.lineTo(v[i].x, v[i].y);
            ctx.lineTo(next.x, next.y);
            ctx.closePath();
          }
          ctx.fill();

          // Batched shadow facets (1 path + 1 fill)
          setFill(ASTEROID_SHADOW_DARK);
          ctx.beginPath();
          for (let i = half; i < v.length; i++) {
            const next = v[(i + 1) % v.length];
            ctx.moveTo(a.ridgeX, a.ridgeY);
            ctx.lineTo(v[i].x, v[i].y);
            ctx.lineTo(next.x, next.y);
            ctx.closePath();
          }
          ctx.fill();

          setStroke(ASTEROID_RIM_DARK);
          ctx.lineWidth = 0.95;
          ctx.beginPath();
          ctx.moveTo(v[0].x, v[0].y);
          for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
          ctx.closePath();
          ctx.stroke();
        } else {
          setStroke(ASTEROID_WIRE_LIGHT);
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(v[0].x, v[0].y);
          for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
          ctx.closePath();

          for (let i = 0; i < v.length; i++) {
            ctx.moveTo(a.ridgeX, a.ridgeY);
            ctx.lineTo(v[i].x, v[i].y);
          }

          const tickR = a.radius + 5;
          ctx.moveTo(-tickR, -3);
          ctx.lineTo(-tickR, 3);
          ctx.moveTo(tickR, -3);
          ctx.lineTo(tickR, 3);
          ctx.stroke();
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      const SAT_WING_FILL_DARK = "rgba(137, 180, 250, 0.34)";
      const SAT_WING_OFFLINE_DARK = "rgba(243, 139, 168, 0.14)";
      const SAT_BUS_OFFLINE_DARK = "rgba(203, 213, 225, 0.35)";
      const SAT_STROKE_LIGHT = "rgba(30, 64, 175, 0.26)";
      const SAT_FILL_LIGHT = "rgba(30, 64, 175, 0.24)";
      const SAT_HIT_LIGHT = "rgba(220, 38, 38, 0.65)";
      const SAT_REPAIR_LIGHT = "rgba(30, 64, 175, 0.6)";

      const drawSatellite = (s, dark) => {
        const alphaScale = marginAlpha(s.x);
        if (alphaScale <= 0.02) return;

        const isOffline = s.offlineTimer > 0;

        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        const finalScale = dark ? s.scale : s.scale * 1.12;
        ctx.scale(finalScale, finalScale);

        if (isOffline) {
          ctx.setLineDash([3.5, 3]);
        }

        if (dark) {
          const baseAlpha = isOffline ? 0.18 : 0.45;
          ctx.globalAlpha = baseAlpha * alphaScale;
          setStroke(s.hitFlash > 0 || isOffline ? "#f38ba8" : "#cbd5e1");
          setFill(isOffline ? SAT_WING_OFFLINE_DARK : SAT_WING_FILL_DARK);
          ctx.lineWidth = 1.05;

          ctx.fillRect(-38, -6.5, 25, 13);
          ctx.strokeRect(-38, -6.5, 25, 13);
          ctx.fillRect(13, -6.5, 25, 13);
          ctx.strokeRect(13, -6.5, 25, 13);

          ctx.beginPath();
          for (const gx of [-32, -26, -19, 19, 26, 32]) {
            ctx.moveTo(gx, -6.5);
            ctx.lineTo(gx, 6.5);
          }
          ctx.moveTo(-38, 0); ctx.lineTo(-13, 0);
          ctx.moveTo(13, 0);  ctx.lineTo(38, 0);
          ctx.stroke();

          setFill(isOffline ? SAT_BUS_OFFLINE_DARK : "#e2e8f0");
          ctx.fillRect(-7.5, -7.5, 15, 15);
          ctx.strokeRect(-7.5, -7.5, 15, 15);

          ctx.beginPath();
          ctx.moveTo(-13, 0); ctx.lineTo(-7.5, 0);
          ctx.moveTo(7.5, 0); ctx.lineTo(13, 0);
          ctx.moveTo(0, 7.5); ctx.lineTo(0, 12.5);
          ctx.arc(0, 16.5, 5.5, Math.PI * 1.12, Math.PI * 1.88);
          ctx.moveTo(0, 12.5); ctx.lineTo(0, 16.5);
          ctx.stroke();
        } else {
          ctx.globalAlpha = (isOffline ? 0.45 : 1) * alphaScale;
          setStroke(s.hitFlash > 0 ? SAT_HIT_LIGHT : SAT_STROKE_LIGHT);
          setFill(SAT_FILL_LIGHT);
          ctx.lineWidth = 1.15;

          ctx.strokeRect(-38, -6.5, 25, 13);
          ctx.strokeRect(13, -6.5, 25, 13);
          ctx.strokeRect(-7.5, -7.5, 15, 15);

          ctx.beginPath();
          for (const gx of [-32, -26, -19, 19, 26, 32]) {
            ctx.moveTo(gx, -6.5);
            ctx.lineTo(gx, 6.5);
          }
          ctx.moveTo(-38, 0); ctx.lineTo(-13, 0);
          ctx.moveTo(13, 0);  ctx.lineTo(38, 0);
          ctx.moveTo(-7.5, -7.5); ctx.lineTo(7.5, 7.5);
          ctx.moveTo(-13, 0); ctx.lineTo(-7.5, 0);
          ctx.moveTo(7.5, 0); ctx.lineTo(13, 0);
          ctx.moveTo(0, 7.5); ctx.lineTo(0, 12.5);
          ctx.moveTo(9, -9);
          ctx.lineTo(18, -18);
          ctx.lineTo(32, -18);
          ctx.moveTo(-38, -11); ctx.lineTo(-38, -8.5);
          ctx.moveTo(38, -11);  ctx.lineTo(38, -8.5);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(0, 16.5, 5.5, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(32, -18, 1.5, 0, PI2);
          ctx.fill();
        }

        // Auto-repair progress ring while offline (3s cycle)
        if (isOffline) {
          ctx.setLineDash([]);
          const progress = Math.max(0, Math.min(1, 1 - s.offlineTimer / 3.0));
          ctx.globalAlpha = 0.65 * alphaScale;
          setStroke(dark ? "#94e2d5" : SAT_REPAIR_LIGHT);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, 13.5, -Math.PI / 2, -Math.PI / 2 + progress * PI2);
          ctx.stroke();
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      // Pre-allocated particle batch scratch arrays (zero per-frame allocations)
      const pThrusterPink = [];
      const pThrusterTeal = [];
      const pMuzzle = [];
      const pSparks = [];
      const pDebrisTiers = [[], [], []];
      const DEBRIS_ALPHA_TIERS = [0.3, 0.6, 0.9];

      const drawRipplesAndParticles = (dark) => {
        // 1. Shield-hit & auto-repair ripples (grouped by kind)
        if (ripples.length > 0) {
          ctx.lineWidth = dark ? 1.5 : 1.25;
          for (const kind of ["hit", "repair"]) {
            let hasKind = false;
            for (const rp of ripples) {
              if (rp.kind === kind) { hasKind = true; break; }
            }
            if (!hasKind) continue;
            setStroke(
              dark
                ? (kind === "repair" ? "#94e2d5" : "#f38ba8")
                : (kind === "repair" ? "rgba(13, 110, 103, 0.65)" : "rgba(30, 64, 175, 0.65)")
            );
            for (const rp of ripples) {
              if (rp.kind !== kind) continue;
              const t = 1 - rp.life / rp.maxLife;
              const radius = rp.r + (rp.maxR - rp.r) * t;
              ctx.globalAlpha = Math.max(0, (1 - t) * rp.alpha);
              ctx.beginPath();
              ctx.arc(rp.x, rp.y, radius, 0, PI2);
              ctx.stroke();
            }
          }
        }

        // 2. Classify active particles into color/type buckets
        if (particles.length === 0) {
          ctx.globalAlpha = 1;
          return;
        }

        pThrusterPink.length = 0;
        pThrusterTeal.length = 0;
        pMuzzle.length = 0;
        pSparks.length = 0;
        pDebrisTiers[0].length = 0;
        pDebrisTiers[1].length = 0;
        pDebrisTiers[2].length = 0;

        for (const p of particles) {
          if (p.kind === "thruster") {
            if (dark) {
              if (p.alt) pThrusterTeal.push(p);
              else pThrusterPink.push(p);
            }
          } else if (p.kind === "muzzle") {
            pMuzzle.push(p);
          } else if (p.kind === "spark") {
            pSparks.push(p);
          } else {
            const ratio = Math.max(0, p.life / p.maxLife);
            const tier = ratio < 0.36 ? 0 : (ratio < 0.7 ? 1 : 2);
            pDebrisTiers[tier].push(p);
          }
        }

        // Batched thruster exhaust (Dark Mode)
        if (pThrusterPink.length > 0) {
          setFill("#f38ba8");
          ctx.globalAlpha = 0.62;
          ctx.beginPath();
          for (const p of pThrusterPink) {
            const r = p.r * Math.max(0.15, p.life / p.maxLife);
            ctx.moveTo(p.x + r, p.y);
            ctx.arc(p.x, p.y, r, 0, PI2);
          }
          ctx.fill();
        }
        if (pThrusterTeal.length > 0) {
          setFill("#94e2d5");
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          for (const p of pThrusterTeal) {
            const r = p.r * Math.max(0.15, p.life / p.maxLife);
            ctx.moveTo(p.x + r, p.y);
            ctx.arc(p.x, p.y, r, 0, PI2);
          }
          ctx.fill();
        }

        // Batched muzzle flashes
        if (pMuzzle.length > 0) {
          setFill(dark ? "#94e2d5" : "rgba(30, 64, 175, 0.8)");
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          for (const p of pMuzzle) {
            const r = p.r * Math.max(0.2, p.life / p.maxLife);
            ctx.moveTo(p.x + r, p.y);
            ctx.arc(p.x, p.y, r, 0, PI2);
          }
          ctx.fill();
        }

        // Batched shield sparks
        if (pSparks.length > 0) {
          setStroke(dark ? "#f38ba8" : "rgba(30, 64, 175, 0.75)");
          ctx.lineWidth = 1.2;
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          for (const p of pSparks) {
            ctx.moveTo(p.x - p.r, p.y);
            ctx.lineTo(p.x + p.r, p.y);
          }
          ctx.stroke();
        }

        // Batched faceted asteroid debris shards across 3 alpha tiers (no per-particle save/restore or fillStyle)
        const hasDebris = pDebrisTiers[0].length + pDebrisTiers[1].length + pDebrisTiers[2].length > 0;
        if (hasDebris) {
          if (dark) {
            setFill("rgba(203, 213, 225, 0.82)");
            setStroke("rgba(148, 226, 213, 0.45)");
            ctx.lineWidth = 0.8;
          } else {
            setStroke("rgba(30, 64, 175, 0.72)");
            ctx.lineWidth = 1.1;
          }

          for (let t = 0; t < 3; t++) {
            const bucket = pDebrisTiers[t];
            if (bucket.length === 0) continue;
            ctx.globalAlpha = DEBRIS_ALPHA_TIERS[t];
            ctx.beginPath();
            for (const p of bucket) {
              const ratio = Math.max(0, p.life / p.maxLife);
              const s = p.r * (0.55 + 0.45 * ratio);
              const c = Math.cos(p.rot || 0);
              const sn = Math.sin(p.rot || 0);
              const x0 = p.x + c * s;
              const y0 = p.y + sn * s;
              const x1 = p.x + c * (-s * 0.7) - sn * (s * 0.85);
              const y1 = p.y + sn * (-s * 0.7) + c * (s * 0.85);
              const x2 = p.x + c * (-s * 0.85) - sn * (-s * 0.75);
              const y2 = p.y + sn * (-s * 0.85) + c * (-s * 0.75);
              ctx.moveTo(x0, y0);
              ctx.lineTo(x1, y1);
              ctx.lineTo(x2, y2);
              ctx.closePath();
            }
            if (dark) ctx.fill();
            ctx.stroke();
          }
        }

        ctx.globalAlpha = 1;
      };

      const drawBolts = (dark) => {
        if (bolts.length === 0) return;

        ctx.lineCap = "round";
        ctx.globalAlpha = 1;

        if (dark) {
          // Pass 1: lightweight layered soft teal aura (replaces expensive shadowBlur)
          setStroke("rgba(148, 226, 213, 0.28)");
          ctx.lineWidth = 6.2;
          ctx.beginPath();
          for (const b of bolts) {
            const c = Math.cos(b.angle);
            const s = Math.sin(b.angle);
            ctx.moveTo(b.x - c * 13, b.y - s * 13);
            ctx.lineTo(b.x + c * 4, b.y + s * 4);
          }
          ctx.stroke();

          // Pass 2: crisp teal energy sheath
          setStroke("#94e2d5");
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (const b of bolts) {
            const c = Math.cos(b.angle);
            const s = Math.sin(b.angle);
            ctx.moveTo(b.x - c * 13, b.y - s * 13);
            ctx.lineTo(b.x + c * 4, b.y + s * 4);
          }
          ctx.stroke();

          // Pass 3: high-energy pink core
          setStroke("#f38ba8");
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          for (const b of bolts) {
            const c = Math.cos(b.angle);
            const s = Math.sin(b.angle);
            ctx.moveTo(b.x - c * 9, b.y - s * 9);
            ctx.lineTo(b.x + c * 4.5, b.y + s * 4.5);
          }
          ctx.stroke();
        } else {
          // Crisp slate-blue orbital blueprint vector bolts (single batched stroke)
          setStroke("rgba(30, 64, 175, 0.85)");
          ctx.lineWidth = 1.65;
          ctx.beginPath();
          for (const b of bolts) {
            const c = Math.cos(b.angle);
            const s = Math.sin(b.angle);
            ctx.moveTo(b.x - c * 13, b.y - s * 13);
            ctx.lineTo(b.x + c * 4, b.y + s * 4);
            const tipX = b.x + c * 4.5;
            const tipY = b.y + s * 4.5;
            ctx.moveTo(b.x + c * 1 - s * -2.3, b.y + s * 1 + c * -2.3);
            ctx.lineTo(tipX, tipY);
            ctx.lineTo(b.x + c * 1 - s * 2.3, b.y + s * 1 + c * 2.3);
          }
          ctx.stroke();
        }
      };

      // ~32px Gundam-inspired tactical mecha silhouette (local +X = forward, V-fin tip at (+12.5, 0))
      const traceMechaParts = () => ({
        leftBinder: [[-4.5, -4.2], [-14.5, -13.2], [-11.2, -14.2], [-1.5, -6.2]],
        rightBinder: [[-4.5, 4.2], [-14.5, 13.2], [-11.2, 14.2], [-1.5, 6.2]],
        leftShoulder: [[-3.8, -4.8], [4.2, -5.2], [5.4, -10.8], [-0.8, -12.2], [-5.2, -9.2]],
        rightShoulder: [[-3.8, 4.8], [4.2, 5.2], [5.4, 10.8], [-0.8, 12.2], [-5.2, 9.2]],
        shield: [[-2.5, -10.4], [8.5, -10.0], [10.8, -11.4], [8.2, -12.9], [-2.8, -12.6]],
        chest: [[-4.8, -5.0], [5.4, -4.4], [6.6, 0], [5.4, 4.4], [-4.8, 5.0]],
        helmet: [[1.6, -3.5], [7.2, -3.3], [9.8, 0], [7.2, 3.3], [1.6, 3.5]],
        vFin: [[12.5, 0], [5.8, -7.8], [7.6, -6.8], [10.4, -1.1], [10.4, 1.1], [7.6, 6.8], [5.8, 7.8]]
      });
      const mechaParts = traceMechaParts();

      const tracePoly = (pts) => {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.closePath();
      };

      const drawMecha = (dark, timeSec, isMoving) => {
        if (mechaAlpha <= 0.02 || !isPilotSupported()) return;

        ctx.save();
        ctx.globalAlpha = mechaAlpha;

        // 1. Right-click Anchor Ring & 360-degree Aiming Sightline
        if (isAnchored) {
          ctx.save();
          ctx.translate(anchorX, anchorY);
          ctx.rotate(timeSec * 0.5);
          ctx.strokeStyle = dark
            ? "rgba(148, 226, 213, 0.48)"
            : "rgba(30, 64, 175, 0.52)";
          ctx.lineWidth = 1.2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(0, 0, 21, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
            ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24);
            ctx.stroke();
          }
          ctx.restore();

          // Faint aiming sightline toward (mouseX, mouseY)
          ctx.save();
          ctx.strokeStyle = dark
            ? "rgba(148, 226, 213, 0.34)"
            : "rgba(30, 64, 175, 0.45)";
          ctx.lineWidth = 1.05;
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          ctx.moveTo(anchorX + Math.cos(mechaAngle) * 16, anchorY + Math.sin(mechaAngle) * 16);
          ctx.lineTo(mouseX, mouseY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // 2. Gundam-inspired Mecha Sprite at (mechaX, mechaY)
        ctx.save();
        ctx.translate(mechaX, mechaY);
        ctx.rotate(mechaAngle);

        if (dark) {
          // Swept wing binders (White/slate armor #cdd6f4)
          ctx.fillStyle = "#cdd6f4";
          ctx.strokeStyle = "rgba(137, 180, 250, 0.55)";
          ctx.lineWidth = 0.9;
          tracePoly(mechaParts.leftBinder);
          ctx.fill();
          ctx.stroke();
          tracePoly(mechaParts.rightBinder);
          ctx.fill();
          ctx.stroke();

          // Backpack & twin vernier thrusters (#f38ba8)
          ctx.fillStyle = "#45475a";
          ctx.fillRect(-10.5, -4.4, 5.8, 8.8);
          ctx.fillStyle = "#f38ba8";
          const flareLen = isMoving ? 4.2 + Math.sin(timeSec * 36) * 1.4 : 2.0;
          ctx.beginPath();
          ctx.moveTo(-10.5, -3.5);
          ctx.lineTo(-10.5 - flareLen, -2.5);
          ctx.lineTo(-10.5, -1.5);
          ctx.moveTo(-10.5, 1.5);
          ctx.lineTo(-10.5 - flareLen, 2.5);
          ctx.lineTo(-10.5, 3.5);
          ctx.closePath();
          ctx.fill();

          // Starboard Beam Rifle + lightweight layered Teal barrel glow (#94e2d5, zero shadowBlur)
          ctx.fillStyle = "#585b70";
          ctx.fillRect(1.5, 4.6, 8.0, 2.4);
          ctx.lineCap = "round";
          ctx.strokeStyle = "rgba(148, 226, 213, 0.30)";
          ctx.lineWidth = 5.2;
          ctx.beginPath();
          ctx.moveTo(8.5, 5.7);
          ctx.lineTo(17.5, 5.7);
          ctx.stroke();

          ctx.strokeStyle = "#94e2d5";
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(8.5, 5.7);
          ctx.lineTo(17.5, 5.7);
          ctx.stroke();

          // Port forearm shield (#cdd6f4 + #89b4fa trim)
          ctx.fillStyle = "#cdd6f4";
          ctx.strokeStyle = "#89b4fa";
          ctx.lineWidth = 0.9;
          tracePoly(mechaParts.shield);
          ctx.fill();
          ctx.stroke();

          // Shoulders & Chest Torso (Catppuccin Blue #89b4fa + white collar trim)
          ctx.fillStyle = "#89b4fa";
          ctx.strokeStyle = "#cdd6f4";
          ctx.lineWidth = 0.85;
          tracePoly(mechaParts.leftShoulder);
          ctx.fill();
          ctx.stroke();
          tracePoly(mechaParts.rightShoulder);
          ctx.fill();
          ctx.stroke();

          tracePoly(mechaParts.chest);
          ctx.fill();
          ctx.stroke();

          // Cockpit & chest vents
          ctx.fillStyle = "#f38ba8";
          ctx.fillRect(-0.8, -1.3, 3.2, 2.6);
          ctx.fillStyle = "#cdd6f4";
          ctx.fillRect(1.8, -3.6, 1.8, 1.6);
          ctx.fillRect(1.8, 2.0, 1.8, 1.6);

          // Faceted Gundam Helmet (#cdd6f4) + dual Teal eye visor (#94e2d5)
          ctx.fillStyle = "#cdd6f4";
          ctx.strokeStyle = "#313244";
          ctx.lineWidth = 0.75;
          tracePoly(mechaParts.helmet);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = "#94e2d5";
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(7.4, -2.0);
          ctx.lineTo(8.5, 0);
          ctx.lineTo(7.4, 2.0);
          ctx.stroke();

          // Iconic Red/Pink V-Fin (#f38ba8) whose forward tip is at (+12.5, 0)
          ctx.fillStyle = "#f38ba8";
          tracePoly(mechaParts.vFin);
          ctx.fill();
        } else {
          // Light Mode (Orbital Blueprint): clean 1.2px slate-blue technical wireframe + crisp aiming vector line
          const blueprintStroke = "rgba(30, 64, 175, 0.75)";
          const blueprintFill = "rgba(248, 250, 252, 0.78)";

          // Crisp aiming vector line extending forward from V-fin / rifle axis
          ctx.strokeStyle = "rgba(30, 64, 175, 0.55)";
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(13.5, 0);
          ctx.lineTo(27.5, 0);
          ctx.moveTo(24.5, -2.2);
          ctx.lineTo(27.5, 0);
          ctx.lineTo(24.5, 2.2);
          ctx.stroke();

          ctx.fillStyle = blueprintFill;
          ctx.strokeStyle = blueprintStroke;
          ctx.lineWidth = 1.2;
          ctx.lineJoin = "round";

          // Binders & backpack
          for (const poly of [mechaParts.leftBinder, mechaParts.rightBinder]) {
            tracePoly(poly);
            ctx.fill();
            ctx.stroke();
          }
          ctx.fillRect(-10.5, -4.4, 5.8, 8.8);
          ctx.strokeRect(-10.5, -4.4, 5.8, 8.8);

          // Twin vernier nozzles wireframe
          ctx.beginPath();
          ctx.moveTo(-10.5, -3.4); ctx.lineTo(-13.2, -2.5); ctx.lineTo(-10.5, -1.6);
          ctx.moveTo(-10.5, 1.6);  ctx.lineTo(-13.2, 2.5);  ctx.lineTo(-10.5, 3.4);
          ctx.stroke();

          // Beam rifle wireframe
          ctx.beginPath();
          ctx.rect(1.5, 4.6, 8.2, 2.2);
          ctx.moveTo(9.7, 5.7);
          ctx.lineTo(17.5, 5.7);
          ctx.moveTo(15.5, 4.3);
          ctx.lineTo(15.5, 7.1);
          ctx.stroke();

          // Shield, shoulders & chest wireframe
          for (const poly of [
            mechaParts.shield,
            mechaParts.leftShoulder,
            mechaParts.rightShoulder,
            mechaParts.chest
          ]) {
            tracePoly(poly);
            ctx.fill();
            ctx.stroke();
          }

          // Internal CAD cross-lines on chest
          ctx.beginPath();
          ctx.moveTo(-4.2, 0);
          ctx.lineTo(6.4, 0);
          ctx.moveTo(0.5, -4.4);
          ctx.lineTo(0.5, 4.4);
          ctx.stroke();

          // Helmet & V-Fin wireframe
          tracePoly(mechaParts.helmet);
          ctx.fill();
          ctx.stroke();

          tracePoly(mechaParts.vFin);
          ctx.fill();
          ctx.stroke();
        }

        ctx.restore();

        // 3. Exact click-hotspot targeting pip at (mouseX, mouseY)
        if (spacePilotActive || isAnchored) {
          ctx.save();
          ctx.translate(mouseX, mouseY);
          if (dark) {
            ctx.fillStyle = "#f38ba8";
            ctx.beginPath();
            ctx.arc(0, 0, 1.7, 0, Math.PI * 2);
            ctx.fill();
            if (isAnchored) {
              ctx.strokeStyle = "rgba(148, 226, 213, 0.78)";
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(-6, 0); ctx.lineTo(-2.5, 0);
              ctx.moveTo(2.5, 0); ctx.lineTo(6, 0);
              ctx.moveTo(0, -6); ctx.lineTo(0, -2.5);
              ctx.moveTo(0, 2.5); ctx.lineTo(0, 6);
              ctx.stroke();
            }
          } else {
            ctx.strokeStyle = "rgba(30, 64, 175, 0.85)";
            ctx.fillStyle = "rgba(30, 64, 175, 0.85)";
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
            ctx.fill();
            if (isAnchored) {
              ctx.beginPath();
              ctx.moveTo(-6, 0); ctx.lineTo(-2.4, 0);
              ctx.moveTo(2.4, 0); ctx.lineTo(6, 0);
              ctx.moveTo(0, -6); ctx.lineTo(0, -2.4);
              ctx.moveTo(0, 2.4); ctx.lineTo(0, 6);
              ctx.stroke();
            }
          }
          ctx.restore();
        }

        ctx.restore();
      };

      const drawBlueprintSchematic = () => {
        ctx.save();
        ctx.strokeStyle = "rgba(30, 64, 175, 0.24)";
        ctx.fillStyle = "rgba(30, 64, 175, 0.24)";
        ctx.lineWidth = 1.15;

        const arcs = [
          { cx: -width * 0.14, cy: height * 0.55, r: Math.max(width * 0.34, 280), start: -Math.PI * 0.36, end: Math.PI * 0.32, arrowAt: -Math.PI * 0.08 },
          { cx: width * 1.14,  cy: height * 0.45, r: Math.max(width * 0.34, 280), start: Math.PI * 0.68,  end: Math.PI * 1.36, arrowAt: Math.PI * 1.04 }
        ];

        for (const arc of arcs) {
          ctx.setLineDash([7, 6]);
          ctx.beginPath();
          ctx.arc(arc.cx, arc.cy, arc.r, arc.start, arc.end);
          ctx.stroke();
          ctx.setLineDash([]);

          const ax = arc.cx + Math.cos(arc.arrowAt) * arc.r;
          const ay = arc.cy + Math.sin(arc.arrowAt) * arc.r;
          const tangent = arc.arrowAt + Math.PI / 2;
          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(tangent);
          ctx.beginPath();
          ctx.moveTo(6, 0);
          ctx.lineTo(-4.5, -3.5);
          ctx.lineTo(-4.5, 3.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        const ellipses = [
          { cx: width * 0.11, cy: height * 0.26, rx: 115, ry: 38, rot: -0.42, arrowAngle: 0.4 },
          { cx: width * 0.89, cy: height * 0.74, rx: 125, ry: 42, rot: 0.38,  arrowAngle: Math.PI + 0.35 }
        ];

        for (const el of ellipses) {
          ctx.save();
          ctx.translate(el.cx, el.cy);
          ctx.rotate(el.rot);
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.ellipse(0, 0, el.rx, el.ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          const px = Math.cos(el.arrowAngle) * el.rx;
          const py = Math.sin(el.arrowAngle) * el.ry;
          const tx = -Math.sin(el.arrowAngle) * el.rx;
          const ty = Math.cos(el.arrowAngle) * el.ry;
          ctx.translate(px, py);
          ctx.rotate(Math.atan2(ty, tx));
          ctx.beginPath();
          ctx.moveTo(5.5, 0);
          ctx.lineTo(-4, -3);
          ctx.lineTo(-4, 3);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        for (const c of crosshairs) {
          const cx = c.nx * width;
          const cy = c.ny * height;
          ctx.beginPath();
          ctx.moveTo(cx - 5.5, cy); ctx.lineTo(cx + 5.5, cy);
          ctx.moveTo(cx, cy - 5.5); ctx.lineTo(cx, cy + 5.5);
          ctx.stroke();
        }

        ctx.strokeStyle = "rgba(30, 64, 175, 0.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 12) {
          const len = x % 48 === 0 ? 8 : 4;
          ctx.moveTo(x, 0); ctx.lineTo(x, len);
          ctx.moveTo(x, height); ctx.lineTo(x, height - len);
        }
        for (let y = 0; y <= height; y += 12) {
          const len = y % 48 === 0 ? 8 : 4;
          ctx.moveTo(0, y); ctx.lineTo(len, y);
          ctx.moveTo(width, y); ctx.lineTo(width - len, y);
        }
        ctx.stroke();

        ctx.restore();
      };

      const updateSimulation = (dt, dark) => {
        if (dt <= 0) return false;

        // 1. Update delayed asteroid respawn queue
        for (let i = respawnQueue.length - 1; i >= 0; i--) {
          respawnQueue[i].delay -= dt;
          if (respawnQueue[i].delay <= 0) {
            const side = respawnQueue[i].side;
            respawnQueue.splice(i, 1);
            if (asteroids.length < MAX_ASTEROIDS) {
              asteroids.push(spawnEdgeAsteroid(side));
            }
          }
        }

        // 2. Update satellites (framing outer left/right 28% margin lanes + 3s auto-repair)
        const satPad = 60;
        const leftMax = width * 0.26;
        const rightMin = width * 0.74;
        let hudDirty = false;

        for (const s of satellites) {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          if (s.y > height + satPad) s.y = -satPad;
          if (s.y < -satPad) s.y = height + satPad;
          if (s.side === "left") {
            if (s.x < 24 || s.x > leftMax) s.vx = -s.vx;
          } else {
            if (s.x < rightMin || s.x > width - 24) s.vx = -s.vx;
          }

          if (s.hitFlash > 0) {
            s.hitFlash = Math.max(0, s.hitFlash - dt * 3.5);
          }
          if (s.invulnTimer > 0) {
            s.invulnTimer = Math.max(0, s.invulnTimer - dt);
          }
          if (s.offlineTimer > 0) {
            s.offlineTimer -= dt;
            if (s.offlineTimer <= 0) {
              s.offlineTimer = 0;
              s.invulnTimer = 1.6;
              hudDirty = true;
              ripples.push({
                x: s.x,
                y: s.y,
                r: 10,
                maxR: 36 * s.scale,
                alpha: 0.65,
                life: 0.45,
                maxLife: 0.45,
                kind: "repair"
              });
            }
          }
        }

        // 3. Update asteroids & recycle out-of-bounds trajectories from outer edges
        const cullPad = 68;
        for (let i = asteroids.length - 1; i >= 0; i--) {
          const a = asteroids[i];
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.rot += a.rotSpeed * dt;
          a.age += dt;

          if (!a.enteredViewport) {
            if (a.x >= -8 && a.x <= width + 8 && a.y >= -8 && a.y <= height + 8) {
              a.enteredViewport = true;
            }
          }

          // Keep drift biased toward outer margin lanes if an asteroid wanders too far inward
          if (a.side === "left" && a.x > width * 0.31 && a.vx > 0) {
            a.vx = -Math.abs(a.vx) * 0.75;
          } else if (a.side === "right" && a.x < width * 0.69 && a.vx < 0) {
            a.vx = Math.abs(a.vx) * 0.75;
          }

          const outOfBounds =
            a.x < -cullPad ||
            a.x > width + cullPad ||
            a.y < -cullPad ||
            a.y > height + cullPad;

          if ((a.enteredViewport && outOfBounds) || a.age > 34) {
            asteroids[i] = spawnEdgeAsteroid(a.side);
          }
        }

        // 4. Update beam bolts & Bolt-vs-Asteroid collisions
        for (let bi = bolts.length - 1; bi >= 0; bi--) {
          const b = bolts[bi];
          b.prevX = b.x;
          b.prevY = b.y;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.life -= dt;

          if (
            b.life <= 0 ||
            b.x < -50 ||
            b.x > width + 50 ||
            b.y < -50 ||
            b.y > height + 50
          ) {
            bolts.splice(bi, 1);
            continue;
          }

          let hitAsteroid = false;
          for (let ai = asteroids.length - 1; ai >= 0; ai--) {
            const a = asteroids[ai];
            const hitR = a.radius + 3.5;
            if (pointToSegmentDistSq(a.x, a.y, b.prevX, b.prevY, b.x, b.y) <= hitR * hitR) {
              const shardCount = 6 + Math.floor(Math.random() * 5); // 6-10 fading debris particles
              spawnDebrisBurst(a.x, a.y, a.vx, a.vy, shardCount, "debris");
              const prevSide = a.side;
              asteroids.splice(ai, 1);
              bolts.splice(bi, 1);
              clearedCount++;
              hudDirty = true;
              respawnQueue.push({
                delay: 0.75 + Math.random() * 0.85,
                side: prevSide
              });
              hitAsteroid = true;
              break;
            }
          }
          if (hitAsteroid) continue;
        }

        // 5. Asteroid-vs-Satellite collisions
        for (let ai = asteroids.length - 1; ai >= 0; ai--) {
          const a = asteroids[ai];
          for (const s of satellites) {
            if (s.offlineTimer > 0 || s.invulnTimer > 0) continue;
            const hitDist = a.radius + 15.5 * s.scale;
            const dx = a.x - s.x;
            const dy = a.y - s.y;
            if (dx * dx + dy * dy <= hitDist * hitDist) {
              s.offlineTimer = 3.0; // 3s auto-repair respawn
              s.hitFlash = 1.0;
              hudDirty = true;

              ripples.push({
                x: s.x,
                y: s.y,
                r: 12,
                maxR: 44 * s.scale,
                alpha: 0.9,
                life: 0.55,
                maxLife: 0.55,
                kind: "hit"
              });
              spawnDebrisBurst(s.x, s.y, 0, 0, 7, "spark");
              spawnDebrisBurst(a.x, a.y, a.vx * 0.3, a.vy * 0.3, 7, "debris");

              const prevSide = a.side;
              asteroids.splice(ai, 1);
              respawnQueue.push({
                delay: 1.8 + Math.random() * 1.2,
                side: prevSide
              });
              break;
            }
          }
        }

        if (hudDirty) updateHud();

        // 6. Update particles & ripples
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= Math.exp(-2.4 * dt);
          p.vy *= Math.exp(-2.4 * dt);
          if (p.rotSpeed) p.rot += p.rotSpeed * dt;
          p.life -= dt;
          if (p.life <= 0) particles.splice(i, 1);
        }

        for (let i = ripples.length - 1; i >= 0; i--) {
          ripples[i].life -= dt;
          if (ripples[i].life <= 0) ripples.splice(i, 1);
        }

        // 7. Update Mecha Kinematics (1:1 zero-lag cursor tracking when unlocked), Thrusters & Firing
        const shouldShowMecha = (spacePilotActive || isAnchored) && isPilotSupported();
        const targetAlpha = shouldShowMecha ? 1 : 0;
        mechaAlpha += (targetAlpha - mechaAlpha) * (1 - Math.exp(-22 * dt));

        if (isAnchored) {
          mechaX = anchorX;
          mechaY = anchorY;
          const aimDx = mouseX - anchorX;
          const aimDy = mouseY - anchorY;
          if (aimDx * aimDx + aimDy * aimDy > 9) {
            targetAngle = Math.atan2(aimDy, aimDx);
            mechaAngle = targetAngle;
          }
        } else {
          const moveMag = Math.hypot(moveVecX, moveVecY);
          if (moveMag > 2.2) {
            targetAngle = Math.atan2(moveVecY, moveVecX);
          }
          moveVecX *= Math.exp(-14 * dt);
          moveVecY *= Math.exp(-14 * dt);

          mechaAngle = lerpAngle(mechaAngle, targetAngle, 1 - Math.exp(-22 * dt));

          // Direct 1:1 snap so top-left V-fin hotspot tracks (mouseX, mouseY) with zero trailing lag
          mechaX = mouseX - Math.cos(mechaAngle) * VFIN_OFFSET;
          mechaY = mouseY - Math.sin(mechaAngle) * VFIN_OFFSET;
        }

        const mechaSpeed = Math.hypot(mechaX - lastRenderMechaX, mechaY - lastRenderMechaY) / dt;
        lastRenderMechaX = mechaX;
        lastRenderMechaY = mechaY;
        const isMoving = mechaSpeed > 38;

        // Subtle thruster exhaust particles when moving in Dark Mode
        if (dark && mechaAlpha > 0.35 && isMoving) {
          thrusterEmitAcc += dt * Math.min(42, 14 + mechaSpeed * 0.05);
          while (thrusterEmitAcc >= 1) {
            thrusterEmitAcc -= 1;
            const cosA = Math.cos(mechaAngle);
            const sinA = Math.sin(mechaAngle);
            const nozzleY = Math.random() < 0.5 ? -2.5 : 2.5;
            const nx = mechaX + cosA * -11.5 - sinA * nozzleY;
            const ny = mechaY + sinA * -11.5 + cosA * nozzleY;
            const backSpeed = 32 + Math.random() * 34;
            const spread = (Math.random() - 0.5) * 0.4;
            const exhaustAng = mechaAngle + Math.PI + spread;
            const maxLife = 0.2 + Math.random() * 0.14;
            particles.push({
              x: nx,
              y: ny,
              vx: Math.cos(exhaustAng) * backSpeed,
              vy: Math.sin(exhaustAng) * backSpeed,
              r: 1.2 + Math.random() * 1.1,
              life: maxLife,
              maxLife,
              alt: Math.random() < 0.28,
              kind: "thruster"
            });
          }
        } else {
          thrusterEmitAcc = 0;
        }

        // Rapid-fire beam rifle cooldown (~7-8 shots/sec while LMB is held)
        if (fireCooldown > 0) {
          fireCooldown = Math.max(0, fireCooldown - dt);
        }
        if (isFiring && spacePilotActive && fireCooldown <= 0) {
          fireBeamBolt();
        }

        return isMoving;
      };

      const drawBatchedStarfield = (timeSec) => {
        for (let b = 0; b < STAR_COLORS.length; b++) {
          const bucket = starBuckets[b];
          const color = STAR_COLORS[b];
          starTierScratch[0].length = 0;
          starTierScratch[1].length = 0;
          starTierScratch[2].length = 0;
          starTierScratch[3].length = 0;
          starSpikeScratch.length = 0;

          for (let i = 0; i < bucket.length; i++) {
            const st = bucket[i];
            const sx = st.nx * width;
            const sy = st.ny * height;
            const centerAtten = 0.45 + 0.55 * marginAlpha(sx);
            const alpha = (st.baseAlpha + Math.sin(timeSec * st.speed + st.phase) * st.amp) * centerAtten;
            const tier = alpha < 0.34 ? 0 : (alpha < 0.55 ? 1 : (alpha < 0.77 ? 2 : 3));
            starTierScratch[tier].push(sx, sy, st.r);
            if (st.spikes) {
              starSpikeScratch.push(sx, sy, st.r * 5.2);
            }
          }

          setFill(color);
          for (let t = 0; t < 4; t++) {
            const coords = starTierScratch[t];
            if (coords.length === 0) continue;
            ctx.globalAlpha = STAR_ALPHA_TIERS[t];
            ctx.beginPath();
            for (let k = 0; k < coords.length; k += 3) {
              const sx = coords[k];
              const sy = coords[k + 1];
              const r = coords[k + 2];
              ctx.moveTo(sx + r, sy);
              ctx.arc(sx, sy, r, 0, PI2);
            }
            ctx.fill();
          }

          if (starSpikeScratch.length > 0) {
            setStroke(color);
            ctx.globalAlpha = 0.48;
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            for (let k = 0; k < starSpikeScratch.length; k += 3) {
              const sx = starSpikeScratch[k];
              const sy = starSpikeScratch[k + 1];
              const spikeLen = starSpikeScratch[k + 2];
              ctx.moveTo(sx - spikeLen, sy);
              ctx.lineTo(sx + spikeLen, sy);
              ctx.moveTo(sx, sy - spikeLen);
              ctx.lineTo(sx, sy + spikeLen);
            }
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
      };

      const renderFrame = (timeSec, dt) => {
        ctx.clearRect(0, 0, width, height);
        resetStyleCache();
        const dark = isDarkTheme();
        const isMoving = updateSimulation(dt, dark);

        if (dark) {
          drawBatchedStarfield(timeSec);
        } else {
          drawBlueprintSchematic();
          resetStyleCache();
        }

        for (const a of asteroids) {
          drawAsteroid(a, dark);
        }

        for (const s of satellites) {
          drawSatellite(s, dark);
        }

        drawRipplesAndParticles(dark);
        drawBolts(dark);
        drawMecha(dark, timeSec, isMoving);
        resetStyleCache();
      };

      const IDLE_FRAME_INTERVAL = 1000 / 30;
      let animId = null;
      let lastTime = 0;
      let windowFocused = typeof document.hasFocus === "function" ? document.hasFocus() : true;

      const isPaused = () =>
        document.hidden ||
        !windowFocused ||
        (typeof document.hasFocus === "function" && !document.hasFocus());

      const stopLoop = () => {
        if (animId !== null) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      };

      const tick = (now) => {
        if (isPaused() || reducedMotionQuery.matches) {
          animId = null;
          return;
        }
        const activePiloting = document.body.classList.contains("space-pilot-active") || isAnchored;
        if (!activePiloting && lastTime && now - lastTime < IDLE_FRAME_INTERVAL - 1.5) {
          animId = requestAnimationFrame(tick);
          return;
        }
        const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
        lastTime = now;
        renderFrame(now / 1000, dt);
        animId = requestAnimationFrame(tick);
      };

      const startOrRender = () => {
        stopLoop();
        lastTime = 0;
        if (!isPilotSupported()) {
          resetInputState();
        }
        updateHud();
        if (reducedMotionQuery.matches || isPaused()) {
          renderFrame(0, 0);
        } else {
          animId = requestAnimationFrame(tick);
        }
      };

      resizeCanvas();
      startOrRender();

      let resizeRaf = null;
      window.addEventListener("resize", () => {
        if (resizeRaf) cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(() => {
          resizeRaf = null;
          resizeCanvas();
          if (reducedMotionQuery.matches || isPaused()) renderFrame(0, 0);
        });
      });

      const pauseCanvas = () => {
        resetInputState();
        stopLoop();
      };

      window.addEventListener("blur", () => {
        windowFocused = false;
        pauseCanvas();
      });

      window.addEventListener("focus", () => {
        windowFocused = true;
        if (!document.hidden) {
          startOrRender();
        }
      });

      document.addEventListener("visibilitychange", () => {
        if (isPaused()) {
          pauseCanvas();
        } else {
          startOrRender();
        }
      });

      if (themeToggle) {
        themeToggle.addEventListener("click", () => {
          if (reducedMotionQuery.matches || isPaused()) renderFrame(0, 0);
        });
      }

      if (typeof reducedMotionQuery.addEventListener === "function") {
        reducedMotionQuery.addEventListener("change", startOrRender);
      }
      if (typeof finePointerQuery.addEventListener === "function") {
        finePointerQuery.addEventListener("change", startOrRender);
      }
    }
  }

  /* --- Form Double-Submission Prevention --- */
  const contactForm = document.getElementById("contact-form");
  if (contactForm) {
    contactForm.addEventListener("submit", () => {
      const submitBtn = contactForm.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending...";
      }
    });
  }

  /* --- Dynamic Copyright Year --- */
  const yearSpan = document.getElementById("current-year");
  if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
  }

  /* --- Scroll Animations --- */
  const sectionsToAnimate = document.querySelectorAll('.fade-in-section');
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (prefersReducedMotion) {
    sectionsToAnimate.forEach(section => {
      section.classList.add('visible');
    });
  } else {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.1
    });
    sectionsToAnimate.forEach(section => {
      observer.observe(section);
    });
  }
});
