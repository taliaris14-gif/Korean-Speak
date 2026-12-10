// Korean Speak, Step 1 (no-Azure version): mic test for one line.
// Voice: the phone's own Korean voice. Check: the phone's own speech recognition.
(function () {
  "use strict";
  var LINE = { ko: "안녕하세요", rom: ["an", "nyeong", "ha", "se", "yo"] };
  var MAX_SECONDS = 15;

  var $ = function (id) { return document.getElementById(id); };
  var player = $("player");
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var myBlob = null, myUrl = null;
  var media = null; // { recorder, stream, chunks }
  var recog = null; // { r, heard, interim, ended, onDone }
  var timer = null;
  var wantMedia = false; // mic asked for, not started yet

  // ---------- night mode ----------
  function applyTheme(t) {
    if (t) document.documentElement.setAttribute("data-theme", t);
    else document.documentElement.removeAttribute("data-theme");
    var dark = t === "dark" || (!t && matchMedia("(prefers-color-scheme: dark)").matches);
    $("theme").textContent = dark ? "Day" : "Night";
  }
  var saved = null;
  try { saved = localStorage.getItem("ks-theme"); } catch (e) {}
  applyTheme(saved);
  $("theme").onclick = function () {
    var t = $("theme").textContent === "Night" ? "dark" : "light";
    try { localStorage.setItem("ks-theme", t); } catch (e) {}
    applyTheme(t);
  };

  function say(t) { $("bubble").textContent = t; }
  function status(t) { $("status").textContent = t || ""; }

  // ---------- correct voice (phone's Korean voice) ----------
  function koreanVoice() {
    var vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    return vs.filter(function (v) { return /^ko/i.test(v.lang); })[0] || null;
  }
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = function () {};

  function speakCorrect(slow) {
    return new Promise(function (resolve, reject) {
      if (!window.speechSynthesis) { status("This browser has no built-in voice."); return reject(); }
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(LINE.ko);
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

  $("play-normal").onclick = function () { speakCorrect(false).catch(function () {}); };
  $("play-slow").onclick = function () { speakCorrect(true).catch(function () {}); };
  $("play-mine").onclick = function () { if (myUrl) playUrl(myUrl).catch(function () {}); };
  $("compare").onclick = function () {
    if (!myUrl) return;
    say("First the correct one, then yours.");
    speakCorrect(false).then(function () {
      return new Promise(function (r) { setTimeout(r, 400); });
    }).then(function () { return playUrl(myUrl); }).catch(function () {});
  };

  // ---------- speech check ----------
  function startRecognition(onDone) {
    if (!SR) return false;
    var r = new SR();
    r.lang = "ko-KR";
    r.interimResults = true;
    r.continuous = true;
    r.maxAlternatives = 1;
    var st = { r: r, heard: "", interim: "", error: null, onDone: onDone };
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
      var text = (st.heard + " " + st.interim).trim();
      st.onDone(text, st.error);
    };
    try { r.start(); } catch (e) { return false; }
    recog = st;
    return true;
  }

  // ---------- recording ----------
  $("record").onclick = function () { if (media || recog) stopAll(); else startAll(); };

  function startAll() {
    if (window.speechSynthesis) speechSynthesis.cancel();
    player.pause();
    $("error").classList.add("hidden");
    $("result").classList.add("hidden");
    // Start the speech check first, straight from the tap (iPhone needs that).
    var checking = startRecognition(showCheck);
    if (!checking) status("This browser can't do the speech check. Open the page in Safari.");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      if (!checking) return;
    } else {
      wantMedia = true;
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        if (!wantMedia) { stream.getTracks().forEach(function (t) { t.stop(); }); return; } // already stopped
        wantMedia = false;
        var rec = new MediaRecorder(stream), chunks = [];
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = function () {
          stream.getTracks().forEach(function (t) { t.stop(); }); // mic off
          if (!chunks.length) return;
          myBlob = new Blob(chunks, { type: rec.mimeType || "audio/mp4" });
          if (myUrl) URL.revokeObjectURL(myUrl);
          myUrl = URL.createObjectURL(myBlob);
          $("play-mine").disabled = $("compare").disabled = $("save").disabled = false;
        };
        rec.start();
        media = { recorder: rec, stream: stream };
      }).catch(function (e) {
        wantMedia = false;
        if (!recog) setRecordingUi(false);
        status(e && e.name === "NotAllowedError"
          ? "Mic permission was blocked. In Safari: aA menu → Website Settings → Microphone → Allow."
          : "Couldn't start the recording. The speech check may still work.");
      });
    }
    setRecordingUi(true);
    timer = setTimeout(stopAll, MAX_SECONDS * 1000);
  }

  function setRecordingUi(on) {
    $("record").textContent = on ? "■ Stop" : "● Record";
    $("record").classList.toggle("on", on);
    if (on) { status("Recording… say 안녕하세요, then tap stop"); say("I'm listening!"); }
  }

  function stopAll() {
    wantMedia = false;
    clearTimeout(timer);
    setRecordingUi(false);
    if (media) { try { media.recorder.stop(); } catch (e) {} media = null; }
    if (recog) { status("Checking…"); try { recog.r.stop(); } catch (e) {} }
    else status("");
  }

  $("retry").onclick = function () {
    $("error").classList.add("hidden");
    if (startRecognition(showCheck)) {
      setRecordingUi(true);
      status("Speech check only (not recording). Say 안녕하세요, then tap stop.");
      timer = setTimeout(stopAll, MAX_SECONDS * 1000);
    }
  };

  // ---------- save (only when tapped) ----------
  $("save").onclick = function () {
    if (!myBlob) return;
    var ext = /mp4|aac|m4a/.test(myBlob.type) ? "m4a" : /webm/.test(myBlob.type) ? "webm" : "wav";
    var name = "annyeonghaseyo-" + new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-") + "." + ext;
    var file = null;
    try { file = new File([myBlob], name, { type: myBlob.type }); } catch (e) {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file] }).catch(function () {});
    } else {
      var a = document.createElement("a");
      a.href = myUrl; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    }
  };

  // ---------- scoring: real syllable match, nothing invented ----------
  function hangul(s) { return (s.match(/[가-힣]/g) || []); }

  // Longest common subsequence: which target syllables appear, in order, in what was heard.
  function matchSyllables(target, heard) {
    var n = target.length, m = heard.length, dp = [];
    for (var i = 0; i <= n; i++) { dp.push(new Array(m + 1).fill(0)); }
    for (i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--)
      dp[i][j] = target[i] === heard[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    var ok = new Array(n).fill(false);
    i = 0; j = 0;
    while (i < n && j < m) {
      if (target[i] === heard[j]) { ok[i] = true; i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
      else j++;
    }
    return ok;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function showCheck(text, error) {
    // If the check broke early, keep recording so I can still compare by ear.
    // Otherwise the phone ended the check, so end the recording too.
    var keepRecording = (media || wantMedia) && !text && error && error !== "no-speech";
    if (!keepRecording) {
      wantMedia = false;
      clearTimeout(timer);
      setRecordingUi(false);
      if (media) { try { media.recorder.stop(); } catch (e) {} media = null; }
    }
    status(keepRecording ? "Still recording, but with no score. Tap stop when you're done." : "");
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
      $("error").classList.remove("hidden");
      return;
    }
    var target = hangul(LINE.ko), heard = hangul(text);
    var ok = matchSyllables(target, heard);
    var hits = ok.filter(Boolean).length;
    var extra = Math.max(0, heard.length - hits);
    var score = Math.round(100 * hits / target.length);

    $("score").textContent = score;
    var box = $("syls"); box.textContent = "";
    target.forEach(function (s, i) {
      var c = el("div", "syl " + (ok[i] ? "good" : "retry"));
      c.appendChild(el("div", "w", s));
      c.appendChild(el("div", "s", LINE.rom[i]));
      box.appendChild(c);
    });
    $("heard").textContent = "Your phone heard: " + text + (extra ? " (" + extra + " extra syllable" + (extra > 1 ? "s" : "") + ")" : "");

    var missed = target.map(function (s, i) { return ok[i] ? null : i; }).filter(function (x) { return x !== null; });
    var tip;
    if (!missed.length && !extra) tip = "Every syllable came through. Next, try it without listening first.";
    else if (!missed.length) tip = "All 5 syllables came through, plus extras. Say just the line, nothing before or after.";
    else if (missed.length === target.length) tip = "None of the syllables matched. Play Slow, then copy it one syllable at a time: an-nyeong-ha-se-yo.";
    else {
      var k = missed[0];
      tip = "Your phone missed " + target[k] + " (" + LINE.rom[k] + "). Play Slow and give that syllable a clear push.";
    }
    $("tip").textContent = "Tip: " + tip;
    $("result").classList.remove("hidden");
    say(score === 100 ? "Wow, it understood every syllable!" : score >= 60 ? "So close! One more try?" : "Good start. Listen on slow and try again!");
  }

  window.__ksTest = { matchSyllables: matchSyllables, showCheck: showCheck }; // for testing only
})();
