var RTDB_URL = "https://pwhub-96977-default-rtdb.firebaseio.com";

function appClock() {
  var d = new Date();
  var dt = d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  document.getElementById("pwClockText").textContent = d.toLocaleTimeString("en-IN", { hour12: true });
  document.getElementById("pwDateText").textContent = dt;
  document.getElementById("bigClockText").textContent = d.toTimeString().slice(0, 8);
  document.getElementById("plannerTodayTag").textContent = dt;
  document.getElementById("clockTodayTag").textContent = dt;
}
appClock();
setInterval(appClock, 1000);

function appShowView(id) {
  document.querySelectorAll(".pw-view").forEach(function (v) { v.classList.toggle("active", v.id === id); });
  document.querySelectorAll(".nav-item").forEach(function (n) { n.classList.toggle("active", n.getAttribute("data-view") === id); });
}

function appSearch(e) {
  if (e) e.preventDefault();
  var inp = document.getElementById("pwSearchInput");
  var q = inp.value.trim();
  if (!q) return false;
  if (q === "#789#") {
    inp.value = "";
    document.getElementById("secretNavBtn").style.display = "inline-block";
    appShowView("viewSecret");
    appStartChatLoop();
    return false;
  }
  window.open("https://www.youtube.com/results?search_query=" + encodeURIComponent(q), "_blank", "noopener,noreferrer");
  return false;
}

function appLockSecret() {
  document.getElementById("secretNavBtn").style.display = "none";
  appShowView("viewPlanner");
  appStopChatLoop();
}

var todos = [];
try { todos = JSON.parse(localStorage.getItem("pw_planner_v4") || "[]"); } catch (e) {}
function saveTodos() { try { localStorage.setItem("pw_planner_v4", JSON.stringify(todos)); } catch (e) {} renderTodos(); }
function renderTodos() {
  var ul = document.getElementById("todoList");
  ul.innerHTML = todos.length ? "" : "<li style='text-align:center;color:#666;font-size:13px;padding:10px;'>No tasks yet.</li>";
  todos.forEach(function (item, idx) {
    var li = document.createElement("li");
    li.className = "todo-item" + (item.done ? " done" : "");
    var cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = !!item.done;
    cb.onchange = function () { todos[idx].done = cb.checked; saveTodos(); };
    var sp = document.createElement("span"); sp.textContent = item.text; sp.style.flex = "1"; sp.style.fontSize = "14px";
    var del = document.createElement("button"); del.type = "button"; del.className = "btn btn-light"; del.textContent = "X";
    del.onclick = function () { todos.splice(idx, 1); saveTodos(); };
    li.append(cb, sp, del); ul.appendChild(li);
  });
}
renderTodos();

function appAddTodo(e) {
  if (e) e.preventDefault();
  var inp = document.getElementById("todoInput"), v = inp.value.trim();
  if (!v) return false;
  var dt = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  todos.unshift({ text: v + " (" + dt + ")", done: false });
  inp.value = ""; saveTodos(); return false;
}

var tInt = null, tLeft = 25 * 60;
function drawTimer() { document.getElementById("tDisplay").textContent = String(Math.floor(tLeft / 60)).padStart(2, "0") + ":" + String(tLeft % 60).padStart(2, "0"); }
function appStartTimer() { if (tInt) return; if (tLeft <= 0) appResetTimer(); tInt = setInterval(function () { if (tLeft > 0) { tLeft--; drawTimer(); } else { clearInterval(tInt); tInt = null; } }, 1000); }
function appPauseTimer() { clearInterval(tInt); tInt = null; }
function appResetTimer() { clearInterval(tInt); tInt = null; tLeft = (parseInt(document.getElementById("tMin").value || 0, 10) * 60) + parseInt(document.getElementById("tSec").value || 0, 10); drawTimer(); }

var swInt = null, swT = 0, swL = 0;
function drawSw() { document.getElementById("swDisplay").textContent = String(Math.floor(swT / 600)).padStart(2, "0") + ":" + String(Math.floor((swT % 600) / 10)).padStart(2, "0") + "." + (swT % 10); }
function appToggleSw() { var b = document.getElementById("swToggleBtn"); if (swInt) { clearInterval(swInt); swInt = null; b.textContent = "Start"; } else { swInt = setInterval(function () { swT++; drawSw(); }, 100); b.textContent = "Pause"; } }
function appLapSw() { if (!swT) return; swL++; var row = document.createElement("div"); row.className = "lap-item"; row.innerHTML = "<span>Lap " + swL + "</span><span>" + document.getElementById("swDisplay").textContent + "</span>"; document.getElementById("swLaps").prepend(row); }
function appResetSw() { clearInterval(swInt); swInt = null; swT = 0; swL = 0; document.getElementById("swToggleBtn").textContent = "Start"; document.getElementById("swLaps").innerHTML = ""; drawSw(); }

