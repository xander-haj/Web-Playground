// path: Web-Playground/app.js
// Web-Playground/app.js

document.addEventListener('DOMContentLoaded', () => {
    try {
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    } catch (_) {}
    const app = new ComponentPlayground();
    app.init();
});

class ComponentPlayground {
    constructor() {
        this.gallery = document.getElementById('component-gallery');
        this.livePreviewArea = document.getElementById('live-preview-area');
        this.componentStyleTag = null;
        this.activeComponent = null;
    }

    init() {
        this.setupEventListeners();
        const firstLink = this.gallery ? this.gallery.querySelector('.component-link') : null;
        const defaultComponent = firstLink && firstLink.dataset && firstLink.dataset.component ? firstLink.dataset.component : 'button';
        this.loadComponent(defaultComponent);
    }

    setupEventListeners() {
        if (!this.gallery) return;
        this.gallery.addEventListener('click', (e) => {
            const link = e.target.closest('.component-link');
            if (!link || !link.dataset || !link.dataset.component) return;
            e.preventDefault();
            const name = link.dataset.component;
            if (name !== this.activeComponent) {
                this.loadComponent(name);
            }
        });
    }

    async loadComponent(name) {
        this.activeComponent = name;

        let html = '';
        let css = '';
        try {
            const [htmlRes, cssRes] = await Promise.all([
                fetch(`components/${name}/index.html`),
                fetch(`components/${name}/style.css`)
            ]);
            html = htmlRes.ok ? await htmlRes.text() : `<p class="text-red-500">Error loading HTML for ${name}.</p>`;
            css = cssRes.ok ? await cssRes.text() : '';
        } catch (err) {
            console.error(`Failed to load assets for component "${name}":`, err);
            html = `<p class="text-red-500">Error loading component: ${name}.</p>`;
            css = '';
        }

        this.injectHTML(html);
        this.injectCSS(css);

        // Optional ES module for behavior
        try {
            const mod = await import(`./components/${name}/script.js?v=${Date.now()}`);
            const root = this.livePreviewArea.firstElementChild || this.livePreviewArea;
            if (mod && typeof mod.default !== 'undefined') {
                if (typeof mod.default === 'function') {
                    const isClassLike = String(mod.default).trim().startsWith('class');
                    if (isClassLike) {
                        new mod.default(root);
                    } else {
                        mod.default(root);
                    }
                }
            }
        } catch (err) {
            const msg = String(err && err.message || '');
            if (msg.includes('Failed to fetch dynamically imported module') || msg.includes('Importing a module script failed')) {
                // No script.js for this component
                console.info(`No script.js for component: ${name}`);
            } else {
                console.error(`Error loading script for component "${name}":`, err);
            }
        }

        this.updateActiveComponentLink();
    }

    injectHTML(html) {
        if (!this.livePreviewArea) return;
        this.livePreviewArea.innerHTML = '';
        const wrapper = document.createElement('div');
        wrapper.className = 'component-preview w-full h-full flex items-center justify-center';
        wrapper.innerHTML = html;
        this.livePreviewArea.appendChild(wrapper);
    }

    injectCSS(css) {
        if (!this.componentStyleTag) {
            this.componentStyleTag = document.createElement('style');
            this.componentStyleTag.id = 'component-specific-styles';
            document.head.appendChild(this.componentStyleTag);
        }
        this.componentStyleTag.textContent = css || '';
    }

    updateActiveComponentLink() {
        if (!this.gallery) return;
        const links = this.gallery.querySelectorAll('.component-link');
        links.forEach(link => {
            const isActive = link.dataset && link.dataset.component === this.activeComponent;
            if (isActive) {
                link.classList.add('bg-gray-100', 'text-gray-900');
            } else {
                link.classList.remove('bg-gray-100', 'text-gray-900');
            }
        });
    }
}
