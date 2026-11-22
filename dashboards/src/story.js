/* Story page: hook (flagship dumbbell + linked scatter), main message cards. Uses C (common.js) and STATS. */
(function () {
  const $ = (id) => document.getElementById(id);
  const S = { task: "general", pct: 100, year: 2024 };
  const H = STATS.hook, M = STATS.main, cov = STATS.coverage;
  const usd = (v) => C.fmtUSD(v);
  const bill = (v) => "$" + v.toFixed(2);

  $("def-best").textContent = C.TASKS.map((t) => `${C.best(t.key)} (${t.short})`).join(", ");
  $("hero-h1").innerHTML = `Language models that match 2024's best now cost <em>up to ${H.ratio}× less.</em>`;
  function hookLine() {
    const t = C.taskOf(S.task), r = C.flagships(S.task, S.pct).find((q) => q.year === 2024);
    if (!r || !r.flag || !r.cheapest) { $("hook-line").textContent = `No paid model released after 2024 is cheaper and scores at least ${S.pct}% of the best 2024 ${t.short} model.`; return; }
    const f = r.flag, c = r.cheapest, k = f.price / c.price;
    $("hook-line").innerHTML = `In the March 2026 snapshot, <b>${c.name}</b> scores ${c[S.task]} on ${t.short} at <b>${usd(c.price)}</b> per million tokens. The best paid 2024 model, <b>${f.name}</b>, scores ${f[S.task]} at <b>${usd(f.price)}</b>. That is <b>${k >= 10 ? k.toFixed(0) : k.toFixed(1)}× cheaper</b>${c[S.task] >= f[S.task] ? " for an equal or higher score" : ` for at least ${S.pct}% of its score`}.`;
  }
  // hero: a poster made of the data. Every paid model with a general score is one thin stroke rising from the
  // baseline to its API price (log), placed in its release-year column. The ink line is the cheapest paid model
  // scoring at least the 2024 best model's score (a16z "LLMflation" style), drawn through the real dots.
  $("hero-ratio").textContent = `${H.ratio}×`;
  const heroSub = `cheaper, for the same score.<br><b>${H.old.name}</b>, 2024: ${usd(H.old.price)} per million tokens.<br><b>${H.new.name}</b>, 2026: ${usd(H.new.price)}.`;
  $("hero-sub").innerHTML = heroSub;
  (function heroBg() {
    const svg = d3.select("#hero-bg"), hero = $("hero");
    const pts = DATA.models.filter((m) => m.price > 0 && !m.free && m.general != null && C.COHORTS.includes(m.year));
    const thr = H.old.score;
    const steps = C.COHORTS.map((y) => ({ year: y, m: d3.least(pts.filter((m) => m.year <= y && m.general >= thr), (m) => m.price) }));
    $("hero-cap").innerHTML = `<b>Move your mouse along the line to travel in time.</b><br>Each stroke is one of ${pts.length} paid models, rising to its API price per million tokens (log scale), in its release-year column; darker strokes score at least ${thr}, ${H.old.name}'s general score. The ink line is the cheapest of those. The data has release years only, so placement inside a year is arbitrary.`;
    // deterministic position inside each year's column
    const jit = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };
    const px = (m) => m.year + 0.06 + 0.88 * jit(m.id);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lastW = 0, lastH = 0;
    function draw() {
      const w = hero.clientWidth, h = hero.clientHeight;
      if (!w || (Math.abs(w - lastW) < 2 && Math.abs(h - lastH) < 2)) return;
      lastW = w; lastH = h;
      svg.selectAll("*").remove();
      const narrow = w < 760, pad = Math.max(16, w / 2 - 604);
      const L = pad, R = pad + (narrow ? 0 : 44), base = hero.querySelector(".hero-foot").offsetTop - 44, headEl = hero.querySelector(".hero-head"),
        // the poster starts below the (large) title block, so the title never covers a labelled model
        top = narrow ? h * 0.34 : Math.max(h * 0.26, headEl.offsetTop + headEl.offsetHeight + 64);
      const x = d3.scaleLinear([C.COHORTS[0], C.COHORTS[C.COHORTS.length - 1] + 1], [L, w - R]);
      const y = d3.scaleLog(d3.extent(pts, (m) => m.price), [base, top]).nice();
      const defs = svg.append("defs");
      // hand-drawn wobble for the ink line, paper grain for the whole poster
      defs.append("filter").attr("id", "hero-ink").call((f) => {
        f.append("feTurbulence").attr("type", "fractalNoise").attr("baseFrequency", 0.035).attr("numOctaves", 2).attr("seed", 7).attr("result", "n");
        f.append("feDisplacementMap").attr("in", "SourceGraphic").attr("in2", "n").attr("scale", 2.4);
      });
      defs.append("filter").attr("id", "hero-grain").call((f) => {
        f.append("feTurbulence").attr("type", "fractalNoise").attr("baseFrequency", 0.9).attr("numOctaves", 2).attr("seed", 3);
        f.append("feColorMatrix").attr("values", "0 0 0 0 0.4  0 0 0 0 0.33  0 0 0 0 0.22  0 0 0 0.09 0");
      });
      svg.append("rect").attr("width", w).attr("height", h).attr("filter", "url(#hero-grain)");
      // everything data-ish sits in one dimmed layer; the words on top stay the main read
      const art = svg.append("g").attr("class", "h-art");
      // faint price rules
      const decades = y.ticks().filter((v) => Number.isInteger(Math.log10(v)) && v <= 100);
      const rules = art.append("g").attr("class", "h-rule");
      rules.selectAll("line").data(decades).join("line").attr("x1", L).attr("x2", w - R).attr("y1", y).attr("y2", y);
      if (!narrow) rules.selectAll("text").data(decades).join("text").attr("x", w - R + 8).attr("y", y).attr("dy", "0.32em").text((v) => C.fmtUSD(v).replace(".00", ""));
      // the strokes
      const g = art.append("g").attr("class", "h-strokes");
      const s = g.selectAll("line").data(d3.sort(pts, (m) => m.general >= thr)).join("line")
        .attr("class", (m) => (m.open ? "open" : "prop") + (m.general >= thr ? " hit" : ""))
        .attr("x1", (m) => x(px(m))).attr("x2", (m) => x(px(m))).attr("y1", base).attr("y2", base);
      s.transition().duration(reduce ? 0 : 900).ease(d3.easeCubicOut).delay((m) => (reduce ? 0 : (x(px(m)) - L) / (w - L - R) * 1100))
        .attr("y2", (m) => y(m.price));
      g.selectAll("circle").data(pts.filter((m) => m.general >= thr)).join("circle")
        .attr("class", (m) => (m.open ? "open" : "prop")).attr("r", 1.9).attr("cx", (m) => x(px(m))).attr("cy", (m) => y(m.price))
        .attr("opacity", 0).transition().delay((m) => (reduce ? 0 : 700 + (x(px(m)) - L) / (w - L - R) * 1100)).duration(reduce ? 0 : 400).attr("opacity", 1);
      // baseline and year labels
      art.append("line").attr("class", "h-base").attr("x1", L).attr("x2", w - R).attr("y1", base).attr("y2", base);
      art.append("g").attr("class", "h-year").selectAll("text").data(C.COHORTS).join("text")
        .attr("x", (d) => x(d) + 2).attr("y", base + 22).text((d) => d);
      // ink line through the real cheapest-match dots
      const line = [];
      steps.filter((st, i) => !i || st.m !== steps[i - 1].m).forEach((st, i) => { if (i) line.push([px(st.m), line[line.length - 1][1]]); line.push([px(st.m), st.m.price]); });
      line.push([x.domain()[1], line[line.length - 1][1]]);
      const d = d3.line((p) => x(p[0]), (p) => y(p[1]))(line);
      const ink = art.append("g").attr("class", "h-ink").attr("filter", "url(#hero-ink)");
      const paths = [ink.append("path").attr("d", d).attr("class", "thick"), ink.append("path").attr("d", d).attr("class", "thin").attr("transform", "translate(1.5,-2)")];
      paths.forEach((p, i) => {
        const len = p.node().getTotalLength();
        p.attr("stroke-dasharray", len).attr("stroke-dashoffset", reduce ? 0 : len)
          .transition().delay(reduce ? 0 : 1300 + i * 250).duration(reduce ? 0 : 2000).ease(d3.easeCubicInOut).attr("stroke-dashoffset", 0);
      });
      // annotations: each year's flagship (best paid model, the shared definition) and the two cheaper steps
      const flags = C.flagships("general", 100).filter((r) => r.flag).map((r) => r.flag);
      const sc = (m) => `score ${m.general} · ${usd(m.price)}`;
      const notes = [
        ...flags.map((m, i) => ({ m, kind: "flag", kicker: `Best of ${m.year}`, text: `${C.trunc(m.name, narrow ? 16 : 26)}`, sub: sc(m), dx: i === flags.length - 1 ? -12 : 12, dy: i === 1 ? 24 : -50, end: i === flags.length - 1 })),
        ...(narrow ? [] : [{ m: steps[1].m, kind: "cheap", text: `${steps[1].m.name}`, sub: `score ${steps[1].m.general} · ${usd(steps[1].m.price)}`, dx: -12, dy: 22, end: true }]),
        { m: steps[steps.length - 1].m, kind: "cheap", text: narrow ? "" : steps[steps.length - 1].m.name, sub: `score ${steps[steps.length - 1].m.general} · ${usd(steps[steps.length - 1].m.price)}`, dx: 12, dy: 24 },
      ];
      const a = svg.append("g").attr("class", "h-note").selectAll("g").data(narrow ? notes.filter((n) => n.kind === "flag") : notes).join("g")
        .attr("class", (n) => n.kind).attr("opacity", 0);
      a.filter((n) => n.kind === "flag").append("line").attr("class", "stem")
        .attr("x1", (n) => x(px(n.m))).attr("x2", (n) => x(px(n.m))).attr("y1", base).attr("y2", (n) => y(n.m.price));
      const at = a.append("g").attr("transform", (n) => `translate(${x(px(n.m))},${y(n.m.price)})`);
      at.append("circle").attr("r", (n) => (n.kind === "flag" ? 5 : 4.5));
      const t = at.append("text").attr("x", (n) => n.dx).attr("y", (n) => n.dy).attr("text-anchor", (n) => (n.end ? "end" : "start"));
      if (narrow) t.remove();
      t.filter((n) => n.kicker).append("tspan").attr("class", "k").text((n) => n.kicker);
      t.append("tspan").attr("class", "nm").attr("x", (n) => n.dx).attr("dy", (n) => (n.kicker ? "1.25em" : 0)).text((n) => n.text);
      t.append("tspan").attr("class", "sub").attr("x", (n) => n.dx).attr("dy", (n) => (n.text ? "1.25em" : 0)).text((n) => n.sub);
      a.transition().delay((n, i) => (reduce ? 0 : 1600 + i * 350)).duration(reduce ? 0 : 500).attr("opacity", 1);

      // time probe: move the mouse along the poster; the big number reads the ink line at that point
      const knots = steps.filter((st, i) => !i || st.m !== steps[i - 1].m).map((st) => st.m);
      const probe = svg.append("g").attr("class", "h-probe").attr("opacity", 0);
      const pLine = probe.append("line").attr("y1", top - 24).attr("y2", base);
      const pDot = probe.append("circle").attr("r", 6);
      hero.onpointerleave = probeOff;
      hero.onpointermove = narrow ? null : (ev) => {
        if (ev.pointerType !== "mouse") return;
        const mx = ev.clientX - hero.getBoundingClientRect().left;
        if (mx < L || mx > w - R) return probeOff();
        const t = x.invert(mx), cur = knots.filter((m) => px(m) <= t).at(-1);
        d3.select("#hero-ratio").interrupt("count");
        probe.attr("opacity", 1);
        pLine.attr("x1", mx).attr("x2", mx);
        pDot.attr("cx", mx).attr("cy", cur ? y(cur.price) : -99);
        $("hero-ratio").textContent = cur ? `${Math.round(H.old.price / cur.price)}×` : "—";
        $("hero-sub").innerHTML = cur
          ? `cheaper than <b>${H.old.name}</b>, for the same score, here.<br>Cheapest at that score so far: <b>${cur.name}</b> (${cur.year}), ${usd(cur.price)}.<br>Move away to reset.`
          : `Nothing in the data scores ${thr} yet.<br>Keep moving right.`;
      };
      function probeOff() { probe.attr("opacity", 0); $("hero-ratio").textContent = `${H.ratio}×`; $("hero-sub").innerHTML = heroSub; }
    }
    draw();
    new ResizeObserver(draw).observe(hero);
    // the big number counts up while the ink line draws
    if (!reduce) d3.select("#hero-ratio").transition("count").delay(1300).duration(2000).ease(d3.easeCubicInOut)
      .tween("text", function () { return (t) => { this.textContent = `${Math.round(1 + (H.ratio - 1) * t)}×`; }; });
  })();


  // controls
  const seg = $("h-task");
  C.TASKS.forEach((t) => { const b = document.createElement("button"); b.textContent = t.label; b.dataset.k = t.key; b.onclick = () => setTask(t.key); seg.appendChild(b); });
  // one task is shared by the hook and the Rising insights controls
  function setTask(k) { if (S.task === k) return; S.task = k; buildScatter(); render(); window.dispatchEvent(new CustomEvent("taskchange", { detail: k })); }
  window.addEventListener("taskchange", (e) => setTask(e.detail));
  $("h-pct").oninput = (e) => { S.pct = +e.target.value; render(); };

  const flags = C.flagChart({ root: $("h-flags"), w: 560, h: 400 }, { onSelect: (y) => { S.year = S.year === y ? null : y; render(); } });
  let sc = null;
  function buildScatter() { $("h-sc").innerHTML = ""; sc = C.scatter({ root: $("h-sc"), task: S.task, w: 520, h: 360, r: 3.6 }, {}); }
  buildScatter();

  function row() { return S.year == null ? null : C.flagships(S.task, S.pct).find((q) => q.year === S.year); }
  function render() {
    const t = C.taskOf(S.task);
    seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.k === S.task));
    $("h-pct-val").textContent = S.pct + "%";
    $("h-flag-title").textContent = `What each year's best model cost, and what matches it later · ${t.short}`;
    $("h-sc-title").textContent = `All models: price vs. score · ${t.short}`;
    $("h-flag-hint").textContent = "Black dot: a year's best paid model. Open circle: the cheapest later model that matches it. Click a column to select a year, then scroll to locate its models in the market.";
    hookLine();
    flags.update({ task: S.task, pct: S.pct, selectedYear: S.year });
    const r = row();
    const focus = r && r.flag ? new Set([r.flag.id, ...r.later.map((m) => m.id)]) : null;
    sc.update({ pct: S.pct, tokens: 0, pass: () => true, focusIds: focus, selectedId: r && r.flag ? r.flag.id : null,
      region: r && r.flag ? { price: r.flag.price, score: (S.pct / 100) * r.flag[S.task] } : null });
    $("h-sc-hint").textContent = r && r.flag ? `Ringed: ${r.flag.name}, best of ${S.year} (score ${r.flag[S.task]}, ${usd(r.flag.price)}). Box: the ${r.later.length} later models that are cheaper and score at least ${S.pct}% of it.` : "Each dot is a model: further right costs more, higher is better. Choose a year in the comparison chart to highlight its models.";
    const c = C.coverage(S.task); $("h-cov").textContent = c.text + " " + C.defs(["score", "price", "year", "snap"], S.task);
  }
  render();

  // main message
  $("msg-line").innerHTML = `On the general index, the cheapest paid model that reaches 80% of the best score (<b>${M.cheap_model}</b>) costs <b>${(M.price_ratio * 100).toFixed(0)}%</b> of the top model's price (<b>${M.top_model}</b>): <b>${bill(M.cheap_bill)}</b> against <b>${bill(M.top_bill)}</b> a month at 100M tokens.`;
  const T = STATS.tasks, sp = STATS.speed, sh = STATS.shu;
  // the three points (cards A, B, C of "Rising insights"), each computed with the same helpers as its chart
  (function () {
    const u3 = (v) => "$" + (v >= 1 ? v.toFixed(2) : String(+v.toPrecision(3))), thr = C.thr("general", 80), pc = (r) => (r >= 0.1 ? Math.round(r * 100) : (r * 100).toFixed(1)) + "%";
    const y25 = C.cheapestAt("general", 2025, thr), y26 = C.cheapestAt("general", 2026, thr), y24 = C.cheapestAt("general", 2024, thr);
    const time = y25 && y26
      ? `For a General score of ${thr.toFixed(1)} or more (80% of the best), the cheapest paid model costs ${u3(y25.price)} for 2025 releases and ${u3(y26.price)} for 2026 releases, <b>${(y25.price / y26.price).toFixed(0)}× less</b>${y24 ? "" : "; no 2024 release reaches that score"}.`
      : "The cheapest price for a given score differs by release year.";
    const gp = C.models.filter((m) => m.general != null && m.price > 0), bands = C.bandsFor("general", gp).filter((b) => b.ms.length);
    const f = bands[0], l = bands[bands.length - 1], wide = bands.filter((b) => b.ms.length >= 10).map((b) => ({ b, r: b.q3 / b.q1 })).sort((p, q) => q.r - p.r)[0];
    const score = `The median price rises from ${usd(f.med)} in the ${f.label} score band to ${usd(l.med)} in the ${l.label} band, but prices inside one band still differ widely (in the ${wide.b.label} band the middle half of the models spans <b>${wide.r.toFixed(1)}×</b>).`;
    const bill = `At 100M tokens a month the cheapest good-enough model costs <b>${pc(T.general.price_ratio)}</b> of the top model's bill in General, <b>${pc(T.coding.price_ratio)}</b> in Coding and <b>${pc(T.math.price_ratio)}</b> in Math. The share is the same at every usage level; the dollar gap grows with usage.`;
    $("msg-points").innerHTML = [["A · Over time", time], ["B · Score and price", score], ["C · Monthly bill", bill]].map(([t, x]) => `<li><b class="tag">${t}</b> ${x}</li>`).join("");
  })();
  $("take-points").innerHTML = [
    ["One pair", `${H.old.name}, the best paid model of 2024 (score ${H.old.score}), costs ${usd(H.old.price)} per million tokens. ${H.new.name} scores ${H.new.score} for ${usd(H.new.price)}: <b>${H.ratio}×</b> less.`],
    ["The market", `Reaching 80% of the best General score costs <b>${Math.round(T.general.price_ratio * 100)}%</b> of the top model's bill (${usd(T.general.cheapest_price * 100)} against ${usd(T.general.top_price * 100)} a month at 100M tokens); in Coding ${Math.round(T.coding.price_ratio * 100)}%, in Math ${(T.math.price_ratio * 100).toFixed(1)}%.`],
    ["Your case", `Explore applies the same check to your own task, budget or model. All numbers are one snapshot, 2026-03-31, not a forecast.`],
  ].map(([t, x]) => `<li><b class="tag">${t}</b> ${x}</li>`).join("");
  const cards = [
    [`${H.ratio}×`, `${H.old.name} (best paid model of 2024, score ${H.old.score}) vs ${H.new.name} (score ${H.new.score})`],
    [`${Math.round(T.general.share_of_top_score * 100)}%`, `of the top general score, from ${T.general.cheapest_model}, at ${Math.round(T.general.price_ratio * 100)}% of the price`],
    [`${Math.round(1 / T.math.price_ratio)}×`, `cheaper than the top math model: ${T.math.cheapest_model} reaches ${Math.round(T.math.share_of_top_score * 100)}% of the best math score`],
    [`${sp.n_fast} of ${sp.n_speed_known}`, `good-enough general models with known speed run at 100 tokens/s or more`],
  ];
  $("stats").innerHTML = cards.map(([n, d]) => `<div class="stat"><div class="n">${n}</div><div class="d">${d}</div></div>`).join("");

  // page motion: entrance reveals, counting numbers, reading progress, current section in the nav, insight index
  (function pageMotion() {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const count = (el) => {
      const m = el.textContent.match(/^(\d+)(.*)$/s);
      if (!m) return;
      const to = +m[1], rest = m[2];
      d3.select(el).transition().duration(1400).ease(d3.easeCubicOut).tween("text", () => (t) => { el.textContent = Math.round(1 + (to - 1) * t) + rest; });
    };
    if (!reduce) {
      document.documentElement.classList.add("js-rv");
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        e.target.querySelectorAll(".stat .n").forEach(count);
        io.unobserve(e.target);
      }), { rootMargin: "0px 0px -8% 0px" });
      document.querySelectorAll(".split > .txt, .split > .vis, #explore").forEach((box) => {
        [...box.children].filter((c) => !c.classList.contains("design")).forEach((c, i) => { c.classList.add("rv"); c.style.transitionDelay = `${Math.min(i, 5) * 70}ms`; io.observe(c); });
      });
    }
    // reading progress and the current section
    const bar = $("progress"), root = document.documentElement;
    const onScroll = () => { bar.style.transform = `scaleX(${root.scrollTop / (root.scrollHeight - root.clientHeight) || 0})`; };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    const links = [...document.querySelectorAll("nav.top a")];
    const navIo = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + e.target.id));
    }), { rootMargin: "-45% 0px -50% 0px" });
    ["hero", "hook", "insights", "message", "explore", "about"].forEach((id) => navIo.observe($(id)));
    // insights: an index row and its chart card light up together; click scrolls to the card
    document.querySelectorAll(".draft-index a").forEach((a) => {
      const f = $(a.dataset.f), on = (v) => { a.classList.toggle("on", v); f.classList.toggle("on", v); };
      for (const el of [a, f]) { el.addEventListener("mouseenter", () => on(true)); el.addEventListener("mouseleave", () => on(false)); }
      a.onclick = (ev) => { ev.preventDefault(); f.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); };
    });
  })();
  // Pudding-style framing: a second-person hook, a plain-language score scale, and a methods Q&A with worked examples.
  // Every number below is read from STATS or the model rows; nothing is typed by hand.
  (function puddingNotes() {
    const mb = (v) => "$" + v.toFixed(2), mil = (n) => (n / 1e6).toLocaleString("en-US") + "M";
    const cheap = C.models.find((m) => m.name === M.cheap_model), tok = M.tokens_per_month;
    $("hero-lede").innerHTML = `<span class="you">Say your app sends ${mil(tok)} tokens a month.</span> The top General model, ${M.top_model}, would bill you <b>${mb(M.top_bill)}</b>. ${M.cheap_model} reaches ${Math.round(M.share_of_top_score * 100)}% of its score for <b>${mb(M.cheap_bill)}</b>. Scroll to see whether that gap holds across ${cov.n_models} models, then test it on your own task and budget.`;
    const g = T.general;
    $("def-tiers").innerHTML = `<b>What a General score means:</b> ${g.best_score} is the best in this snapshot (${g.top_model}). ${g.threshold} is 80% of that, the default “good enough” line; ${g.n_pass} paid models clear it. ${H.old.name}, the best paid model of 2024, scores ${H.old.score}.`;
    $("m-n").textContent = cov.n_models;
    if (cheap) {
      const b = C.bill(cheap, tok);
      $("m-worked").innerHTML = `<span class="k">Worked example</span>${cheap.name} at ${mil(tok)} tokens a month: ${mil(tok * 0.75)} input tokens × ${C.fmtUSD(cheap.pin)} per million = ${mb(b.inp)}, plus ${mil(tok * 0.25)} output tokens × ${C.fmtUSD(cheap.pout)} per million = ${mb(b.out)}. <b>Monthly bill: ${mb(b.total)}.</b>`;
    }
    $("m-thr").innerHTML = `<span class="k">At 80%</span>` + C.TASKS.map((t) => `${t.short}: ${T[t.key].best_score} × 0.8 = <b>${T[t.key].threshold}</b> (${T[t.key].n_pass} paid models pass)`).join("; ") + ".";
    $("m-flag").innerHTML = `<span class="k">Worked example</span>${H.old.name} was the best paid General model of 2024: score ${H.old.score} at ${C.fmtUSD(H.old.price)} per million tokens. ${H.new.name} (2026) scores ${H.new.score} at ${C.fmtUSD(H.new.price)}. ${C.fmtUSD(H.old.price)} ÷ ${C.fmtUSD(H.new.price)} ≈ <b>${H.ratio}× cheaper</b>.`;
    $("m-left").textContent = `${cov.n_no_price} of ${cov.n_models} models have no price (mostly open-weight, lower scoring), so they never appear on a price axis or in a bill. ${cov.n_free} models are free ($0) and appear in their own strip, outside every price ratio. ${cov.n_no_year} have no release year and drop out of the time views. Not every model has every score: ${cov.n_general_paid} paid models have a General score, ${cov.n_coding_paid} Coding and ${cov.n_math_paid} Math. Each chart's caption repeats what it leaves out.`;
  })();
  $("msg-cov").textContent = `Based on ${cov.n_general_paid} paid models with a general score (${cov.n_coding_paid} for coding, ${cov.n_math_paid} for math). ${cov.n_no_price} of ${cov.n_models} models have no price and ${cov.n_free} are free; neither group is counted in price ratios. Score = the Artificial Analysis Intelligence Index v4.0 (General), Coding Index or Math Index; higher is better. ${C.defs(["bill", "snap"])} Only 6 models score above 50, so the top end is thin. Prices are API prices at collection time; reasoning models often use more tokens, so real bills can be higher.`;
})();


