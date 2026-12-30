/* ===== FreeCall PRO — Premium Calling App (WebRTC + PeerJS) ===== */
'use strict';

var $ = function (id) { return document.getElementById(id); };
var els = {
  statusDot: $('statusDot'), statusText: $('statusText'),
  lobbyView: $('lobbyView'), callView: $('callView'),
  joinBanner: $('joinBanner'), joinCodeText: $('joinCodeText'),
  joinVideoBtn: $('joinVideoBtn'), joinVoiceBtn: $('joinVoiceBtn'),
  previewVideo: $('previewVideo'), previewPlaceholder: $('previewPlaceholder'),
  previewState: $('previewState'), previewNameChip: $('previewNameChip'),
  myName: $('myName'), micMeter: $('micMeter'), micLevelText: $('micLevelText'),
  previewToggleBtn: $('previewToggleBtn'), previewMuteBtn: $('previewMuteBtn'),
  camSelect: $('camSelect'), micSelect: $('micSelect'), qualitySelect: $('qualitySelect'),
  soundToggle: $('soundToggle'),
  myCode: $('myCode'), copyCodeBtn: $('copyCodeBtn'), copyLinkBtn: $('copyLinkBtn'), whatsappBtn: $('whatsappBtn'),
  friendCode: $('friendCode'), videoCallBtn: $('videoCallBtn'), voiceCallBtn: $('voiceCallBtn'),
  dialCard: $('dialCard'), historyList: $('historyList'), clearHistoryBtn: $('clearHistoryBtn'),
  stage: $('stage'), remoteVideo: $('remoteVideo'), localVideo: $('localVideo'),
  remotePlaceholder: $('remotePlaceholder'), remoteInitials: $('remoteInitials'),
  remotePhName: $('remotePhName'), callPartnerName: $('callPartnerName'), callPartnerCode: $('callPartnerCode'),
  qualityBadge: $('qualityBadge'), callTimer: $('callTimer'), recBadge: $('recBadge'), recTime: $('recTime'),
  callingOverlay: $('callingOverlay'), callingInitials: $('callingInitials'), callingText: $('callingText'),
  floatLayer: $('floatLayer'), reactionBar: $('reactionBar'),
  chatPanel: $('chatPanel'), closeChatBtn: $('closeChatBtn'), chatMessages: $('chatMessages'),
  chatForm: $('chatForm'), chatInput: $('chatInput'),
  muteBtn: $('muteBtn'), videoBtn: $('videoBtn'), screenBtn: $('screenBtn'),
  reactBtn: $('reactBtn'), chatBtn: $('chatBtn'), chatBadge: $('chatBadge'),
  recBtn: $('recBtn'), fsBtn: $('fsBtn'), endBtn: $('endBtn'),
  incomingOverlay: $('incomingOverlay'), incomingInitials: $('incomingInitials'),
  incomingName: $('incomingName'), incomingSub: $('incomingSub'),
  acceptBtn: $('acceptBtn'), rejectBtn: $('rejectBtn'),
  endOverlay: $('endOverlay'), sumPartner: $('sumPartner'), sumDuration: $('sumDuration'),
  sumQuality: $('sumQuality'), againBtn: $('againBtn'), homeBtn: $('homeBtn'), copyLinkBtn2: $('copyLinkBtn2'),
  offHostMode: $('offHostMode'), offCreateOfferBtn: $('offCreateOfferBtn'),
  offOfferOut: $('offOfferOut'), offCopyOfferBtn: $('offCopyOfferBtn'),
  offAnswerIn: $('offAnswerIn'), offApplyAnswerBtn: $('offApplyAnswerBtn'),
  offOfferIn: $('offOfferIn'), offAnswerVideoBtn: $('offAnswerVideoBtn'),
  offAnswerVoiceBtn: $('offAnswerVoiceBtn'), offAnswerOut: $('offAnswerOut'),
  offCopyAnswerBtn: $('offCopyAnswerBtn'),
  gwCode: $('gwCode'), gwNumber: $('gwNumber'), gwCallBtn: $('gwCallBtn'), gwStatus: $('gwStatus'),
  gatewayPanel: $('gatewayPanel'), gwMyCode: $('gwMyCode'), gwCopyCodeBtn: $('gwCopyCodeBtn'),
  gwIncomingBox: $('gwIncomingBox'), gwIncomingNumber: $('gwIncomingNumber'), gwDialBtn: $('gwDialBtn'),
  gwAutoAccept: $('gwAutoAccept'), gwBridgeNote: $('gwBridgeNote'), openGatewayModeBtn: $('openGatewayModeBtn'),
  gwHint: $('gwHint'), gwHintDialBtn: $('gwHintDialBtn'),
  toast: $('toast')
};

/* ---------- স্টেট ---------- */
var peer = null, myId = null, remoteId = null, remoteName = '';
var localStream = null, remoteStream = null, previewOn = false;
var currentCall = null, pendingCall = null, conn = null;
var inCall = false, everConnected = false, historySaved = false, cleaning = false;
var callMode = 'video', callDirection = 'out';
var lastCallCode = '', lastCallMode = 'video';
var seconds = 0, timerInterval = null, statsInterval = null, prevStats = { t: 0, v: 0, a: 0 };
var lastQualityText = '';
var ringInterval = null, audioCtx = null;
var meterCtx = null, meterSource = null, meterRaf = null, meterAnalyser = null;
var screenStream = null;
var manualPc = null, manualCall = null, dataChannel = null;
var gatewayMode = false, gwTargetNumber = '', pendingGwNumber = '';
var recorder = null, recChunks = [], recMime = '', recording = false, recStart = 0, recTimeInt = null;
var unread = 0, wakeLock = null, joinTarget = '';
var camId = '', micId = '';

/* ---------- localStorage হেল্পার ---------- */
var store = {
  get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------- ছোট হেল্পার ---------- */
function setStatus(text, mode) {
  els.statusText.textContent = text;
  els.statusDot.className = 'dot' + (mode === 'ok' ? ' ok' : mode === 'err' ? ' err' : '');
}
var toastTimer = null;
function toast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { els.toast.classList.remove('show'); }, 3200);
}
function pad(n) { return String(n).padStart(2, '0'); }
function fmtDur(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h > 0 ? h + ':' + pad(m) + ':' + pad(s) : pad(m) + ':' + pad(s);
}
function timeNow() {
  try { return new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }); }
  catch (e) { return ''; }
}
function dateStr(ts) {
  try { return new Date(ts).toLocaleString('bn-BD', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  catch (e) { return new Date(ts).toLocaleDateString(); }
}
function initialsFor(name, code) {
  if (name && name.trim()) {
    var parts = name.trim().split(/\s+/);
    var ini = parts[0].charAt(0);
    if (parts.length > 1) ini += parts[1].charAt(0);
    return ini.toUpperCase();
  }
  return '📞';
}
function randomCode() { return 'freecall-' + Math.random().toString(36).slice(2, 8); }
function shareLink() {
  var base = location.href.split('?')[0].split('#')[0];
  return base + '?room=' + myId;
}
function parseCode(v) {
  v = (v || '').trim();
  var m = v.match(/[?&]room=([^&\s]+)/);
  if (m) return decodeURIComponent(m[1]);
  return v;
}
function myName() { return (els.myName.value || '').trim(); }
function copyText(text, doneMsg) {
  function fallback() {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(doneMsg); }
    catch (e) { toast('কপি হচ্ছে না — লিংকটি ম্যানুয়ালি কপি করুন'); }
    document.body.removeChild(ta);
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () { toast(doneMsg); }).catch(fallback);
  } else fallback();
}
function getAudioCtx() {
  if (!audioCtx) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
  return audioCtx;
}
function startRing() {
  if (!els.soundToggle.checked) return;
  try {
    var ctx = getAudioCtx(); if (!ctx) return;
    ringInterval = setInterval(function () {
      try {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = 880;
        g.gain.setValueAtTime(0.12, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
        o.connect(g); g.connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + 0.4);
      } catch (e) {}
    }, 1400);
  } catch (e) {}
}
function stopRing() { if (ringInterval) { clearInterval(ringInterval); ringInterval = null; } }
function startTimer() {
  stopTimer(); seconds = 0;
  els.callTimer.textContent = '00:00';
  timerInterval = setInterval(function () {
    seconds++;
    els.callTimer.textContent = fmtDur(seconds);
  }, 1000);
}
function stopTimer() { if (timerInterval) { clearInterval(timerInterval); timerInterval = null; } }

