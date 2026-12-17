
// STUDY GARDEN - APP.JS

import { auth, authReady, db } from "./firebase.js";

import {
    doc,
    setDoc,
    getDoc,
    updateDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

// =====================================
// 1. KHỞI TẠO NGƯỜI DÙNG ẨN DANH
// =====================================

let currentUser = null;

try {
    currentUser = await authReady;
    console.log("Study Garden UID:", currentUser.uid);
} catch (error) {
    console.error("Anonymous login failed:", error);
    alert("Firebase 登入失敗，請稍後再試。");
}

// =====================================
// 2. KHÁM PHÁ PHÒNG HỌC
// =====================================

document.querySelector(".primary-btn")?.addEventListener("click", function () {
    document.querySelector("#rooms")?.scrollIntoView({
        behavior: "smooth"
    });
});

// =====================================
// 3. BA PHÒNG MẶC ĐỊNH
// =====================================

const roomLinks = {
    "靜謐圖書館": "library",
    "秋日圖書館": "library",
    "花園自習室": "garden",
    "深夜自習室": "night"
};

document.querySelectorAll(".room-card").forEach(card => {

    const button = card.querySelector("button");

    button?.addEventListener("click", function () {

        const roomName = card.querySelector("h3")?.textContent
            .replace(/^[^\p{L}\p{N}]+/u, "")
            .trim();

        const roomId = roomLinks[roomName];

        if (roomId) {
            window.location.href = `room.html?id=${roomId}`;
        }
    });
});

// =====================================
// 4. TẠO MÃ PHÒNG NGẪU NHIÊN
// =====================================

function generateRoomCode() {

    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    let code = "";

    for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }

    return code;
}

// =====================================
// 5. TẠO PHÒNG RIÊNG
// =====================================

/* =====================================
   5. TẠO PHÒNG RIÊNG - MODAL
===================================== */

const createRoomButton = document.querySelector(".create-room-btn");

const createRoomModal = document.querySelector("#createRoomModal");
const createRoomName = document.querySelector("#createRoomName");
const createRoomMessage = document.querySelector("#createRoomMessage");

const confirmCreateRoom = document.querySelector("#confirmCreateRoom");
const cancelCreateRoom = document.querySelector("#cancelCreateRoom");
const createRoomClose = document.querySelector("#createRoomClose");
const createRoomOverlay = document.querySelector("#createRoomOverlay");

// Mở cửa sổ
function showCreateRoomModal() {
    createRoomModal.classList.add("show");
    createRoomModal.setAttribute("aria-hidden", "false");

    createRoomName.value = "";
    createRoomMessage.textContent = "";

    setTimeout(() => createRoomName.focus(), 100);
}

// Đóng cửa sổ
function hideCreateRoomModal() {
    createRoomModal.classList.remove("show");
    createRoomModal.setAttribute("aria-hidden", "true");
}

createRoomButton?.addEventListener("click", showCreateRoomModal);

cancelCreateRoom?.addEventListener("click", hideCreateRoomModal);
createRoomClose?.addEventListener("click", hideCreateRoomModal);
createRoomOverlay?.addEventListener("click", hideCreateRoomModal);

