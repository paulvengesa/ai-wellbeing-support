function waitForFirebase(cb) {
  const i = setInterval(() => {
    if (window.Auth && window.FB) {
      clearInterval(i);
      cb();
    }
  }, 100);
}

waitForFirebase(() => {

  // ================= ELEMENTS =================
  const authSection = document.getElementById("authSection");
  const userStatus = document.getElementById("userStatus");
  const logoutBtn = document.getElementById("logoutBtn");

  const googleBtn = document.getElementById("googleLogin");
  const emailBtn = document.getElementById("emailLogin");
  const emailInput = document.getElementById("emailInput");
  const passwordInput = document.getElementById("passwordInput");

  const tabs = document.getElementById("tabs");
  const tabDashboard = document.getElementById("tabDashboard");
  const tabChat = document.getElementById("tabChat");

  const dashboardWrapper = document.getElementById("dashboardWrapper");
  const chatSection = document.getElementById("chatSection");
  const chatFooter = document.getElementById("chatFooter");
  const chatActions = document.getElementById("chatActions");

  const input = document.getElementById("userInput");
  const sendBtn = document.getElementById("sendBtn");
  const clearChatBtn = document.getElementById("clearChatBtn");
  const undoChatBtn = document.getElementById("undoChatBtn");

  let currentUser = null;
  let unsubscribeChatListener = null;
  let unsubscribeMoodListener = null;
  let moodChart = null;
  let lastDeletedChats = [];

  // ================= AUTH =================
  googleBtn.onclick = () =>
    Auth.signInWithPopup(Auth.auth, Auth.googleProvider);

  emailBtn.onclick = async () => {
    try {
      await Auth.signInWithEmailAndPassword(
        Auth.auth,
        emailInput.value,
        passwordInput.value
      );
    } catch {
      await Auth.createUserWithEmailAndPassword(
        Auth.auth,
        emailInput.value,
        passwordInput.value
      );
    }
  };

  logoutBtn.onclick = () => Auth.signOut(Auth.auth);

  // ================= AUTH STATE =================
  Auth.onAuthStateChanged(Auth.auth, user => {
    if (user) {
      currentUser = user;
      userStatus.textContent = `Logged in as: ${user.email}`;

      authSection.classList.add("hidden");
      logoutBtn.classList.remove("hidden");
      tabs.classList.remove("hidden");
      dashboardWrapper.classList.remove("hidden");

      chatSection.classList.add("hidden");
      chatFooter.classList.add("hidden");
      chatActions.classList.add("hidden");

      startChatListener();
      startMoodChartListener();

    } else {
      currentUser = null;
      userStatus.textContent = "Not logged in";

      authSection.classList.remove("hidden");
      logoutBtn.classList.add("hidden");
      tabs.classList.add("hidden");
      dashboardWrapper.classList.add("hidden");
      chatSection.classList.add("hidden");
      chatFooter.classList.add("hidden");
      chatActions.classList.add("hidden");

      stopChatListener();
      stopMoodChartListener();
      chatSection.innerHTML = "";
    }
  });

  // ================= TABS =================
  tabDashboard.onclick = () => {
    tabDashboard.classList.add("active");
    tabChat.classList.remove("active");
    dashboardWrapper.classList.remove("hidden");
    chatSection.classList.add("hidden");
    chatFooter.classList.add("hidden");
    chatActions.classList.add("hidden");
  };

  tabChat.onclick = () => {
    tabChat.classList.add("active");
    tabDashboard.classList.remove("active");
    dashboardWrapper.classList.add("hidden");
    chatSection.classList.remove("hidden");
    chatFooter.classList.remove("hidden");
    chatActions.classList.remove("hidden");
    input.focus();
  };

  // ================= CHAT =================
  sendBtn.onclick = sendMessage;
  input.addEventListener("keydown", e => e.key === "Enter" && sendMessage());

  function addMessage(text, sender) {
    const div = document.createElement("div");
    div.className = `msg ${sender}-msg`;
    div.textContent = text;
    chatSection.appendChild(div);
    chatSection.scrollTop = chatSection.scrollHeight;
  }

  function sendMessage() {
    if (!currentUser || !input.value.trim()) return;

    const text = input.value.trim();
    input.value = "";
    addMessage(text, "user");

    fetch("http://localhost:3000/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text })
    })
      .then(res => res.json())
      .then(data => {
        addMessage(data.reply, "bot");
        FB.addDoc(
          FB.collection(FB.db, "users", currentUser.uid, "chatHistory"),
          { userMessage: text, botReply: data.reply, timestamp: Date.now() }
        );
      });
  }

  function stopChatListener() {
    if (unsubscribeChatListener) unsubscribeChatListener();
  }

  function startChatListener() {
    stopChatListener();
    const ref = FB.collection(FB.db, "users", currentUser.uid, "chatHistory");
    const q = FB.query(ref, FB.orderBy("timestamp", "asc"));

    unsubscribeChatListener = FB.onSnapshot(q, snap => {
      chatSection.innerHTML = "";
      if (snap.empty) {
        addMessage("Hi! I'm here to support you 💛", "bot");
        return;
      }
      snap.forEach(d => {
        const c = d.data();
        addMessage(c.userMessage, "user");
        addMessage(c.botReply, "bot");
      });
    });
  }

  // ================= MOODS =================
  document.querySelectorAll(".moods button").forEach(btn => {
    btn.onclick = async () => {
      if (!currentUser) return;

      const mood = btn.dataset.mood;

      await FB.addDoc(
        FB.collection(FB.db, "moods"),
        { uid: currentUser.uid, mood, timestamp: Date.now() }
      );

      tabChat.click();
      addMessage(`I feel ${mood}`, "user");
      addMessage("Thanks for sharing 💛 Want to talk about it?", "bot");
    };
  });

  // ================= MOOD CHART =================
  function startMoodChartListener() {
    stopMoodChartListener();

    const ref = FB.collection(FB.db, "moods");
    const q = FB.query(ref, FB.where("uid", "==", currentUser.uid));

    unsubscribeMoodListener = FB.onSnapshot(q, snap => {
      const counts = { happy: 0, neutral: 0, sad: 0, stressed: 0 };

      snap.forEach(d => counts[d.data().mood]++);

      const ctx = document.getElementById("moodChart");
      if (!ctx) return;

      if (moodChart) {
        moodChart.data.datasets[0].data = Object.values(counts);
        moodChart.update();
        return;
      }

      moodChart = new Chart(ctx, {
        type: "bar",
        data: {
          labels: ["Happy", "Neutral", "Sad", "Stressed"],
          datasets: [{
            label: "Your Mood History",
            data: Object.values(counts),
            backgroundColor: "#6a5cff"
          }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });
    });
  }

  function stopMoodChartListener() {
    if (unsubscribeMoodListener) unsubscribeMoodListener();
    if (moodChart) moodChart.destroy();
    moodChart = null;
  }

  // ================= CLEAR / UNDO =================
  clearChatBtn.onclick = async () => {
    const ref = FB.collection(FB.db, "users", currentUser.uid, "chatHistory");
    const snap = await FB.getDocs(ref);
    lastDeletedChats = snap.docs.map(d => d.data());

    const batch = FB.writeBatch(FB.db);
    snap.forEach(d => batch.delete(d.ref));
    await batch.commit();

    undoChatBtn.disabled = false;
    chatSection.innerHTML = "";
  };

  undoChatBtn.onclick = async () => {
    const ref = FB.collection(FB.db, "users", currentUser.uid, "chatHistory");
    for (const c of lastDeletedChats) await FB.addDoc(ref, c);
    lastDeletedChats = [];
    undoChatBtn.disabled = true;
  };

});