/* One persistent model layer, scrubbed by the original three evidence paragraphs. */
(function evidenceStory() {
  const host = document.getElementById('insights'), stage = host.querySelector('.insight-cards');
  const steps = [...host.querySelectorAll('.evidence-step')];
  const cards = steps.map(step => document.getElementById(step.dataset.chart));
  const desktop = matchMedia('(min-width:981px)'), reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const overlay = d3.select(stage).append('svg').attr('class', 'evidence-overlay').attr('aria-hidden', 'true');
  const status = document.createElement('p');
  status.className = 'evidence-status'; stage.appendChild(status);
  let frame = 0, active = -1, position = 0, target = 0, last = 0, layouts = [], dirty = true;
  const clamp = v => Math.max(0, Math.min(1, v)), lerp = (a,b,t) => a+(b-a)*t;
  function color(value) {
    return value.startsWith('var(') ? getComputedStyle(host).getPropertyValue(value.slice(4,-1)).trim() : value;
  }
  function measure() {
    const stageBox = stage.getBoundingClientRect();
    layouts = ['A','B','C'].map(key => {
      const layout = C.evidenceLayouts[key];
      if (!layout) return new Map();
      const matrix = layout.svg.getScreenCTM();
      if (!matrix) return new Map();
      return new Map(layout.points.map(p => [p.d.id, {
        ...p, x: matrix.a*p.x + matrix.c*p.y + matrix.e-stageBox.left,
        y: matrix.b*p.x + matrix.d*p.y + matrix.f-stageBox.top,
        r:p.r*Math.hypot(matrix.a,matrix.b), color:color(p.color)
      }]));
    });
    const ids = new Set(layouts.flatMap(map => [...map.keys()]));
    overlay.selectAll('circle').data([...ids], id => id).join('circle');
    dirty = false;
  }
  function render(value) {
    const from = Math.min(1, Math.floor(value)), to = from+1;
    // A short hold at each scene makes its evidence readable before the next morph.
    const raw = value-from, t = d3.easeCubicInOut(clamp((raw-.12)/.76));
    const index = t < .5 ? from : to;
    cards.forEach((card,i) => {
      card.style.opacity = String(i===from ? 1-t : i===to ? t : 0);
      card.style.visibility = i===from || i===to ? 'visible' : 'hidden';
      card.style.pointerEvents = i===index ? 'auto' : 'none';
      card.inert = i!==index;
      card.setAttribute('aria-hidden', String(i!==index));
    });
    if (index!==active) {
      active=index;
      steps.forEach((step,i) => step.classList.toggle('is-current',i===index));
      host.querySelectorAll('.draft-index a').forEach((link,i) => {
        link.classList.toggle('on',i===index);
        if (i===index) link.setAttribute('aria-current','step'); else link.removeAttribute('aria-current');
      });
    }
    const aMap=layouts[from], bMap=layouts[to];
    overlay.selectAll('circle').each(function(id) {
      const a=aMap.get(id), b=bMap.get(id), start=a||b, end=b||a;
      if (!start) { this.setAttribute('opacity',0); return; }
      this.setAttribute('cx',lerp(start.x,end.x,t));
      this.setAttribute('cy',lerp(start.y,end.y,t));
      this.setAttribute('r',lerp(start.r,end.r,t));
      this.setAttribute('fill',d3.interpolateRgb(start.color,end.color)(t));
      this.setAttribute('opacity',lerp(a ? a.opacity : 0,b ? b.opacity : 0,t));
    });
    status.textContent = index===0 ? `${layouts[0].size} paid models with a score and a 2024–2026 release year · color = year`
      : index===1 ? `${layouts[1].size} paid models regrouped by score · blue = open weights · red = proprietary`
      : 'The General comparison: the top model and cheapest good-enough model become bill endpoints. Other tasks remain below.';
  }
  function tick(time) {
    frame=0;
    if (!desktop.matches) return;
    if (dirty) measure();
    const dt=Math.min(64,last ? time-last : 16); last=time;
    position=reduced.matches ? Math.round(target) : lerp(position,target,1-Math.exp(-dt/75));
    if (Math.abs(position-target)<.0005) position=target;
    render(position);
    if (position!==target) frame=requestAnimationFrame(tick); else last=0;
  }
  function schedule() {
    if (!desktop.matches) return;
    const anchor=innerHeight*.55;
    const centers=steps.map(step => { const r=step.getBoundingClientRect(); return r.top+r.height*.45; });
    target=0;
    centers.slice(0,-1).forEach((y,i) => { if (anchor>=y) target=i+clamp((anchor-y)/(centers[i+1]-y)); });
    if (reduced.matches) target=Math.round(target);
    if (!frame) frame=requestAnimationFrame(tick);
  }
  function configure() {
    host.classList.toggle('scroll-story',desktop.matches);
    host.classList.toggle('model-morph',desktop.matches);
    cards.forEach(card => { card.style.removeProperty('opacity'); card.style.removeProperty('visibility'); card.style.removeProperty('pointer-events'); card.inert=false; card.removeAttribute('aria-hidden'); card.classList.remove('rv'); });
    dirty=true; active=-1; schedule();
  }
  host.querySelectorAll('.draft-index a').forEach((link,i) => {
    link.onclick=event => {
      event.preventDefault();
      const el=desktop.matches ? steps[i] : cards[i];
      const rect=el.getBoundingClientRect();
      const top=desktop.matches ? scrollY+rect.top+rect.height*.45-innerHeight*.55 : scrollY+rect.top-80;
      scrollTo({top,behavior:reduced.matches ? 'instant' : 'smooth'});
    };
  });
  host.querySelectorAll('[data-take]').forEach(text => {
    const source=document.getElementById(text.dataset.take);
    const sync=() => { text.innerHTML=source.innerHTML; dirty=true; schedule(); };
    new MutationObserver(sync).observe(source,{childList:true,subtree:true,characterData:true}); sync();
  });
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',() => {dirty=true; schedule();});
  desktop.addEventListener('change',configure);
  reduced.addEventListener('change',configure);
  addEventListener('load',() => {dirty=true; schedule();});
  // Chart controls can redraw their layouts; measure after their D3 transitions finish.
  let redrawTimer;
  function redraw() { dirty=true; schedule(); clearTimeout(redrawTimer); redrawTimer=setTimeout(() => {dirty=true; schedule();},1000); }
  host.addEventListener('input',redraw); host.addEventListener('click',redraw);
  configure();
})();