// Tạo phòng
async function handleCreateRoom() {

    if (!currentUser) {
        createRoomMessage.textContent =
            "Firebase 尚未登入，請重新整理頁面。";
        return;
    }

    const cleanName = createRoomName.value.trim();

    if (!cleanName) {
        createRoomMessage.textContent =
            "請輸入自習室名稱！";
        return;
    }

    if (cleanName.length > 60) {
        createRoomMessage.textContent =
            "房間名稱最多 60 個字！";
        return;
    }

    confirmCreateRoom.disabled = true;
    confirmCreateRoom.textContent = "建立中...";

    try {
        let roomCode = "";
        let roomCreated = false;

        for (let attempt = 0; attempt < 5; attempt++) {

            roomCode = generateRoomCode();

            const roomRef = doc(db, "rooms", roomCode);
            const existingRoom = await getDoc(roomRef);

            if (existingRoom.exists()) continue;

            await setDoc(roomRef, {
                creatorId: currentUser.uid,
                name: cleanName,
                createdAt: serverTimestamp(),
                isActive: true
            });

            const memberRef = doc(
                db,
                "rooms",
                roomCode,
                "members",
                currentUser.uid
            );

            await setDoc(memberRef, {
                uid: currentUser.uid,
                displayName: "🌱 訪客",
                status: "studying",
                joinedAt: serverTimestamp(),
                lastSeenAt: serverTimestamp()
            });

            roomCreated = true;
            break;
        }

        if (!roomCreated) {
            throw new Error("無法建立唯一房間代碼。");
        }

        localStorage.setItem("sgRoomCode", roomCode);

        // Hiển thị mã phòng vừa tạo
        createRoomMessage.style.color = "#426D50";
        createRoomMessage.textContent =
            `🌱 建立成功！房間代碼：${roomCode}`;

        confirmCreateRoom.textContent = "前往自習室";

        confirmCreateRoom.onclick = () => {
            window.location.href =
                `room.html?id=private&code=${encodeURIComponent(roomCode)}`;
        };

        // Lưu mã để chia sẻ với bạn bè
        console.log("Study Garden 房間代碼：", roomCode);

    } catch (error) {
        console.error("Create room error:", error);

        createRoomMessage.style.color = "#B45D4C";
        createRoomMessage.textContent =
            "建立失敗，請稍後再試。";

        confirmCreateRoom.disabled = false;
        confirmCreateRoom.textContent = "✨ 建立房間";
    }
}

confirmCreateRoom?.addEventListener("click", handleCreateRoom);

// Enter để tạo phòng
createRoomName?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        handleCreateRoom();
    }

    if (event.key === "Escape") {
        hideCreateRoomModal();
    }
});


// =====================================
// 6. THAM GIA PHÒNG BẰNG MÃ
// =====================================


// =====================================
// 6. THAM GIA PHÒNG BẰNG MÃ - MODAL
// =====================================

const joinRoomButton = document.querySelector("#joinRoomBtn");

const joinRoomModal = document.querySelector("#joinRoomModal");
const roomCodeInput = document.querySelector("#roomCodeInput");
const roomModalMessage = document.querySelector("#roomModalMessage");

const confirmJoinRoom = document.querySelector("#confirmJoinRoom");
const cancelJoinRoom = document.querySelector("#cancelJoinRoom");
const closeRoomModal = document.querySelector("#roomModalClose");
const roomModalOverlay = document.querySelector("#closeRoomModal");

// Mở cửa sổ nhập mã
function showJoinRoomModal() {
    if (!joinRoomModal) return;

    joinRoomModal.classList.add("show");
    joinRoomModal.setAttribute("aria-hidden", "false");

    roomModalMessage.textContent = "";
    roomCodeInput.value = "";

    setTimeout(() => roomCodeInput.focus(), 100);
}

// Đóng cửa sổ
function hideJoinRoomModal() {
    if (!joinRoomModal) return;

    joinRoomModal.classList.remove("show");
    joinRoomModal.setAttribute("aria-hidden", "true");
}

// Nút mở cửa sổ
joinRoomButton?.addEventListener("click", showJoinRoomModal);

// Các nút đóng
cancelJoinRoom?.addEventListener("click", hideJoinRoomModal);
closeRoomModal?.addEventListener("click", hideJoinRoomModal);
roomModalOverlay?.addEventListener("click", hideJoinRoomModal);

// Tự động viết hoa mã
roomCodeInput?.addEventListener("input", () => {
    roomCodeInput.value = roomCodeInput.value
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 6);
});

