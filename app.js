// path: element playground/app.js

document.addEventListener('DOMContentLoaded', () => {
    // Initialize lucide icons (left gallery icons)
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }
    const app = new ComponentPlayground();
    app.init();
});

class ComponentPlayground {
    constructor() {
        // Left gallery (list of components) and center canvas
        this.gallery = document.getElementById('component-gallery');
        this.livePreviewArea = document.getElementById('live-preview-area');

        // Per-component injected <style>
        this.componentStyleTag = null;

        // Track which component is currently displayed
        this.activeComponent = null;
    }

    init() {
        this.setupEventListeners();

        // Load the first component found in the gallery, or fall back to "button"
        const firstLink = this.gallery ? this.gallery.querySelector('.component-link') : null;
        const defaultComponent = firstLink && firstLink.dataset && firstLink.dataset.component ? firstLink.dataset.component : 'button';
        this.loadComponent(defaultComponent);
    }

    setupEventListeners() {
        if (!this.gallery) return;

        this.gallery.addEventListener('click', (e) => {
            const link = e.target.closest('.component-link');
            if (link && link.dataset && link.dataset.component) {
                e.preventDefault();
                const name = link.dataset.component;
                if (name !== this.activeComponent) {
                    this.loadComponent(name);
                }
            }
        });
    }

    async loadComponent(name) {
        this.activeComponent = name;

        // 1) Load HTML and CSS for the component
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

        // 2) Inject into the canvas
        this.injectHTML(html);
        this.injectCSS(css);

        // 3) Try to load optional behavior script (script.js). If it doesn't exist, that's fine.
        try {
            const mod = await import(`./components/${name}/script.js?v=${Date.now()}`);
            const root = this.livePreviewArea.firstElementChild || this.livePreviewArea;

            if (mod && typeof mod.default !== 'undefined') {
                if (typeof mod.default === 'function') {
                    const isClassLike = String(mod.default).trim().startsWith('class');
                    if (isClassLike) {
                        // If the default export is a class, instantiate it with the preview root
                        new mod.default(root);
                    } else {
                        // Otherwise, assume it is a function that accepts the preview root
                        mod.default(root);
                    }
                }
            }
        } catch (err) {
            // If the module isn't present, ignore. Otherwise, surface the error.
            if (String(err && err.message || '').includes('Failed to fetch dynamically imported module')) {
                // No script.js for this component. That's OK.
                console.info(`No script.js for component: ${name}`);
            } else {
                console.error(`Error loading script for component "${name}":`, err);
            }
        }

        // 4) Visually update the selection state in the left gallery
        this.updateActiveComponentLink();
    }

    injectHTML(html) {
        if (!this.livePreviewArea) return;
        // Clear previous content
        this.livePreviewArea.innerHTML = '';

        // Wrap the component so scripts receive a stable container element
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
