document.addEventListener('DOMContentLoaded', () => {
    const langSwitcher = document.getElementById('language-switcher');
    const htmlTag = document.documentElement; // Get the <html> element

    // Helper: strip JS-style comments from JSON-like text
    function stripJsonComments(text) {
        return text.replace(/\/\/.*(\r?\n|$)/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');
    }

    // Function to load translations from JSON files (robust to comments)
    async function loadTranslations(lang) {
        try {
            const resp = await fetch(`./languages/${lang}.json`);
            if (!resp.ok) {
                console.warn(`Could not load ${lang}, falling back to en`);
                const fb = await fetch('./languages/en.json');
                if (!fb.ok) throw new Error('Fallback en.json not found');
                const fbText = await fb.text();
                return JSON.parse(stripJsonComments(fbText));
            }
            const text = await resp.text();
            return JSON.parse(stripJsonComments(text));
        } catch (err) {
            console.error('Error loading translations for', lang, err);
            return {};
        }
    }

    // Safe helper to set option text by option value
    function setOptionTextByValue(selectId, optionValue, text) {
        if (!text) return;
        const el = document.querySelector(`#${selectId} option[value="${optionValue}"]`);
        if (el) el.textContent = text;
    }

    // Function to apply translations to the DOM
    async function applyTranslations(lang) {
        const translations = await loadTranslations(lang); // This is where the fetch happens

        document.querySelectorAll('[data-key]').forEach(element => {
            const key = element.getAttribute('data-key');
            if (!key) return;
            if (translations[key] !== undefined) { // Check if translation exists for the key
                // Handle specific cases where innerHTML might contain HTML (e.g., strong tags)
                if (key.startsWith('service-standard-highlight') || key.startsWith('what-not-to-do-item')) {
                    element.innerHTML = translations[key];
                } else {
                    element.textContent = translations[key];
                }
            }
        });

        // Update <option> elements safely (do not assume they exist)
        // selector id 'service_type' used in original code
        setOptionTextByValue('service_type', '', translations['form-select-service']);
        setOptionTextByValue('service_type', 'Basic Clean', translations['form-basic-clean-option']);
        setOptionTextByValue('service_type', 'Standard Clean', translations['form-standard-clean-option']);

        // Accept either weekly or biweekly key name
        const standardKey = translations['form-standard-weekly-option']
            ? 'form-standard-weekly-option'
            : 'form-standard-biweekly-option';
        setOptionTextByValue('service_type', 'Standard Clean Weekly', translations[standardKey]);

        setOptionTextByValue('service_type', 'Deep Clean', translations['form-deep-clean-option']);

        // Update the document title
        if (translations['success-page-title']) document.title = translations['success-page-title'];

        // Handle RTL for Arabic
        if (lang === 'ar') {
            htmlTag.setAttribute('dir', 'rtl');
            document.body.classList.add('rtl'); // Add a class for CSS styling
        } else {
            htmlTag.setAttribute('dir', 'ltr');
            document.body.classList.remove('rtl');
        }

        // Save selected language to localStorage and update <html> lang
        localStorage.setItem('selectedLanguage', lang);
        htmlTag.setAttribute('lang', lang); // Update the lang attribute on <html>

        // Ensure switcher UI reflects current selection
        if (langSwitcher) langSwitcher.value = lang;

        // Dispatch an event so other code can react if needed
        document.dispatchEvent(new CustomEvent('translations-applied', { detail: { lang } }));
        console.debug('Translations applied for', lang);
    }

    // Event listener for language switcher (guarded)
    if (langSwitcher) {
        langSwitcher.addEventListener('change', (event) => {
            applyTranslations(event.target.value);
        });

        const storedLang = localStorage.getItem('selectedLanguage') || 'en';
        langSwitcher.value = storedLang;
        applyTranslations(storedLang);
    } else {
        const storedLang = localStorage.getItem('selectedLanguage') || 'en';
        applyTranslations(storedLang);
    }
});