/* Hook: the named comparison models travel into the full market scatter. */
(function hookStory() {
  const host=document.getElementById('hook'), stage=host.querySelector('.vis');
  const cards=[...host.querySelectorAll('.layoutB > .card')];
  const beats=[...host.querySelectorAll('.hook-beat')];
  const desktop=matchMedia('(min-width:981px)'), reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const overlay=d3.select(stage).append('svg').attr('class','hook-overlay').attr('aria-hidden','true');
  let frame=0, position=0, target=0, last=0, dirty=true, entries=[];
  const clamp=v=>Math.max(0,Math.min(1,v)), mix=(a,b,t)=>a+(b-a)*t;
  function capture(selector) {
    const rect=stage.getBoundingClientRect();
    return [...host.querySelectorAll(selector)].filter(n=>n.__data__?.id).map(node=>{
      const matrix=node.getScreenCTM(), style=getComputedStyle(node);
      const cx=+node.getAttribute('cx'), cy=+node.getAttribute('cy');
      return {id:node.__data__.id,x:matrix.a*cx+matrix.c*cy+matrix.e-rect.left,
        y:matrix.b*cx+matrix.d*cy+matrix.f-rect.top,r:+node.getAttribute('r')*Math.hypot(matrix.a,matrix.b),
        color:style.fill==='none' ? getComputedStyle(host).getPropertyValue('--surface-0').trim() : style.fill,
        stroke:style.stroke==='none' ? 'transparent' : style.stroke,alpha:node.hasAttribute('opacity') ? +node.getAttribute('opacity') : 1};
    });
  }
  function measure() {
    const source=capture('#h-flags circle'), dest=capture('#h-sc circle.dot');
    const used=new Set(), byId=new Map(dest.map(p=>[p.id,p]));
    entries=source.filter(a=>byId.has(a.id)).map((a,i)=>{
      const duplicate=used.has(a.id); used.add(a.id);
      return {key:'source-'+i,a,b:byId.get(a.id),duplicate};
    });
    dest.filter(b=>!used.has(b.id)).forEach(b=>entries.push({key:b.id,a:{...b,alpha:0},b,appearing:true}));
    overlay.selectAll('circle').data(entries,d=>d.key).join('circle'); dirty=false;
  }
  function draw(time) {
    frame=0; if(!desktop.matches)return;
    if(dirty)measure();
    const dt=Math.min(64,last ? time-last : 16);last=time;
    position=reduced.matches ? Math.round(target) : mix(position,target,1-Math.exp(-dt/75));
    if(Math.abs(position-target)<.0005)position=target;
    const t=d3.easeCubicInOut(clamp((position-.1)/.8));
    cards.forEach((card,i)=>{
      card.style.opacity=String(i ? t : 1-t);
      card.style.visibility=(i ? t>0 : t<1) ? 'visible' : 'hidden';
      card.style.pointerEvents=(i ? t>=.5 : t<.5) ? 'auto' : 'none';
      card.inert=(i ? t<.5 : t>=.5); card.setAttribute('aria-hidden',String(card.inert));
    });
    beats.forEach((beat,i)=>beat.classList.toggle('is-current',i===(t<.5 ? 0 : 1)));
    const moving=t>0&&t<1;
    host.classList.toggle('hook-moving',moving);
    overlay.style('visibility',moving ? 'visible' : 'hidden');
    overlay.selectAll('circle').attr('cx',d=>mix(d.a.x,d.b.x,t)).attr('cy',d=>mix(d.a.y,d.b.y,t))
      .attr('r',d=>mix(d.a.r,d.b.r,t)).attr('fill',d=>d3.interpolateRgb(d.a.color,d.b.color)(t))
      .attr('stroke',d=>d.a.stroke).attr('stroke-width',mix(2,0,t))
      .attr('opacity',d=>d.duplicate ? d.a.alpha*(1-t) : d.appearing ? d.b.alpha*d3.easeCubicInOut(clamp((t-.2)/.8)) : mix(d.a.alpha,d.b.alpha,t));
    if(position!==target)frame=requestAnimationFrame(draw);else last=0;
  }
  function schedule(){
    if(!desktop.matches)return;
    const centers=beats.map(beat=>{const r=beat.getBoundingClientRect();return r.top+r.height*.45;});
    target=clamp((innerHeight*.55-centers[0])/(centers[1]-centers[0]));
    if(reduced.matches)target=Math.round(target);
    if(!frame)frame=requestAnimationFrame(draw);
  }
  function configure(){
    host.classList.toggle('hook-story',desktop.matches);host.classList.remove('hook-moving');
    cards.forEach(card=>{card.classList.remove('rv');card.style.removeProperty('opacity');card.style.removeProperty('visibility');card.style.removeProperty('pointer-events');card.inert=false;card.removeAttribute('aria-hidden');});
    overlay.style('visibility','hidden');dirty=true;schedule();
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',()=>{dirty=true;schedule();});
  desktop.addEventListener('change',configure);reduced.addEventListener('change',configure);
  host.addEventListener('input',()=>{dirty=true;schedule();});
  host.addEventListener('click',()=>{dirty=true;schedule();});
  addEventListener('taskchange',()=>{dirty=true;schedule();});
  addEventListener('load',()=>{dirty=true;schedule();});
  configure();
})();