/* ---------- ইতিহাস ---------- */
function loadHistory() { return store.get('fc_history', []); }
function addHistory(entry) {
  var list = loadHistory();
  list.unshift(entry);
  list = list.slice(0, 20);
  store.set('fc_history', list);
  renderHistory();
}
function renderHistory() {
  var list = loadHistory();
  els.historyList.innerHTML = '';
  if (!list.length) {
    var p = document.createElement('p');
    p.className = 'empty';
    p.textContent = 'এখনো কোনো কল নেই — প্রথম কলটি করুন! ✨';
    els.historyList.appendChild(p);
    els.clearHistoryBtn.classList.add('hidden');
    return;
  }
  els.clearHistoryBtn.classList.remove('hidden');
  list.forEach(function (h) {
    var row = document.createElement('button');
    row.type = 'button';
    row.className = 'history-row';
    var av = document.createElement('span'); av.className = 'h-avatar';
    av.textContent = initialsFor(h.name, h.code);
    var meta = document.createElement('span'); meta.className = 'h-meta';
    var b = document.createElement('b'); b.textContent = h.name || h.code;
    var sm = document.createElement('small');
    sm.textContent = (h.dir === 'in' ? '⬇ ইনকামিং' : '⬆ আউটগোয়িং') + ' · ' +
      (h.mode === 'video' ? '🎥 ভিডিও' : '🎙️ ভয়েস') + ' · ' + dateStr(h.ts);
    meta.appendChild(b); meta.appendChild(sm);
    var right = document.createElement('span'); right.className = 'h-right';
    var dur = document.createElement('span'); dur.className = 'h-dur'; dur.textContent = fmtDur(h.dur);
    var call = document.createElement('small'); call.textContent = 'কল করুন ›';
    right.appendChild(dur); right.appendChild(call);
    row.appendChild(av); row.appendChild(meta); row.appendChild(right);
    row.addEventListener('click', function () {
      els.friendCode.value = h.code;
      els.dialCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast('✅ কোড বসানো হয়েছে — ভিডিও/ভয়েস কল বোতাম চাপুন');
    });
    els.historyList.appendChild(row);
  });
}

/* ---------- মিডিয়া ---------- */
var QUALITIES = { '1080': { w: 1920, h: 1080 }, '720': { w: 1280, h: 720 }, '480': { w: 854, h: 480 } };
function buildConstraints(wantVideo, generic) {
  var q = QUALITIES[els.qualitySelect.value] || QUALITIES['720'];
  var audio;
  if (generic || !micId) audio = { echoCancellation: true, noiseSuppression: true };
  else audio = { deviceId: { exact: micId }, echoCancellation: true, noiseSuppression: true };
  var video = false;
  if (wantVideo) {
    if (generic || !camId) video = { width: { ideal: q.w }, height: { ideal: q.h }, frameRate: { ideal: 30 }, facingMode: 'user' };
    else video = { deviceId: { exact: camId }, width: { ideal: q.w }, height: { ideal: q.h }, frameRate: { ideal: 30 } };
  }
  return { audio: audio, video: video };
}
function mediaFallback(err, wantVideo) {
  if (wantVideo) {
    toast('⚠️ ক্যামেরা পাওয়া যায়নি — শুধু ভয়েস কল হচ্ছে');
    return navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  }
  throw err;
}
function getMedia(wantVideo) {
  var c = buildConstraints(wantVideo, false);
  return navigator.mediaDevices.getUserMedia(c).catch(function (err) {
    if (micId || camId) {
      var c2 = buildConstraints(wantVideo, true);
      return navigator.mediaDevices.getUserMedia(c2).catch(function (e2) { return mediaFallback(e2, wantVideo); });
    }
    return mediaFallback(err, wantVideo);
  });
}
function showLocal(stream) {
  [els.previewVideo, els.localVideo].forEach(function (v) { try { v.srcObject = stream; } catch (e) {} });
}
function stopLocalTracks() {
  if (localStream) localStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
  localStream = null;
  [els.previewVideo, els.localVideo].forEach(function (v) { try { v.srcObject = null; } catch (e) {} });
  stopMeter();
}
function ensureStream(wantVideo) {
  if (localStream) {
    var hasA = localStream.getAudioTracks().some(function (t) { return t.readyState === 'live'; });
    var hasV = localStream.getVideoTracks().length > 0;
    var okKind = wantVideo ? hasV : !hasV;
    if (hasA && okKind) {
      if (wantVideo) localStream.getVideoTracks().forEach(function (t) { t.enabled = true; });
      showLocal(localStream);
      return Promise.resolve(localStream);
    }
    stopLocalTracks();
    previewOn = false;
  }
  return getMedia(wantVideo).then(function (s) {
    localStream = s; showLocal(s); return s;
  });
}
function mediaError(err) {
  console.error(err);
  setStatus('ক্যামেরা/মাইকের অনুমতি পাওয়া যায়নি', 'err');
  toast('🎤 ক্যামেরা/মাইকের অনুমতি দিন (Allow চাপুন), তারপর আবার চেষ্টা করুন');
}

/* ---------- মাইক মিটার ---------- */
function startMeter(stream) {
  stopMeter();
  if (!stream || !stream.getAudioTracks().length) return;
  try {
    meterCtx = getAudioCtx(); if (!meterCtx) return;
    meterAnalyser = meterCtx.createAnalyser();
    meterAnalyser.fftSize = 256;
    meterSource = meterCtx.createMediaStreamSource(stream);
    meterSource.connect(meterAnalyser);
    var data = new Uint8Array(meterAnalyser.frequencyBinCount);
    var bars = els.micMeter.querySelectorAll('.bars i');
    var loop = function () {
      meterAnalyser.getByteTimeDomainData(data);
      var sum = 0, i, v;
      for (i = 0; i < data.length; i++) { v = (data[i] - 128) / 128; sum += v * v; }
      var rms = Math.sqrt(sum / data.length);
      var level = Math.min(1, rms * 3.4);
      var active = Math.round(level * 5);
      bars.forEach(function (b, idx) { b.classList.toggle('on', idx < active); });
      els.micLevelText.textContent = level < 0.03 ? 'চুপচাপ' : Math.round(level * 100) + '%';
      meterRaf = requestAnimationFrame(loop);
    };
    loop();
  } catch (e) {}
}
function stopMeter() {
  if (meterRaf) cancelAnimationFrame(meterRaf);
  meterRaf = null;
  try { if (meterSource) meterSource.disconnect(); } catch (e) {}
  meterSource = null; meterAnalyser = null;
  els.micMeter.querySelectorAll('.bars i').forEach(function (b) { b.classList.remove('on'); });
  els.micLevelText.textContent = '—';
}

