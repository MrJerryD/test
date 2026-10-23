(function () {
    "use strict";

    var root = document.documentElement;

    // "lite" is set in <head> for older laptops, low memory and reduced motion.
    // In lite mode the page stays fully readable with no scroll animations.
    var lite = root.classList.contains("lite");

    // =========================================
    // CURRENT YEAR IN FOOTER
    // =========================================

    document.querySelectorAll("[data-year]").forEach(function (el) {
        el.textContent = new Date().getFullYear();
    });

    // =========================================
    // HEADER: border on scroll + mobile menu
    // =========================================

    var header = document.querySelector(".site-header");
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.getElementById("site-nav");

    function onScroll() {
        if (header) {
            header.classList.toggle("scrolled", window.scrollY > 8);
        }
    }

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    function setMenu(open) {
        if (!header || !toggle) return;
        header.classList.toggle("open", open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }

    if (toggle && nav) {
        toggle.addEventListener("click", function () {
            setMenu(!header.classList.contains("open"));
        });

        nav.addEventListener("click", function (e) {
            if (e.target.closest("a")) setMenu(false);
        });

        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape") setMenu(false);
        });

        window.addEventListener("resize", function () {
            if (window.innerWidth > 900) setMenu(false);
        });
    }

    // Home link: scroll to the very top when already on the main page
    document.querySelectorAll('a[href$="#top"]').forEach(function (link) {
        link.addEventListener("click", function (e) {
            if (!document.getElementById("services")) return;
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: lite ? "auto" : "smooth" });
            if (window.history && history.replaceState) history.replaceState(null, "", location.pathname);
            setMenu(false);
        });
    });

    // =========================================
    // WORK FILTER (a project can belong to several categories)
    // =========================================

    var chips = document.querySelectorAll(".chip");
    var items = document.querySelectorAll(".work-item");

    chips.forEach(function (chip) {
        chip.addEventListener("click", function () {
            var filter = chip.getAttribute("data-filter");

            chips.forEach(function (c) {
                c.setAttribute("aria-pressed", String(c === chip));
            });

            items.forEach(function (item) {
                var cats = (item.getAttribute("data-cat") || "").split(" ");
                item.hidden = !(filter === "all" || cats.indexOf(filter) !== -1);
            });

            var grid = document.querySelector(".work-grid");
            if (grid) {
                grid.scrollLeft = 0;
                if (grid._carouselUpdate) grid._carouselUpdate();
            }
        });
    });

    // =========================================
    // CONTACT FORM (sent through Formspree, visitor stays on the page)
    // =========================================

    var form = document.getElementById("contact-form");
    var note = document.getElementById("form-note");

    if (form && note) {
        var defaultNote = note.textContent;
        var submitBtn = form.querySelector('button[type="submit"]');

        form.addEventListener("submit", function (e) {
            e.preventDefault();

            var fields = form.querySelectorAll("input[required], textarea[required]");
            var valid = true;

            fields.forEach(function (field) {
                var empty = !field.value.trim();
                field.setAttribute("aria-invalid", String(empty));
                if (empty) valid = false;
            });

            if (!valid) {
                note.textContent = "Please fill in all three fields.";
                note.classList.add("error");
                return;
            }

            note.classList.remove("error");
            note.textContent = "Sending...";
            submitBtn.disabled = true;

            fetch(form.action, {
                method: "POST",
                body: new FormData(form),
                headers: { Accept: "application/json" }
            })
                .then(function (response) {
                    if (!response.ok) throw new Error("Request failed");
                    form.reset();
                    fields.forEach(function (field) { field.setAttribute("aria-invalid", "false"); });
                    note.textContent = "Thank you! We got your request and will reply soon.";
                })
                .catch(function () {
                    note.classList.add("error");
                    note.textContent = "Something went wrong. Please message us on Telegram or email shtoggystudio@gmail.com.";
                })
                .then(function () {
                    submitBtn.disabled = false;
                });
        });
    }

    // =========================================
    // SCROLL REVEAL
    // =========================================

    if ("IntersectionObserver" in window && !lite) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;

                var kids = entry.target._revealKids;
                if (kids) {
                    kids.forEach(function (k) { k.classList.add("in"); });
                } else {
                    entry.target.classList.add("in");
                }
                io.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

        document.querySelectorAll(
            ".section-head, .stat, .who, .faq-list details, " +
            ".about-copy, .faq-intro, .audience-cta, .work-more, .contact-panel, .statement-foot"
        ).forEach(function (el) {
            var index = Array.prototype.indexOf.call(el.parentElement.children, el);
            el.style.setProperty("--d", (index % 4) * 90 + "ms");
            el.classList.add("reveal");
            io.observe(el);
        });

        // cards inside a carousel appear together when the carousel comes into view
        document.querySelectorAll("[data-carousel]").forEach(function (track) {
            var kids = Array.prototype.slice.call(track.children);
            kids.forEach(function (kid, i) {
                kid.style.setProperty("--d", (i % 4) * 90 + "ms");
                kid.classList.add("reveal");
            });
            track._revealKids = kids;
            io.observe(track);
        });
    }

    // =========================================
    // SCROLL-LINKED PAINT AND BIG TEXT (--p from 0 to 1)
    // =========================================

    var paints = document.querySelectorAll("[data-paint]");

    if (paints.length && !lite) {
        var ticking = false;

        var updatePaint = function () {
            var vh = window.innerHeight;

            paints.forEach(function (el) {
                var rect = el.getBoundingClientRect();
                var p = el.hasAttribute("data-pass")
                    ? (vh - rect.top) / (vh + rect.height)
                    : (vh - rect.top) / (vh * 0.7);

                p = Math.max(0, Math.min(1, p));
                var value = p.toFixed(3);

                if (el._p !== value) {
                    el._p = value;
                    el.style.setProperty("--p", value);
                }
            });

            ticking = false;
        };

        window.addEventListener("scroll", function () {
            if (!ticking) {
                ticking = true;
                requestAnimationFrame(updatePaint);
            }
        }, { passive: true });

        window.addEventListener("resize", updatePaint);
        updatePaint();
    }

    // =========================================
    // CAROUSELS (phone and tablet)
    // =========================================

    var ARROW_PREV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
    var ARROW_NEXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

    document.querySelectorAll("[data-carousel]").forEach(function (track) {
        var controls = document.createElement("div");
        controls.className = "carousel-controls";
        controls.innerHTML =
            '<button class="carousel-btn" type="button" aria-label="Previous">' + ARROW_PREV + "</button>" +
            '<button class="carousel-btn" type="button" aria-label="Next">' + ARROW_NEXT + "</button>";
        track.insertAdjacentElement("afterend", controls);

        var prev = controls.children[0];
        var next = controls.children[1];

        function step() {
            var first = track.querySelector(":scope > :not([hidden])");
            var gap = parseFloat(getComputedStyle(track).columnGap) || 16;
            return first ? first.getBoundingClientRect().width + gap : track.clientWidth * 0.8;
        }

        function update() {
            prev.disabled = track.scrollLeft <= 2;
            next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
        }

        function go(dir) {
            track.scrollBy({ left: dir * step(), behavior: lite ? "auto" : "smooth" });
        }

        prev.addEventListener("click", function () { go(-1); });
        next.addEventListener("click", function () { go(1); });
        track.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
        track._carouselUpdate = update;
        update();
    });
})();