var seenChat = {}, chatLoop = null;
function addBubble(id, m) {
  if (!m || seenChat[id]) return; seenChat[id] = true;
  var me = document.getElementById("chatUserSelect").value;
  var div = document.createElement("div"); div.className = "bubble " + (m.sender === me ? "me" : "them");
  if (m.type === "text") { var p = document.createElement("div"); p.textContent = m.text || ""; div.appendChild(p); }
  else if (m.type === "image" || m.type === "gif") { var im = document.createElement("img"); im.src = m.media; div.appendChild(im); }
  else if (m.type === "video") { var vd = document.createElement("video"); vd.src = m.media; vd.controls = true; vd.playsInline = true; div.appendChild(vd); }
  else if (m.type === "audio") { var au = document.createElement("audio"); au.src = m.media; au.controls = true; div.appendChild(au); }
  var tm = document.createElement("div"); tm.className = "bubble-time";
  tm.textContent = (m.sender || "") + (m.time ? " · " + new Date(m.time).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "");
  div.appendChild(tm);
  var feed = document.getElementById("chatFeed"); feed.appendChild(div); feed.scrollTop = feed.scrollHeight;
}
function pullChat() {
  fetch(RTDB_URL + "/pw_secret_room/messages.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (obj) {
    document.getElementById("chatConnStatus").textContent = "Online";
    if (obj) Object.keys(obj).sort(function (a, b) { return (obj[a].time || 0) - (obj[b].time || 0); }).forEach(function (k) { addBubble(k, obj[k]); });
  }).catch(function () { document.getElementById("chatConnStatus").textContent = "Check DB"; });
}
function appStartChatLoop() { pullChat(); if (!chatLoop) chatLoop = setInterval(pullChat, 2200); }
function appStopChatLoop() { if (chatLoop) { clearInterval(chatLoop); chatLoop = null; } }
function appSwitchUser() { document.getElementById("chatFeed").innerHTML = ""; seenChat = {}; pullChat(); }
function postChat(payload) {
  return fetch(RTDB_URL + "/pw_secret_room/messages.json", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.assign({ sender: document.getElementById("chatUserSelect").value, time: Date.now() }, payload))
  }).then(pullChat);
}
function appSendMsg(e) { if (e) e.preventDefault(); var inp = document.getElementById("chatMsgInput"), t = inp.value.trim(); if (!t) return false; inp.value = ""; postChat({ type: "text", text: t }); return false; }

var camStream = null, camFacing = "user";
function stopCam() { if (camStream) { camStream.getTracks().forEach(function (t) { t.stop(); }); camStream = null; } }
function startCam(f) { stopCam(); navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: f } }, audio: false }).then(function (s) { camStream = s; var v = document.getElementById("camVid"); v.srcObject = s; v.play(); }).catch(function (err) { alert("Camera error: " + err.message); }); }
function appOpenCam() { document.getElementById("camModal").classList.add("open"); startCam(camFacing); }
function appFlipCam() { camFacing = camFacing === "user" ? "environment" : "user"; startCam(camFacing); }
function appCapturePhoto() {
  if (!camStream) return;
  var v = document.getElementById("camVid"), c = document.getElementById("camCan");
  var w = v.videoWidth || 640, h = v.videoHeight || 480, sc = Math.min(1, 720 / Math.max(w, h));
  c.width = Math.round(w * sc); c.height = Math.round(h * sc); c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
  var url = c.toDataURL("image/jpeg", 0.72); appCloseCam(); postChat({ type: "image", media: url });
}
function appCloseCam() { stopCam(); document.getElementById("camModal").classList.remove("open"); }