// Tham gia phòng
async function handleJoinRoom() {

    if (!currentUser) {
        roomModalMessage.textContent =
            "Firebase 登入失敗，請重新整理頁面。";
        return;
    }

    const code = roomCodeInput.value.trim().toUpperCase();

    if (!/^[A-Z0-9]{6}$/.test(code)) {
        roomModalMessage.textContent =
            "請輸入正確的 6 位數房間代碼。";
        return;
    }

    confirmJoinRoom.disabled = true;
    confirmJoinRoom.textContent = "加入中...";

    roomModalMessage.textContent = "";

    try {
        const roomRef = doc(db, "rooms", code);
        const roomSnapshot = await getDoc(roomRef);

        if (!roomSnapshot.exists()) {
            roomModalMessage.textContent =
                "找不到此房間，請確認房間代碼！";
            return;
        }

        if (roomSnapshot.data().isActive === false) {
            roomModalMessage.textContent =
                "此房間目前已關閉。";
            return;
        }

        const memberRef = doc(
            db,
            "rooms",
            code,
            "members",
            currentUser.uid
        );

        const memberSnapshot = await getDoc(memberRef);

        if (memberSnapshot.exists()) {
            await updateDoc(memberRef, {
                displayName: "🌱 訪客",
                status: "studying",
                lastSeenAt: serverTimestamp()
            });
        } else {
            await setDoc(memberRef, {
                uid: currentUser.uid,
                displayName: "🌱 訪客",
                status: "studying",
                joinedAt: serverTimestamp(),
                lastSeenAt: serverTimestamp()
            });
        }

        localStorage.setItem("sgRoomCode", code);

        roomModalMessage.textContent =
            "🌿 加入成功！正在前往自習室...";

        window.location.href =
            `room.html?id=private&code=${encodeURIComponent(code)}`;

    } catch (error) {
        console.error("Join room error:", error);

        roomModalMessage.textContent =
            "加入房間失敗，請稍後再試。";

    } finally {
        confirmJoinRoom.disabled = false;
        confirmJoinRoom.textContent = "🌱 加入房間";
    }
}

confirmJoinRoom?.addEventListener("click", handleJoinRoom);

// Nhấn Enter để tham gia
roomCodeInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        handleJoinRoom();
    }

    if (event.key === "Escape") {
        hideJoinRoomModal();
    }
});


// =====================================
// 7. ẨN NÚT ĐĂNG NHẬP / ĐĂNG KÝ
// =====================================

document.querySelector(".login-btn")?.remove();
document.querySelector(".signup-btn")?.remove();

console.log("🌱 Study Garden 已啟動！");
// =====================================
// STUDY GARDEN - 40 MOTIVATIONAL QUOTES
// =====================================