/* ---------- ডিভাইস ---------- */
function fillSelect(sel, devices, current, label) {
  var prev = sel.value || current;
  sel.innerHTML = '';
  var def = document.createElement('option');
  def.value = ''; def.textContent = 'ডিফল্ট ' + label;
  sel.appendChild(def);
  devices.forEach(function (d, i) {
    var o = document.createElement('option');
    o.value = d.deviceId;
    o.textContent = d.label || (label + ' ' + (i + 1));
    sel.appendChild(o);
  });
  if (prev && devices.some(function (d) { return d.deviceId === prev; })) sel.value = prev;
}
function enumerateDevices() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
  navigator.mediaDevices.enumerateDevices().then(function (list) {
    fillSelect(els.camSelect, list.filter(function (d) { return d.kind === 'videoinput'; }), camId, 'ক্যামেরা');
    fillSelect(els.micSelect, list.filter(function (d) { return d.kind === 'audioinput'; }), micId, 'মাইক');
  }).catch(function () {});
}

/* ---------- প্রিভিউ ---------- */
function setPreviewUI(on) {
  previewOn = on;
  els.previewPlaceholder.classList.toggle('hidden', on);
  els.previewToggleBtn.textContent = on ? '📹 ক্যামেরা বন্ধ করুন' : '📹 ক্যামেরা চালু করুন';
  els.previewState.textContent = on ? 'চালু — প্রস্তুত ✅' : 'ক্যামেরা বন্ধ';
  els.previewState.classList.toggle('on', on);
  els.previewMuteBtn.disabled = !on;
  updateNameChip();
}
function updateNameChip() {
  var show = previewOn && !!myName();
  els.previewNameChip.textContent = myName();
  els.previewNameChip.classList.toggle('hidden', !show);
}
function refreshMuteUI() {
  var muted = false, has = false;
  if (localStream) localStream.getAudioTracks().forEach(function (t) { has = true; if (!t.enabled) muted = true; });
  els.muteBtn.classList.toggle('off', has && muted);
  els.muteBtn.querySelector('.ctrl-icon').textContent = muted ? '🔇' : '🎤';
  els.previewMuteBtn.textContent = muted ? '🔇 মাইক বন্ধ আছে' : '🎤 মাইক চালু আছে';
  els.previewMuteBtn.classList.toggle('active', has && muted);
  els.previewMuteBtn.disabled = !localStream;
}
function refreshVideoUI() {
  var off = false, has = false;
  if (localStream) localStream.getVideoTracks().forEach(function (t) { has = true; if (!t.enabled) off = true; });
  els.videoBtn.classList.toggle('off', has && off);
  els.videoBtn.querySelector('.ctrl-icon').textContent = off ? '🚫' : '📹';
}
function restartPreview() {
  if (inCall) return;
  stopLocalTracks();
  ensureStream(true).then(function (s) {
    setPreviewUI(true); startMeter(s); enumerateDevices(); refreshMuteUI();
  }).catch(mediaError);
}
function toggleMute() {
  if (!localStream || !localStream.getAudioTracks().length) { toast('আগে ক্যামেরা/মাইক চালু করুন'); return; }
  localStream.getAudioTracks().forEach(function (t) { t.enabled = !t.enabled; });
  refreshMuteUI();
}
function toggleVideo() {
  if (!localStream || !localStream.getVideoTracks().length) { toast('এই কলে ক্যামেরা নেই — ভিডিও কল করুন'); return; }
  localStream.getVideoTracks().forEach(function (t) { t.enabled = !t.enabled; });
  refreshVideoUI();
}

/* ---------- চ্যাট ---------- */
function timeStr() { return timeNow(); }
function addBubble(text, mine) {
  var box = els.chatMessages;
  var first = box.firstElementChild;
  if (first && first.tagName === 'P') first.remove();
  var d = document.createElement('div');
  d.className = 'bubble ' + (mine ? 'me' : 'friend');
  d.appendChild(document.createTextNode(text));
  var t = document.createElement('span'); t.className = 't'; t.textContent = timeStr();
  d.appendChild(t);
  box.appendChild(d);
  box.scrollTop = box.scrollHeight;
}
function addSystem(text) {
  var box = els.chatMessages;
  var d = document.createElement('div');
  d.className = 'bubble sys';
  d.textContent = text;
  box.appendChild(d);
  box.scrollTop = box.scrollHeight;
}
function updateChatBadge() {
  els.chatBadge.textContent = unread > 9 ? '9+' : String(unread);
  els.chatBadge.classList.toggle('hidden', unread === 0);
}
function setChatOpen(open) {
  els.chatPanel.classList.toggle('hidden', !open);
  els.chatBtn.classList.toggle('active', open);
  if (open) {
    unread = 0; updateChatBadge();
    setTimeout(function () { els.chatInput.focus(); }, 60);
  }
}
function resetChatUI() {
  els.chatMessages.innerHTML = '';
  var p = document.createElement('p');
  p.className = 'sys'; p.textContent = 'কল চলাকালীন চ্যাট শুরু করুন';
  els.chatMessages.appendChild(p);
  unread = 0; updateChatBadge();
  els.chatPanel.classList.add('hidden');
  els.chatBtn.classList.remove('active');
}
function handleData(data) {
  if (!data) return;
  if (data.type === 'hello' && data.name) {
    remoteName = data.name;
    updateRemoteUI();
    if (inCall) addSystem('🟢 ' + data.name + ' যুক্ত হয়েছেন');
  } else if (data.type === 'chat') {
    addBubble(data.text, false);
    if (els.chatPanel.classList.contains('hidden')) { unread++; updateChatBadge(); }
  } else if (data.type === 'gw-dial') {
    gwTargetNumber = (data.number || '').replace(/[^+0-9]/g, '');
    if (gatewayMode && gwTargetNumber) onGatewayNumber(gwTargetNumber);
  } else if (data.type === 'reaction') {
    floatEmoji(data.emoji);
  }
}
function setupChat(c) {
  conn = c;
  c.on('open', function () {
    sendHello();
    if (pendingGwNumber) { sendData({ type: 'gw-dial', number: pendingGwNumber }); pendingGwNumber = ''; }
  });
  c.on('data', handleData);
  c.on('close', function () {});
}
function sendData(obj) {
  try {
    if (dataChannel && dataChannel.readyState === 'open') { dataChannel.send(JSON.stringify(obj)); return true; }
    if (conn && conn.open) { conn.send(obj); return true; }
  } catch (e) {}
  return false;
}
function sendHello() {
  sendData({ type: 'hello', name: myName() });
}
function setupManualChannel(dc) {
  dataChannel = dc;
  dc.addEventListener('open', function () { sendHello(); });
  dc.addEventListener('message', function (e) {
    try { handleData(JSON.parse(e.data)); } catch (err) {}
  });
  dc.addEventListener('close', function () {});
}
function openChat(id) {
  if (!peer || !id) return;
  if (conn && conn.open) { sendHello(); return; }
  try { setupChat(peer.connect(id, { reliable: true })); } catch (e) {}
}
function floatEmoji(emoji) {
  var s = document.createElement('span');
  s.className = 'float-emoji';
  s.textContent = emoji;
  s.style.left = (8 + Math.random() * 68) + '%';
  els.floatLayer.appendChild(s);
  setTimeout(function () { s.remove(); }, 2900);
}

