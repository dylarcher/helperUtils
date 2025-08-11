import { initializeTheme } from './utils.js';
// Import all modules
import { debounceAsync } from '../src/async/asyncTools.js';
import { AsyncQueue } from '../src/async/concurrency.js';
import { animate } from '../src/dom/dom.js';
import { OfflineDBService } from '../src/services/OfflineDBService.js';
import { createReactiveState } from '../src/state/state.js';
import { higherVersionWins } from '../src/sync/resolvers.js';

document.addEventListener('DOMContentLoaded', () => {
  initializeTheme();

  console.log("--- GenX Examples Initialized ---");

  // --- Navigation ---
  const sections = document.querySelectorAll('.module-section');
  const navLinks = document.querySelectorAll('.nav-link, .mobile-tab');

  const observer = new IntersectionObserver((entries) => {
    let intersectingSectionId = null;

    entries.forEach(entry => {
      if (entry.isIntersecting) {
        if (!intersectingSectionId) {
          intersectingSectionId = entry.target.id;
        }
      }
    });

    if (intersectingSectionId) {
      navLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === `#${intersectingSectionId}`);
      });
    }

  }, { rootMargin: "-40% 0px -60% 0px", threshold: 0 });

  sections.forEach(section => observer.observe(section));

  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const sectionId = link.getAttribute('href');
      document.querySelector(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // --- Examples Initialization ---
  (() => {
    const counterOutput = document.getElementById('counter-output');
    const incrementBtn = document.getElementById('increment-btn');
    if (!counterOutput || !incrementBtn) return;

    const { state, subscribe } = createReactiveState({ count: 0 });
    counterOutput.textContent = state.count;
    subscribe((newState) => {
      counterOutput.textContent = newState.count;
    });
    incrementBtn.addEventListener('click', () => { state.count++; });
  })();

  (async () => {
    const inputEl = document.getElementById('debounce-input');
    const outputEl = document.getElementById('debounce-output');
    if (!inputEl || !outputEl) return;

    const inputQueue = new AsyncQueue();
    inputEl.addEventListener('input', (e) => inputQueue.enqueueValue(e.target.value));
    const debouncedStream = debounceAsync(inputQueue, 500);
    console.log('Debounce example initialized');
    for await (const value of debouncedStream) {
      outputEl.textContent = value;
    }
  })();

  (() => {
    const animateBtn = document.getElementById('animate-btn');
    const progressBar = document.getElementById('progress-bar');
    if (!animateBtn || !progressBar) return;

    animateBtn.addEventListener('click', async () => {
      animateBtn.disabled = true;
      const animation = animate(2000);
      for await (const progress of animation) {
        progressBar.style.width = `${progress * 100}%`;
      }
      animateBtn.disabled = false;
    });
  })();

  (() => {
    const addDataBtn = document.getElementById('add-data-btn');
    const getDataBtn = document.getElementById('get-data-btn');
    const dbStatusEl = document.getElementById('db-status');
    if (!addDataBtn || !getDataBtn || !dbStatusEl) return;

    let lastUserId = null;
    try {
      const dbService = new OfflineDBService('MyTestDB',
        { dbVersion: 1, storeConfigs: [{ name: 'users', keyPath: 'id' }], migrations: {} },
        { syncStrategy: { pushChanges: async () => { }, pullUpdates: async () => [] }, conflictResolver: higherVersionWins }
      );
      dbService.on('ready', () => dbStatusEl.textContent = 'DB Initialized');
      dbService.on('error', (err) => dbStatusEl.textContent = `DB Error: ${err.error.message}`);

      addDataBtn.addEventListener('click', async () => {
        const user = { id: `user_${Date.now()}`, name: 'Jane Doe', version: 1 };
        lastUserId = user.id;
        dbStatusEl.textContent = `Adding ${user.id}...`;
        await dbService.set('users', user);
        dbStatusEl.textContent = `User ${user.id} added.`;
      });

      getDataBtn.addEventListener('click', async () => {
        if (!lastUserId) {
          dbStatusEl.textContent = 'Add a user first.';
          return;
        }
        dbStatusEl.textContent = `Getting ${lastUserId}...`;
        const retrievedUser = await dbService.get('users', lastUserId);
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
});
