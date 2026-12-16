// GastoWise: progressive enhancements. The app still works without them.
(function () {
    // Reload when a month, filter, or theme switch with data-autosubmit changes.
    document.addEventListener('change', function (e) {
        var el = e.target;
        if (el && el.hasAttribute && el.hasAttribute('data-autosubmit') && el.form) {
            if (el.hasAttribute('data-theme-preview')) {
                document.documentElement.dataset.theme = el.checked ? 'dark' : 'light';
            }
            el.form.submit();
        }
    });

    // Ask before a form with data-confirm is submitted (delete, remove, delete all).
    document.addEventListener('submit', function (e) {
        var message = e.target.getAttribute && e.target.getAttribute('data-confirm');
        if (message && !window.confirm(message)) {
            e.preventDefault();
        }
    });

    // Strictly 2-state language alternation per page visit: Full English vs. Mixed.
    var visitIdx = 0;
    try {
        visitIdx = parseInt(sessionStorage.getItem('gw-lang-visit') || '0', 10) || 0;
        sessionStorage.setItem('gw-lang-visit', String(visitIdx + 1));
    } catch (err) { }

    var isMixed = (visitIdx % 2) === 1;
    document.documentElement.dataset.langMode = isMixed ? 'mixed' : 'en';

    document.querySelectorAll('[data-en][data-mixed]').forEach(function (el) {
        el.textContent = isMixed ? el.getAttribute('data-mixed') : el.getAttribute('data-en');
    });

    var greetingEl = document.querySelector('[data-greeting-name]');
    if (greetingEl) {
        var firstName = greetingEl.getAttribute('data-greeting-name') || 'there';
        var hour = new Date().getHours();
        var enTime =
            hour >= 5 && hour < 11 ? 'Good morning' :
            hour >= 11 && hour < 13 ? 'Good noon' :
            hour >= 13 && hour < 18 ? 'Good afternoon' :
            'Good evening';
        var tlTime =
            hour >= 5 && hour < 11 ? 'Magandang umaga' :
            hour >= 11 && hour < 13 ? 'Magandang tanghali' :
            hour >= 13 && hour < 18 ? 'Magandang hapon' :
            'Magandang gabi';
        var subStep = Math.floor(visitIdx / 2) % 4;
        var enGreetings = ['Hello', enTime, 'Good day', enTime];
        var tlGreetings = ['Kamusta', tlTime, 'Magandang araw', tlTime];
        var greetingWord = isMixed ? tlGreetings[subStep] : enGreetings[subStep];
        greetingEl.textContent = greetingWord + ', ' + firstName + '!';
    }

    // Per-login dismissable over-budget alerts ("Clear all" stays dismissed until the next login).
    var alertGroup = document.querySelector('[data-dismissable-alerts]');
    if (alertGroup) {
        var sessionToken = alertGroup.getAttribute('data-dismissable-alerts') || 'default';
        try {
            if (localStorage.getItem('gw-dismissed-alerts') === sessionToken) {
                alertGroup.hidden = true;
            }
        } catch (err) { }

        var dismissBtn = alertGroup.querySelector('[data-dismiss-alerts]');
        if (dismissBtn) {
            dismissBtn.addEventListener('click', function () {
                alertGroup.hidden = true;
                try {
                    localStorage.setItem('gw-dismissed-alerts', sessionToken);
                } catch (err) { }
            });
        }
    }

    // Show only the categories that match the selected transaction type inside each form.
    function initCategoryFilters() {
        var forms = document.querySelectorAll('[data-category-form]');
        if (!forms.length) {
            var fallbackType = document.querySelector('[data-role="type"]');
            var fallbackCat = document.querySelector('[data-role="category"]');
            if (fallbackType && fallbackCat) bindCategoryFilter(fallbackType, fallbackCat);
            return;
        }
        Array.prototype.forEach.call(forms, function (form) {
            var type = form.querySelector('[data-role="type"]');
            var category = form.querySelector('[data-role="category"]');
            if (type && category) bindCategoryFilter(type, category);
        });
    }

    function bindCategoryFilter(type, category) {
        var all = Array.prototype.map.call(category.options, function (o) {
            return { value: o.value, text: o.text, type: o.getAttribute('data-type') };
        });
        var wanted = category.value;

        function apply() {
            var current = wanted || category.value;
            category.innerHTML = '';
            all.filter(function (o) { return o.type === type.value; }).forEach(function (o) {
                var option = document.createElement('option');
                option.value = o.value;
                option.textContent = o.text;
                option.setAttribute('data-type', o.type);
                if (o.value === current) option.selected = true;
                category.appendChild(option);
            });
            wanted = '';
        }

        type.addEventListener('change', apply);
        apply();
    }

    initCategoryFilters();

    // Quick Add modal + dynamic Add Expense / Add Income heading.
    var modal = document.getElementById('quickAddModal');
    if (modal) {
        var typeSelect = modal.querySelector('[data-role="type"]');
        var typeTabs = modal.querySelectorAll('[data-type-tab]');
        var modalTitle = modal.querySelector('[data-modal-title]');
        var amountInput = modal.querySelector('#qaAmount');

        function setModalType(val) {
            if (typeSelect) {
                typeSelect.value = val;
                typeSelect.dispatchEvent(new Event('change'));
            }
            if (modalTitle) {
                modalTitle.textContent = isMixed
                    ? (val === '1' ? 'Magdagdag Kita' : 'Magdagdag Gastos')
                    : (val === '1' ? 'Add Income' : 'Add Expense');
            }
            Array.prototype.forEach.call(typeTabs, function (btn) {
                btn.classList.toggle('on', btn.getAttribute('data-type-tab') === val);
            });
        }

        function openModal(initialType) {
            setModalType(initialType || '0');
            modal.hidden = false;
            if (amountInput) {
                setTimeout(function () { amountInput.focus(); }, 30);
            }
        }

        function closeModal() {
            modal.hidden = true;
        }

        document.querySelectorAll('[data-open-quickadd]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                openModal(btn.getAttribute('data-open-quickadd'));
            });
        });

        modal.querySelectorAll('[data-close-quickadd]').forEach(function (btn) {
            btn.addEventListener('click', closeModal);
        });

        Array.prototype.forEach.call(typeTabs, function (btn) {
            btn.addEventListener('click', function () {
                setModalType(btn.getAttribute('data-type-tab'));
            });
        });

        modal.addEventListener('click', function (e) {
            if (e.target === modal) closeModal();
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !modal.hidden) closeModal();
        });

        if (modal.getAttribute('data-open-on-load') === 'true' && typeSelect) {
            setModalType(typeSelect.value);
            modal.hidden = false;
        }
    }

    // Add Category popup modal on Categories page.
    var catModal = document.getElementById('categoryModal');
    if (catModal) {
        var catTypeSelect = catModal.querySelector('[data-cat-type-select]');
        var catTypeTabs = catModal.querySelectorAll('[data-cat-type-tab]');
        var catNameInput = catModal.querySelector('#catNameInput');

        function setCatType(val) {
            if (catTypeSelect) catTypeSelect.value = val;
            Array.prototype.forEach.call(catTypeTabs, function (btn) {
                btn.classList.toggle('on', btn.getAttribute('data-cat-type-tab') === val);
            });
        }

        function openCatModal() {
            setCatType(catTypeSelect ? catTypeSelect.value : '0');
            catModal.hidden = false;
            if (catNameInput) {
                setTimeout(function () { catNameInput.focus(); }, 30);
            }
        }

        function closeCatModal() {
            catModal.hidden = true;
        }

        document.querySelectorAll('[data-open-catmodal]').forEach(function (btn) {
            btn.addEventListener('click', openCatModal);
        });

        catModal.querySelectorAll('[data-close-catmodal]').forEach(function (btn) {
            btn.addEventListener('click', closeCatModal);
        });

        Array.prototype.forEach.call(catTypeTabs, function (btn) {
            btn.addEventListener('click', function () {
                setCatType(btn.getAttribute('data-cat-type-tab'));
            });
        });

        catModal.addEventListener('click', function (e) {
            if (e.target === catModal) closeCatModal();
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !catModal.hidden) closeCatModal();
        });

        if (catModal.getAttribute('data-open-on-load') === 'true' && catTypeSelect) {
            setCatType(catTypeSelect.value);
            catModal.hidden = false;
        }
    }

    // Collapsible Show more / Show less on Transactions list.
    var collapsibleList = document.querySelector('[data-collapsible-list]');
    if (collapsibleList) {
        var rows = Array.prototype.slice.call(collapsibleList.querySelectorAll('[data-tx-row]'));
        var step = parseInt(collapsibleList.getAttribute('data-page-size') || '5', 10) || 5;
        var visible = Math.min(step, rows.length);
        var moreBtn = document.querySelector('[data-tx-more]');
        var lessBtn = document.querySelector('[data-tx-less]');
        var historyCard = document.getElementById('txHistoryCard');

        function syncCollapsibleUI() {
            var remaining = rows.length - visible;
            if (moreBtn) {
                moreBtn.hidden = remaining <= 0;
                moreBtn.textContent = 'Show more';
            }
            if (lessBtn) {
                lessBtn.hidden = visible <= step;
            }
        }

        if (moreBtn) {
            moreBtn.addEventListener('click', function () {
                var nextVisible = Math.min(visible + step, rows.length);
                for (var i = visible; i < nextVisible; i++) {
                    rows[i].hidden = false;
                    rows[i].classList.add('tx-row-reveal');
                }
                visible = nextVisible;
                syncCollapsibleUI();
            });
        }

        if (lessBtn) {
            lessBtn.addEventListener('click', function () {
                for (var i = step; i < rows.length; i++) {
                    rows[i].hidden = true;
                    rows[i].classList.remove('tx-row-reveal');
                }
                visible = Math.min(step, rows.length);
                syncCollapsibleUI();
                if (historyCard && historyCard.scrollIntoView) {
                    historyCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            });
        }
    }

    // Triple-dot kebab action menus on Transactions rows.
    function closeAllKebabs(except) {
        document.querySelectorAll('[data-kebab]').forEach(function (wrap) {
            if (wrap === except) return;
            var btn = wrap.querySelector('[data-kebab-toggle]');
            var menu = wrap.querySelector('[data-kebab-menu]');
            if (menu) menu.hidden = true;
            if (btn) btn.setAttribute('aria-expanded', 'false');
        });
    }

    document.addEventListener('click', function (e) {
        var toggle = e.target.closest && e.target.closest('[data-kebab-toggle]');
        if (toggle) {
            e.preventDefault();
            var wrap = toggle.closest('[data-kebab]');
            var menu = wrap && wrap.querySelector('[data-kebab-menu]');
            if (!menu) return;
            var willOpen = menu.hidden;
            closeAllKebabs(wrap);
            menu.hidden = !willOpen;
            toggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
            return;
        }
        if (!e.target.closest || !e.target.closest('[data-kebab-menu]')) {
            closeAllKebabs(null);
        }
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeAllKebabs(null);
    });

    // Doughnut chart smooth draw-in animation + interactive slice/legend hover.
    function animateDoughnut(chart) {
        if (!chart || chart.offsetParent === null) return;
        var circ = parseFloat(chart.getAttribute('data-circumference') || '0');
        var slices = chart.querySelectorAll('[data-doughnut-slice]');
        if (circ > 0 && slices.length) {
            slices.forEach(function (s) {
                s.style.strokeDashoffset = String(circ);
            });
            requestAnimationFrame(function () {
                requestAnimationFrame(function () {
                    slices.forEach(function (s) {
                        var target = s.getAttribute('data-target-offset');
                        if (target !== null) s.style.strokeDashoffset = target;
                    });
                });
            });
        }
    }

    document.querySelectorAll('[data-doughnut]').forEach(function (chart) {
        var slices = chart.querySelectorAll('[data-doughnut-slice]');
        var legends = chart.querySelectorAll('[data-doughnut-legend]');
        var centerLabel = chart.querySelector('[data-doughnut-label]');
        var centerTotal = chart.querySelector('[data-doughnut-total]');
        var defaultLabel = centerLabel ? (centerLabel.getAttribute('data-default-label') || 'Total') : 'Total';
        var defaultTotalHTML = centerTotal ? centerTotal.innerHTML : '';

        animateDoughnut(chart);

        function setActive(index) {
            var active = index !== null;
            chart.classList.toggle('is-hovering', active);
            slices.forEach(function (s) {
                s.classList.toggle('is-active', s.getAttribute('data-doughnut-slice') === index);
            });
            legends.forEach(function (l) {
                l.classList.toggle('is-active', l.getAttribute('data-doughnut-legend') === index);
            });
            if (!centerLabel || !centerTotal) return;
            if (active) {
                var target = chart.querySelector('[data-doughnut-slice="' + index + '"]');
                if (target) {
                    centerLabel.textContent = target.getAttribute('data-name') || defaultLabel;
                    centerTotal.textContent = target.getAttribute('data-amount') || '';
                }
            } else {
                centerLabel.textContent = defaultLabel;
                centerTotal.innerHTML = defaultTotalHTML;
            }
        }

        slices.forEach(function (s) {
            var idx = s.getAttribute('data-doughnut-slice');
            s.addEventListener('mouseenter', function () { setActive(idx); });
            s.addEventListener('mouseleave', function () { setActive(null); });
        });
        legends.forEach(function (l) {
            var idx = l.getAttribute('data-doughnut-legend');
            l.addEventListener('mouseenter', function () { setActive(idx); });
            l.addEventListener('mouseleave', function () { setActive(null); });
        });
    });

    // Dashboard "Show Statistics" disclosure toggle (collapsed by default).
    document.querySelectorAll('[data-stats-toggle]').forEach(function (container) {
        var btn = container.querySelector('[data-stats-btn]');
        var panel = container.querySelector('[data-stats-panel]');
        var label = container.querySelector('[data-stats-label]');
        if (!btn || !panel) return;

        btn.addEventListener('click', function () {
            var willOpen = panel.hidden;
            panel.hidden = !willOpen;
            btn.classList.toggle('is-open', willOpen);
            panel.classList.toggle('is-open', willOpen);
            btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
            if (label) {
                label.textContent = willOpen ? 'Hide Statistics' : 'Show Statistics';
            }
            if (willOpen) {
                panel.querySelectorAll('[data-doughnut]').forEach(animateDoughnut);
            }
        });
    });

    // Light mobile bottom navigation: smooth hide on scroll down, show on scroll/swipe up.
    var mobileNav = document.querySelector('[data-mobile-nav]');
    if (mobileNav) {
        var lastScrollY = window.scrollY || 0;
        var lastTouchY = null;

        window.addEventListener('scroll', function () {
            var y = window.scrollY || 0;
            if (y < 24) {
                mobileNav.classList.remove('is-hidden');
                lastScrollY = y;
                return;
            }
            var delta = y - lastScrollY;
            if (delta > 8) {
                mobileNav.classList.add('is-hidden');
                lastScrollY = y;
            } else if (delta < -8) {
                mobileNav.classList.remove('is-hidden');
                lastScrollY = y;
            }
        }, { passive: true });

        window.addEventListener('touchstart', function (e) {
            if (e.touches && e.touches.length) {
                lastTouchY = e.touches[0].clientY;
            }
        }, { passive: true });

        window.addEventListener('touchmove', function (e) {
            if (lastTouchY === null || !e.touches || !e.touches.length) return;
            var currentY = e.touches[0].clientY;
            var diff = currentY - lastTouchY;
            if (diff > 18) {
                mobileNav.classList.remove('is-hidden');
                lastTouchY = currentY;
            } else if (diff < -18 && (window.scrollY || 0) > 24) {
                mobileNav.classList.add('is-hidden');
                lastTouchY = currentY;
            }
        }, { passive: true });
    }
})();