/* ---------- অংশীদারের UI ---------- */
function updateRemoteUI() {
  var label = remoteName || remoteId || 'বন্ধু';
  els.callPartnerName.textContent = label;
  els.callPartnerCode.textContent = remoteId ? '@ ' + remoteId : '';
  var ini = initialsFor(remoteName, remoteId);
  els.remoteInitials.textContent = ini;
  els.callingInitials.textContent = ini;
  els.incomingInitials.textContent = ini;
  els.remotePhName.textContent = remoteName || 'বন্ধু';
  els.incomingName.textContent = remoteName ? remoteName + ' কল করছেন' : 'কল আসছে — ' + (remoteId || '');
}

/* ---------- স্ট্যাটস (লাইভ কোয়ালিটি) ---------- */
function startStats() {
  stopStats();
  prevStats = { t: Date.now(), v: 0, a: 0 };
  els.qualityBadge.textContent = '📶 সংযোগ স্থাপন…';
  lastQualityText = '';
  statsInterval = setInterval(pollStats, 1200);
}
function stopStats() { if (statsInterval) { clearInterval(statsInterval); statsInterval = null; } }
function pollStats() {
  if (!currentCall || !currentCall.peerConnection) return;
  var pc = currentCall.peerConnection;
  if (!pc.getStats) return;
  pc.getStats().then(function (report) {
    var stats = [];
    report.forEach(function (s) { stats.push(s); });
    var candById = {}, pairLocal = null;
    stats.forEach(function (st) {
      if (st.type === 'local-candidate') candById[st.id] = st;
    });
    var v = 0, a = 0, lost = null;
    stats.forEach(function (st) {
      if (st.type === 'inbound-rtp') {
        if (st.kind === 'video') v = st.bytesReceived || 0;
        else if (st.kind === 'audio') a = st.bytesReceived || 0;
        if (st.kind === 'video' && typeof st.fractionLost === 'number') lost = Math.round(st.fractionLost * 100);
      }
      if (st.type === 'candidate-pair' && st.state === 'succeeded' && (st.nominated || st.selected)) {
        pairLocal = candById[st.localCandidateId] || null;
      }
    });
    var now = Date.now();
    var dt = (now - prevStats.t) / 1000;
    var kbps = 0;
    if (dt > 0 && (v || a)) kbps = Math.round(((v - prevStats.v) + (a - prevStats.a)) * 8 / dt / 1000);
    prevStats = { t: now, v: v, a: a };
    var connLabel = '';
    if (pairLocal) {
      if (pairLocal.candidateType === 'relay') connLabel = 'রিলে (TURN)';
      else if (pairLocal.candidateType === 'srflx' || pairLocal.candidateType === 'prflx') connLabel = 'সরাসরি';
      else if (pairLocal.candidateType === 'host') connLabel = 'লোকাল';
    }
    var speed = kbps >= 700 ? 'HD' : kbps >= 250 ? 'ভালো' : kbps > 0 ? 'দুর্বল' : '…';
    var text = speed + (kbps ? ' · ' + kbps + ' kbps' : '') + (connLabel ? ' · ' + connLabel : '') + (lost !== null && lost >= 3 ? ' · লস ' + lost + '%' : '');
    els.qualityBadge.textContent = '📶 ' + text;
    lastQualityText = text;
  }).catch(function () {});
}

/* ---------- ওয়েক লক ---------- */
function requestWake() {
  try {
    if ('wakeLock' in navigator) {
      navigator.wakeLock.request('screen').then(function (w) { wakeLock = w; }).catch(function () {});
    }
  } catch (e) {}
}
function releaseWake() {
  if (wakeLock) { try { wakeLock.release().catch(function () {}); } catch (e) {} wakeLock = null; }
}

/* ---------- কল ফ্লো ---------- */
function showCallView(calling) {
  els.lobbyView.classList.add('hidden');
  els.callView.classList.remove('hidden');
  els.callingOverlay.classList.toggle('hidden', !calling);
  if (calling) els.callingText.textContent = 'কল করা হচ্ছে…';
  window.scrollTo(0, 0);
  document.title = '📞 FreeCall PRO — কল চলছে';
}
function backToLobby() {
  els.callView.classList.add('hidden');
  els.lobbyView.classList.remove('hidden');
  document.title = 'FreeCall PRO 📞 ফ্রি ভয়েস ও ভিডিও কল';
}
function setupCall(call) {
  currentCall = call;
  call.on('stream', function (rs) {
    remoteStream = rs;
    try { els.remoteVideo.srcObject = rs; } catch (e) {}
    everConnected = true;
    historySaved = false;
    if (rs.getVideoTracks().length === 0) {
      els.remotePlaceholder.classList.remove('hidden');
      if (callDirection === 'in') callMode = 'voice';
    } else {
      els.remotePlaceholder.classList.add('hidden');
      if (callDirection === 'in') callMode = 'video';
    }
    els.callingOverlay.classList.add('hidden');
    if (!inCall) { startTimer(); startStats(); requestWake(); }
    inCall = true;
    if (els.lobbyView && !els.lobbyView.classList.contains('hidden')) showCallView(false);
    updateRemoteUI();
  });
  call.on('close', function () { cleanupCall('কল শেষ হয়েছে'); });
  call.on('error', function (e) { console.warn('call error', e); });
  try {
    var pc = call.peerConnection;
    if (pc) pc.addEventListener('iceconnectionstatechange', function () {
      if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'closed') {
        if (inCall) els.qualityBadge.textContent = '📶 পুনঃসংযোগ…';
      }
    });
  } catch (e) {}
}
function startOutgoing(wantVideo) {
  if (!peer || !peer.open) { toast('⏳ এখনো প্রস্তুত নয় — একটু অপেক্ষা করুন'); return; }
  if (inCall || currentCall) { toast('আগের কল চলছে — প্রথমে শেষ করুন'); return; }
  var code = parseCode(els.friendCode.value) || remoteId;
  if (!code) { toast('বন্ধুর কোড/লিংক দিন অথবা আপনার লিংকটি বন্ধুকে পাঠান'); return; }
  if (code === myId) { toast('এটা আপনার নিজের কোড! বন্ধুর কোড দিন'); return; }
  if (code !== remoteId) {
    remoteId = code; remoteName = '';
    var h = loadHistory().filter(function (x) { return x.code === code; })[0];
    if (h && h.name) remoteName = h.name;
  }
  callMode = wantVideo ? 'video' : 'voice';
  callDirection = 'out';
  everConnected = false; seconds = 0;
  lastQualityText = '';
  updateRemoteUI();
  resetChatUI();
  els.remotePlaceholder.classList.add('hidden');
  showCallView(true);
  ensureStream(wantVideo).then(function (stream) {
    refreshMuteUI(); refreshVideoUI();
    var call = peer.call(remoteId, stream);
    setupCall(call);
    openChat(remoteId);
  }).catch(function (err) {
    mediaError(err);
    backToLobby();
  });
}
function cleanupCall(msg) {
  if (cleaning) return;
  if (!inCall && !everConnected && els.callView.classList.contains('hidden')) return;
  cleaning = true;
  var wasConnected = everConnected;
  var finalDur = seconds;
  var partnerLabel = remoteName || remoteId || 'বন্ধু';
  var qText = lastQualityText;
  stopRing(); stopTimer(); stopStats(); releaseWake();
  if (recording) stopRecording();
  if (currentCall) { try { currentCall.close(); } catch (e) {} currentCall = null; }
  if (conn) { try { conn.close(); } catch (e) {} conn = null; }
  if (dataChannel) { try { dataChannel.close(); } catch (e) {} dataChannel = null; }
  manualPc = null; manualCall = null;
  if (gatewayMode && window.AndroidGateway) { try { AndroidGateway.hangup(); } catch (e) {} }
  els.gwHint.classList.add('hidden');
  remoteStream = null;
  try { els.remoteVideo.srcObject = null; } catch (e) {}
  if (screenStream) { screenStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); screenStream = null; }
  stopLocalTracks();
  setPreviewUI(false);
  refreshMuteUI(); refreshVideoUI();
  els.screenBtn.classList.remove('active');
  els.reactBtn.classList.remove('active');
  setRecUI(false);
  els.reactionBar.classList.add('hidden');
  resetChatUI();
  inCall = false;
  lastCallCode = remoteId || '';
  lastCallMode = callMode;
  backToLobby();
  window.scrollTo(0, 0);
  if (wasConnected && !historySaved && lastCallCode && lastCallCode !== 'offline') {
    addHistory({ code: lastCallCode, name: remoteName || '', dir: callDirection, mode: callMode, ts: Date.now(), dur: finalDur });
    historySaved = true;
  }
  everConnected = false;
  seconds = 0;
  remoteName = '';
  setStatus('✅ প্রস্তুত — বন্ধুর কলের অপেক্ষায়…', 'ok');
  cleaning = false;
  if (wasConnected) {
    els.sumPartner.textContent = partnerLabel;
    els.sumDuration.textContent = fmtDur(finalDur);
    els.sumQuality.textContent = qText || 'সাধারণ';
    els.againBtn.disabled = !lastCallCode;
    els.endOverlay.classList.remove('hidden');
  } else if (msg) {
    toast('📴 ' + msg);
  }
}

