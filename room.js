import { auth, authReady, db } from "./firebase.js";
import {
    deleteUser
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";
import {
    collection,
    addDoc,
    query,
    orderBy,
    limit,
    onSnapshot,
    serverTimestamp,
    doc,
    setDoc,
    updateDoc,
    deleteDoc,
    getDoc,
    getDocs
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";
/* =====================================
   STUDY GARDEN - ROOM.JS
   三間自習室 + GIF + 番茄鐘
===================================== */

// 1. 取得房間代碼
const params = new URLSearchParams(window.location.search);
const roomId = params.get("id");

// 2. 三間自習室資料
const roomData = {
    garden: {
        title: "🌸 花園自習室",
        description: "在溫暖的春日花園裡，和朋友一起專心學習。",
        theme: "garden-theme",
        studyTime: 25,
        breakTime: 5,
        chatEnabled: true,
      
music: {
    title: "Lie With Me - Anno Domini Beats",
    url: "assets/music/garden/Lie With Me - Anno Domini Beats.mp3"
},

      
        mode: "POMODORO 25/5"
    },

    night: {
        title: "🌙 深夜自習室",
        description: "在寧靜的夜晚，陪伴彼此完成學習目標。",
        theme: "night-theme",
        studyTime: 50,
        breakTime: 10,
        chatEnabled: true,
music: {
    title: "Eternal Light Vocal",
    url: "assets/music/night/mahbubjoarder-eternal-light-vocal-317362.mp3"
},

        mode: "DEEP FOCUS 50/10"
    },

    library: {
        title: "📚 秋日圖書館",
        description: "在溫暖的秋日圖書館，享受安靜的閱讀時光。",
        theme: "library-theme",
        studyTime: 45,
        breakTime: 15,
        chatEnabled: false,      
music: {
    title: "Sunday Rain - Cheel",
    url: "assets/music/library/Cheel - Sunday Rain.mp3"
},

       
        mode: "READING 45/15"
    }
};

// 3. 選擇目前房間

const roomCode = params.get("code")?.trim().toUpperCase();
const isPrivateRoom = roomId === "private" && Boolean(roomCode);

let currentRoom = {
    ...(roomData[roomId] || roomData.garden),
    ...(isPrivateRoom ? {
        title: "🔑 專屬自習室",
        description: "正在載入專屬自習室..."
    } : {})
};

const roomKey = isPrivateRoom
    ? roomCode
    : (roomData[roomId] ? roomId : "garden");
    // =====================================
// 初始化房間場景與主題
// =====================================

document.querySelector("#roomTitle").textContent =
    currentRoom.title;

document.querySelector("#roomDescription").textContent =
    currentRoom.description;

document.body.classList.remove(
    "garden-theme",
    "night-theme",
    "library-theme"
);

document.body.classList.add(
    currentRoom.theme || "garden-theme"
);

console.log("🌱 Room theme loaded:", currentRoom.theme);
// =====================================
// 取得目前登入的 Firebase 使用者
// =====================================

let currentUser;
let myName;
let activeMemberRef = null;
let membershipRemoved = false;
try {

    // Chờ Firebase kiểm tra tài khoản
    currentUser = await authReady;

    // Nếu chưa đăng nhập thì quay về trang chủ
    if (!currentUser) {
        alert("請先登入或以訪客身份進入！");
        window.location.replace("index.html");
        throw new Error("AUTH_REQUIRED");
    }

    // Lấy tên theo loại tài khoản
    if (currentUser.isAnonymous) {

        myName = localStorage.getItem("sgName") || "🌱 訪客";

    } else {

        myName =
            currentUser.displayName ||
            currentUser.email?.split("@")[0] ||
            "學習者";

    }

    console.log("Firebase 登入成功：", currentUser.uid);
    console.log("目前使用者名稱：", myName);

    // =====================================
    // Tiếp tục code cũ bên dưới
    // =====================================

    // 2. 取得房間資料
const roomRef = doc(db, "rooms", roomKey);
const roomSnapshot = await getDoc(roomRef);

if (isPrivateRoom) {

    if (
        !roomSnapshot.exists() ||
        roomSnapshot.data().isActive === false
    ) {
        throw new Error("找不到此房間或房間已關閉");
    }

    currentRoom.title = "🔑 " + roomSnapshot.data().name;
    currentRoom.description =
        "在專屬自習室裡，和朋友一起專心學習。";

    document.querySelector("#roomTitle").textContent =
        currentRoom.title;

    document.querySelector("#roomDescription").textContent =
        currentRoom.description;

} else if (!roomSnapshot.exists()) {

    await setDoc(roomRef, {
        creatorId: currentUser.uid,
        name: currentRoom.title,
        createdAt: serverTimestamp(),
        isActive: true
    });
}

    // 3. 加入房間成員
    const memberRef = doc(
        db,
        "rooms",
        roomKey,
        "members",
        currentUser.uid
    );
activeMemberRef = memberRef;
    const memberSnapshot = await getDoc(memberRef);

    if (memberSnapshot.exists()) {

        await updateDoc(memberRef, {
            displayName: myName,
            status: "studying",
            lastSeenAt: serverTimestamp()
        });

    } else {

        await setDoc(memberRef, {
            uid: currentUser.uid,
            displayName: myName,
            status: "studying",
            joinedAt: serverTimestamp(),
            lastSeenAt: serverTimestamp()
        });

    }

    console.log("🌱 已加入自習室！");

    // 4. 檢查房間人數
    const membersRef = collection(
        db,
        "rooms",
        roomKey,
        "members"
    );

    const membersSnapshot = await getDocs(membersRef);

    if (membersSnapshot.size > 5) {

        await deleteDoc(memberRef);

        alert("房間已滿，最多只能有 5 位成員！");

        window.location.href = "index.html";

        throw new Error("Study room is full");

    }

} catch (error) {


    console.error("Firebase Room Error:", error);

    if (error.message === "AUTH_REQUIRED") {
        throw error;
    }

    if (error.message !== "Study room is full") {
        alert("房間連線失敗，請檢查 Firebase Authentication 和 Firestore Rules。");
    }

    throw error;
}
/* =====================================
   15. WEBRTC GROUP VOICE CHAT
===================================== */

// =====================================
// STUDY GARDEN - LEAVE ROOM
// =====================================

const leaveRoomButton = document.createElement("button");

leaveRoomButton.type = "button";
leaveRoomButton.textContent = "🚪 離開房間";

Object.assign(leaveRoomButton.style, {
    position: "fixed",
    right: "24px",
    bottom: "24px",
    zIndex: "9999",
    padding: "12px 20px",
    border: "2px solid #315f45",
    borderRadius: "12px",
    background: "#315f45",
    color: "#ffffff",
    fontWeight: "700",
    cursor: "pointer",
    boxShadow: "0 4px 0 #a5c7a7"
});

document.body.appendChild(leaveRoomButton);

leaveRoomButton.addEventListener("click", async () => {

    const isGuest = currentUser.isAnonymous;

    const confirmed = confirm(
        isGuest
            ? "離開房間並刪除訪客帳號？"
            : "確定要離開目前的自習室嗎？"
    );

    if (!confirmed) return;

    leaveRoomButton.disabled = true;
    leaveRoomButton.textContent = "離開中...";

    try {

        if (activeMemberRef && !membershipRemoved) {
            await deleteDoc(activeMemberRef);
            membershipRemoved = true;
        }

        if (isGuest && auth.currentUser) {
            await deleteUser(auth.currentUser);

            localStorage.removeItem("sgName");
            localStorage.removeItem("sgRoomCode");

            console.log("🌱 訪客帳號已刪除！");
        }

        window.location.replace("./index.html");

    } catch (error) {

        console.error("Leave Room Error:", error);

        alert(
            membershipRemoved
                ? "已離開房間，但訪客帳號刪除失敗。請查看 Console。"
                : "離開房間失敗，請檢查 Firebase 權限。"
        );

        leaveRoomButton.disabled = false;
        leaveRoomButton.textContent = "🚪 離開房間";
    }
});

// =====================================
// REALTIME ROOM MEMBERS
// =====================================

const memberListElement = document.querySelector("#memberList");
const memberCountElement = document.querySelector("#memberCount");

const realtimeMembersRef = collection(
    db,
    "rooms",
    roomKey,
    "members"
);

// Theo dõi thành viên theo thời gian thực
const unsubscribeRoomMembers = onSnapshot(
    realtimeMembersRef,
    (snapshot) => {

        if (!memberListElement) return;

        memberListElement.innerHTML = "";

        const members = snapshot.docs;

        // Cập nhật số lượng thành viên
        if (memberCountElement) {
            memberCountElement.textContent =
                `${members.length} / 5`;
        }

        if (members.length === 0) {
            memberListElement.innerHTML =
                '<p class="empty-state">目前還沒有成員 🌱</p>';
            return;
        }

        members.forEach((memberDoc) => {

            const member = memberDoc.data();

            const item = document.createElement("div");
            item.className = "member-item";

            const avatar = document.createElement("div");
            avatar.className = "member-avatar";
            avatar.textContent =
                memberDoc.id === currentUser.uid ? "🌷" : "🌱";

            const info = document.createElement("div");
            info.className = "member-info";

            const name = document.createElement("div");
            name.className = "member-name";
            name.textContent =
                member.displayName || "學習者";

            const status = document.createElement("div");
            status.className = "member-status";
            status.textContent =
                memberDoc.id === currentUser.uid
                    ? "🌿 你目前在這裡"
                    : "📖 一起學習中";

            const onlineDot = document.createElement("span");
            onlineDot.className = "member-online";

            info.appendChild(name);
            info.appendChild(status);

            item.appendChild(avatar);
            item.appendChild(info);
            item.appendChild(onlineDot);

            memberListElement.appendChild(item);
        });

        console.log(
            "🌱 房間成員更新：",
            members.length
        );
    },
    (error) => {
        console.error("Room Members Error:", error);

        if (memberListElement) {
            memberListElement.textContent =
                "無法載入房間成員，請檢查連線。";
        }
    }
);




// 6. 顯示不同房間 GIF
const roomGif = document.querySelector("#roomGif");

if (roomGif) {
    roomGif.src = currentRoom.gif;
    roomGif.alt = currentRoom.title;

    roomGif.onerror = function () {
        console.error("找不到 GIF 圖片：", currentRoom.gif);
        roomGif.alt = "GIF 載入失敗，請檢查 images 資料夾";
    };
}

// 7. 番茄鐘設定
const timerDisplay = document.querySelector("#timer");
const timerTip = document.querySelector(".timer-tip");
const timerMode = document.querySelector("#timerMode");

const focusInput = document.querySelector("#focusMinutes");
const breakInput = document.querySelector("#breakMinutes");
// Custom plus / minus buttons
document.querySelectorAll(".time-step-buttons button")
    .forEach(button => {
        button.addEventListener("click", () => {
            const target = document.getElementById(button.dataset.target);
            const step = Number(button.dataset.step);

            const min = Number(target.min);
            const max = Number(target.max);
            const current = Number(target.value) || min;

            target.value = Math.max(
                min,
                Math.min(max, current + step)
            );

            target.dispatchEvent(new Event("change", {
                bubbles: true
            }));
        });
    });
const applyButton = document.querySelector("#applyTime");

const startButton = document.querySelector("#startTimer");
const pauseButton = document.querySelector("#pauseTimer");
const resetButton = document.querySelector("#resetTimer");

let focusMinutes = currentRoom.studyTime;
let breakMinutes = currentRoom.breakTime;

let remainingTime = focusMinutes * 60;
let timerInterval = null;
let isBreak = false;

function updateTimer() {
    const minutes = Math.floor(remainingTime / 60);
    const seconds = remainingTime % 60;

    timerDisplay.textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function updateTimerMode() {
    if (isBreak) {
        timerMode.textContent = "BREAK TIME";
        timerTip.textContent =
            `休息 ${breakMinutes} 分鐘，放鬆一下吧！🌷`;
    } else {
        timerMode.textContent =
            `FOCUS ${focusMinutes}/${breakMinutes}`;

        timerTip.textContent =
            `專心學習 ${focusMinutes} 分鐘，完成後休息 ${breakMinutes} 分鐘。`;
    }
}

// 初始化時間
focusInput.value = focusMinutes;
breakInput.value = breakMinutes;

if (timerMode) {
    timerMode.textContent = currentRoom.mode;
}

updateTimer();
updateTimerMode();

// 8. 自訂學習與休息時間
applyButton.addEventListener("click", function () {
    const newFocus = Number(focusInput.value);
    const newBreak = Number(breakInput.value);

    if (
        !Number.isInteger(newFocus) ||
        !Number.isInteger(newBreak) ||
        newFocus < 1 ||
        newFocus > 120 ||
        newBreak < 1 ||
        newBreak > 30
    ) {
        alert("請輸入有效的時間！");
        return;
    }

    clearInterval(timerInterval);
    timerInterval = null;

    focusMinutes = newFocus;
    breakMinutes = newBreak;
    isBreak = false;

    remainingTime = focusMinutes * 60;

    updateTimer();
    updateTimerMode();

    alert("時間設定成功！🌱");
});

// 9. 開始倒數
startButton.addEventListener("click", function () {
    if (timerInterval !== null) return;

    timerInterval = setInterval(function () {
        if (remainingTime > 0) {
            remainingTime--;
            updateTimer();
            return;
        }

        clearInterval(timerInterval);
        timerInterval = null;

        if (!isBreak) {
            // 學習結束，自動進入休息
            isBreak = true;
            remainingTime = breakMinutes * 60;

            updateTimer();
            updateTimerMode();

            alert("學習時間結束！現在開始休息吧！🌷");

            // 自動開始休息倒數
            startTimerAgain();

        } else {
            // 休息結束
            isBreak = false;
            remainingTime = focusMinutes * 60;

            updateTimer();
            updateTimerMode();

            alert("休息結束！準備開始下一輪學習吧！🌱");
        }

    }, 1000);
});

function startTimerAgain() {
    if (timerInterval !== null) return;

    timerInterval = setInterval(function () {
        if (remainingTime > 0) {
            remainingTime--;
            updateTimer();
            return;
        }

        clearInterval(timerInterval);
        timerInterval = null;

        isBreak = false;
        remainingTime = focusMinutes * 60;

        updateTimer();
        updateTimerMode();

        alert("休息結束！準備開始下一輪學習吧！🌱");
    }, 1000);
}

// 10. 暫停
pauseButton.addEventListener("click", function () {
    clearInterval(timerInterval);
    timerInterval = null;
});

// 11. 重設
resetButton.addEventListener("click", function () {
    clearInterval(timerInterval);
    timerInterval = null;

    isBreak = false;
    remainingTime = focusMinutes * 60;

    updateTimer();
    updateTimerMode();
});

// 12. 聊天室 (Firestore realtime)
const chatForm = document.querySelector("#chatForm");
const chatInput = document.querySelector("#chatInput");
const chatMessages = document.querySelector("#chatMessages");



if (!currentRoom.chatEnabled) {
    chatInput.disabled = true;
    chatForm.querySelector("button").disabled = true;
    chatInput.placeholder = "靜謐圖書館：專心學習模式";
    chatMessages.innerHTML =
        '<div class="system-message">📚 這裡是安靜學習空間，請專心完成學習目標。</div>';
} else {
    
    const messagesRef = collection(db, "rooms", roomKey, "messages");

   
// 即時接收訊息
const q = query(messagesRef, orderBy("createdAt"), limit(50));

onSnapshot(q, function (snapshot) {
    chatMessages.innerHTML = "";

    snapshot.forEach(function (doc) {
        const data = doc.data();

        const isMine =
            data.senderId &&
            auth.currentUser &&
            data.senderId === auth.currentUser.uid;

        const message = document.createElement("div");
        message.classList.add("chat-message");

        message.classList.add(
            isMine ? "own-message" : "other-message"
        );

        const bubble = document.createElement("div");
        bubble.classList.add("message-bubble");

        const sender = document.createElement("div");
        sender.classList.add("message-sender");
        sender.textContent = isMine ? "我" : (data.name || "學習者");

        const content = document.createElement("div");
        content.classList.add("message-text");
        content.textContent = data.text || "";

        bubble.appendChild(sender);
        bubble.appendChild(content);
        message.appendChild(bubble);

        chatMessages.appendChild(message);
    });

    chatMessages.scrollTop = chatMessages.scrollHeight;
});


    // 傳送訊息
chatForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const text = chatInput.value.trim();
    if (text === "") return;

    chatInput.value = "";

    try {
       await addDoc(messagesRef, {
    name: myName,
    senderId: auth.currentUser.uid,
    text: text.slice(0, 300),
    createdAt: serverTimestamp()
});
    } catch (err) {
        console.error("傳送失敗：", err);
    }
});

}

/* =====================================
   13. STUDY GARDEN MP3 MUSIC PLAYER
===================================== */

/* =====================================
   13. STUDY GARDEN MP3 MUSIC PLAYER
===================================== */

const musicPlayer = document.querySelector("#musicPlayer");
const songTitle = document.querySelector("#songTitle");
const musicStatus = document.querySelector("#musicStatus");

const playMusicBtn = document.querySelector("#playMusic");
const prevSongBtn = document.querySelector("#prevSong");
const nextSongBtn = document.querySelector("#nextSong");

const progressBar = document.querySelector("#musicProgress");
const currentTimeText = document.querySelector("#currentTime");
const durationText = document.querySelector("#duration");
const volumeBar = document.querySelector("#musicVolume");
const coverIcon = document.querySelector("#musicCoverIcon");

if (musicPlayer && currentRoom.music) {

    // 載入目前房間音樂
    songTitle.textContent = currentRoom.music.title;
    musicPlayer.src = encodeURI(currentRoom.music.url);
    musicPlayer.volume = 0.7;
    musicPlayer.load();

    // 房間封面
    const roomIcons = {
        garden: "🌸",
        night: "🌙",
        library: "📚"
    };

    coverIcon.textContent = roomIcons[roomId] || "🌱";

    // 時間格式
    function formatTime(seconds) {
        if (!Number.isFinite(seconds)) return "0:00";

        const min = Math.floor(seconds / 60);
        const sec = Math.floor(seconds % 60);

        return `${min}:${String(sec).padStart(2, "0")}`;
    }

    // 播放 / 暫停
    playMusicBtn.addEventListener("click", async () => {
        if (musicPlayer.paused) {
            try {
                await musicPlayer.play();
                musicStatus.textContent = "🎵 正在播放音樂...";
            } catch (error) {
                console.error(error);
                musicStatus.textContent = "⚠️ 播放失敗，請檢查 MP3 路徑。";
            }
        } else {
            musicPlayer.pause();
            musicStatus.textContent = "⏸ 音樂已暫停";
        }
    });

    // 播放狀態
    musicPlayer.addEventListener("play", () => {
        playMusicBtn.textContent = "Ⅱ";
        musicStatus.textContent = "🎵 正在播放音樂...";
    });

    musicPlayer.addEventListener("pause", () => {
        playMusicBtn.textContent = "▶";
    });

    // 載入音樂時間
    musicPlayer.addEventListener("loadedmetadata", () => {
        durationText.textContent = formatTime(musicPlayer.duration);
    });

    // 更新進度條
    musicPlayer.addEventListener("timeupdate", () => {
        if (!Number.isFinite(musicPlayer.duration)) return;

        progressBar.value =
            (musicPlayer.currentTime / musicPlayer.duration) * 100;

        currentTimeText.textContent =
            formatTime(musicPlayer.currentTime);
    });

    // 拖曳進度條
    progressBar.addEventListener("input", () => {
        if (Number.isFinite(musicPlayer.duration)) {
            musicPlayer.currentTime =
                (progressBar.value / 100) * musicPlayer.duration;
        }
    });

    // 音量調整
    volumeBar.addEventListener("input", () => {
        musicPlayer.volume = Number(volumeBar.value);
    });

    // 上一首：目前每個房間只有一首，重新播放
    prevSongBtn.addEventListener("click", () => {
        musicPlayer.currentTime = 0;
        musicPlayer.play().catch(console.error);
    });

    // 下一首：目前每個房間只有一首，重新播放
    nextSongBtn.addEventListener("click", () => {
        musicPlayer.currentTime = 0;
        musicPlayer.play().catch(console.error);
    });

    // 播放完成
    musicPlayer.addEventListener("ended", () => {
        playMusicBtn.textContent = "▶";
        musicStatus.textContent = "🌷 音樂播放完成！";
    });

    // 載入失敗
    musicPlayer.addEventListener("error", () => {
        musicStatus.textContent =
            "⚠️ 音樂載入失敗，請檢查 MP3 檔案路徑。";

        console.error("MP3 Error:", musicPlayer.src);
    });

    console.log("🎵 Music loaded:", currentRoom.music.url);
}


// 14. 學習模式按鈕
document.querySelector("#soloBtn").addEventListener("click", function () {
    alert("已選擇個人學習模式！");
});

document.querySelector("#groupBtn").addEventListener("click", function () {
    alert("已選擇一起學習模式！");
});
document.querySelector("#groupBtn").addEventListener("click", function () {
    alert("已選擇一起學習模式！");
});