function appPickGallery(e) {
  var f = e.target.files && e.target.files[0]; if (!f) return;
  if (f.type.indexOf("image/") === 0) {
    var r = new FileReader(); r.onload = function () {
      var im = new Image(); im.onload = function () {
        var cv = document.createElement("canvas"), sc = Math.min(1, 800 / Math.max(im.width, im.height));
        cv.width = Math.round(im.width * sc); cv.height = Math.round(im.height * sc); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
        postChat({ type: "image", media: cv.toDataURL("image/jpeg", 0.75) });
      }; im.src = r.result;
    }; r.readAsDataURL(f);
  } else if (f.type.indexOf("video/") === 0) {
    if (f.size > 2.5 * 1024 * 1024) { alert("Short video under 2.5 MB only."); e.target.value = ""; return; }
    var vr = new FileReader(); vr.onload = function () { postChat({ type: "video", media: vr.result }); }; vr.readAsDataURL(f);
  }
  e.target.value = "";
}

var rec = null, chunks = [], recording = false;
function appToggleVoice() {
  var b = document.getElementById("voiceBtn");
  if (!recording) {
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
      chunks = []; rec = new MediaRecorder(s);
      rec.ondataavailable = function (ev) { if (ev.data.size > 0) chunks.push(ev.data); };
      rec.onstop = function () { s.getTracks().forEach(function (t) { t.stop(); }); var rd = new FileReader(); rd.onload = function () { postChat({ type: "audio", media: rd.result }); }; rd.readAsDataURL(new Blob(chunks, { type: rec.mimeType || "audio/webm" })); };
      rec.start(); recording = true; b.textContent = "Stop Rec"; b.classList.add("btn-danger");
    }).catch(function (err) { alert("Mic error: " + err.message); });
  } else { rec.stop(); recording = false; b.textContent = "Voice Note"; b.classList.remove("btn-danger"); }
}

var baseGifs = [
  "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExN2xqamx4dnh5eGZ6cW9yZ2R6b2J6b2J6b2J6b2J6b2J6b2J6bCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/3o7abKhOpu0NwenH3O/giphy.gif",
  "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExM2J6b2J6b2J6b2J6b2J6b2J6b2J6b2J6b2J6bCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/l0MYt5jPR6QX5pnqM/giphy.gif",
  "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJ6b2J6b2J6b2J6b2J6b2J6b2J6b2J6b2J6bCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/26ufdipQqU2lhNA4g/giphy.gif"
];
function drawGifs(list) {
  var g = document.getElementById("gifGrid"); g.innerHTML = "";
  list.forEach(function (u) { var im = document.createElement("img"); im.src = u; im.onclick = function () { document.getElementById("gifBox").classList.remove("open"); postChat({ type: "gif", media: u }); }; g.appendChild(im); });
}
function appToggleGifBox() { var box = document.getElementById("gifBox"); box.classList.toggle("open"); if (!document.getElementById("gifGrid").children.length) drawGifs(baseGifs); }
function appSearchGif() {
  var q = document.getElementById("gifInput").value.trim() || "funny";
  fetch("https://api.giphy.com/v1/gifs/search?api_key=dc6zaTOxFJmzC&q=" + encodeURIComponent(q) + "&limit=9")
    .then(function (r) { return r.json(); }).then(function (j) {
      var arr = (j.data || []).map(function (x) { return x.images && x.images.fixed_height && x.images.fixed_height.url; }).filter(Boolean);
      drawGifs(arr.length ? arr : baseGifs);
    }).catch(function () { drawGifs(baseGifs); });
}