/* ---------- রেকর্ডিং ---------- */
function setRecUI(on) {
  els.recBtn.classList.toggle('active', on);
  els.recBtn.querySelector('.ctrl-icon').textContent = on ? '⏹' : '⏺️';
  var label = els.recBtn.querySelectorAll('span')[1];
  if (label) label.textContent = on ? 'থামান' : 'রেকর্ড';
  els.recBadge.classList.toggle('hidden', !on);
}
function pickMime() {
  var opts = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4', 'audio/webm'];
  for (var i = 0; i < opts.length; i++) {
    if (window.MediaRecorder && MediaRecorder.isTypeSupported(opts[i])) return opts[i];
  }
  return '';
}
function toggleRecording() {
  if (recording) { stopRecording(); return; }
  if (!remoteStream) { toast('রেকর্ড করার মতো স্ট্রিম নেই'); return; }
  if (typeof MediaRecorder === 'undefined') { toast('এই ব্রাউজারে রেকর্ডিং সাপোর্ট নেই'); return; }
  try {
    recMime = pickMime();
    var stream = new MediaStream(remoteStream.getTracks());
    var opts = { videoBitsPerSecond: 2500000, audioBitsPerSecond: 128000 };
    if (recMime) opts.mimeType = recMime;
    recorder = new MediaRecorder(stream, opts);
    recChunks = [];
    recorder.ondataavailable = function (e) { if (e.data && e.data.size) recChunks.push(e.data); };
    recorder.onstop = function () {
      var blob = new Blob(recChunks, { type: recMime || 'video/webm' });
      if (!blob.size) return;
      var ext = (recMime && recMime.indexOf('mp4') > -1) ? 'mp4' : 'webm';
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'freecall-recording-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.' + ext;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      toast('✅ রেকর্ডিং ডাউনলোড হয়েছে');
    };
    recorder.start(1000);
    recording = true;
    recStart = Date.now();
    els.recTime.textContent = '00:00';
    recTimeInt = setInterval(function () {
      els.recTime.textContent = fmtDur(Math.floor((Date.now() - recStart) / 1000));
    }, 500);
    setRecUI(true);
    toast('🔴 রেকর্ডিং শুরু হয়েছে — থামাতে আবার চাপুন (বন্ধুকে জানিয়ে রাখুন)');
  } catch (e) {
    console.warn(e);
    toast('রেকর্ডিং শুরু করা যায়নি');
  }
}
function stopRecording() {
  if (!recording) return;
  recording = false;
  if (recTimeInt) clearInterval(recTimeInt);
  recTimeInt = null;
  setRecUI(false);
  try { if (recorder && recorder.state !== 'inactive') recorder.stop(); } catch (e) {}
}

/* ---------- স্ক্রিন শেয়ার ---------- */
function replaceVideoTrack(newTrack) {
  try {
    var pc = currentCall && currentCall.peerConnection;
    if (!pc) return;
    var sender = pc.getSenders().filter(function (s) { return s.track && s.track.kind === 'video'; })[0];
    if (sender) sender.replaceTrack(newTrack);
    else toast('⚠️ ভিডিও কলে নেই — স্ক্রিনের জন্য প্রথমে ভিডিও কল করুন');
  } catch (e) {}
}
function restoreCameraTrack() {
  var camTrack = localStream && localStream.getVideoTracks()[0];
  if (camTrack) replaceVideoTrack(camTrack);
  if (localStream) showLocal(localStream);
}
function toggleScreen() {
  if (screenStream) {
    screenStream.getTracks().forEach(function (t) { t.stop(); });
    screenStream = null;
    els.screenBtn.classList.remove('active');
    restoreCameraTrack();
    return;
  }
  if (!currentCall) { toast('আগে কল শুরু করুন'); return; }
  navigator.mediaDevices.getDisplayMedia({ video: true }).then(function (ss) {
    screenStream = ss;
    els.screenBtn.classList.add('active');
    var track = ss.getVideoTracks()[0];
    replaceVideoTrack(track);
    try { els.localVideo.srcObject = ss; } catch (e) {}
    track.onended = function () {
      screenStream = null;
      els.screenBtn.classList.remove('active');
      restoreCameraTrack();
    };
  }).catch(function () { toast('স্ক্রিন শেয়ার বাতিল হয়েছে'); });
}

