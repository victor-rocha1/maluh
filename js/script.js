/* ==========================================================================
   Uma rosa para você — script.js
   Apenas comportamentos. Sem dependências.
   ========================================================================== */

(function () {
    "use strict";

    // Sinaliza ao CSS que o JS está ativo: só então os estados ocultos existem.
    document.documentElement.classList.remove("no-js");
    document.documentElement.classList.add("js");

    // A história é lida do começo: ao recarregar, volta sempre para a capa.
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";

    const STAGGER_MS = 160;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    /* ---------- Utilitários ---------- */

    function random(min, max) {
        return Math.random() * (max - min) + min;
    }

    /**
     * Cria uma pétala. A textura vem da fotografia real da rosa (via CSS);
     * aqui só variamos o ponto da flor usado, o tamanho e a transparência.
     */
    function createPetal(vars) {
        const petal = document.createElement("span");
        petal.className = "petala";
        petal.style.setProperty("--bx", `${random(48, 58).toFixed(1)}%`);
        petal.style.setProperty("--by", `${random(32, 38).toFixed(1)}%`);
        Object.entries(vars).forEach(([key, value]) => petal.style.setProperty(key, value));
        return petal;
    }

    /* ---------- Animações ao rolar ---------- */

    /**
     * Elementos .revelar surgem ao entrar na tela. Irmãos recebem atraso escalonado.
     */
    function initializeScrollAnimations() {
        const elements = document.querySelectorAll(".revelar");
        if (!elements.length) return;

        if (reducedMotion.matches || !("IntersectionObserver" in window)) {
            elements.forEach((el) => el.classList.add("esta-visivel"));
            return;
        }

        const counters = new Map();
        elements.forEach((el) => {
            const index = counters.get(el.parentElement) || 0;
            el.style.setProperty("--reveal-delay", `${Math.min(index, 4) * STAGGER_MS}ms`);
            counters.set(el.parentElement, index + 1);
        });

        const observer = new IntersectionObserver(
            (entries, obs) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add("esta-visivel");
                    obs.unobserve(entry.target);
                });
            },
            { rootMargin: "0px 0px -10% 0px", threshold: 0.15 }
        );

        elements.forEach((el) => observer.observe(el));
    }

    /**
     * Divide textos marcados com [data-words] em palavras, para surgirem uma a uma.
     * O texto continua sendo lido normalmente por leitores de tela.
     */
    function initializeWordReveal() {
        if (reducedMotion.matches) return;

        document.querySelectorAll("[data-words]").forEach((el) => {
            const text = el.textContent.trim();
            const words = text.split(/\s+/);

            const readable = document.createElement("span");
            readable.className = "oculto-visualmente";
            readable.textContent = text;

            const visual = document.createElement("span");
            visual.setAttribute("aria-hidden", "true");

            words.forEach((word, i) => {
                const span = document.createElement("span");
                span.className = "palavra";
                span.style.setProperty("--i", i);
                span.textContent = word;
                visual.append(span, i < words.length - 1 ? " " : "");
            });

            el.replaceChildren(readable, visual);
        });
    }

    /* ---------- Pétalas ---------- */

    /**
     * Pétalas reais caindo devagar ao fundo da capa e do capítulo "Um carinho".
     * Pausam quando a área sai da tela, para poupar bateria.
     */
    function initializeAmbientPetals() {
        if (reducedMotion.matches) return;

        const layers = document.querySelectorAll("[data-ambient-petals]");

        layers.forEach((layer) => {
            const isMobile = window.innerWidth < 768;
            const count = Number(layer.dataset.ambientPetals) || (isMobile ? 7 : 11);

            for (let i = 0; i < count; i++) {
                layer.append(
                    createPetal({
                        "--x": `${random(2, 96).toFixed(1)}%`,
                        "--size": `${random(11, 20).toFixed(0)}px`,
                        "--duration": `${random(12, 20).toFixed(1)}s`,
                        "--delay": `${random(-18, 4).toFixed(1)}s`,
                        "--sway": `${random(-60, 60).toFixed(0)}px`,
                        "--spin": `${random(180, 520).toFixed(0)}deg`,
                        "--alpha": random(0.55, 0.9).toFixed(2),
                    })
                );
            }
        });

        if (!("IntersectionObserver" in window)) return;

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                entry.target.classList.toggle("esta-pausado", !entry.isIntersecting);
            });
        });

        layers.forEach((layer) => observer.observe(layer));
    }

    /**
     * Explosão de pétalas a partir do botão do segredo.
     */
    function burstPetals(container) {
        if (reducedMotion.matches || !container) return;

        const total = window.innerWidth < 768 ? 26 : 38;

        for (let i = 0; i < total; i++) {
            const angle = random(0, Math.PI * 2);
            const distance = random(70, window.innerWidth < 768 ? 170 : 260);

            container.append(
                createPetal({
                    "--size": `${random(12, 24).toFixed(0)}px`,
                    "--tx": `${(Math.cos(angle) * distance).toFixed(0)}px`,
                    "--ty": `${(Math.sin(angle) * distance * 0.8 - 40).toFixed(0)}px`,
                    "--spin": `${random(-540, 540).toFixed(0)}deg`,
                    "--duration": `${random(1700, 2600).toFixed(0)}ms`,
                    "--delay": `${random(0, 160).toFixed(0)}ms`,
                })
            );
        }

        window.setTimeout(() => container.replaceChildren(), 3200);
    }

    /* ---------- Segredo ---------- */

    /**
     * Botão "Toque para descobrir": abre a história das pétalas com uma explosão
     * de pétalas. Sem JS, o conteúdo já aparece direto (o botão fica oculto).
     */
    function initializeSecretReveal() {
        const button = document.querySelector(".segredo__botao");
        const content = document.getElementById("segredo-conteudo");
        if (!button || !content) return;

        const action = button.closest(".segredo__acao");
        const burstLayer = action && action.querySelector(".camada-explosao");

        content.hidden = true;

        button.addEventListener(
            "click",
            () => {
                button.setAttribute("aria-expanded", "true");
                button.classList.add("foi-usado");
                burstPetals(burstLayer);

                const delay = reducedMotion.matches ? 0 : 650;

                window.setTimeout(() => {
                    content.hidden = false;
                    if (action) action.classList.add("esta-recolhido");
                    button.hidden = true;

                    // Força o navegador a aplicar o estado inicial antes de animar.
                    void content.offsetHeight;
                    content.classList.add("esta-aberto");
                    content.focus({ preventScroll: true });
                    content.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
                }, delay);
            },
            { once: true }
        );
    }

    /* ---------- Outros ---------- */

    /** Usa a imagem alternativa se a principal ainda não existir (ex.: .jpg do potinho). */
    function initializeImageFallbacks() {
        document.querySelectorAll("img[data-fallback]").forEach((img) => {
            const useFallback = () => {
                if (img.src.endsWith(img.dataset.fallback)) return;
                img.src = img.dataset.fallback;
            };

            img.addEventListener("error", useFallback, { once: true });
            if (img.complete && img.naturalWidth === 0 && img.currentSrc) useFallback();
        });
    }

    /** Esconde o indicador "Deslize para descobrir" assim que a pessoa rola. */
    function initializeScrollIndicator() {
        const hint = document.querySelector(".dica-rolagem");
        if (!hint) return;

        const toggleHint = () => hint.classList.toggle("esta-oculto", window.scrollY > 60);
        window.addEventListener("scroll", toggleHint, { passive: true });
        toggleHint();
    }

    /** Leve deslocamento dos fragmentos de página conforme a rolagem. */
    function initializeFragmentDrift() {
        if (reducedMotion.matches) return;

        const fragments = document.querySelectorAll("[data-drift]");
        if (!fragments.length) return;

        let ticking = false;

        const update = () => {
            fragments.forEach((el) => {
                const rect = el.parentElement.getBoundingClientRect();
                const offset = rect.top + rect.height / 2 - window.innerHeight / 2;
                el.style.setProperty("--drift-y", `${(offset * Number(el.dataset.drift)).toFixed(1)}px`);
            });
            ticking = false;
        };

        window.addEventListener(
            "scroll",
            () => {
                if (ticking) return;
                ticking = true;
                window.requestAnimationFrame(update);
            },
            { passive: true }
        );
        update();
    }

    function initializeSite() {
        initializeImageFallbacks();
        initializeLetters();
        initializeWordReveal();
        initializeScrollAnimations();
        initializeAmbientPetals();
        initializeSecretReveal();
        initializeScrollIndicator();
        initializeFragmentDrift();
    }

    function initializeLetters() {
        const epigrafe = document.getElementById("carta-epigrafe");
        const corpo = document.getElementById("carta-corpo");

        document.querySelectorAll("[data-letter]").forEach((origem) => {
            const texto = origem.textContent.trim();

            if (origem.dataset.letter === "epigrafe") {
                if (epigrafe) epigrafe.textContent = texto;
                return;
            }

            if (!corpo) return;
            const paragrafo = document.createElement("p");
            paragrafo.textContent = texto;
            corpo.append(paragrafo);
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initializeSite);
    } else {
        initializeSite();
    }
})();