const motivationQuotes = [
    {
        zh: "努力以赴，本身就是一種成就。",
        vi: "Nỗ lực hết mình vốn dĩ đã là một thành tựu。"
    },
    {
        zh: "慢慢來也沒關係，只要沒有停下腳步。",
        vi: "Đi chậm một chút cũng không sao, miễn là bạn không dừng bước."
    },
    {
        zh: "今天的努力，會成為明天的力量。",
        vi: "Sự nỗ lực của hôm nay sẽ trở thành sức mạnh của ngày mai."
    },
    {
        zh: "你不需要一次做到完美，只需要每天進步一點點。",
        vi: "Bạn không cần phải hoàn hảo ngay lập tức, chỉ cần tiến bộ thêm một chút mỗi ngày."
    },
    {
        zh: "每一份不被人看見的堅持，都在悄悄為你發光。",
        vi: "Mỗi sự kiên trì thầm lặng không ai thấy đều đang lặng lẽ tỏa sáng vì bạn."
    },
    {
        zh: "種一棵樹最好的時間是十年前，其次是現在。",
        vi: "Thời điểm tốt nhất để trồng một cái cây là mười năm trước, tốt thứ hai là ngay bây giờ."
    },
    {
        zh: "把大目標拆成小步驟，一步一步就能走得很遠。",
        vi: "Hãy chia mục tiêu lớn thành những bước nhỏ, từng bước một bạn sẽ đi được rất xa."
    },
    {
        zh: "堅持不是因為容易，而是因為你值得更好的未來。",
        vi: "Kiên trì không phải vì mọi thứ dễ dàng, mà vì bạn xứng đáng với một tương lai tốt đẹp hơn."
    },
    {
        zh: "每一頁讀過的書，都會在關鍵時刻幫助你。",
        vi: "Mỗi trang sách bạn đã đọc đều sẽ giúp ích cho bạn vào những lúc quan trọng."
    },
    {
        zh: "專注當下這一題，你就已經離目標更近一步了。",
        vi: "Tập trung vào câu hỏi trước mắt, bạn đã tiến gần hơn một bước tới mục tiêu rồi."
    },
    {
        zh: "學習不是為了和別人比較，而是為了遇見更棒的自己。",
        vi: "Học tập không phải để so sánh với người khác, mà là để gặp gỡ phiên bản tuyệt vời hơn của chính mình."
    },
    {
        zh: "忘記了沒關係，再看一次就是加深印象的機會。",
        vi: "Quên rồi cũng không sao, xem lại một lần nữa chính là cơ hội để ghi nhớ sâu hơn."
    },
    {
        zh: "你的大腦正在默默整理知識，給它一點時間與耐心。",
        vi: "Bộ não của bạn đang âm thầm sắp xếp kiến thức, hãy cho nó một chút thời gian và sự kiên nhẫn."
    },
    {
        zh: "筆尖劃過紙張的聲音，是夢想正在發芽的聲音。",
        vi: "Tiếng ngòi bút lướt trên trang giấy chính là âm thanh của ước mơ đang nảy mầm."
    },
    {
        zh: "考場上真正重要的，是把你平時準備好的發揮出來。",
        vi: "Điều thực sự quan trọng trong phòng thi là phát huy hết những gì bạn đã chuẩn bị."
    },
    {
        zh: "今天的每一分鐘專注，都在為未來的自己減少焦慮。",
        vi: "Mỗi phút tập trung của hôm nay đều đang giúp giảm bớt lo âu cho bản thân bạn trong tương lai."
    },
    {
        zh: "累了就休息一下，但不要忘記自己的目標。",
        vi: "Mệt rồi thì nghỉ ngơi một chút nhé, nhưng đừng quên mục tiêu của mình."
    },
    {
        zh: "允許自己有狀態不好的時候，深呼吸，我們再重新開始。",
        vi: "Hãy cho phép bản thân có những lúc không ổn, hít thở sâu rồi chúng ta bắt đầu lại."
    },
    {
        zh: "你已經很努力了，今天先好好抱抱自己吧。",
        vi: "Bạn đã rất cố gắng rồi, hôm nay hãy tự ôm lấy chính mình thật ấm áp nhé."
    },
    {
        zh: "休息不是偷懶，是為了走更長遠的路。",
        vi: "Nghỉ ngơi không phải là lười biếng, mà là để chuẩn bị cho một chặng đường dài hơn."
    },
    {
        zh: "沒動力時，就先坐在書桌前五分鐘就好。",
        vi: "Khi mất động lực, chỉ cần ngồi vào bàn học trước 5 phút thôi là được."
    },
    {
        zh: "雲再厚，太陽也一直在背後等著放晴。",
        vi: "Dù mây có dày đến đâu, mặt trời vẫn luôn ở phía sau chờ ngày tỏa nắng."
    },
    {
        zh: "喝口水、伸個懶腰，讓緊繃的肩膀放鬆下來。",
        vi: "Uống một ngụm nước, vươn vai một cái và thả lỏng đôi vai đang căng cứng nhé."
    },
    {
        zh: "別對自己太苛刻，你正在用自己的速度成長。",
        vi: "Đừng quá khắt khe với bản thân, bạn đang trưởng thành theo tốc độ của riêng mình."
    },
    {
        zh: "相信自己，你比想像中還要強大。",
        vi: "Hãy tin vào chính mình, bạn mạnh mẽ hơn bạn tưởng rất nhiều."
    },
    {
        zh: "困難只是暫時的，但你學到的勇氣會陪你很久。",
        vi: "Khó khăn chỉ là tạm thời, nhưng sự dũng cảm bạn học được sẽ đồng hành cùng bạn rất lâu."
    },
    {
        zh: "不要因為一次跌倒，就否定前面走過的所有路。",
        vi: "Đừng vì một lần vấp ngã mà phủ nhận cả chặng đường bạn đã đi qua."
    },
    {
        zh: "你走過的每一步都算數，沒有任何努力是白費的。",
        vi: "Mỗi bước bạn đi qua đều có giá trị, không có nỗ lực nào là uổng phí cả."
    },
    {
        zh: "即使進度比別人慢，只要在往前走就是勝利。",
        vi: "Dù tiến độ có chậm hơn người khác, chỉ cần vẫn đang tiến về phía trước thì đó đã là chiến thắng."
    },
    {
        zh: "勇敢開始，就已經成功一半了。",
        vi: "Dũng cảm bắt đầu là bạn đã thành công một nửa rồi."
    },
    {
        zh: "別害怕犯錯，錯誤是通往進步最好的老師。",
        vi: "Đừng sợ mắc lỗi, sai lầm là người thầy tốt nhất dẫn lối đến sự tiến bộ."
    },
    {
        zh: "未來那個感謝現在自己的你，正在前方等著你。",
        vi: "Phiên bản tương lai biết ơn bạn của hiện tại đang chờ đợi bạn ở phía trước."
    },
    {
        zh: "太棒了！你又完成了一個專注的讀書回合！",
        vi: "Tuyệt vời lắm! Bạn vừa hoàn thành thêm một phiên học tập đầy tập trung!"
    },
    {
        zh: "給自己一個大大的讚，今天的你超厲害的。",
        vi: "Hãy tự thưởng cho mình một lời khen thật lớn, hôm nay bạn giỏi lắm."
    },
    {
        zh: "小任務達成！記得站起來活動一下，喝杯喜歡的水吧。",
        vi: "Nhiệm vụ nhỏ đã hoàn thành! Nhớ đứng dậy vận động và uống một cốc nước yêu thích nhé."
    },
    {
        zh: "看著清單一項項打勾，是不是很有成就感呢？",
        vi: "Nhìn từng mục trong danh sách được đánh dấu hoàn thành, có phải rất có cảm giác thành tựu không?"
    },
    {
        zh: "你守住了對自己的承諾，今天真是充實的一天！",
        vi: "Bạn đã giữ đúng lời hứa với bản thân, hôm nay quả là một ngày thật trọn vẹn!"
    },
    {
        zh: "任務完成！現在可以安心地享受屬於你的放鬆時間了。",
        vi: "Hoàn thành nhiệm vụ! Giờ bạn có thể yên tâm tận hưởng khoảng thời gian thư giãn của riêng mình rồi."
    },
    {
        zh: "每一次小小的完成，都在累積你對自己的信心。",
        vi: "Mỗi lần hoàn thành nho nhỏ đều đang tích lũy thêm sự tự tin vào chính bạn."
    },
    {
        zh: "辛苦啦！帶著這份滿足感，好好迎接接下來的美好時光吧。",
        vi: "Vất vả rồi! Hãy mang theo cảm giác hài lòng này để đón nhận những khoảnh khắc tuyệt vời tiếp theo nhé."
    }
];

