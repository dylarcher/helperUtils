import { initializeTheme } from "../theme.js";
// Import all modules
import { debounceAsync } from "../../src/async/asyncTools.js";
import { AsyncQueue } from "../../src/async/concurrency.js";
import { map } from "../../src/core/iteratorTools.js";
import { tokenize } from "../../src/data/tokenizer.js";
import { TokenMapper } from "../../src/data/tokenMapper.js";
import { animate } from "../../src/dom/dom.js";
import { OfflineDBService } from "../../src/services/OfflineDBService.js";
import { createReactiveState } from "../../src/state/state.js";
import { higherVersionWins } from "../../src/sync/resolvers.js";

document.addEventListener("DOMContentLoaded", () => {
  initializeTheme();

  console.info("--- GenX Examples Initialized ---");

  // --- Navigation ---
  const sections = document.querySelectorAll(".module-section");
  const navLinks = document.querySelectorAll(".nav-link, .mobile-tab");

  const observer = new IntersectionObserver(
    (entries) => {
      let activeSectionId = null;
      // Find the last intersecting section. This is a simple way to handle
      // scrolling past multiple sections quickly.
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          activeSectionId = entry.target.id;
        }
      });

      // Only update if there is an active section. This prevents
      // de-activating all links when scrolling through a gap.
      if (activeSectionId) {
        navLinks.forEach((link) => {
          const isActive = link.getAttribute("href") === `#${activeSectionId}`;
          link.classList.toggle("active", isActive);
          link.setAttribute("aria-selected", isActive);
        });
      }
    },
    { rootMargin: "-40% 0px -60% 0px", threshold: 0 },
  );

  sections.forEach((section) => observer.observe(section));

  navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const sectionId = link.getAttribute("href");

      navLinks.forEach((navLink) => {
        navLink.classList.remove("active");
        navLink.setAttribute("aria-selected", "false");
      });

      document
        .querySelectorAll(
          `.nav-link[href="${sectionId}"], .mobile-tab[href="${sectionId}"]`,
        )
        .forEach((activeLink) => {
          activeLink.classList.add("active");
          activeLink.setAttribute("aria-selected", "true");
        });

      document.querySelector(sectionId)?.scrollIntoView({ behavior: "smooth" });
    });
  });

  // --- Examples Initialization ---
  // Iterator Tools
  (() => {
    const numbers = [1, 2, 3, 4, 5];
    const squared = map(numbers, (x) => x * x);
    console.info("map() result:", [...squared]);
  })();

  // State Management
  (() => {
    const counterOutput = document.getElementById("counter-output");
    const incrementBtn = document.getElementById("increment-btn");
    if (!counterOutput || !incrementBtn) return;

    const { state, subscribe } = createReactiveState({ count: 0 });
    counterOutput.textContent = state.count;
    subscribe((newState) => {
      counterOutput.textContent = newState.count;
    });
    incrementBtn.addEventListener("click", () => {
      state.count++;
    });
  })();

  // Async & Concurrency
  (async () => {
    const inputEl = document.getElementById("debounce-input");
    const outputEl = document.getElementById("debounce-output");
    if (!inputEl || !outputEl) return;

    const inputQueue = new AsyncQueue();
    inputEl.addEventListener("input", (e) =>
      inputQueue.enqueueValue(e.target.value),
    );
    const debouncedStream = debounceAsync(inputQueue, 500);
    console.info("Debounce example initialized");
    for await (const value of debouncedStream) {
      outputEl.textContent = value;
    }
  })();

  // Data Structures
  (async () => {
    const css = ".my-class { color: #FFF; }";
    const rules = new Map([
      ["SELECTOR", /\.[\w-]+/y],
      ["LBRACE", /\{/y],
      ["RBRACE", /\}/y],
      ["PROPERTY", /[\w-]+:/y],
      ["VALUE", /[^;]+/y],
      ["SEMICOLON", /;/y],
      ["WHITESPACE", /\s+/y],
    ]);
    const tokens = tokenize(css, rules, ["WHITESPACE"]);
    const mapper = new TokenMapper();
    const hierarchyBuilder = TokenMapper.createHierarchyBuilder(
      "LBRACE",
      "RBRACE",
    );
    const nodeStream = mapper.map(tokens, [hierarchyBuilder]);
    const allNodes = [];
    for await (const node of nodeStream) {
      allNodes.push(node);
    }
    const rootNode = allNodes.find((n) => n.token.type === "LBRACE");
    console.info("AST Root:", rootNode);
  })();

  // DOM Observers
  (() => {
    const animateBtn = document.getElementById("animate-btn");
    const progressBar = document.getElementById("progress-bar");
    if (!animateBtn || !progressBar) return;

    animateBtn.addEventListener("click", async () => {
      animateBtn.disabled = true;
      const animation = animate(2000);
      for await (const progress of animation) {
        progressBar.style.width = `${progress * 100}%`;
      }
      animateBtn.disabled = false;
    });
  })();

  // Services
  (() => {
    const addDataBtn = document.getElementById("add-data-btn");
    const getDataBtn = document.getElementById("get-data-btn");
    const dbStatusEl = document.getElementById("db-status");
    if (!addDataBtn || !getDataBtn || !dbStatusEl) return;

    let lastUserId = null;
    try {
      const dbService = new OfflineDBService(
        "MyTestDB",
        {
          dbVersion: 1,
          storeConfigs: [{ name: "users", keyPath: "id" }],
          migrations: {},
        },
        {
          syncStrategy: {
            pushChanges: async () => {},
            pullUpdates: async () => [],
          },
          conflictResolver: higherVersionWins,
        },
      );
      dbService.on("ready", () => (dbStatusEl.textContent = "DB Initialized"));
      dbService.on(
        "error",
        (err) => (dbStatusEl.textContent = `DB Error: ${err.error.message}`),
      );

      addDataBtn.addEventListener("click", async () => {
        const user = { id: `user_${Date.now()}`, name: "Jane Doe", version: 1 };
        lastUserId = user.id;
        dbStatusEl.textContent = `Adding ${user.id}...`;
        for await (const result of dbService.set("users", user)) {
          console.info("Set operation result:", result);
        }
        dbStatusEl.textContent = `User ${user.id} added.`;
      });

      getDataBtn.addEventListener("click", async () => {
        if (!lastUserId) {
          dbStatusEl.textContent = "Add a user first.";
          return;
        }
        dbStatusEl.textContent = `Getting ${lastUserId}...`;
        const retrievedUser = await dbService.get("users", lastUserId);
        if (retrievedUser) {
          dbStatusEl.textContent = `Got: ${retrievedUser.name}`;
        } else {
          dbStatusEl.textContent = `User ${lastUserId} not found.`;
        }
      });
    } catch (e) {
      dbStatusEl.textContent = "IndexedDB may be disabled or unsupported.";
      console.error(e);
    }
  })();

  // Encryption Example
  (() => {
    const addBtn = document.getElementById("encrypt-add-btn");
    const getBtn = document.getElementById("encrypt-get-btn");
    const statusEl = document.getElementById("encrypt-db-status");
    if (!addBtn || !getBtn || !statusEl) return;

    let dbService = null;
    let encryptionKey = null;
    let lastSecretId = null;

    async function initialize() {
      try {
        statusEl.textContent = "Generating key...";
        encryptionKey = await window.crypto.subtle.generateKey(
          { name: "AES-GCM", length: 256 },
          true,
          ["encrypt", "decrypt"],
        );
        statusEl.textContent = "Key generated. Initializing DB...";

        dbService = new OfflineDBService(
          "EncryptedDB",
          { dbVersion: 1, storeConfigs: [{ name: "secrets", keyPath: "id" }] },
          {
            syncStrategy: {
              pushChanges: async () => {},
              pullUpdates: async () => [],
            },
            conflictResolver: higherVersionWins,
          },
          encryptionKey,
        );
        dbService.on(
          "ready",
          () => (statusEl.textContent = "Encrypted DB Initialized"),
        );
        dbService.on(
          "error",
          (err) => (statusEl.textContent = `DB Error: ${err.error.message}`),
        );
      } catch (e) {
        statusEl.textContent = "Crypto API or IndexedDB may be unsupported.";
        console.error(e);
      }
    }

    initialize();

    addBtn.addEventListener("click", async () => {
      if (!dbService) return;
      const secret = {
        id: `secret_${Date.now()}`,
        message: 'The password is "swordfish"',
        version: 1,
      };
      lastSecretId = secret.id;
      statusEl.textContent = `Adding ${secret.id}...`;
      for await (const result of dbService.set("secrets", secret)) {
        console.info("Set operation result:", result);
      }
      statusEl.textContent = `Secret ${secret.id} added and encrypted.`;
    });

    getBtn.addEventListener("click", async () => {
      if (!dbService || !lastSecretId) {
        statusEl.textContent = "Add a secret first.";
        return;
      }
      statusEl.textContent = `Getting ${lastSecretId}...`;
      const retrieved = await dbService.get("secrets", lastSecretId);
      if (retrieved) {
        statusEl.textContent = `Decrypted: "${retrieved.message}"`;
      } else {
        statusEl.textContent = `Secret ${lastSecretId} not found.`;
      }
    });
  })();

  // Migration Example
  (() => {
    const runBtn = document.getElementById("run-migration-btn");
    const statusEl = document.getElementById("migration-db-status");
    if (!runBtn || !statusEl) return;

    runBtn.addEventListener("click", async () => {
      try {
        statusEl.textContent = "Opening DB with version 2...";

        const migrations = {
          2: (db, transaction) => {
            statusEl.textContent = "Running migration for v2...";
            const store = transaction.objectStore("users");
            if (!store.indexNames.contains("by_name")) {
              store.createIndex("by_name", "name", { unique: false });
            }
          },
        };

        const dbService = new OfflineDBService(
          "MyMigratingDB",
          {
            dbVersion: 2,
            storeConfigs: [{ name: "users", keyPath: "id" }],
            migrations,
          },
          {
            syncStrategy: {
              pushChanges: async () => {},
              pullUpdates: async () => [],
            },
            conflictResolver: higherVersionWins,
          },
        );

        dbService.on("ready", () => {
          statusEl.textContent = `DB ready at version 2. Migration was successful.`;
        });
        dbService.on(
          "error",
          (err) => (statusEl.textContent = `DB Error: ${err.error.message}`),
        );
      } catch (e) {
        statusEl.textContent = "IndexedDB may be unsupported.";
        console.error(e);
      }
    });
  })();
});
