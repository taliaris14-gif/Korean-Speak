// Korean Speak: lesson player.
// Voice: the phone's own Korean voice. Check: the phone's own speech recognition.
// Score = real syllable match against the target line. Nothing is invented.
(function () {
  "use strict";
  var COURSE = window.KS_COURSE || [];
  var ALL = {};
  COURSE.forEach(function (les) { les.lines.forEach(function (l) { ALL[l.id] = l; }); });

  var MAX_SECONDS = 15;
  var STEPS = ["Hear", "Meaning", "Say", "Score", "Use it"];
  var $ = function (id) { return document.getElementById(id); };
  var player = $("player");
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  // ---------- storage (this device only) ----------
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var progress = load("ks-progress", null) || load("ks-l1-progress", {}); // "lineId:style" -> {first, best}

  var state = { menu: true, li: load("ks-last-lesson", 0), screen: 0, style: "polite", turn: 0,
                hideRom: load("ks-hide-rom", false), mode: "practice", revealed: false, done: {} };
  if (!COURSE[state.li]) state.li = 0;
  var myBlob = null, myUrl = null;
  var media = null, recog = null, timer = null, wantMedia = false, micStream = null;

  // ---------- night mode ----------
  function applyTheme(t) {
    if (t) document.documentElement.setAttribute("data-theme", t);
    else document.documentElement.removeAttribute("data-theme");
    var dark = t === "dark" || (!t && matchMedia("(prefers-color-scheme: dark)").matches);
    $("theme").textContent = dark ? "Day" : "Night";
  }
  applyTheme(load("ks-theme", null));
  $("theme").onclick = function () {
    var t = $("theme").textContent === "Night" ? "dark" : "light";
    store("ks-theme", t); applyTheme(t);
  };

  function say(t) { $("bubble").textContent = t; }
  function status(t) { $("status").textContent = t || ""; }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function show(id, on) { $(id).classList.toggle("hidden", !on); }

  // ---------- where am I ----------
  function lesson() { return COURSE[state.li]; }
  function N() { return lesson().lines.length; }
  function isConvo() { return state.screen === N(); }
  function isFinish() { return state.screen === N() + 1; }
  function turn() { return lesson().convo[state.turn]; }
  function current() {
    if (state.screen < N()) return lesson().lines[state.screen];
    if (isConvo()) return ALL[turn().you || turn().quiz];
    return null;
  }
  function variant(l) { return (state.style === "casual" && l.casual) ? "casual" : "polite"; }
  function target() { var l = current(); return l ? l[variant(l)] : null; }
  function label(st) { var lb = lesson().labels || ["Polite", "With friends"]; return st === "casual" ? lb[1] : lb[0]; }

  // Per-syllable romanization (spelled). Used when a line doesn't list its own.
  var I = ["g","kk","n","d","tt","r","m","b","pp","s","ss","","j","jj","ch","k","t","p","h"];
  var V = ["a","ae","ya","yae","eo","e","yeo","ye","o","wa","wae","oe","yo","u","wo","we","wi","yu","eu","ui","i"];
  var F = ["","k","k","k","n","n","n","t","l","k","m","l","l","l","p","l","m","p","p","t","t","ng","t","t","k","t","p","t"];
  function romSyl(ch) {
    var c = ch.charCodeAt(0) - 0xAC00;
    if (c < 0 || c > 11171) return "";
    return I[Math.floor(c / 588)] + V[Math.floor((c % 588) / 28)] + F[c % 28];
  }
  function hangul(s) { return (s.match(/[가-힣]/g) || []); }
  function romList(t) { return t.rom || hangul(t.ko).map(romSyl); }

  // ---------- voice ----------
  function koreanVoice() {
    var vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    return vs.filter(function (v) { return /^ko/i.test(v.lang); })[0] || null;
  }
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = function () {};
  function speak(text, slow) {
    return new Promise(function (resolve, reject) {
      if (!window.speechSynthesis) { status("This browser has no built-in voice."); return reject(); }
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "ko-KR";
      var v = koreanVoice();
      if (v) u.voice = v;
      else status("No Korean voice found. On iPhone: Settings → Accessibility → Spoken Content → Voices → Korean.");
      u.rate = slow ? 0.55 : 0.9;
      u.onend = function () { resolve(); };
      u.onerror = function () { reject(); };
      speechSynthesis.speak(u);
    });
  }
  function playUrl(url) {
    return new Promise(function (resolve, reject) {
      player.onended = function () { resolve(); };
      player.onerror = function () { reject(); };
      player.src = url;
      var p = player.play();
      if (p && p.catch) p.catch(reject);
    });
  }
  function hearTarget(slow) {
    var t = target(); if (!t) return Promise.reject();
    mark("Hear");
    return speak(t.ko, slow);
  }
  $("play-normal").onclick = function () { hearTarget(false).catch(function () {}); };
  $("play-slow").onclick = function () { hearTarget(true).catch(function () {}); };
  $("play-mine").onclick = function () { if (myUrl) playUrl(myUrl).catch(function () {}); };
  $("compare").onclick = function () {
    if (!myUrl) return;
    hearTarget(false).then(function () {
      return new Promise(function (r) { setTimeout(r, 400); });
    }).then(function () { return playUrl(myUrl); }).catch(function () {});
  };
  $("hear-buddy").onclick = function () {
    var b = ALL[turn().buddy]; if (!b) return;
    speak(b[variant(b)].ko, false).catch(function () {});
  };

  // ---------- steps strip ----------
  function stepKey() { return state.li + ":" + state.screen + ":" + state.style; }
  function mark(step) {
    state.done[stepKey()] = state.done[stepKey()] || {};
    state.done[stepKey()][step] = true;
    drawSteps();
  }
  function drawSteps() {
    var box = $("steps"); box.textContent = "";
    show("steps", !state.menu && state.screen < N());
    var d = state.done[stepKey()] || {};
    STEPS.forEach(function (s, i) { box.appendChild(el("span", "step" + (d[s] ? " done" : ""), (i + 1) + " " + s)); });
  }

  // ---------- lesson menu ----------
  function lessonStats(les) {
    var tried = 0, sum = 0, total = 0;
    les.lines.forEach(function (l) {
      ["polite", "casual"].forEach(function (st) {
        if (st === "casual" && !l.casual) return;
        total++;
        var p = progress[l.id + ":" + st];
        if (p) { tried++; sum += p.best; }
      });
    });
    return { tried: tried, total: total, avg: tried ? Math.round(sum / tried) : null };
  }
  function drawMenu() {
    var box = $("menu-list"); box.textContent = "";
    var lastUnit = "";
    COURSE.forEach(function (les, i) {
      if (les.unit !== lastUnit) { box.appendChild(el("h2", "unit", les.unit)); lastUnit = les.unit; }
      var s = lessonStats(les);
      var b = el("button", "lesson-item" + (i === state.li ? " last" : ""));
      b.type = "button";
      b.appendChild(el("span", "li-title", les.title));
      var sub = el("span", "li-sub", s.tried ? s.tried + " of " + s.total + " tried · average best " + s.avg : les.lines.length + " lines");
      b.appendChild(sub);
      if (les.draft) b.appendChild(el("span", "badge", "draft, not checked yet"));
      b.onclick = function () { openLesson(i); };
      box.appendChild(b);
    });
  }
  function openLesson(i) {
    state.li = i; state.menu = false; state.screen = 0; state.turn = 0; state.style = "polite";
    store("ks-last-lesson", i);
    render(); window.scrollTo(0, 0);
  }
  $("to-menu").onclick = function () { state.menu = true; render(); window.scrollTo(0, 0); };

  // ---------- drawing ----------
  function render() {
    stopAll(true);
    ["error", "result", "use", "finish"].forEach(function (id) { show(id, false); });
    $("play-mine").disabled = $("compare").disabled = $("save").disabled = true;
    myBlob = null; status("");
    state.mode = "practice"; state.revealed = false;

    show("menu", state.menu);
    show("lesson-area", !state.menu);
    $("to-menu").textContent = state.menu ? "" : "☰ Lessons";
    show("to-menu", !state.menu);
    drawReviewLink();
    if (state.menu) { drawMenu(); return; }

    var les = lesson(), s = state.screen, n = N();
    $("lesson-title").textContent = les.title;
    show("draft-flag", !!les.draft);
    var dots = $("dots"); dots.textContent = "";
    for (var i = 0; i <= n + 1; i++) dots.appendChild(el("span", "pdot" + (i === s ? " now" : i < s ? " past" : "")));
    $("where").textContent = s < n ? "Line " + (s + 1) + " of " + n : isConvo() ? "Chat with Dalgi" : "Wrap-up";

    show("scene-wrap", !isFinish());
    show("controls", !isFinish());
    show("hear-buddy", isConvo() && !!turn().buddy);

    var l = current();
    var hasCasual = isConvo() ? les.lines.some(function (x) { return x.casual; }) : !!(l && l.casual);
    show("style-row", !isFinish());
    show("seg", hasCasual);
    $("btn-polite").textContent = label("polite");
    $("btn-casual").textContent = label("casual");
    $("btn-polite").classList.toggle("on", state.style === "polite");
    $("btn-casual").classList.toggle("on", state.style === "casual");
    $("btn-rom").textContent = state.hideRom ? "Show romanization" : "Hide romanization";

    $("back").disabled = s === 0 && state.turn === 0;
    var nextLes = COURSE[state.li + 1];
    $("next").textContent = s < n - 1 ? "Next ▶" : s === n - 1 ? "Chat with Dalgi ▶" : isConvo() ? "Finish ▶" : (nextLes ? "Next lesson ▶" : "Back to lessons");

    if (s < n) {
      var t = l[variant(l)];
      showSubtitle(t);
      $("meaning").textContent = "“" + l.en + "”" + (l.casual ? " · " + label(variant(l)).toLowerCase() : "");
      say(s === 0 ? "Hi, I'm Dalgi! Listen first, then tap the stamp and say it." : "New one! Hear it, then say it.");
      mark("Meaning");
    } else if (isConvo()) {
      var tr = turn(), me = current();
      if (tr.buddy) {
        var b = ALL[tr.buddy];
        showSubtitle(me[variant(me)]);
        say("Dalgi: " + b[variant(b)].ko + "  (" + b.en + ")");
        $("meaning").textContent = "Turn " + (state.turn + 1) + " of " + les.convo.length + ". Answer with “" + me.en + "”.";
      } else {
        hideSubtitle();
        say("From memory! How do you say “" + me.en + "”?");
        $("meaning").textContent = "Turn " + (state.turn + 1) + " of " + les.convo.length + ". Say it, then I'll show the answer. ▶ Normal is a hint.";
      }
    } else {
      drawFinish();
    }
    drawSteps();
  }

  function showSubtitle(t) {
    state.revealed = true;
    $("ko").textContent = t.ko;
    $("rom").textContent = t.romText;
    show("rom", !state.hideRom);
  }
  function hideSubtitle() {
    state.revealed = false;
    $("ko").textContent = "?";
    $("rom").textContent = "";
  }

  $("btn-polite").onclick = function () { state.style = "polite"; render(); };
  $("btn-casual").onclick = function () { state.style = "casual"; render(); };
  $("btn-rom").onclick = function () {
    state.hideRom = !state.hideRom; store("ks-hide-rom", state.hideRom);
    if (state.revealed) show("rom", !state.hideRom);
    $("btn-rom").textContent = state.hideRom ? "Show romanization" : "Hide romanization";
  };
  $("back").onclick = function () {
    if (isConvo() && state.turn > 0) state.turn--;
    else if (state.screen > 0) { state.screen--; if (isConvo()) state.turn = lesson().convo.length - 1; }
    render(); window.scrollTo(0, 0);
  };
  $("next").onclick = function () {
    if (isConvo() && state.turn < lesson().convo.length - 1) state.turn++;
    else if (isFinish()) { if (COURSE[state.li + 1]) { openLesson(state.li + 1); return; } state.menu = true; }
    else { state.screen++; state.turn = 0; }
    render(); window.scrollTo(0, 0);
  };
  $("try-use").onclick = function () {
    var l = current();
    state.mode = "use";
    show("use", false); show("result", false);
    say((l.use[variant(l)] || l.use.polite));
    hideSubtitle();
    status("Say it like you mean it, then tap stop. ▶ Normal is a hint.");
  };

  // ---------- review: lowest best scores anywhere ----------
  function weakest(n, onlyLesson) {
    var rows = [];
    COURSE.forEach(function (les, li) {
      if (onlyLesson != null && li !== onlyLesson) return;
      les.lines.forEach(function (l, i) {
        ["polite", "casual"].forEach(function (st) {
          var p = progress[l.id + ":" + st];
          if (p && p.best < 100) rows.push({ li: li, i: i, style: st, line: l, best: p.best });
        });
      });
    });
    return rows.sort(function (a, b) { return a.best - b.best; }).slice(0, n);
  }
  function goTo(r) {
    state.li = r.li; state.menu = false; state.screen = r.i; state.turn = 0; state.style = r.style;
    render(); window.scrollTo(0, 0);
  }
  function drawReviewLink() {
    var w = weakest(1)[0], a = $("review");
    if (!w || (!state.menu && isFinish())) { show("review", false); return; }
    show("review", true);
    a.textContent = "Review: " + w.line[w.style].ko + " (best " + w.best + ")";
    a.onclick = function () { goTo(w); };
  }
  function drawFinish() {
    show("finish", true);
    $("finish-title").textContent = lesson().title + " scores";
    var tb = $("finish-rows"); tb.textContent = "";
    lesson().lines.forEach(function (l) {
      ["polite", "casual"].forEach(function (st) {
        if (st === "casual" && !l.casual) return;
        var p = progress[l.id + ":" + st];
        var tr = el("tr");
        tr.appendChild(el("td", "ko-cell", l[st].ko));
        tr.appendChild(el("td", null, p ? String(p.first) : "–"));
        tr.appendChild(el("td", null, p ? String(p.best) : "–"));
        tb.appendChild(tr);
      });
    });
    var box = $("finish-review"); box.textContent = "";
    var w = weakest(3, state.li);
    if (!w.length) box.appendChild(el("p", "note", "Nothing to review here. Every line you tried hit 100, or you haven't tried any yet."));
    w.forEach(function (r) {
      var b = el("button", "btn", "Practice " + r.line[r.style].ko + " (best " + r.best + ")");
      b.type = "button";
      b.onclick = function () { goTo(r); };
      box.appendChild(b);
    });
    say("You finished " + lesson().title.replace(/ ·.*/, "") + "! Great work.");
  }

  // ---------- speech check ----------
  function startRecognition(onDone) {
    if (!SR) return false;
    var r = new SR();
    r.lang = "ko-KR"; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1;
    var st = { r: r, heard: "", interim: "", error: null, onDone: onDone, cancelled: false };
    r.onresult = function (e) {
      var fin = "", mid = "";
      for (var i = 0; i < e.results.length; i++) {
        if (e.results[i].isFinal) fin += e.results[i][0].transcript;
        else mid += e.results[i][0].transcript;
      }
      st.heard = fin; st.interim = mid;
    };
    r.onerror = function (e) { st.error = e.error || "unknown"; };
    r.onend = function () {
      if (recog === st) recog = null;
      if (st.cancelled) return;
      st.onDone((st.heard + " " + st.interim).trim(), st.error);
    };
    try { r.start(); } catch (e) { return false; }
    recog = st;
    return true;
  }

  // ---------- mic: ask once, reuse while the app is open ----------
  function getMic() {
    if (micStream && micStream.getTracks().some(function (t) { return t.readyState === "live"; })) return Promise.resolve(micStream);
    return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) { micStream = s; return s; });
  }
  function releaseMic() { if (micStream) { micStream.getTracks().forEach(function (t) { t.stop(); }); micStream = null; } }
  document.addEventListener("visibilitychange", function () { if (document.hidden) { stopAll(true); releaseMic(); } });
  window.addEventListener("pagehide", releaseMic);

  // ---------- recording ----------
  $("record").onclick = function () { if (media || recog || wantMedia) stopAll(); else startAll(); };

  function startAll() {
    if (window.speechSynthesis) speechSynthesis.cancel();
    player.pause();
    show("error", false); show("result", false); show("use", false);
    var checking = startRecognition(showCheck); // straight from the tap (iPhone needs that)
    if (!checking) status("This browser can't do the speech check. Open the page in Safari.");
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder) {
      wantMedia = true;
      getMic().then(function (stream) {
        if (!wantMedia) return;
        wantMedia = false;
        var rec = new MediaRecorder(stream), chunks = [];
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = function () {
          if (!chunks.length) return;
          myBlob = new Blob(chunks, { type: rec.mimeType || "audio/mp4" });
          if (myUrl) URL.revokeObjectURL(myUrl);
          myUrl = URL.createObjectURL(myBlob);
          $("play-mine").disabled = $("compare").disabled = $("save").disabled = false;
        };
        rec.start();
        media = { recorder: rec };
      }).catch(function (e) {
        wantMedia = false;
        if (!recog) setRecordingUi(false);
        status(e && e.name === "NotAllowedError"
          ? "Mic permission was blocked. In Safari: aA menu → Website Settings → Microphone → Allow."
          : "Couldn't start the recording. The speech check may still work.");
      });
    } else if (!checking) return;
    setRecordingUi(true);
    mark("Say");
    timer = setTimeout(function () { stopAll(); }, MAX_SECONDS * 1000);
  }

  function setRecordingUi(on) {
    $("record").textContent = on ? "■ Stop" : "● Record";
    $("record").classList.toggle("on", on);
    if (on) status("Recording… say it, then tap stop");
  }

  // quiet = leaving the screen: throw away the check, no score
  function stopAll(quiet) {
    wantMedia = false;
    clearTimeout(timer);
    setRecordingUi(false);
    if (media) { try { media.recorder.stop(); } catch (e) {} media = null; }
    if (recog) {
      if (quiet) recog.cancelled = true; else status("Checking…");
      try { recog.r.stop(); } catch (e) {}
    } else if (!quiet) status("");
  }

  $("retry").onclick = function () {
    show("error", false);
    if (startRecognition(showCheck)) {
      setRecordingUi(true);
      status("Speech check only (not recording). Say it, then tap stop.");
      timer = setTimeout(function () { stopAll(); }, MAX_SECONDS * 1000);
    }
  };

  // ---------- save (only when tapped) ----------
  $("save").onclick = function () {
    if (!myBlob) return;
    var t = target();
    var ext = /mp4|aac|m4a/.test(myBlob.type) ? "m4a" : /webm/.test(myBlob.type) ? "webm" : "wav";
    var slug = (t ? t.romText : "korean").replace(/[^a-z]+/gi, "-").replace(/^-|-$/g, "");
    var name = slug + "-" + new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-") + "." + ext;
    var file = null;
    try { file = new File([myBlob], name, { type: myBlob.type }); } catch (e) {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file] }).catch(function () {});
    } else {
      var a = document.createElement("a");
      a.href = myUrl; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    }
  };

  // ---------- scoring ----------
  function matchSyllables(tgt, heard) {
    var n = tgt.length, m = heard.length, dp = [], i, j;
    for (i = 0; i <= n; i++) dp.push(new Array(m + 1).fill(0));
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--)
      dp[i][j] = tgt[i] === heard[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    var ok = new Array(n).fill(false);
    i = 0; j = 0;
    while (i < n && j < m) {
      if (tgt[i] === heard[j]) { ok[i] = true; i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
      else j++;
    }
    return ok;
  }

  function showCheck(text, error) {
    var keepRecording = (media || wantMedia) && !text && error && error !== "no-speech";
    if (!keepRecording) {
      wantMedia = false; clearTimeout(timer); setRecordingUi(false);
      if (media) { try { media.recorder.stop(); } catch (e) {} media = null; }
    }
    status(keepRecording ? "Still recording, but with no score. Tap stop when you're done." : "");
    var t = target(), l = current();
    if (!t) return;
    if (!text) {
      var why = {
        "not-allowed": "Speech check permission is off. On iPhone: Settings → General → Keyboard → turn on Enable Dictation, and allow the mic for Safari.",
        "service-not-allowed": "Speech check permission is off. On iPhone: Settings → General → Keyboard → turn on Enable Dictation.",
        "no-speech": "Your phone didn't hear any speech.",
        "audio-capture": "The mic was busy, so the speech check couldn't listen.",
        "network": "The speech check needs internet."
      }[error] || "Your phone couldn't make out any words.";
      say("Oops, no score this time. That's not your fault.");
      $("error-msg").textContent = "Check failed: " + why + " No score was given.";
      show("error", true);
      return;
    }
    var tgt = hangul(t.ko), heard = hangul(text), rom = romList(t);
    var plain = text.replace(/[\s.,!?。]/g, "");
    var altHit = (l.alts || []).indexOf(plain) >= 0;   // e.g. the phone wrote "3" for 셋
    var ok = altHit ? tgt.map(function () { return true; }) : matchSyllables(tgt, heard);
    var hits = ok.filter(Boolean).length;
    var extra = altHit ? 0 : Math.max(0, heard.length - hits);
    var score = Math.round(100 * hits / tgt.length);

    var key = l.id + ":" + variant(l);
    var p = progress[key];
    progress[key] = p ? { first: p.first, best: Math.max(p.best, score) } : { first: score, best: score };
    store("ks-progress", progress);
    mark(state.mode === "use" ? "Use it" : "Score");

    showSubtitle(t); // reveal the answer after quiz / use it
    $("score").textContent = score;
    var box = $("syls"); box.textContent = "";
    tgt.forEach(function (s, i) {
      var c = el("div", "syl " + (ok[i] ? "good" : "retry"));
      c.appendChild(el("div", "w", s));
      c.appendChild(el("div", "s", rom[i] || ""));
      box.appendChild(c);
    });
    var pr = progress[key];
    $("heard").textContent = "Your phone heard: " + text + (extra ? " (" + extra + " extra syllable" + (extra > 1 ? "s" : "") + ")" : "") +
      "  ·  first try " + pr.first + ", best " + pr.best;

    var missed = tgt.map(function (s, i) { return ok[i] ? null : i; }).filter(function (x) { return x !== null; });
    var tip;
    if (!missed.length && !extra) tip = "Every syllable came through. Next, try it without listening first.";
    else if (!missed.length) tip = "All the syllables came through, plus extras. Say just the line, nothing before or after.";
    else if (missed.length === tgt.length) tip = "None of the syllables matched. Play Slow, then copy it one syllable at a time: " + rom.join("-") + ".";
    else tip = "Your phone missed " + tgt[missed[0]] + " (" + rom[missed[0]] + "). Play Slow and give that syllable a clear push.";
    if (missed.length && tgt.length <= 2) tip += " One-syllable words are hard for phone recognition, so a miss here may be the phone, not you.";
    if (missed.length && /탈리아/.test(t.ko)) tip += " Names are hard for phone recognition too.";
    $("tip").textContent = "Tip: " + tip;
    show("result", true);

    if (state.screen < N() && state.mode === "practice") {
      $("use-text").textContent = l.use[variant(l)] || l.use.polite;
      show("use", true);
    }
    say(score === 100 ? "Wow, I understood every syllable!" : score >= 60 ? "So close! One more try?" : "Good start. Listen on slow and try again!");
    if (isConvo()) status(state.turn < lesson().convo.length - 1 ? "Tap Next for the next turn." : "Tap Finish to see your scores.");
    drawReviewLink();
  }

  render();
  window.__ksTest = { showCheck: showCheck, state: state, render: render, openLesson: openLesson, romSyl: romSyl }; // testing only
})();