// =====================================
// =====================================
// STUDY GARDEN - AUTO MOTIVATION SLIDESHOW
// =====================================

const motivationScreen = document.querySelector("#motivationScreen");

if (motivationScreen) {

    const chineseText = document.querySelector("#motivationChinese");
    const counter = document.querySelector("#motivationCounter");
    const progressBar = document.querySelector("#motivationProgressBar");

    const previousButton = document.querySelector("#motivationPrev");
    const nextButton = document.querySelector("#motivationNext");
    const toggleButton = document.querySelector("#motivationToggle");

    let quoteIndex = 0;
    let isPlaying = true;
    let quoteTimer = null;
    let animationTimer = null;

    // Hiển thị câu cổ vũ
    function renderQuote() {

        const quote = motivationQuotes[quoteIndex];

        motivationScreen.classList.add("changing");

        clearTimeout(animationTimer);

        animationTimer = setTimeout(() => {

            chineseText.textContent = quote.zh;

            counter.textContent =
                String(quoteIndex + 1).padStart(2, "0") +
                " / " +
                motivationQuotes.length;

            progressBar.style.width =
                ((quoteIndex + 1) / motivationQuotes.length * 100) + "%";

            motivationScreen.classList.remove("changing");

        }, 250);
    }

    // Chuyển câu
    function nextQuote() {
        quoteIndex = (quoteIndex + 1) % motivationQuotes.length;
        renderQuote();
    }

    function previousQuote() {
        quoteIndex =
            (quoteIndex - 1 + motivationQuotes.length) %
            motivationQuotes.length;

        renderQuote();
    }

    // Tự động chạy mỗi 6 giây
    function startSlideshow() {
        clearInterval(quoteTimer);

        quoteTimer = setInterval(() => {
            nextQuote();
        }, 6000);
    }

    // Nút câu trước
    previousButton?.addEventListener("click", () => {
        previousQuote();
        if (isPlaying) startSlideshow();
    });

    // Nút câu tiếp theo
    nextButton?.addEventListener("click", () => {
        nextQuote();
        if (isPlaying) startSlideshow();
    });

    // Tạm dừng / tiếp tục
    toggleButton?.addEventListener("click", () => {

        isPlaying = !isPlaying;

        if (isPlaying) {
            toggleButton.textContent = "Ⅱ 暫停輪播";
            startSlideshow();
        } else {
            clearInterval(quoteTimer);
            toggleButton.textContent = "▶ 繼續輪播";
        }
    });

    // Tự chạy ngay khi mở trang
    renderQuote();
    startSlideshow();

    console.log("🌻 40句學習鼓勵語已開始播放！");
}

    const chineseText = document.querySelector("#motivationChinese");
   
    const counter = document.querySelector("#motivationCounter");

    const progressBar = document.querySelector("#motivationProgressBar");

    const previousButton = document.querySelector("#motivationPrev");
    const nextButton = document.querySelector("#motivationNext");
    const toggleButton = document.querySelector("#motivationToggle");

    let quoteIndex = 0;
    let isPlaying = true;
    let quoteTimer = null;

    function renderQuote() {

        const quote = motivationQuotes[quoteIndex];

        motivationScreen.classList.add("changing");

        setTimeout(() => {

            chineseText.textContent = quote.zh;
          

            counter.textContent =
                String(quoteIndex + 1).padStart(2, "0") +
                " / " +
                motivationQuotes.length;

            progressBar.style.width =
                ((quoteIndex + 1) / motivationQuotes.length * 100) + "%";

            motivationScreen.classList.remove("changing");

        }, 180);
    }

    function nextQuote() {
        quoteIndex = (quoteIndex + 1) % motivationQuotes.length;
        renderQuote();
    }

    function previousQuote() {
        quoteIndex =
            (quoteIndex - 1 + motivationQuotes.length) %
            motivationQuotes.length;

        renderQuote();
    }

    function startQuoteTimer() {

        clearInterval(quoteTimer);

        quoteTimer = setInterval(() => {
            nextQuote();
        }, 5000);
    }

    previousButton.addEventListener("click", () => {
        previousQuote();

        if (isPlaying) startQuoteTimer();
    });

    nextButton.addEventListener("click", () => {
        nextQuote();

        if (isPlaying) startQuoteTimer();
    });

    toggleButton.addEventListener("click", () => {

        isPlaying = !isPlaying;

        if (isPlaying) {

            toggleButton.textContent = "Ⅱ 暫停輪播";
            startQuoteTimer();

        } else {

            clearInterval(quoteTimer);
            toggleButton.textContent = "▶ 繼續輪播";

        }
    });

    renderQuote();
    startQuoteTimer();