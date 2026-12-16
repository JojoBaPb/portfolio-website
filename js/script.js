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
      name: "GraphQL CRM",
      track: "backend",
      pitch: "Customer Relationship Management backend leveraging Django and Graphene-Django GraphQL for structured queries, paired with Celery for background automation.",
      demonstrates: [
        "Flexible GraphQL query and mutation schemas eliminating client over-fetching",
        "Asynchronous task processing with Celery and Redis message brokers for background jobs",
        "Automated recurring cron tasks scheduled via Celery Beat",
        "Multi-tenant access controls and relational query optimization"
      ],
      decision: "Leveraged GraphQL to allow modular client consumers to fetch nested relationship graphs in a single network round-trip while offloading batch operations to background Celery workers.",
      technologies: ["Django", "GraphQL", "Graphene-Django", "Celery", "Redis", "PostgreSQL", "Python"],
      github: "https://github.com/JojoBaPb/alx-backend-graphql_crm",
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

  /* --- Full-Page Aerospace Background Renderer (Deep Space / Orbital Blueprint) --- */
  const cosmosCanvas = document.getElementById("cosmos-canvas");
  if (cosmosCanvas) {
    const ctx = cosmosCanvas.getContext("2d");
    if (ctx) {
      const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      let width = window.innerWidth;
      let height = window.innerHeight;
      let dpr = Math.min(window.devicePixelRatio || 1, 2);

      const isDarkTheme = () =>
        document.documentElement.classList.contains("dark-mode") ||
        document.body.classList.contains("dark-mode");

      // Deterministic PRNG for clean, balanced initial placement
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
        if (distFromEdge >= 0.42) return 0.14;
        const t = (distFromEdge - 0.24) / (0.42 - 0.24);
        return 1 - t * 0.86;
      };

      // Helper to place objects in the outer left or right 28% margin lanes
      const pickMarginX = (side) =>
        side === "left"
          ? (0.04 + rand() * 0.20) * width
          : (0.76 + rand() * 0.20) * width;

      // ~130 multi-depth twinkling stars (Dark Mode) with warm/cool tints + 5 diffraction-spike stars
      const starTints = [
        "205, 214, 244", // #cdd6f4 (Text)
        "137, 180, 250", // #89b4fa (Blue)
        "249, 226, 175"  // #f9e2af (Yellow)
      ];
      const stars = Array.from({ length: 130 }, (_, idx) => {
        const isHeroStar = idx < 5;
        let nx = rand();
        if (isHeroStar) {
          nx = idx % 2 === 0 ? 0.05 + rand() * 0.19 : 0.76 + rand() * 0.19;
        }
        return {
          nx,
          ny: isHeroStar ? 0.10 + rand() * 0.80 : rand(),
          r: isHeroStar ? 1.8 + rand() * 0.4 : 0.5 + rand() * 1.5,
          baseAlpha: isHeroStar ? 0.78 : 0.24 + rand() * 0.54,
          amp: isHeroStar ? 0.14 : 0.12 + rand() * 0.22,
          speed: 0.45 + rand() * 1.45,
          phase: rand() * Math.PI * 2,
          rgb: starTints[idx % starTints.length],
          spikes: isHeroStar
        };
      });

      // 7 slow-drifting tumbling polyhedral asteroids (26-44px diameter -> 13-22px radius)
      const asteroids = Array.from({ length: 7 }, (_, idx) => {
        const side = idx % 2 === 0 ? "left" : "right";
        const sides = 7 + (idx % 3);
        const radius = 13 + rand() * 9;
        const verts = [];
        for (let i = 0; i < sides; i++) {
          const a = (i / sides) * Math.PI * 2;
          const dist = radius * (0.76 + rand() * 0.28);
          verts.push({ x: Math.cos(a) * dist, y: Math.sin(a) * dist });
        }
        return {
          side,
          x: pickMarginX(side),
          y: (0.08 + (idx / 7) * 0.84) * height,
          vx: (rand() - 0.5) * 3.2,
          vy: (idx % 2 === 0 ? 1 : -1) * (4.5 + rand() * 5.5),
          rot: rand() * Math.PI * 2,
          rotSpeed: (rand() > 0.5 ? 1 : -1) * (0.08 + rand() * 0.15),
          radius,
          verts,
          ridgeX: (rand() - 0.5) * radius * 0.35,
          ridgeY: (rand() - 0.5) * radius * 0.35
        };
      });

      // 4 minimal vector satellites (65-90px Dark / 75-100px Light wingspan) framing outer margins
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
          scale: 0.86 + rand() * 0.32
        };
      });

      // Coordinate reticles (+) placed in the outer left/right 28% margins
      const crosshairs = Array.from({ length: 12 }, (_, idx) => ({
        nx: idx % 2 === 0 ? 0.04 + rand() * 0.21 : 0.75 + rand() * 0.21,
        ny: 0.08 + rand() * 0.84
      }));

      const resizeCanvas = () => {
        const prevW = width || 1;
        const prevH = height || 1;
        width = window.innerWidth;
        height = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        cosmosCanvas.width = Math.floor(width * dpr);
        cosmosCanvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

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

      const drawAsteroid = (a, dark) => {
        const alphaScale = marginAlpha(a.x);
        if (alphaScale <= 0.02) return;

        ctx.save();
        ctx.globalAlpha = alphaScale;
        ctx.translate(a.x, a.y);
        ctx.rotate(a.rot);

        const v = a.verts;
        if (dark) {
          // Two-tone lit & shadow facet shading
          for (let i = 0; i < v.length; i++) {
            const next = v[(i + 1) % v.length];
            ctx.beginPath();
            ctx.moveTo(a.ridgeX, a.ridgeY);
            ctx.lineTo(v[i].x, v[i].y);
            ctx.lineTo(next.x, next.y);
            ctx.closePath();
            ctx.fillStyle = i < Math.ceil(v.length / 2)
              ? "rgba(148, 163, 184, 0.34)"
              : "rgba(71, 85, 105, 0.38)";
            ctx.fill();
          }

          // Crisp polyhedral rim & ridge crease
          ctx.strokeStyle = "rgba(203, 213, 225, 0.24)";
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(v[0].x, v[0].y);
          for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
          ctx.closePath();
          ctx.stroke();
        } else {
          // Light Mode: crisp 1.15px faceted drafting wireframe + dimension ticks
          ctx.strokeStyle = "rgba(30, 64, 175, 0.24)";
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(v[0].x, v[0].y);
          for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
          ctx.closePath();
          ctx.stroke();

          // Internal polyhedral facet edges
          ctx.beginPath();
          for (let i = 0; i < v.length; i++) {
            ctx.moveTo(a.ridgeX, a.ridgeY);
            ctx.lineTo(v[i].x, v[i].y);
          }
          ctx.stroke();

          // Subtle bounding dimension ticks
          const tickR = a.radius + 6;
          ctx.beginPath();
          ctx.moveTo(-tickR, -3.5);
          ctx.lineTo(-tickR, 3.5);
          ctx.moveTo(tickR, -3.5);
          ctx.lineTo(tickR, 3.5);
          ctx.stroke();
        }

        ctx.restore();
      };

      const drawSatellite = (s, dark) => {
        const alphaScale = marginAlpha(s.x);
        if (alphaScale <= 0.02) return;

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        // Base half-wingspan is 38px (76px full); Dark 65-90px, Light 75-100px
        const finalScale = dark ? s.scale : s.scale * 1.12;
        ctx.scale(finalScale, finalScale);

        if (dark) {
          ctx.globalAlpha = 0.42 * alphaScale;
          ctx.strokeStyle = "#cbd5e1";
          ctx.fillStyle = "rgba(137, 180, 250, 0.34)";
          ctx.lineWidth = 1.05;

          // Left & right solar panel wings
          ctx.fillRect(-38, -6.5, 25, 13);
          ctx.strokeRect(-38, -6.5, 25, 13);
          ctx.fillRect(13, -6.5, 25, 13);
          ctx.strokeRect(13, -6.5, 25, 13);

          // Solar-cell grid lines
          ctx.beginPath();
          for (const gx of [-32, -26, -19, 19, 26, 32]) {
            ctx.moveTo(gx, -6.5);
            ctx.lineTo(gx, 6.5);
          }
          ctx.moveTo(-38, 0); ctx.lineTo(-13, 0);
          ctx.moveTo(13, 0);  ctx.lineTo(38, 0);
          ctx.stroke();

          // Central bus
          ctx.fillStyle = "#e2e8f0";
          ctx.fillRect(-7.5, -7.5, 15, 15);
          ctx.strokeRect(-7.5, -7.5, 15, 15);

          // Struts, parabolic dish & feed horn
          ctx.beginPath();
          ctx.moveTo(-13, 0); ctx.lineTo(-7.5, 0);
          ctx.moveTo(7.5, 0); ctx.lineTo(13, 0);
          ctx.moveTo(0, 7.5); ctx.lineTo(0, 12.5);
          ctx.arc(0, 16.5, 5.5, Math.PI * 1.12, Math.PI * 1.88);
          ctx.moveTo(0, 12.5); ctx.lineTo(0, 16.5);
          ctx.stroke();
        } else {
          // Light Mode: crisp 1.15px technical wireframe + leader callout
          ctx.globalAlpha = alphaScale;
          ctx.strokeStyle = "rgba(30, 64, 175, 0.24)";
          ctx.fillStyle = "rgba(30, 64, 175, 0.24)";
          ctx.lineWidth = 1.15;

          // Solar wings + grid cells
          ctx.strokeRect(-38, -6.5, 25, 13);
          ctx.strokeRect(13, -6.5, 25, 13);
          ctx.beginPath();
          for (const gx of [-32, -26, -19, 19, 26, 32]) {
            ctx.moveTo(gx, -6.5);
            ctx.lineTo(gx, 6.5);
          }
          ctx.moveTo(-38, 0); ctx.lineTo(-13, 0);
          ctx.moveTo(13, 0);  ctx.lineTo(38, 0);
          ctx.stroke();

          // Central bus with diagonal cross-brace
          ctx.strokeRect(-7.5, -7.5, 15, 15);
          ctx.beginPath();
          ctx.moveTo(-7.5, -7.5); ctx.lineTo(7.5, 7.5);
          ctx.moveTo(-13, 0); ctx.lineTo(-7.5, 0);
          ctx.moveTo(7.5, 0); ctx.lineTo(13, 0);
          ctx.moveTo(0, 7.5); ctx.lineTo(0, 12.5);
          ctx.arc(0, 16.5, 5.5, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();

          // Technical leader line & dimension bracket
          ctx.beginPath();
          ctx.moveTo(9, -9);
          ctx.lineTo(18, -18);
          ctx.lineTo(32, -18);
          ctx.moveTo(-38, -11); ctx.lineTo(-38, -8.5);
          ctx.moveTo(38, -11);  ctx.lineTo(38, -8.5);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(32, -18, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      };

      const drawBlueprintSchematic = () => {
        ctx.save();
        ctx.strokeStyle = "rgba(30, 64, 175, 0.24)";
        ctx.fillStyle = "rgba(30, 64, 175, 0.24)";
        ctx.lineWidth = 1.15;

        // Large orbital trajectory arcs framing the left & right outer margins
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

        // Tilted dashed orbital ellipses in the outer margins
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

          // Directional arrowhead on ellipse perimeter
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

        // Coordinate reticles (+) in outer margins
        for (const c of crosshairs) {
          const cx = c.nx * width;
          const cy = c.ny * height;
          ctx.beginPath();
          ctx.moveTo(cx - 5.5, cy); ctx.lineTo(cx + 5.5, cy);
          ctx.moveTo(cx, cy - 5.5); ctx.lineTo(cx, cy + 5.5);
          ctx.stroke();
        }

        // Subtle perimeter ruler ticks along viewport edges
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

      const renderFrame = (timeSec, dt) => {
        ctx.clearRect(0, 0, width, height);
        const dark = isDarkTheme();

        if (dark) {
          // ~130 multi-depth twinkling stars + 4-point diffraction spikes on hero stars
          for (const st of stars) {
            const sx = st.nx * width;
            const sy = st.ny * height;
            const centerAtten = 0.45 + 0.55 * marginAlpha(sx);
            const alpha = Math.max(
              0.08,
              Math.min(0.95, (st.baseAlpha + Math.sin(timeSec * st.speed + st.phase) * st.amp) * centerAtten)
            );
            ctx.fillStyle = "rgba(" + st.rgb + ", " + alpha.toFixed(3) + ")";
            ctx.beginPath();
            ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
            ctx.fill();

            if (st.spikes) {
              const spikeLen = st.r * 5.2;
              ctx.strokeStyle = "rgba(" + st.rgb + ", " + (alpha * 0.55).toFixed(3) + ")";
              ctx.lineWidth = 0.85;
              ctx.beginPath();
              ctx.moveTo(sx - spikeLen, sy); ctx.lineTo(sx + spikeLen, sy);
              ctx.moveTo(sx, sy - spikeLen); ctx.lineTo(sx, sy + spikeLen);
              ctx.stroke();
            }
          }
        } else {
          drawBlueprintSchematic();
        }

        // Update & draw asteroids (kept within outer left/right 28% margin lanes)
        const pad = 60;
        const leftMax = width * 0.26;
        const rightMin = width * 0.74;
        for (const a of asteroids) {
          if (dt > 0) {
            a.x += a.vx * dt;
            a.y += a.vy * dt;
            a.rot += a.rotSpeed * dt;
            if (a.y > height + pad) a.y = -pad;
            if (a.y < -pad) a.y = height + pad;
            if (a.side === "left") {
              if (a.x < 16 || a.x > leftMax) a.vx = -a.vx;
            } else {
              if (a.x < rightMin || a.x > width - 16) a.vx = -a.vx;
            }
          }
          drawAsteroid(a, dark);
        }

        // Update & draw satellites (framing outer left/right 28% margin lanes)
        for (const s of satellites) {
          if (dt > 0) {
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            if (s.y > height + pad) s.y = -pad;
            if (s.y < -pad) s.y = height + pad;
            if (s.side === "left") {
              if (s.x < 24 || s.x > leftMax) s.vx = -s.vx;
            } else {
              if (s.x < rightMin || s.x > width - 24) s.vx = -s.vx;
            }
          }
          drawSatellite(s, dark);
        }
      };

      let animId = null;
      let lastTime = 0;

      const stopLoop = () => {
        if (animId !== null) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      };

      const tick = (now) => {
        if (document.hidden || reducedMotionQuery.matches) {
          animId = null;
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
        if (reducedMotionQuery.matches) {
          renderFrame(0, 0);
        } else if (!document.hidden) {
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
          if (reducedMotionQuery.matches) renderFrame(0, 0);
        });
      });

      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          stopLoop();
        } else {
          startOrRender();
        }
      });

      // Re-render immediately on theme toggle (especially important when reduced motion is active)
      if (themeToggle) {
        themeToggle.addEventListener("click", () => {
          if (reducedMotionQuery.matches) renderFrame(0, 0);
        });
      }

      if (typeof reducedMotionQuery.addEventListener === "function") {
        reducedMotionQuery.addEventListener("change", startOrRender);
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