/* ---------- Peer ---------- */
function initPeer() {
  if (typeof Peer === 'undefined') {
    setStatus('লাইব্রেরি লোড হয়নি — পেজ রিলোড করুন', 'err');
    return;
  }
  peer = new Peer(randomCode(), {
    debug: 0,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' }
      ]
    }
  });
  var openTimeout = setTimeout(function () {
    if (!peer.open) setStatus('⚠️ সংযোগ ধীর — ইন্টারনেট চেক করে রিলোড করুন', 'err');
  }, 10000);

  peer.on('open', function (id) {
    clearTimeout(openTimeout);
    myId = id;
    els.myCode.textContent = id;
    if (gatewayMode) {
      els.gwMyCode.textContent = id;
      els.gwBridgeNote.textContent = window.AndroidGateway
        ? '✅ Android Gateway অ্যাপের ভেতরে চলছে — নম্বর এলে অটোমেটিক SIM দিয়ে ডায়াল হবে।'
        : 'ℹ️ ব্রাউজার মোড (ম্যানুয়াল): কল এলে নম্বর দেখাবে — "SIM দিয়ে ডায়াল করুন" চেপে ডায়াল করে speaker চালু করুন। অটো-ডায়াল চাইলে gateway-android অ্যাপটি ইনস্টল করুন।';
    }
    els.videoCallBtn.disabled = false;
    els.voiceCallBtn.disabled = false;
    els.gwCallBtn.disabled = false;
    setStatus('✅ প্রস্তুত — বন্ধুর কলের অপেক্ষায়…', 'ok');

    var params = new URLSearchParams(location.search);
    var target = params.get('room');
    if (target && target !== id) {
      joinTarget = target;
      remoteId = target;
      els.friendCode.value = target;
      els.joinCodeText.textContent = target;
      els.joinBanner.classList.remove('hidden');
      updateRemoteUI();
      setStatus('📞 আমন্ত্রণ পাওয়া গেছে — যোগ দিতেই প্রস্তুত', 'ok');
      // অটো প্রিভিউ চালানোর চেষ্টা (অনুমতি না দিলে জয়েন বোতামে আবার চাইবে)
      ensureStream(true).then(function (s) {
        setPreviewUI(true); startMeter(s); enumerateDevices(); refreshMuteUI();
      }).catch(function () {});
    }
  });

  peer.on('call', function (call) {
    pendingCall = call;
    remoteId = call.peer;
    callDirection = 'in';
    callMode = 'video';
    updateRemoteUI();
    els.callingText.textContent = 'সংযুক্ত হচ্ছে…';
    els.incomingOverlay.classList.remove('hidden');
    startRing();
    if (gatewayMode && els.gwAutoAccept.checked) {
      setTimeout(function () { if (pendingCall === call) acceptCall(false); }, 1200);
    }
  });

  peer.on('connection', function (c) {
    if (!remoteId) remoteId = c.peer;
    setupChat(c);
  });

  peer.on('disconnected', function () {
    setStatus('⚠️ সংযোগ বিচ্ছিন্ন — পুনঃসংযোগ হচ্ছে…', 'err');
    try { peer.reconnect(); } catch (e) {}
  });

  peer.on('error', function (err) {
    if (!err) return;
    console.warn('peer error', err.type);
    if (err.type === 'peer-unavailable') {
      toast('😕 বন্ধুকে পাওয়া যাচ্ছে না — সে অ্যাপ খুলেছে কিনা দেখুন');
      if (currentCall && !everConnected) cleanupCall('বন্ধুকে পাওয়া যাচ্ছে না');
      else setStatus('বন্ধু অফলাইন — লিংক পাঠিয়ে অপেক্ষা করুন', 'err');
    } else if (err.type === 'unavailable-id') {
      try { peer.destroy(); } catch (e) {}
      initPeer();
    } else if (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error' || err.type === 'socket-closed') {
      setStatus('⚠️ নেটওয়ার্ক সমস্যা — ইন্টারনেট চেক করুন', 'err');
    }
  });
}

/* ---------- বোতাম ইভেন্ট ---------- */
els.copyLinkBtn.addEventListener('click', function () {
  if (!myId) { toast('⏳ কোড তৈরি হচ্ছে… একটু অপেক্ষা করুন'); return; }
  copyText(shareLink(), '✅ লিংক কপি হয়েছে! বন্ধুকে পাঠিয়ে দিন');
});
els.copyLinkBtn2.addEventListener('click', function () {
  if (!myId) { toast('⏳ কোড তৈরি হচ্ছে…'); return; }
  copyText(shareLink(), '✅ নতুন মিটিং লিংক কপি হয়েছে!');
});
els.copyCodeBtn.addEventListener('click', function () {
  if (!myId) { toast('⏳ কোড তৈরি হচ্ছে…'); return; }
  copyText(myId, '✅ আপনার কোড কপি হয়েছে!');
});
els.whatsappBtn.addEventListener('click', function () {
  if (!myId) { toast('⏳ কোড তৈরি হচ্ছে… একটু অপেক্ষা করুন'); return; }
  var text = encodeURIComponent('আমার সাথে FreeCall PRO-তে ফ্রি এইচডি কল করুন 👇\n' + shareLink());
  window.open('https://wa.me/?text=' + text, '_blank');
});
els.videoCallBtn.addEventListener('click', function () { startOutgoing(true); });
els.voiceCallBtn.addEventListener('click', function () { startOutgoing(false); });
els.joinVideoBtn.addEventListener('click', function () { els.friendCode.value = joinTarget; startOutgoing(true); });
els.joinVoiceBtn.addEventListener('click', function () { els.friendCode.value = joinTarget; startOutgoing(false); });

els.previewToggleBtn.addEventListener('click', function () {
  if (previewOn) {
    stopLocalTracks();
    setPreviewUI(false);
    refreshMuteUI();
    toast('ক্যামেরা বন্ধ করা হয়েছে');
  } else {
    ensureStream(true).then(function (s) {
      setPreviewUI(true); startMeter(s); enumerateDevices(); refreshMuteUI();
      toast('👁️ প্রিভিউ চালু — নাম লিখে মাইক টেস্ট করুন');
    }).catch(mediaError);
  }
});
els.previewMuteBtn.addEventListener('click', toggleMute);

els.myName.addEventListener('input', function () {
  store.set('fc_name', els.myName.value);
  updateNameChip();
});
els.soundToggle.addEventListener('change', function () {
  store.set('fc_sound', els.soundToggle.checked);
  if (!els.soundToggle.checked) stopRing();
});
els.camSelect.addEventListener('change', function () {
  camId = els.camSelect.value; store.set('fc_cam', camId);
  if (previewOn && !inCall) restartPreview();
  else if (inCall) toast('নতুন ক্যামেরা পরের কলে প্রযোজ্য হবে');
});
els.micSelect.addEventListener('change', function () {
  micId = els.micSelect.value; store.set('fc_mic', micId);
  if (previewOn && !inCall) restartPreview();
  else if (inCall) toast('নতুন মাইক পরের কলে প্রযোজ্য হবে');
});
els.qualitySelect.addEventListener('change', function () {
  store.set('fc_quality', els.qualitySelect.value);
  if (previewOn && !inCall) restartPreview();
  else if (inCall) toast('নতুন কোয়ালিটি পরের কলে প্রযোজ্য হবে');
});
els.clearHistoryBtn.addEventListener('click', function () {
  store.set('fc_history', []);
  renderHistory();
  toast('ইতিহাস মোছা হয়েছে');
});