var pc = null, locStream = null, cFacing = "user", vOn = true, mOn = true, caller = false, callLoop = null, seenC = {};
function prepMedia(f) {
  if (locStream) locStream.getTracks().forEach(function (t) { t.stop(); });
  return navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: f } }, audio: true }).then(function (s) {
    locStream = s; locStream.getVideoTracks().forEach(function (t) { t.enabled = vOn; }); locStream.getAudioTracks().forEach(function (t) { t.enabled = mOn; });
    document.getElementById("localVid").srcObject = locStream;
  });
}
function makePc(isInit) {
  pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
  locStream.getTracks().forEach(function (tr) { pc.addTrack(tr, locStream); });
  pc.ontrack = function (ev) { if (ev.streams && ev.streams[0]) { document.getElementById("remoteVid").srcObject = ev.streams[0]; document.getElementById("callStatus").textContent = "Connected"; } };
  pc.onicecandidate = function (ev) { if (ev.candidate) fetch(RTDB_URL + "/pw_secret_room/call/" + (isInit ? "callerCandidates" : "calleeCandidates") + ".json", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ev.candidate.toJSON()) }); };
}
function runCallLoop() {
  if (callLoop) clearInterval(callLoop);
  callLoop = setInterval(function () {
    fetch(RTDB_URL + "/pw_secret_room/call.json").then(function (r) { return r.json(); }).then(function (cd) {
      if (!cd && pc) { appEndCall(false); return; } if (!cd) return;
      document.getElementById("remoteOffTag").classList.toggle("show", cd.videoEnabled === false);
      if (caller && cd.answer && pc && !pc.currentRemoteDescription) pc.setRemoteDescription(new RTCSessionDescription(cd.answer));
      var cs = caller ? cd.calleeCandidates : cd.callerCandidates;
      if (cs && pc && pc.remoteDescription) Object.keys(cs).forEach(function (k) { if (!seenC[k] && cs[k]) { seenC[k] = true; pc.addIceCandidate(new RTCIceCandidate(cs[k])); } });
    });
  }, 1500);
}
function appStartCall() {
  caller = true; vOn = true; mOn = true; seenC = {};
  document.getElementById("callCamBtn").textContent = "Video Off"; document.getElementById("callMicBtn").textContent = "Mute";
  document.getElementById("callScreen").classList.add("open"); document.getElementById("callStatus").textContent = "Calling...";
  prepMedia(cFacing).then(function () { makePc(true); return pc.createOffer(); }).then(function (o) { return pc.setLocalDescription(o).then(function () { return o; }); })
    .then(function (o) { return fetch(RTDB_URL + "/pw_secret_room/call.json", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ videoEnabled: true, offer: { type: o.type, sdp: o.sdp, from: document.getElementById("chatUserSelect").value } }) }); })
    .then(runCallLoop).catch(function (err) { alert("Call error: " + err.message); appEndCall(false); });
}
setInterval(function () {
  if (pc || document.getElementById("callScreen").classList.contains("open")) return;
  fetch(RTDB_URL + "/pw_secret_room/call/offer.json").then(function (r) { return r.json(); }).then(function (o) {
    if (!o || o.from === document.getElementById("chatUserSelect").value) return;
    if (!confirm((o.from || "Peer") + " is calling. Join?")) return;
    caller = false; vOn = true; mOn = true; seenC = {};
    document.getElementById("callScreen").classList.add("open"); document.getElementById("callStatus").textContent = "Joining...";
    prepMedia(cFacing).then(function () { makePc(false); return pc.setRemoteDescription(new RTCSessionDescription(o)); }).then(function () { return pc.createAnswer(); })
      .then(function (a) { return pc.setLocalDescription(a).then(function () { return a; }); })
      .then(function (a) { return fetch(RTDB_URL + "/pw_secret_room/call/answer.json", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: a.type, sdp: a.sdp }) }); })
      .then(runCallLoop).catch(function () { appEndCall(false); });
  });
}, 2500);
function appToggleCallCam() { if (!locStream) return; vOn = !vOn; locStream.getVideoTracks().forEach(function (t) { t.enabled = vOn; }); document.getElementById("callCamBtn").textContent = vOn ? "Video Off" : "Video On"; fetch(RTDB_URL + "/pw_secret_room/call/videoEnabled.json", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(vOn) }); }
function appToggleCallMic() { if (!locStream) return; mOn = !mOn; locStream.getAudioTracks().forEach(function (t) { t.enabled = mOn; }); document.getElementById("callMicBtn").textContent = mOn ? "Mute" : "Unmute"; }
function appFlipCallCam() {
  if (!pc) return; cFacing = cFacing === "user" ? "environment" : "user"; var aud = locStream ? locStream.getAudioTracks() : [];
  navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: cFacing } }, audio: false }).then(function (ts) {
    var nt = ts.getVideoTracks()[0]; nt.enabled = vOn;
    var snd = pc.getSenders().find(function (s) { return s.track && s.track.kind === "video"; }); if (snd) snd.replaceTrack(nt);
    if (locStream) locStream.getVideoTracks().forEach(function (t) { t.stop(); });
    locStream = new MediaStream([nt].concat(aud)); document.getElementById("localVid").srcObject = locStream;
  });
}
function appEndCall(del) {
  if (callLoop) { clearInterval(callLoop); callLoop = null; } if (pc) { pc.close(); pc = null; }
  if (locStream) { locStream.getTracks().forEach(function (t) { t.stop(); }); locStream = null; }
  document.getElementById("localVid").srcObject = null; document.getElementById("remoteVid").srcObject = null;
  document.getElementById("remoteOffTag").classList.remove("show"); document.getElementById("callScreen").classList.remove("open");
  if (del) fetch(RTDB_URL + "/pw_secret_room/call.json", { method: "DELETE" });
  }
                                       