function acceptCall(wantVideo) {
  if (!pendingCall) return;
  stopRing();
  els.incomingOverlay.classList.add('hidden');
  var call = pendingCall;
  ensureStream(wantVideo !== false).then(function (stream) {
    refreshMuteUI(); refreshVideoUI();
    resetChatUI();
    showCallView(true);
    els.callingText.textContent = 'সংযুক্ত হচ্ছে…';
    call.answer(stream);
    setupCall(call);
    openChat(call.peer);
    pendingCall = null;
  }).catch(function (err) {
    mediaError(err);
    els.incomingOverlay.classList.remove('hidden');
    startRing();
  });
}
els.acceptBtn.addEventListener('click', function () { acceptCall(true); });
els.rejectBtn.addEventListener('click', function () {
  stopRing();
  els.incomingOverlay.classList.add('hidden');
  if (pendingCall) { try { pendingCall.close(); } catch (e) {} pendingCall = null; }
  remoteName = '';
  toast('কল প্রত্যাখ্যান করা হয়েছে');
});

els.muteBtn.addEventListener('click', toggleMute);
els.videoBtn.addEventListener('click', toggleVideo);
els.screenBtn.addEventListener('click', toggleScreen);
els.recBtn.addEventListener('click', toggleRecording);
els.endBtn.addEventListener('click', function () { cleanupCall('কল শেষ করা হয়েছে'); });
els.reactBtn.addEventListener('click', function () {
  var open = els.reactionBar.classList.toggle('hidden') === false;
  els.reactBtn.classList.toggle('active', open);
});
els.reactionBar.querySelectorAll('button').forEach(function (b) {
  b.addEventListener('click', function () {
    var emoji = b.getAttribute('data-emoji');
    floatEmoji(emoji);
    sendData({ type: 'reaction', emoji: emoji });
  });
});
els.chatBtn.addEventListener('click', function () {
  setChatOpen(els.chatPanel.classList.contains('hidden'));
});
els.closeChatBtn.addEventListener('click', function () { setChatOpen(false); });
els.chatForm.addEventListener('submit', function (e) {
  e.preventDefault();
  var text = els.chatInput.value.trim();
  if (!text) return;
  if (sendData({ type: 'chat', text: text })) {
    addBubble(text, true);
    els.chatInput.value = '';
  } else toast('চ্যাট এখনো সংযুক্ত হয়নি');
});
els.fsBtn.addEventListener('click', function () {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (els.stage.requestFullscreen) els.stage.requestFullscreen().catch(function () { toast('ফুলস্ক্রিন পাওয়া যায়নি'); });
  } catch (e) { toast('ফুলস্ক্রিন পাওয়া যায়নি'); }
});
els.againBtn.addEventListener('click', function () {
  els.endOverlay.classList.add('hidden');
  if (lastCallCode) {
    els.friendCode.value = lastCallCode;
    startOutgoing(lastCallMode === 'video');
  }
});
els.homeBtn.addEventListener('click', function () { els.endOverlay.classList.add('hidden'); });

document.addEventListener('keydown', function (e) {
  var tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (!inCall) return;
  var k = (e.key || '').toLowerCase();
  if (k === 'm') toggleMute();
  else if (k === 'v') toggleVideo();
  else if (k === 'c') setChatOpen(els.chatPanel.classList.contains('hidden'));
});
window.addEventListener('offline', function () {
  setStatus('⚠️ ইন্টারনেট বন্ধ', 'err');
  if (inCall) toast('🌐 ইন্টারনেট সংযোগ নেই — কল বিচ্ছিন্ন হতে পারে');
});
window.addEventListener('online', function () {
  toast('🌐 ইন্টারনেট ফিরেছে');
  if (peer && peer.open && !inCall) setStatus('✅ প্রস্তুত — বন্ধুর কলের অপেক্ষায়…', 'ok');
});
window.addEventListener('beforeunload', function () {
  if (localStream) localStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
});
if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
  navigator.mediaDevices.addEventListener('devicechange', enumerateDevices);
}

/* ---------- অফলাইন মোড (ম্যানুয়াল সিগন্যালিং — নেট ছাড়া, একই Wi-Fi-তে) ---------- */
function encodeDesc(desc) {
  var bytes = new TextEncoder().encode(JSON.stringify(desc));
  var bin = '';
  bytes.forEach(function (b) { bin += String.fromCharCode(b); });
  return btoa(bin);
}
function decodeDesc(code) {
  var bin = atob((code || '').trim());
  var bytes = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return JSON.parse(new TextDecoder().decode(bytes));
}
function waitIce(pc, timeoutMs) {
  return new Promise(function (resolve) {
    if (pc.iceGatheringState === 'complete') { resolve(); return; }
    var t = setTimeout(resolve, timeoutMs || 4000);
    pc.addEventListener('icegatheringstatechange', function h() {
      if (pc.iceGatheringState === 'complete') {
        clearTimeout(t);
        pc.removeEventListener('icegatheringstatechange', h);
        resolve();
      }
    });
  });
}
function makeManualCall(pc, label) {
  var handlers = {};
  var call = {
    peerConnection: pc,
    peer: label || 'offline',
    on: function (ev, fn) { handlers[ev] = fn; },
    emit: function () {
      var ev = arguments[0];
      if (handlers[ev]) handlers[ev].apply(null, Array.prototype.slice.call(arguments, 1));
    },
    close: function () { try { pc.close(); } catch (e) {} }
  };
  pc.addEventListener('connectionstatechange', function () {
    if (pc.connectionState === 'failed' && inCall) call.emit('close');
  });
  return call;
}
function bindManualTracks(pc, call) {
  var assembled = null;
  pc.addEventListener('track', function (e) {
    if (!assembled) assembled = new MediaStream();
    if (e.streams && e.streams[0]) assembled = e.streams[0];
    else assembled.addTrack(e.track);
    remoteStream = assembled;
    call.emit('stream', assembled);
  });
}
async function createOfflineOffer() {
  if (manualPc) { toast('আগের অফলাইন সেটআপ চলছে — পেজ রিলোড করে আবার শুরু করুন'); return; }
  var wantVideo = els.offHostMode.value === 'video';
  try {
    var stream = await ensureStream(wantVideo);
    refreshMuteUI(); refreshVideoUI();
    var pc = new RTCPeerConnection({ iceServers: [] });
    manualPc = pc;
    stream.getTracks().forEach(function (t) { pc.addTrack(t, stream); });
    setupManualChannel(pc.createDataChannel('freecall-data'));
    var call = makeManualCall(pc, 'offline-guest');
    manualCall = call;
    bindManualTracks(pc, call);
    setupCall(call);
    await pc.setLocalDescription(await pc.createOffer());
    await waitIce(pc, 4000);
    els.offOfferOut.value = encodeDesc(pc.localDescription);
    remoteId = 'offline'; remoteName = 'অফলাইন অতিথি';
    callMode = wantVideo ? 'video' : 'voice'; callDirection = 'out';
    updateRemoteUI();
    toast('✅ অফার কোড তৈরি! বন্ধুকে SMS/ব্লুটুথে পাঠান');
    els.offOfferOut.focus(); els.offOfferOut.select();
  } catch (err) { console.error(err); mediaError(err); }
}
async function applyOfflineAnswer() {
  if (!manualPc || !manualCall) { toast('আগে অফার কোড তৈরি করুন'); return; }
  var code = els.offAnswerIn.value.trim();
  if (!code) { toast('বন্ধুর উত্তর কোড এখানে বসান'); return; }
  try {
    var desc = decodeDesc(code);
    resetChatUI();
    showCallView(true);
    els.callingText.textContent = 'সংযুক্ত হচ্ছে…';
    await manualPc.setRemoteDescription(desc);
    toast('✅ উত্তর যুক্ত হয়েছে — সংযোগ হচ্ছে…');
  } catch (err) {
    console.error(err);
    toast('❌ উত্তর কোডটি ঠিকমতো কপি হয়নি — আবার চেষ্টা করুন');
  }
}
async function createOfflineAnswer(wantVideo) {
  var code = els.offOfferIn.value.trim();
  if (!code) { toast('বন্ধুর অফার কোড এখানে বসান'); return; }
  if (manualPc) { toast('আগের অফলাইন সেটআপ চলছে — পেজ রিলোড করুন'); return; }
  try {
    var offer = decodeDesc(code);
    var stream = await ensureStream(wantVideo);
    refreshMuteUI(); refreshVideoUI();
    var pc = new RTCPeerConnection({ iceServers: [] });
    manualPc = pc;
    pc.addEventListener('datachannel', function (e) { setupManualChannel(e.channel); });
    stream.getTracks().forEach(function (t) { pc.addTrack(t, stream); });
    var call = makeManualCall(pc, 'offline-host');
    manualCall = call;
    bindManualTracks(pc, call);
    setupCall(call);
    await pc.setRemoteDescription(offer);
    await pc.setLocalDescription(await pc.createAnswer());
    await waitIce(pc, 4000);
    els.offAnswerOut.value = encodeDesc(pc.localDescription);
    remoteId = 'offline'; remoteName = 'অফলাইন হোস্ট';
    callMode = wantVideo ? 'video' : 'voice'; callDirection = 'in';
    updateRemoteUI();
    toast('✅ উত্তর তৈরি! কোডটি প্রথম ব্যক্তিকে পাঠান — সে যুক্ত করলেই এখানে কল শুরু হবে');
    els.offAnswerOut.focus(); els.offAnswerOut.select();
  } catch (err) {
    console.error(err);
    toast('❌ অফার কোডটি ঠিকমতো কপি হয়নি — আবার চেষ্টা করুন');
  }
}
els.offCreateOfferBtn.addEventListener('click', createOfflineOffer);
els.offApplyAnswerBtn.addEventListener('click', applyOfflineAnswer);
els.offAnswerVideoBtn.addEventListener('click', function () { createOfflineAnswer(true); });
els.offAnswerVoiceBtn.addEventListener('click', function () { createOfflineAnswer(false); });
els.offCopyOfferBtn.addEventListener('click', function () {
  if (!els.offOfferOut.value) { toast('আগে অফার কোড তৈরি করুন'); return; }
  copyText(els.offOfferOut.value, '✅ অফার কোড কপি হয়েছে — SMS/ব্লুটুথে পাঠান');
});
els.offCopyAnswerBtn.addEventListener('click', function () {
  if (!els.offAnswerOut.value) { toast('আগে উত্তর কোড তৈরি করুন'); return; }
  copyText(els.offAnswerOut.value, '✅ উত্তর কোড কপি হয়েছে — প্রথম ব্যক্তিকে পাঠান');
});

/* ---------- Gateway (মোবাইল নম্বরে কল) ---------- */
function onGatewayNumber(number) {
  els.gwIncomingNumber.textContent = number;
  els.gwIncomingBox.classList.remove('hidden');
  if (window.AndroidGateway) {
    try { AndroidGateway.dial(number); } catch (e) {}
    setTimeout(function () { try { AndroidGateway.setSpeaker(true); } catch (e) {} }, 1500);
    toast('📞 Gateway অটো-ডায়াল শুরু: ' + number);
  } else {
    els.gwHint.classList.remove('hidden');
    toast('📲 নম্বর এসেছে: ' + number + ' — "SIM দিয়ে ডায়াল করুন" চাপুন');
  }
}
function openTelDial(number) {
  if (!number) return;
  if (window.AndroidGateway) {
    try { AndroidGateway.dial(number); return; } catch (e) {}
  }
  window.location.href = 'tel:' + number;
}
async function startGatewayCall() {
  if (!peer || !peer.open) { toast('⏳ এখনো প্রস্তুত নয় — একটু অপেক্ষা করুন'); return; }
  if (inCall || currentCall) { toast('আগের কল চলছে — প্রথমে শেষ করুন'); return; }
  var code = parseCode(els.gwCode.value);
  var number = els.gwNumber.value.trim().replace(/[\s-]/g, '');
  if (!code) { toast('Gateway কোড দিন'); return; }
  if (!/^\+?[0-9]{7,15}$/.test(number)) { toast('সঠিক মোবাইল নম্বর দিন (যেমন 01XXXXXXXXX)'); return; }
  remoteId = code; remoteName = 'Gateway';
  callMode = 'voice'; callDirection = 'out';
  pendingGwNumber = number;
  gwTargetNumber = number;
  els.gwStatus.textContent = '📞 Gateway-তে কল করা হচ্ছে… নম্বর পাঠানো হয়েছে: ' + number;
  updateRemoteUI();
  resetChatUI();
  showCallView(true);
  els.callingText.textContent = 'Gateway-তে কল করা হচ্ছে…';
  try {
    var stream = await ensureStream(false);
    refreshMuteUI(); refreshVideoUI();
    var call = peer.call(code, stream);
    setupCall(call);
    openChat(code);
    if (conn && conn.open && pendingGwNumber) { sendData({ type: 'gw-dial', number: pendingGwNumber }); pendingGwNumber = ''; }
  } catch (err) { console.error(err); mediaError(err); backToLobby(); }
}
els.gwCallBtn.addEventListener('click', startGatewayCall);
els.gwDialBtn.addEventListener('click', function () { openTelDial(gwTargetNumber); });
els.gwHintDialBtn.addEventListener('click', function () { openTelDial(gwTargetNumber); });
els.gwCopyCodeBtn.addEventListener('click', function () {
  if (!myId) { toast('⏳ কোড তৈরি হচ্ছে…'); return; }
  copyText(myId, '✅ Gateway কোড কপি হয়েছে!');
});
els.openGatewayModeBtn.addEventListener('click', function () {
  if (confirm('এই ফোনটি Gateway হবে? পেজটি gateway mode-এ রিলোড হবে।')) {
    location.href = location.pathname + '?gateway=1';
  }
});

/* ---------- ইনিট ---------- */
els.myName.value = store.get('fc_name', '');
camId = store.get('fc_cam', '');
micId = store.get('fc_mic', '');
els.qualitySelect.value = store.get('fc_quality', '720');
els.soundToggle.checked = store.get('fc_sound', true);
if (new URLSearchParams(location.search).get('gateway') === '1') {
  gatewayMode = true;
  els.gatewayPanel.classList.remove('hidden');
  els.gwAutoAccept.checked = !!window.AndroidGateway;
}
renderHistory();
refreshMuteUI();
refreshVideoUI();
enumerateDevices();
initPeer();
