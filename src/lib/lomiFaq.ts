import { appRequestId } from "./lomiAppRequest";
import { asksForRemaining, resolveReference, resolveSelection } from "./viReference";
// ─────────────────────────────────────────────────────────────────────────────
// THƯ VIỆN HỎI – ĐÁP VỀ APP CỦA LOMI (viết lại 30/09 theo ý Kir: "Lomi trả lời được hết câu hỏi về app,
// không phụ thuộc Lovable") — chạy 100% trên máy, không gọi AI, không tốn credit.
// • Nội dung đối chiếu với CODE THẬT ngày 30/09 (claim_offer: PIN + mã hạn 2 giờ; quên mật khẩu cần
//   email + SĐT; điểm +1 mỗi lượt nhận ưu đãi; Membership 3 tháng miễn phí, gói 49.000đ/tháng sắp mở…).
//   App đổi tính năng thì sửa ở đây. Đường dẫn dạng /duong-dan tự thành link bấm được trong khung chat.
// • So khớp: cụm từ khoá (kw) + so từ (bỏ dấu, bỏ từ đệm, đồng nghĩa, chịu được gõ sai 1 ký tự).
//   Không chắc → Lomi gợi ý vài câu gần nhất để người dùng chọn (suggestFaqs) thay vì trả lời bừa.
// ─────────────────────────────────────────────────────────────────────────────

import { numWords } from "@/lib/viNumbers";
import { dangerOf } from "@/lib/lomiDanger";
import { cookTip } from "@/lib/lomiCookTips";
import { registerVi, VN } from "@/lib/viMatch";
import { APP, maskStrict } from "@/lib/lomiAccent";
import { VR, dropCorrected, dropNegated } from "@/lib/viMatch";
import { bizAct, bodyComplaint, otherOwner } from "@/lib/viAnalyze";
import { faqNearest } from "@/lib/lomiFaqSem";
import { offSenseMask, offSenseWords } from "@/lib/viSense";
import { lightStory } from "@/lib/viAnalyze";
export type FaqCat = "start" | "offers" | "explore" | "biz" | "quet" | "rides" | "chat" | "profile" | "account";
export type Faq = { id: string; cat: FaqCat; q: { vi: string; en: string }; a: { vi: string; en: string }; kw: string[] };

export const FAQ_CATS: { id: FaqCat; vi: string; en: string; emoji: string }[] = [
  { id: "start", vi: "Bắt đầu", en: "Getting started", emoji: "🌱" },
  { id: "offers", vi: "Ưu đãi", en: "Offers", emoji: "🎁" },
  { id: "explore", vi: "Khám phá", en: "Explore", emoji: "🔎" },
  { id: "biz", vi: "Doanh nghiệp", en: "Business", emoji: "🏪" },
  { id: "quet", vi: "Quẹt", en: "Swipe", emoji: "💘" },
  { id: "rides", vi: "Đưa đón", en: "Rides", emoji: "🛵" },
  { id: "chat", vi: "Tin nhắn & Cộng đồng", en: "Chat & Community", emoji: "💬" },
  { id: "profile", vi: "Hồ sơ", en: "Profile", emoji: "👤" },
  { id: "account", vi: "Tài khoản & Cài đặt", en: "Account & Settings", emoji: "⚙️" },
];

const F = (id: string, cat: FaqCat, qvi: string, qen: string, avi: string, aen: string, kw: string[]): Faq => ({
  id,
  cat,
  q: { vi: qvi, en: qen },
  a: { vi: avi, en: aen },
  kw,
});

export const BLOCK_EFFECTS = "Khi chặn:\n• Tin nhắn cũ **không tự xoá** — nhưng hai bên không nhắn, gọi, xem bài, thả tim hay bình luận gì được nữa\n• Theo dõi giữa hai người **tự gỡ** (cả hai chiều); bỏ chặn rồi muốn theo dõi lại thì bấm Theo dõi lại";

export const FAQS: Faq[] = [
  // ── Bắt đầu ──
  F("what", "start", "iLomi là gì?", "What is iLomi?",
    "iLomi là cộng đồng kết nối thành viên và doanh nghiệp địa phương 🌿\n• Khám phá quán, dịch vụ theo khu vực (/kham-pha)\n• Nhận ưu đãi dành riêng cho thành viên (/uu-dai)\n• Quẹt tìm bạn chơi game, làm quen, việc làm, trao đổi, mua bán (/quet)\n• Đặt xe, giao hàng với tài xế trong cộng đồng (/dua-don)\n• Chat theo khu vực và chủ đề ở Cộng đồng (/cong-dong)\n• Nhắn tin, gọi thoại/video, chat nhóm (/tin-nhan)",
    "iLomi is a community connecting members and local businesses 🌿\n• Explore places by area (/kham-pha)\n• Claim member-only offers (/uu-dai)\n• Swipe for gamers, friends, jobs, trades (/quet)\n• Rides & deliveries with community drivers (/dua-don)\n• Area/topic chat in Community (/cong-dong)\n• Messages, voice/video calls, group chats (/tin-nhan)",
    ["app nay la gi", "ilomi la gi", "i lomi la gi", "lien minh lien doanh la gi", "app dung de lam gi", "gioi thieu app", "app co gi", "tinh nang app", "what is this app"]),
  F("register", "start", "Đăng ký tài khoản thế nào?", "How do I sign up?",
    "Ở màn hình đầu bấm Tham gia ngay / Đăng ký, rồi điền:\n• Tên đăng nhập (3–20 ký tự: chữ thường, số, dấu _)\n• Họ tên, email, số điện thoại\n• Mật khẩu từ 6 ký tự, có cả chữ và số\n• Ngày sinh (cần đủ 18 tuổi)\nCó doanh nghiệp thì điền luôn thông tin doanh nghiệp ở bước sau. Hoặc bấm “Tiếp tục với Google”, rồi bổ sung tên đăng nhập, SĐT và ngày sinh. Đăng ký xong Ban quản trị sẽ duyệt tài khoản nha.",
    "Tap Join now / Sign up and fill in: username (3–20 chars: lowercase, digits, _), full name, email, phone, a password of 6+ characters with letters and numbers, and your birthday (18+). Business owners can add business info in the next step. Or use “Continue with Google” and then add a username, phone and birthday. Admins then review your account.",
    ["dang ky", "tao tai khoan", "lap tai khoan", "mo tai khoan", "dang ky the nao", "sign up", "register"]),
  F("google", "start", "Đăng nhập bằng Google được không?", "Can I log in with Google?",
    "Được nha! Ở màn đăng nhập bấm “Tiếp tục với Google”. Lần đầu app sẽ nhờ bạn chọn tên đăng nhập, nhập số điện thoại và ngày sinh để hoàn tất hồ sơ.",
    "Yes! Tap “Continue with Google” on the login screen. The first time, you'll pick a username and enter your phone and birthday to finish your profile.",
    ["dang nhap google", "tai khoan google", "gmail", "login google", "google", "dang ky bang gmail", "khong can mat khau", "khong can dat mat khau"]),
  F("approve", "start", "Sao tài khoản của mình đang chờ duyệt?", "Why is my account pending?",
    "Mỗi tài khoản mới đều được Ban quản trị duyệt tay để giữ cộng đồng an toàn, thường chỉ mất một lúc thôi. Trong lúc chờ bạn vẫn xem được Hồ sơ, Tin nhắn và Thông báo. Duyệt xong app sẽ báo cho bạn 🔔",
    "Every new account is reviewed by the admins to keep the community safe — usually quick. While waiting you can still use Profile, Messages and Notifications. You'll be notified once approved 🔔",
    ["cho duyet", "chua duoc duyet", "duyet tai khoan", "dang ky xong", "chua vao duoc app", "van chua vao duoc", "dang ky roi ma", "pending", "bao lau duoc duyet", "chua duyet", "doi duyet", "vo dung lien", "dung lien duoc", "dang ky xong la"]),
  F("age", "start", "Dưới 18 tuổi có dùng app được không?", "Can I use the app under 18?",
    "Chưa được bạn ơi. iLomi dành cho người từ đủ 18 tuổi trở lên. Ngày sinh chỉ dùng để kiểm tra tuổi, không hiển thị công khai.",
    "Sorry, iLomi is for people aged 18 and over. Your birthday is only used to check age and is never shown publicly.",
    ["18 tuoi", "du tuoi", "bao nhieu tuoi", "tre em", "hoc sinh", "vi thanh nien", "ngay sinh"]),
  F("free", "start", "Dùng app có mất phí không?", "Is the app free?",
    "Dùng app là miễn phí nha 💚\n• Tài khoản mới được duyệt có 3 tháng Membership miễn phí\n• Đặt xe: tài xế nhận 100% tiền cước, app không thu phí\n• Tip ủng hộ app hoàn toàn tự nguyện\nGói Membership trả phí (49.000đ/tháng) sẽ mở thanh toán sau, app sẽ báo trước.",
    "The app is free 💚 New approved accounts get 3 months of Membership free; drivers keep 100% of fares; tipping the app is optional. Paid Membership (49,000đ/month) will open later — you'll be notified.",
    ["mat phi", "tra phi", "mien phi", "co ton tien", "co mat tien", "thu phi", "free", "membership gia bao nhieu", "gia membership", "membership bao nhieu tien", "membership bao nhieu", "phi membership", "dong tien", "phai dong tien", "tai khoan moi co phai"]),
  F("membership", "start", "Membership là gì?", "What is Membership?",
    "Membership mở khoá quyền lợi thành viên:\n• Nhận ưu đãi từ doanh nghiệp\n• Quẹt không giới hạn (tài khoản thường 10 lượt/ngày)\n• Chủ doanh nghiệp đăng được ưu đãi mới\nTài khoản mới được duyệt có sẵn 3 tháng Membership miễn phí. Xem hạn ở Hồ sơ → ⋯ → Hồ sơ cá nhân (/ho-so?view=personal).",
    "Membership unlocks: claiming business offers, unlimited swipes (regular accounts: 10/day), and posting new offers for business owners. Newly approved accounts get 3 months free. Check your expiry in Profile → ⋯ → Personal profile (/ho-so?view=personal).",
    ["lam thanh vien", "tro thanh thanh vien", "len thanh vien", "dang ky thanh vien", "membership", "membership la gi", "hoi vien", "goi thanh vien", "quyen loi thanh vien", "dang ky membership", "han membership", "loi ich membership", "quyen loi membership", "membership co gi", "membership co loi ich"]),
  F("memberexp", "start", "Hết 3 tháng Membership miễn phí thì sao?", "What happens when my free Membership ends?",
    "Khi hết hạn thì:\n• Chưa nhận được ưu đãi mới\n• Quẹt còn 10 lượt/ngày\n• Chủ doanh nghiệp chưa đăng được ưu đãi mới (ưu đãi cũ vẫn chạy bình thường)\nGói 49.000đ/tháng đang chuẩn bị mở thanh toán, bạn theo dõi thông báo nha. Các tính năng khác vẫn dùng bình thường 😊",
    "When it ends you can't claim new offers, swipes drop to 10/day, and owners can't post new offers (existing ones keep running). The 49,000đ/month plan will open soon — watch for a notification. Everything else keeps working 😊",
    ["het han membership", "membership het han", "het 3 thang", "gia han", "gia han membership", "sau 3 thang", "mua membership", "49k", "49000", "thu tien", "tru tien", "tru 49", "bi tru tien", "tu dong tru", "thu tien ngay"]),
  F("points", "start", "Điểm và cấp bậc hoạt động thế nào?", "How do points and levels work?",
    "Mỗi lần bạn nhận ưu đãi được +1 điểm, và chủ doanh nghiệp đó cũng được +1 điểm 🎉 Đủ điểm sẽ lên hạng:\n🥉 Đồng 100 · 🥈 Bạc 500 · 🥇 Vàng 1.000 · 💠 Bạch kim 2.000 · 💎 Kim cương 5.000 · 👑 Huyền thoại 10.000\nBấm vào huy hiệu cạnh tên ở Hồ sơ để xem bảng bậc.",
    "Each offer you claim gives you +1 point, and the business owner +1 too 🎉 Tiers: 🥉 Bronze 100 · 🥈 Silver 500 · 🥇 Gold 1,000 · 💠 Platinum 2,000 · 💎 Diamond 5,000 · 👑 Legend 10,000. Tap the badge next to your name on Profile to see them.",
    ["diem", "tich diem", "diem thuong", "cap bac", "len hang", "len cap", "huy hieu", "hang dong", "hang bac", "hang vang", "kim cuong", "huyen thoai", "points", "level"]),
  F("install", "start", "Cài app lên màn hình điện thoại thế nào?", "How do I install the app?",
    "• Android (Chrome): Hồ sơ → ⋯ → Cài đặt → Cài app ra màn hình chính, hoặc menu ⋮ của trình duyệt → Thêm vào màn hình chính.\n• iPhone (Safari): bấm nút Chia sẻ ⬆️ → Thêm vào MH chính.\nCài xong app mở toàn màn hình và nhận được thông báo như app thường.",
    "• Android (Chrome): Profile → ⋯ → Settings → Install app, or browser menu ⋮ → Add to Home screen.\n• iPhone (Safari): tap Share ⬆️ → Add to Home Screen.\nOnce installed it opens full-screen and can receive notifications.",
    ["cai app", "cai dat app", "tai app", "man hinh chinh", "install", "them vao man hinh", "tai ung dung", "download app", "app store", "ch play"]),
  F("update", "start", "App không hiện tính năng mới?", "I don't see the new features",
    "App lưu sẵn bản cũ để mở cho nhanh. Khi có bản mới app sẽ hiện nút Cập nhật; nếu không thấy thì bạn tắt hẳn app (vuốt khỏi đa nhiệm) rồi mở lại khi có mạng để app kiểm tra bản mới. Nếu vẫn chưa thấy, thử lại sau hoặc liên hệ Ban quản trị nha 🔄",
    "The app caches the previous version to open fast. When there's an update you'll see an Update button; otherwise fully close and reopen it while online to check for updates. If the update still doesn't appear, try again later or contact the admins 🔄",
    ["khong cap nhat", "ban moi", "tinh nang moi", "khong thay thay doi", "cap nhat app", "update", "phien ban moi"]),
  // 06/12 (vòng 9): lỗi lặt vặt khi dùng — ảnh đăng quay vòng mãi, trang trắng, bấm đăng không biết lên chưa
  F("apperror", "start", "App bị lỗi: đăng ảnh quay vòng mãi, trang trắng, bấm không ăn?", "The app is glitching (upload spinning, blank page)?",
    "Thử lần lượt mấy bước này nha 🔧\n1. Kiểm tra **mạng** (đổi Wi-Fi / 4G) rồi thử lại\n2. Đăng ảnh: thử **ít ảnh hơn** một lần (tối đa 10 ảnh một bài)\n3. **Tắt hẳn app** (vuốt khỏi đa nhiệm) rồi mở lại khi có mạng để app kiểm tra bản mới\n4. Không chắc bài đã lên chưa: mở **Hồ sơ** của bạn xem bài mới nhất; lỡ đăng trùng thì xoá bớt bài thừa\nVẫn lỗi thì vào Hồ sơ → ⋯ → **Trợ giúp & Liên hệ** báo Ban quản trị, kèm ảnh chụp màn hình.",
    "Try: check your connection, upload fewer photos at once (max 10 per post), fully close and reopen the app, check your Profile for the newest post (delete duplicates). Still broken? Profile → ⋯ → Help & Contact with a screenshot.",
    ["quay vong vong", "quay hoai", "dung im", "trang trang", "trang tron", "khong hien gi", "bam khong an", "bi loi", "loi app", "app loi", "dang trung", "khong biet bai co len chua", "hinh khong len", "anh khong len", "bam dang hoai", "bao failed", "failed", "loading", "man hinh loading", "upload hinh"]),
  F("home", "start", "Trang chủ có những gì?", "What's on the Home page?",
    "Trang chủ có:\n• Ô số liệu: thành viên, doanh nghiệp, ưu đãi bạn đã nhận (bấm để xem chi tiết, lọc Còn hạn/Hết hạn)\n• Đưa đón & Giao hàng\n• Doanh nghiệp nổi bật được cộng đồng tin dùng",
    "Home shows stats (members, businesses, offers you claimed — tap for details), Rides & Delivery, and featured businesses.",
    ["trang chu", "man hinh chinh co gi", "home"]),

  // ── Ưu đãi ──
  F("claim", "offers", "Làm sao để nhận ưu đãi?", "How do I claim an offer?",
    "Dễ lắm nè 🎁\n1. Tới quán, mở trang doanh nghiệp đó (từ Khám phá /kham-pha hoặc Ưu đãi /uu-dai) → bấm Nhận ưu đãi\n2. Hỏi nhân viên/chủ quán mã PIN (4–8 ký tự) rồi nhập vào — để xác nhận bạn đang có mặt tại quán\n3. App hiện mã ưu đãi của bạn, đưa mã cho quán là xong\nMã có hiệu lực 2 giờ. Cần tài khoản đã duyệt và Membership còn hạn nha.",
    "1. At the shop, open its business page (Explore /kham-pha or Offers /uu-dai) → tap Claim offer\n2. Ask the staff for the PIN (4–8 characters) and enter it — this confirms you're there in person\n3. Show the offer code to the staff\nCodes are valid for 2 hours. You need an approved account and active Membership.",
    ["uu dai nay dung", "uu dai dung sao", "dung uu dai sao", "xai uu dai", "nhan uu dai", "lay uu dai", "dung uu dai", "ma uu dai", "claim", "su dung uu dai", "nhan khuyen mai", "lay ma"]),
  F("pin", "offers", "Mã PIN khi nhận ưu đãi là gì?", "What's the PIN when claiming?",
    "Mã PIN do chính doanh nghiệp đặt, dùng để xác nhận bạn đang có mặt tại quán khi nhận ưu đãi. Bạn cứ hỏi nhân viên hoặc chủ quán nha. Nhập sai 5 lần thì bị khoá 5 phút.",
    "The PIN is set by the business to confirm you're there in person. Just ask the staff. 5 wrong tries lock it for 5 minutes.",
    ["ma pin", "pin la gi", "nhap pin", "sai pin", "pin o dau", "khong biet pin", "hoi pin"]),
  F("claimexp", "offers", "Mã ưu đãi dùng được bao lâu, xem lại ở đâu?", "How long is a code valid, where do I find it?",
    "Mã có hiệu lực 2 giờ kể từ lúc nhận (có đồng hồ đếm ngược). Trong 2 giờ đó bấm Nhận ưu đãi lại sẽ hiện đúng mã cũ. Xem lại các ưu đãi đã nhận ở Trang chủ → ô Ưu đãi đã nhận (lọc Còn hạn / Hết hạn).",
    "Codes are valid for 2 hours (with a countdown). Tapping Claim again within that time shows the same code. See your claims on Home → Offers claimed (filter Valid / Expired).",
    ["het han ma", "han dung", "ma het han", "xem ma o dau", "xem lai ma uu dai", "quen ma", "bao lau", "hieu luc", "uu dai da nhan", "ma cua toi", "xem lai ma", "nhan lai", "da bam nhan", "tim lai uu dai"]),
  F("offerlocked", "offers", "Sao mình không nhận được ưu đãi?", "Why can't I claim an offer?",
    "Thường là do một trong mấy lý do này:\n• Tài khoản chưa được duyệt\n• Membership đã hết hạn\n• Nhập sai mã PIN (sai 5 lần sẽ khoá 5 phút)\n• Doanh nghiệp chưa thiết lập mã PIN hoặc đã tạm ẩn ưu đãi\nVẫn không được thì gửi Báo cáo cho Ban quản trị nha.",
    "Usually: account not approved yet, Membership expired, wrong PIN (5 wrong tries = 5-minute lock), or the business hasn't set a PIN / hid the offer. Still stuck? Send a Report to the admins.",
    ["khong nhan duoc uu dai", "khong claim duoc", "loi uu dai", "tai khoan thuong", "tai khoan thuong co nhan", "khong thay uu dai", "bi khoa uu dai", "chi danh cho hoi vien"]),
  F("offerlist", "offers", "Xem các ưu đãi ở đâu?", "Where can I see offers?",
    "Vào mục Ưu đãi (/uu-dai) để xem tất cả, hoặc mở trang từng doanh nghiệp ở Khám phá (/kham-pha). Theo dõi doanh nghiệp thì có ưu đãi mới là bạn được báo ngay 🔔",
    "Open Offers (/uu-dai) for all of them, or a business page from Explore (/kham-pha). Follow a business to get notified of new offers 🔔",
    ["uu dai con khong", "con uu dai khong", "uu dai nay con", "con han khong", "xem uu dai", "danh sach uu dai", "uu dai o dau", "tim uu dai", "co uu dai gi", "uu dai dau", "khuyen mai dau", "ma giam gia dau", "chuong trinh giam gia", "chuong trinh uu dai", "chuong trinh khuyen mai", "tim giam gia", "cho giam gia", "dang giam gia", "co giam gia", "mã giảm tiền", "coi mấy mã", "xem mã giảm giá", "mã giảm giá của các quán"]),
  F("offerbad", "offers", "Quán không giữ đúng ưu đãi thì sao?", "A business didn't honor an offer",
    "Bạn bấm Báo cáo ngay trên trang doanh nghiệp đó, mô tả chuyện gì đã xảy ra (thêm ảnh nếu có). Bạn chọn gửi cho Doanh nghiệp hoặc cho Admin, rồi theo dõi phản hồi ở Báo cáo của tôi (/bao-cao-cua-toi).",
    "Tap Report on that business page, describe what happened (photo optional), choose to send it to the business or the admins, and follow up in My reports (/bao-cao-cua-toi).",
    ["khong giu dung", "khong cho dung", "tu choi ma", "khong thuc hien dung", "khong lam dung", "khong ap dung dung", "lua dao uu dai", "quan khong nhan", "khong ap dung"]),

  // ── Khám phá ──
  F("search", "explore", "Tìm quán, dịch vụ thế nào?", "How do I find places?",
    "Vào Khám phá (/kham-pha):\n• Gõ tên vào ô tìm kiếm (gõ không dấu cũng được)\n• Lọc theo Khu vực và loại hình\n• Sắp xếp: Gần đây, Đánh giá cao, Nhiều ưu đãi được nhận, Mới nhất\n• Xem dạng Danh sách hoặc Bản đồ",
    "Open Explore (/kham-pha): search by name (no accents needed), filter by area and type, sort by Nearby / Top rated / Most claimed / Newest, and switch between List and Map.",
    ["tim quan", "tim doanh nghiep", "tim kiem", "moi gioi", "tim nguoi lam", "tim theo ten", "tim quan bang ten", "ten cu the", "tim dich vu", "loc khu vuc", "kham pha", "search", "danh muc nao", "thuoc danh muc"]),
  // 05/12 tối (bộ GPT-3601–3900 đợt 2) — đối chiếu code: BusinessDetail.tsx (địa chỉ là link google.com/maps/dir), BusinessMapView.tsx (nút Chỉ đường)
  F("directions", "explore", "Có chỉ đường tới quán không, hay phải tự mở Google Maps?", "Can the app give directions to a place?",
    "Có nút chỉ đường nha 🗺️ Ở trang quán bấm vào **địa chỉ** (hoặc ở Khám phá chuyển sang **Bản đồ** → chạm quán → **Chỉ đường**) — app mở **Google Maps** với điểm đến là quán để Google Maps dẫn đường. Bản thân iLomi không tự dẫn đường từng bước bên trong app.",
    "Yes — on a place's page tap its address (or in Explore → Map → tap the place → Directions). The app opens Google Maps with the place as the destination; iLomi itself doesn't do turn-by-turn navigation.",
    ["chi duong toi quan", "chi duong den quan", "duong di toi quan", "dan duong", "mo google maps", "google map", "ban do chi duong", "muc ban do chi duong", "tu mo google maps"]),
  F("nearby", "explore", "Tìm chỗ gần mình thế nào?", "How do I find places near me?",
    "Ở Khám phá (/kham-pha) chọn sắp xếp Gần đây và cho phép app dùng vị trí, rồi chọn bán kính. Hoặc chuyển sang Bản đồ để xem các quán quanh bạn và bấm Chỉ đường 🗺️",
    "In Explore (/kham-pha) sort by Nearby, allow location and pick a radius — or switch to Map to see places around you and tap Directions 🗺️",
    ["gan day", "gan minh", "gan toi", "loc quan gan", "gan vi tri hien tai", "vi tri hien tai", "xung quanh", "xem ban do", "ban do", "chi duong", "dinh vi", "ban kinh", "nearby", "quan gan day"]),
  F("review", "explore", "Viết đánh giá cho quán thế nào?", "How do I write a review?",
    "Mở trang doanh nghiệp → Viết đánh giá: chọn số sao, viết nhận xét, thêm ảnh nếu muốn. Mỗi người đánh giá 1 lần cho mỗi doanh nghiệp, sau đó vẫn sửa hoặc xoá được.",
    "Open the business page → Write a review: stars, comment, optional photo. One review per business per person — you can edit or delete it later.",
    ["danh gia", "viet danh gia", "review", "cho sao", "nhan xet", "sua danh gia", "xoa danh gia", "xem nhan xet ve quan", "nguoi khac nhan xet", "xem danh gia quan"]),
  F("openhours", "explore", "Biết quán đang mở hay đóng thế nào?", "How do I know if a place is open?",
    "Mỗi doanh nghiệp có nhãn Đang mở / Đã đóng tính theo giờ mở cửa mà chủ quán khai. Doanh nghiệp chỉ bán online thì có nhãn Bán hàng online.\n• Ở Khám phá **chưa có nút lọc riêng chỉ hiện quán đang mở** — bạn lọc theo khu vực, loại hình rồi nhìn nhãn Đang mở trên từng quán nha.",
    "Each business shows Open / Closed based on its listed hours. Online-only businesses show an Online store badge.",
    ["dang mo", "da dong", "gio mo cua", "mo cua", "may gio dong", "ban hang online", "quan dang mo cua", "dang mo cua", "loc quan dang mo", "loc cua hang dang mo", "loc dang mo cua", "chi hien quan dang mo"]),
  F("follow", "explore", "Theo dõi doanh nghiệp để làm gì?", "Why follow a business?",
    "Theo dõi để lưu nơi quen và được báo ngay khi quán có ưu đãi mới 🔔 Bấm Theo dõi trên trang doanh nghiệp là xong.",
    "Following saves your favorites and notifies you of new offers 🔔 Tap Follow on the business page.",
    ["theo doi doanh nghiep", "follow quan", "theo doi quan", "theo doi mot quan", "xem thong tin moi cua quan", "bo theo doi", "theo doi cua hang", "theo doi mot cua hang", "theo doi shop", "theo doi tiem"]),

  // ── Doanh nghiệp ──
  F("bizcreate", "biz", "Đăng doanh nghiệp lên app thế nào?", "How do I list my business?",
    "Vào Hồ sơ → ⋯ → Tạo hồ sơ doanh nghiệp (/ho-so?view=business) rồi điền:\n• Tên, loại hình (9 loại), giờ mở/đóng, mô tả, địa chỉ, SĐT\n• Mã PIN 4–8 ký tự (bắt buộc — để khách nhận ưu đãi tại quán)\n• Ảnh bìa, link Facebook/TikTok/Instagram/YouTube/Website (tuỳ chọn)\n• Ghim vị trí hiện tại để hiện ở mục Gần đây; chỉ bán online thì bật “Chỉ bán hàng online”\nBấm Gửi để duyệt, Ban quản trị duyệt xong doanh nghiệp mới hiện công khai.",
    "Profile → ⋯ → Create business profile (/ho-so?view=business): name, type (9 types), hours, description, address, phone, a 4–8 character PIN (required, for in-store claims), optional cover and social links, pin your location for Nearby or toggle Online-only. Submit — it goes public after admin approval.",
    ["dang doanh nghiep", "tao doanh nghiep", "them doanh nghiep", "ai duyet doanh nghiep", "ai duyet ho so doanh nghiep", "gui ho so doanh nghiep", "doanh nghiep bao lau duoc duyet", "dang ky doanh nghiep", "mo shop", "dang quan", "tao hoso doanh nghiep", "dua quan len app", "dang ky kinh doanh", "dua cua hang len app", "dua cua hang len", "dang ky cua hang", "dang ky quan", "dang cua hang", "dang ky shop", "dang ky ban hang", "người ta tìm thấy tiệm", "đưa tiệm lên", "cho người ta thấy tiệm", "đưa quán lên", "gioi thieu cua hang"]),
  F("bizoffer", "biz", "Doanh nghiệp đăng ưu đãi ở đâu?", "Where do I post an offer?",
    "Hồ sơ → ⋯ → Hồ sơ doanh nghiệp (/ho-so?view=business) → mục Ưu đãi / Deal → Thêm ưu đãi mới. Mỗi ưu đãi có thể Tạm ẩn, Hiện lại, Xoá hoặc Gửi thông báo cho người theo dõi. Đăng ưu đãi mới cần Membership còn hạn. Cần ý tưởng thì gõ “tư vấn ưu đãi” để Lomi gợi ý nha 💡",
    "Profile → ⋯ → Business profile (/ho-so?view=business) → Offers / Deals → add a new offer. Each offer can be hidden, shown, deleted or broadcast to followers. Posting new offers needs active Membership. Need ideas? Type “offer ideas” 💡",
    ["dang uu dai", "tao uu dai", "them uu dai", "dang chuong trinh giam gia", "chuong trinh giam gia cho quan", "dang khuyen mai", "tao khuyen mai", "sua uu dai", "an uu dai", "xoa uu dai", "dang deal"]),
  F("bizbroadcast", "biz", "Gửi thông báo ưu đãi cho khách thế nào?", "How do I notify followers about an offer?",
    "Trong Hồ sơ doanh nghiệp, ở từng ưu đãi có nút Gửi thông báo → Gửi ngay. Người theo dõi doanh nghiệp sẽ nhận được thông báo 🔔",
    "In your Business profile, each offer has a Broadcast button → Send now. Your followers get notified 🔔",
    ["gui thong bao uu dai", "thong bao cho khach", "bao khach", "broadcast", "gui thong bao", "gui uu dai cho khach da theo doi", "khach da theo doi cua hang", "gui uu dai giam gia cho khach"]),
  F("bizpin", "biz", "Đặt hoặc đổi mã PIN doanh nghiệp ở đâu?", "Where do I set my business PIN?",
    "Hồ sơ → ⋯ → Hồ sơ doanh nghiệp → ô “Mã PIN xác nhận claim (4–8 ký tự)” → Lưu doanh nghiệp. Đổi PIN xong nhớ báo nhân viên để đưa khách mã mới nha.",
    "Profile → ⋯ → Business profile → “Claim PIN (4–8 characters)” → Save. Tell your staff the new PIN.",
    ["dat pin", "doi pin", "ma pin doanh nghiep", "thiet lap pin", "pin cua quan"]),
  F("bizedit", "biz", "Sửa thông tin doanh nghiệp thế nào?", "How do I edit my business?",
    "Hồ sơ → ⋯ → Hồ sơ doanh nghiệp → sửa thông tin → Lưu doanh nghiệp. Nếu doanh nghiệp đang ở trạng thái Cần bổ sung, lưu xong sẽ tự gửi lại để Ban quản trị duyệt.",
    "Profile → ⋯ → Business profile → edit → Save. If it's marked Needs revision, saving resubmits it for review.",
    ["sua doanh nghiep", "doi thong tin quan", "cap nhat doanh nghiep", "sua gio mo cua", "doi dia chi", "doi ten quan"]),
  F("bizphotos", "biz", "Thêm ảnh cho doanh nghiệp thế nào?", "How do I add business photos?",
    "Trong Hồ sơ doanh nghiệp có Ảnh bìa (Đổi ảnh bìa) và Thư viện ảnh, tải được tối đa 8 ảnh (chọn nhiều ảnh một lần cũng được). Ảnh JPG, PNG hoặc WEBP.",
    "In your Business profile: Change cover, plus a photo gallery of up to 8 photos (multi-select works). JPG, PNG or WEBP.",
    ["anh doanh nghiep", "them anh quan", "them anh cho quan", "them anh doanh nghiep", "thu vien anh", "anh bia", "up anh", "tai anh len", "tải hình cửa hàng", "hình ảnh cửa hàng", "đăng hình quán"]),
  F("bizlocation", "biz", "Ghim vị trí doanh nghiệp lên bản đồ thế nào?", "How do I pin my business on the map?",
    "Đứng tại quán, vào Hồ sơ doanh nghiệp → bấm “Ghim vị trí hiện tại” → Lưu doanh nghiệp. Doanh nghiệp sẽ hiện trên Bản đồ và mục Gần đây. Chỉ bán online thì bật “Chỉ bán hàng online” thay vì ghim.",
    "At your shop, open Business profile → “Pin current location” → Save. It'll show on the Map and in Nearby. Online-only? Toggle that instead.",
    ["ghim vi tri", "vi tri quan", "len ban do", "toa do", "dinh vi quan", "khong hien tren ban do"]),
  F("bizonline", "biz", "Chỉ bán online, không có cửa hàng thì sao?", "I only sell online",
    "Không sao nha! Trong hồ sơ doanh nghiệp bật “Chỉ bán hàng online (không có địa điểm/giờ mở cửa cố định)”. Doanh nghiệp sẽ có nhãn Bán hàng online.",
    "No problem — toggle “Online-only” in your business profile and you'll get an Online store badge.",
    ["ban online", "ban hang online", "khong co cua hang", "shop online", "khong co dia diem"]),
  F("bizmulti", "biz", "Một người tạo được nhiều doanh nghiệp không?", "Can I own several businesses?",
    "Được nha! Mỗi thành viên tạo được nhiều doanh nghiệp. Vào Hồ sơ → ⋯ → Hồ sơ doanh nghiệp → Tạo thêm doanh nghiệp.",
    "Yes — Profile → ⋯ → Business profile → Create another business.",
    ["nhieu doanh nghiep", "them doanh nghiep thu hai", "tao them", "2 quan"]),
  F("bizstatus", "biz", "Doanh nghiệp bị yêu cầu bổ sung hoặc từ chối?", "My business needs revision / was rejected",
    "Xem ghi chú “Ban quản trị yêu cầu bổ sung” trong Hồ sơ doanh nghiệp hoặc trong thông báo, sửa đúng mục được nhắc rồi Lưu — hồ sơ sẽ tự gửi lại để duyệt. Cần hỏi thêm thì vào Hồ sơ → ⋯ → Trợ giúp & Liên hệ.",
    "Check the admin note in your Business profile or notifications, fix the items and Save — it resubmits automatically. Questions? Profile → ⋯ → Help & Contact.",
    ["bi tu choi", "yeu cau bo sung", "can bo sung", "can chinh sua", "khong duoc duyet doanh nghiep", "doanh nghiep cho duyet", "chưa thấy xuất hiện", "chưa thấy tiệm", "gửi thông tin tiệm"]),
  F("regulars", "biz", "Khách quen / Tin dùng là gì?", "What are Regulars?",
    "Khách nhận ưu đãi ở doanh nghiệp nhiều lần sẽ tự vào danh sách Khách quen của doanh nghiệp đó: Khách VIP (từ 5 lần), Khách quen (2–4 lần), Khách mới (1 lần). Phía thành viên, các nơi bạn hay nhận ưu đãi hiện ở mục Tin dùng, có thể bật/tắt thông báo deal mới của từng nơi.\n• Chủ quán xem danh sách (ai, mấy lượt, lần ghé gần nhất) ở **Hồ sơ doanh nghiệp → Khách quen**; có ưu đãi được nhận thì chủ quán cũng nhận thông báo.",
    "Customers who claim offers repeatedly show up in the business's Regulars: VIP (5+), Regular (2–4), New (1). On the member side, places you use appear under Trusted, with per-place deal notifications.",
    ["khach quen", "tin dung", "khach vip", "khach than thiet", "danh sach khach", "tieu chi khach quen", "lich su khach", "ai da nhan uu dai", "khach da dung ma", "lich su dung ma", "khach quen cua quan", "biet toi la khach quen", "he thong biet"]),
  F("reviewreply", "biz", "Trả lời đánh giá của khách thế nào?", "How do I reply to reviews?",
    "Mở trang doanh nghiệp của bạn, dưới mỗi đánh giá bấm Trả lời. Gặp đánh giá chưa tốt thì cứ bình tĩnh cảm ơn, xin lỗi và mời khách quay lại nha 😊",
    "Open your business page and tap Reply under a review. For negative ones, thank, apologize and invite them back 😊",
    ["tra loi danh gia", "phan hoi danh gia", "rep review", "danh gia xau", "bi che", "de lai danh gia", "danh gia 2 sao", "danh gia 1 sao", "khong noi ly do", "tra loi sao", "tra loi danh gia the nao", "danh gia quan tui", "phuc vu te", "phan hoi ra sao"]),
  F("bizreports", "biz", "Có người báo cáo doanh nghiệp của mình thì sao?", "Someone reported my business",
    "Vào Báo cáo của tôi (/bao-cao-cua-toi) → tab Về doanh nghiệp của tôi. Bạn phản hồi, xử lý rồi bấm Đánh dấu đã xử lý xong; người báo cáo sẽ xác nhận có hài lòng hay không. Nếu chưa hài lòng, Admin sẽ hỗ trợ thêm.",
    "Go to My reports (/bao-cao-cua-toi) → About my business. Reply, fix it and mark as resolved; the reporter confirms whether they're satisfied, otherwise an admin steps in.",
    ["bao cao doanh nghiep cua toi", "bi bao cao", "khach bao cao", "khieu nai"]),

  // ── Quẹt ──
  F("quetwhat", "quet", "Quẹt là gì, dùng thế nào?", "What is Swipe?",
    "Quẹt (/quet) giúp tìm người hợp ý theo 4 mục: Game, Làm quen, Trao đổi, Công việc.\n1. Chọn mục → tạo nhu cầu của bạn\n2. Vuốt phải 👉 nếu thích, trái 👈 để bỏ qua, vuốt lên 👆 (hoặc bấm ⓘ) xem chi tiết\n3. Hai bên cùng thích → Kết nối, nhắn tin được ngay 💬",
    "Swipe (/quet) has 4 categories: Game, Dating, Trade, Jobs. Pick one → create your need → swipe right to like, left to pass, up (or ⓘ) for details. Mutual like → Connection, start chatting 💬",
    ["quet la gi", "cach quet", "dung quet", "quet tren ilomi", "quet de lam gi", "muc dich khac", "de lam quen", "quet the nao", "swipe", "ket noi la gi", "cung so thich", "hen di tap chung", "tim ban chay bo", "nguoi co cung so thich"]),
  F("quetlimit", "quet", "Mỗi ngày được quẹt bao nhiêu lượt?", "How many swipes per day?",
    "Tài khoản thường được 10 lượt quẹt/ngày, Membership thì quẹt không giới hạn. Lượt mới tính lại mỗi ngày theo giờ Việt Nam.",
    "Regular accounts get 10 swipes/day; Membership is unlimited. Resets daily (Vietnam time).",
    ["luot quet", "het luot", "gioi han quet", "quet bi gioi han", "bao nhieu luot", "10 luot", "khong quet duoc"]),
  F("quetundo", "quet", "Lỡ quẹt nhầm thì sao?", "I swiped by mistake",
    "Bấm nút ↺ (hoàn tác) cạnh nút ✕ ngay sau khi quẹt. Người bạn đã bỏ qua cũng sẽ hiện lại sau 48 giờ, hoặc khi họ sửa nhu cầu.",
    "Tap ↺ (undo) next to ✕ right after. Passed people also reappear after 48h or when they edit their need.",
    ["quet nham", "hoan tac", "undo", "bo qua mot nguoi", "bam nham bo qua", "hien lai", "bao lau moi hien lai", "nguoi bi bo qua", "muon thay lai", "thay lai nguoi", "bo qua nham", "lo tay", "bo qua mot ho so", "bo qua ho so"]),
  F("quetconnect", "quet", "Kết nối và Tin nhắn khác nhau sao?", "Connections vs Messages?",
    "Tab Kết nối chỉ hiện những người bạn CHƯA nhắn tin. Sau tin nhắn đầu tiên, cuộc trò chuyện chuyển sang Tin nhắn (có nhãn 🔥 Từ Quẹt). Muốn huỷ kết nối thì bấm ⋯ ở tab Kết nối hoặc trong khung chat → Huỷ kết nối.",
    "Connections only lists people you haven't messaged yet. After the first message the chat lives in Messages (🔥 From Swipe). To unmatch: ⋯ → Unmatch.",
    ["ket noi", "huy ket noi", "unmatch", "tu quet", "tab ket noi"]),
  F("quetmanage", "quet", "Sửa, tạm dừng hoặc xoá nhu cầu ở đâu?", "How do I edit or pause my need?",
    "Vào Quẹt → bấm nút Quản lý / Chỉnh sửa trên thẻ mục đó → sửa, Tạm dừng, Kích hoạt lại hoặc Xoá nhu cầu. Nhu cầu đang tạm dừng sẽ không hiện cho người khác.",
    "Swipe → Manage / Edit on that category card → edit, pause, reactivate or delete. Paused needs are hidden from others.",
    ["sua nhu cau", "tat nhu cau", "xoa nhu cau", "khong muon tiep tuc tim viec", "xoa nhu cau duoc", "quan ly nhu cau", "tam dung nhu cau", "an nhu cau", "tam nghi tim viec", "tam an nhu cau"]),
  F("quettrade", "quet", "Đăng mua bán, cho thuê nhà, đồ đạc ở đâu?", "Where do I post buy/sell or rentals?",
    "Vào Quẹt → Trao đổi → chọn hình thức Mua/bán hoặc Thuê/cho thuê (hoặc Trao đổi tương tác mạng xã hội). Điền loại hình, giá, tình trạng, diện tích (với nhà đất), thêm tối đa 4 ảnh. Người quan tâm quẹt phải là hai bên kết nối nhắn tin được.\nTìm phòng / người ở ghép thì đăng thêm ở Cộng đồng (/cong-dong) → chủ đề Nhà ở / Phòng trọ, đúng khu vực của bạn cho nhiều người thấy.",
    "Swipe → Trade → pick Buy/sell or Rent (or social engagement swap). Fill in type, price, condition, area for property, up to 4 photos. Mutual likes connect you.",
    ["mua ban", "cho thue", "thue nha", "ban nha", "phong tro", "ban do", "dang ban", "thanh ly", "o ghep", "nguoi o ghep", "ban o ghep", "tim phong", "tim nha thue"]),
  F("quetjob", "quet", "Tìm việc hoặc tuyển người trên app thế nào?", "How do I find a job or hire?",
    "Vào Quẹt → Công việc → chọn Tìm việc hoặc Tuyển người. Điền ngành nghề, lương (mong muốn/đề nghị), kinh nghiệm, ca làm theo ngày… Hai bên cùng thích là kết nối nhắn tin được. Ngoài ra có kênh Việc làm ở Cộng đồng (/cong-dong).",
    "Swipe → Jobs → Job seeker or Hiring. Add industry, salary, experience, shifts… Mutual likes connect you. There's also a Jobs channel in Community (/cong-dong).",
    ["tim viec", "tuyen nguoi", "tuyen nhan vien", "viec lam", "xin viec", "tuyen dung", "lam them", "viec lam them", "tim viec lam them", "viec part time", "part time", "viec thoi vu"]),
  F("quetfilter", "quet", "Lọc người theo tuổi, khoảng cách được không?", "Can I filter by age or distance?",
    "Được nha! Khi đang quẹt, bấm Bộ lọc để chọn độ tuổi, hình thức… Bấm “📍 Bật định vị” thì chọn thêm Bán kính (5–100 km) và thấy khoảng cách tới từng người. Muốn người khác thấy khoảng cách tới bạn thì bật “Chia sẻ vị trí” khi tạo nhu cầu.",
    "Yes — tap Filters for age, mode, etc. Turn on location to pick a radius (5–100 km) and see distances. Share your location on your need so others see yours.",
    ["loc", "bo loc", "khoang cach", "ban kinh", "do tuoi", "filter"]),
  F("quetsafety", "quet", "Gặp người lạ trên Quẹt cần lưu ý gì?", "Safety tips for meeting people",
    "• Gặp lần đầu ở nơi công cộng, báo cho người thân biết\n• Không chuyển tiền cọc trước khi xem hàng / gặp người\n• Thấy dấu hiệu lừa đảo → bấm ⋯ trên thẻ để Báo cáo hoặc Chặn",
    "• Meet in public first and tell someone\n• Never pay a deposit before seeing the item/person\n• Suspicious? Tap ⋯ on the card to Report or Block",
    ["an toan", "lua dao", "nguoi la", "gap nguoi la", "an toan khi gap", "coc tien"]),

  // ── Đưa đón ──
  F("ridebook", "rides", "Đặt xe hoặc giao hàng thế nào?", "How do I book a ride or delivery?",
    "Trang chủ → Đưa đón & Giao hàng (/dua-don):\n1. Chọn Chở người, Giao hàng hoặc Giao đồ ăn, rồi chọn loại xe (xe máy, ô tô 4/7 chỗ, xe giao hàng)\n2. Chọn điểm đón và điểm đến (kéo ghim trên bản đồ cho chính xác)\n3. Xem giá tham khảo → Đặt ngay\nTài xế nhận chuyến sẽ liên hệ bạn, bạn theo dõi tài xế trực tiếp trên bản đồ 🗺️",
    "Home → Rides & Delivery (/dua-don): choose passenger, parcel or food delivery and a vehicle, set pickup and drop-off (drag the pins), check the reference fare → Book. The driver contacts you and you can track them live 🗺️",
    ["dat xe", "goi xe", "giao hang", "dua don", "ship do", "book xe", "xe om", "giao do an", "chuyen xe", "dat do an", "grabfood", "goi do an", "shopeefood", "nhờ người chở", "tìm người chở", "người trong khu vực chở", "chở đi chợ", "nhờ chở", "tìm người chở đồ", "người chở đồ", "điểm lấy hàng"]),
  F("ridprice", "rides", "Giá cuốc xe tính thế nào?", "How is the fare calculated?",
    "App hiện giá THAM KHẢO theo quãng đường ước tính: giá mở cửa (đã gồm vài km đầu) + giá mỗi km tiếp theo, tuỳ loại xe; hàng cồng kềnh hoặc cần bốc dỡ có phụ phí. Giá cuối cùng hai bên tự thoả thuận, trả tiền mặt cho tài xế — tài xế nhận 100%, app không thu phí. Tối đa 200 km mỗi chuyến.",
    "The app shows a REFERENCE fare from the estimated distance: base fare (covers the first few km) + per-km rate by vehicle, with surcharges for bulky items or loading help. You and the driver agree the final price and pay cash — drivers keep 100%. Max 200 km per trip.",
    ["gia cuoc", "tinh gia", "bao nhieu tien", "gia xe", "phi giao hang", "tinh tien", "cuoc phi", "bang gia", "gia cuoi cung", "biet truoc gia", "truoc gia", "gia tham khao", "hoa hong", "thu phi chuyen", "giu lai phan tram", "lay phan tram", "phan tram tien cong", "app giu lai tien", "200 km", "tren 200", "dai hon 200", "toan bo tien", "nhan du tien", "tra them tien", "doi them tien", "gia app hien", "vuot gioi han", "gioi han km"]),
  F("ridepay", "rides", "Trả tiền chuyến xe thế nào?", "How do I pay for a ride?",
    "Bạn trả tiền mặt trực tiếp cho tài xế theo giá hai bên thoả thuận. App không thu tiền và không lấy phí 💚",
    "Pay the driver in cash at the agreed price. The app takes no money or fee 💚",
    ["tra tien", "tra tien tai xe", "thanh toan chuyen", "chuyen khoan tai xe", "tien mat", "thanh toan"]),
  F("ridecancel", "rides", "Huỷ chuyến xe thế nào?", "How do I cancel a ride?",
    "Mở Đưa đón (/dua-don) → ở Chuyến hiện tại bấm Hủy chuyến. Nếu tài xế đã nhận chuyến, bạn nhắn hoặc gọi báo tài xế một tiếng cho lịch sự nha.\n• Tài xế nhận chuyến rồi mà **không tới**: nhắn / gọi tài xế ngay trong chuyến; vẫn không tới thì Hủy chuyến và đặt lại. Tài xế cư xử sai, đòi thêm tiền vô lý → mở hồ sơ tài xế → ⋯ → **Báo cáo** để Ban quản trị xử lý.",
    "Open Rides (/dua-don) → Current trip → Cancel. If a driver already accepted, message or call them to let them know.",
    ["huy chuyen", "huy xe", "khong di nua", "cancel", "tai xe khong den", "khong den don", "khong toi don", "tai xe khong toi", "nhan chuyen roi khong den", "doi them tien", "tra them tien"]),
  F("ridetrack", "rides", "Theo dõi tài xế đang tới ở đâu?", "How do I track my driver?",
    "Khi tài xế nhận chuyến, bản đồ ở Chuyến hiện tại sẽ hiện vị trí tài xế trực tiếp ● và thời gian ước tính. Bạn cũng nhắn tin hoặc gọi tài xế được ngay trong chuyến. Xem lại các chuyến cũ ở Lịch sử chuyến.",
    "Once accepted, the Current trip map shows the driver live ● with an ETA. You can message or call them. Past trips are in Trip history.",
    ["theo doi tai xe", "tai xe o dau", "xem tai xe tren ban do", "tai xe tren ban do", "vi tri tai xe", "lich su chuyen", "tai xe den chua", "tai xe khong den", "tai xe dang toi", "tai xe toi dau", "tai xe toi chua", "tai xe dang o dau", "xe toi dau roi"]),
  F("ridedriver", "rides", "Muốn làm tài xế thì đăng ký sao?", "How do I become a driver?",
    "Vào Đưa đón (/dua-don) → tab Tài xế → gửi hồ sơ: ảnh chân dung (bắt buộc), biển số, hiệu/màu xe, có thể thêm ảnh xe và bằng lái, chọn nhận cả giao hàng nếu muốn. Ban quản trị duyệt xong bạn bật Online để thấy các chuyến gần mình.",
    "Rides (/dua-don) → Driver tab → submit a portrait photo (required), plate, vehicle description, optional vehicle/license photos, and whether you also deliver. After approval, go Online to see nearby trips.",
    ["lam tai xe", "dang ky tai xe", "dang ky lam tai xe", "muon lam tai xe", "lam tai xe tren", "chay xe", "nhan cuoc", "tai xe", "lam shipper", "chay grab"]),
  F("driveronline", "rides", "Tài xế nhận chuyến thế nào?", "How do drivers take trips?",
    "Ở tab Tài xế bật Online để thấy các chuyến đang chờ gần bạn → Nhận chuyến → Đã đón khách / Đã lấy hàng → Hoàn thành chuyến. Trong lúc chạy nhớ giữ app mở để khách thấy bạn trên bản đồ nha.",
    "In the Driver tab go Online to see nearby trips → Accept → Picked up → Complete. Keep the app open while driving so the customer sees you on the map.",
    ["bat online", "nhan chuyen", "tai xe online", "khong thay chuyen", "hoan thanh chuyen", "dang ky lam tai xe"]),
  F("tip", "rides", "Tip ủng hộ app là gì?", "What is tipping the app?",
    "Sau chuyến đi hoặc khi nhận ưu đãi, bạn có thể tự nguyện tip 5k–20k để ủng hộ app 💚 Hiện chỉ ghi nhận, chưa thu tiền thật — khi mở thanh toán app sẽ báo.",
    "After a ride or claiming an offer you may voluntarily tip 5k–20k 💚 It's recorded only — no money is charged yet.",
    ["tip", "ung ho app", "donate", "boa"]),

  // ── Tin nhắn & Cộng đồng ──
  F("msgstart", "chat", "Nhắn tin cho ai đó thế nào?", "How do I message someone?",
    "Vào Tin nhắn (/tin-nhan), gõ tên hoặc @username vào ô tìm kiếm rồi chọn người. Hoặc bấm Nhắn tin ngay trên hồ sơ người đó hay trên trang doanh nghiệp.",
    "Open Messages (/tin-nhan), search a name or @username and pick them — or tap Message on their profile or business page.",
    ["nhan tin", "gui tin nhan", "chat voi", "nhan cho", "inbox", "tin nhan rieng", "trả lời riêng", "nhắn riêng", "nói chuyện riêng", "nhắn tin riêng"]),
  F("msgfeatures", "chat", "Trong khung chat làm được những gì?", "What can I do in a chat?",
    "Trong chat bạn có thể:\n• Gửi ảnh (chọn ảnh hoặc chụp), GIF và Sticker\n• Ghi âm tin nhắn thoại (tạm dừng/tiếp tục được)\n• Trả lời, sửa hoặc xoá tin nhắn\n• Gọi thoại 📞, gọi video 🎥\n• Xem “Đã xem lúc…” khi người kia đọc",
    "In chats you can send photos, GIFs and stickers, record voice messages, reply to/edit/delete messages, make voice 📞 or video 🎥 calls, and see read receipts.",
    ["gui anh", "gui gif", "sticker", "tin nhan thoai", "ghi am", "sua tin nhan", "xoa tin nhan", "tra loi tin nhan", "da xem"]),
  F("msgmanage", "chat", "Ghim, tắt thông báo hoặc xoá cuộc trò chuyện?", "Pin, mute or delete a conversation?",
    "Trong danh sách Tin nhắn, nhấn giữ hoặc bấm ⋯ ở cuộc trò chuyện để Ghim, Tắt thông báo hoặc Xóa cuộc trò chuyện. Trong khung chat có mục Xem tất cả media để xem lại ảnh/GIF đã gửi.",
    "In Messages, long-press or tap ⋯ on a conversation to Pin, Mute or Delete it. Inside a chat, “See all media” shows shared photos/GIFs.",
    ["ghim tin nhan", "tat thong bao tin nhan", "xoa cuoc tro chuyen", "tat thong bao nhom", "thong bao rieng", "nhom on", "ghim cuoc tro chuyen", "an tin nhan", "mute", "media"]),
  F("group", "chat", "Tạo nhóm chat thế nào?", "How do I create a group chat?",
    "Vào Tin nhắn (/tin-nhan) → bấm biểu tượng nhóm cạnh ô tìm kiếm → chọn thành viên → đặt tên nhóm. Mỗi nhóm tối đa 50 người. Trưởng nhóm đổi tên, thêm hoặc mời người ra được; ai cũng có thể Rời nhóm.",
    "Messages (/tin-nhan) → group icon next to search → pick members → name it. Up to 50 people. The group admin can rename, add or remove people; anyone can leave.",
    ["tao nhom", "nhom chat", "chat nhom", "group", "roi nhom", "them nguoi vao nhom", "nhom toi da", "gioi han bao nhieu nguoi", "nhom co gioi han", "tin nhan nhom gioi han"]),
  F("call", "chat", "Gọi thoại, gọi video thế nào?", "How do voice/video calls work?",
    "Trong khung chat 1-1, bấm 📞 để gọi thoại hoặc 🎥 để gọi video (người kia cần đang online). Trong cuộc gọi có tắt/bật mic, camera, đổi camera. Nhật ký cuộc gọi xem ở /cuoc-goi.",
    "In a 1-1 chat tap 📞 for voice or 🎥 for video (they must be online). Toggle mic/camera or switch camera during the call. Call history is at /cuoc-goi.",
    ["goi dien", "goi video", "goi thoai", "cuoc goi", "call", "nhat ky cuoc goi", "cuoc goi nho", "gọi bằng camera", "gọi có hình", "gọi thấy mặt"]),
  F("community", "chat", "Cộng đồng dùng để làm gì?", "What is Community for?",
    "Cộng đồng (/cong-dong) là phòng chat chung theo KHU VỰC và CHỦ ĐỀ: Chat chung, Việc làm, Mua bán, Nhà ở / Phòng trọ, Game, Chia sẻ, Hỏi đáp, Tin tức, Linh tinh. Chọn vị trí (hoặc Toàn quốc) và chủ đề ở đầu trang để vào đúng phòng. Cần tài khoản đã được duyệt nha.",
    "Community (/cong-dong) is group chat by AREA and TOPIC: General, Jobs, Marketplace, Housing, Game, Sharing, Q&A, News, Random. Pick a location (or Nationwide) and topic at the top. Requires an approved account.",
    ["cong dong", "phong chat", "chat chung", "cong dong ilomi", "cong dong la gi", "kenh khu vuc", "chu de", "hoi dap", "toan quoc", "tao phong", "tu tao phong", "phong rieng"]),
  F("block", "chat", "Chặn hoặc bỏ chặn ai đó?", "How do I block or unblock someone?",
    "Trong khung chat hoặc hồ sơ người đó bấm ⋯ → Chặn người dùng. Đã chặn thì hai bên **không tương tác gì được nữa**: không nhắn tin, gọi, theo dõi, không xem được bài viết của nhau (kể cả bài công khai), không thả tim hay bình luận. Muốn bỏ chặn: Hồ sơ → ⋯ → Cài đặt → Người dùng đã chặn.",
    "In their chat or profile tap ⋯ → Block user — they can't message, call or view you. To unblock: Profile → ⋯ → Settings → Blocked users.",
    ["chan", "chan nguoi", "chan nguoi khac", "bo chan", "block", "unblock", "bi lam phien", "tin nhan quang cao", "nhan quang cao", "gui quang cao", "spam", "tin nhan rac", "nhan tin lam phien", "chan roi", "da chan", "bi chan", "chan mot nguoi", "van de ho xem", "chan ma van xem", "nguoi bi chan xem bai", "chan roi con goi", "chan nguoi khac thi", "chan roi binh luan", "chan nguoi dung co", "chan no roi", "chan no", "con coi duoc bai", "binh luan vao bai", "con binh luan", "con theo doi", "không muốn liên hệ nữa", "không cho nhắn tin", "không nhắn tin cho tôi được", "không cho người đó nhắn"]),
  F("report", "chat", "Báo cáo nội dung hoặc người dùng thế nào?", "How do I report something?",
    "Bấm nút Báo cáo (⚑ hoặc ⋯ → Báo cáo) trên trang doanh nghiệp, đánh giá, thẻ Quẹt hoặc hồ sơ. Mô tả vấn đề là bắt buộc, ảnh minh hoạ thì tuỳ chọn. Theo dõi phản hồi ở Báo cáo của tôi (/bao-cao-cua-toi): Chờ xử lý → Đã phản hồi → Đã giải quyết.",
    "Tap Report (⚑ or ⋯ → Report) on a business, review, swipe card or profile. A description is required, a photo optional. Track it in My reports (/bao-cao-cua-toi).",
    ["bao cao", "to cao", "report", "bao o dau", "ghi sai", "thong tin sai", "gio mo cua sai", "khong den thi bao ai", "khieu nai", "bao cao cua toi", "bi lua"]),

  // ── Hồ sơ ──
  F("friends", "profile", "Bạn bè và người theo dõi khác nhau sao?", "Friends vs followers?",
    "Bạn theo dõi ai đó thì thấy hoạt động của họ. Khi hai người theo dõi qua lại nhau thì tự thành Bạn bè 🤝 Xem danh sách ở nút Bạn bè trên Hồ sơ, hoặc tab Theo dõi trong Tin nhắn.",
    "Following someone shows their activity. When you follow each other you become Friends 🤝 See them via Friends on your Profile or the Follows tab in Messages.",
    ["ban be", "theo doi", "follow", "nguoi theo doi", "ket ban", "huy ket ban", "bo theo doi"]),
  F("status", "profile", "Dòng trạng thái trên hồ sơ để làm gì?", "What is the status line?",
    "Là một dòng ngắn (tối đa 60 ký tự) hiện ngay trên ảnh đại diện của bạn: tuyển người, tìm việc, tìm đối tác… hoặc đơn giản là một lời chào. Bấm “+ Thêm dòng trạng thái” trên Hồ sơ để viết.",
    "A short line (max 60 characters) above your avatar — hiring, job hunting, looking for partners, or just a hello. Tap “+ Add status line” on Profile.",
    ["trang thai", "status", "dong trang thai", "ghi chu"]),
  F("avatar", "profile", "Đổi ảnh đại diện, tên, giới thiệu thế nào?", "Change avatar, name or bio?",
    "Vào Hồ sơ (/ho-so): chạm ảnh đại diện (biểu tượng máy ảnh) để đổi ảnh. Bấm ⋯ → Hồ sơ cá nhân để sửa họ tên, email, SĐT và phần giới thiệu (tối đa 300 ký tự) → Lưu thay đổi.",
    "Profile (/ho-so): tap your avatar (camera icon) to change it. ⋯ → Personal profile to edit name, email, phone and bio (max 300 chars) → Save.",
    ["doi email", "sua email", "doi so dien thoai", "sua so dien thoai", "doi sdt", "sua sdt", "cap nhat ho so", "chinh sua ho so", "cap nhat thong tin", "sua thong tin ca nhan", "doi thong tin ca nhan", "cap nhat thong tin ca nhan", "doi anh", "anh dai dien", "doi ten", "sua ho so", "gioi thieu ban than", "avatar", "doi so dien thoai", "doi email", "bio", "sửa hình đại diện", "thông tin giới thiệu"]),
  F("username", "profile", "Đổi tên đăng nhập được không?", "Can I change my username?",
    "Tên đăng nhập hiện không tự đổi được. Nếu thật sự cần đổi, bạn liên hệ Ban quản trị ở Hồ sơ → ⋯ → Trợ giúp & Liên hệ nha. Họ tên hiển thị thì tự sửa ở Hồ sơ cá nhân được.",
    "Usernames can't be changed yourself — contact the admins via Profile → ⋯ → Help & Contact. Your display name can be edited in Personal profile.",
    ["doi ten dang nhap", "doi username", "sua username", "ten dang nhap", "username", "username sai", "sai chinh ta", "ten tai khoan go sai", "doi ten tai khoan", "ten tai khoan sai"]),
  F("wall", "profile", "Đăng bài lên trang cá nhân thế nào?", "How do I post on my profile?",
    "Trên Hồ sơ, ở ô “Bạn đang nghĩ gì?” viết nội dung, thêm ảnh nếu muốn (tối đa 10 ảnh một bài) → Đăng. Mọi người thả tim ❤️ và bình luận được; bạn sửa hoặc xoá bài bất cứ lúc nào.",
    "On your Profile, write in “What's on your mind?”, add photos (up to 10) → Post. People can react ❤️ and comment; you can edit or delete anytime.",
    ["tha tim bai", "binh luan bai", "dang bai", "viet bai", "tuong", "bai viet", "dang status", "binh luan", "tha tim"]),
  F("profileview", "profile", "Xem hồ sơ người khác thế nào?", "How do I view someone's profile?",
    "Bấm vào tên hoặc ảnh đại diện của họ ở bất kỳ đâu (Cộng đồng, Tin nhắn, đánh giá…) để xem nhanh, rồi bấm Xem trang cá nhân. Trên Hồ sơ của bạn cũng có mục Gợi ý cho bạn để theo dõi người quen.",
    "Tap anyone's name or avatar for a quick view, then View profile. Your Profile also has “Suggested for you”.",
    ["xem ho so", "trang ca nhan nguoi khac", "tim nguoi", "goi y theo doi"]),

  // ── Tài khoản & Cài đặt ──
  F("password", "account", "Đổi mật khẩu ở đâu?", "How do I change my password?",
    "Hồ sơ → ⋯ → Cài đặt (/ho-so?view=settings) → Đổi mật khẩu: nhập mật khẩu hiện tại và mật khẩu mới (từ 6 ký tự).",
    "Profile → ⋯ → Settings (/ho-so?view=settings) → Change password: enter your current and new password (6+ characters).",
    ["doi mat khau", "thay mat khau", "doi mk", "doi pass", "doi mat khau thi", "change password", "mat khau moi"]),
  F("forgot", "account", "Quên mật khẩu thì làm sao?", "I forgot my password",
    "Ở màn đăng nhập bấm Quên mật khẩu, nhập ĐÚNG cả email và số điện thoại đã đăng ký. App sẽ cho bạn xem tên đăng nhập và gợi ý mật khẩu (2 ký tự đầu + ký tự cuối). Nhập sai nhiều lần sẽ bị khoá tạm vài phút. Vẫn không nhớ thì liên hệ admin qua Email / Zalo / Facebook ngay trên màn đó.",
    "On the login screen tap Forgot password and enter BOTH your registered email and phone. You'll see your username and a password hint (first 2 + last character). Too many wrong tries lock it for a few minutes. Still stuck? Contact the admins from that screen.",
    ["quen mat khau", "khong dang nhap duoc", "mat tai khoan", "forgot password", "quen ten dang nhap", "lay lai mat khau", "quen mk"]),
  F("forgotnoemail", "account", "Quên mật khẩu mà không nhớ email / số điện thoại?", "Forgot password and don't remember my email or phone?",
    "Vì lý do bảo mật, lấy lại mật khẩu cần nhập đúng cả email và số điện thoại đã đăng ký. Nếu không nhớ (hoặc không còn dùng) email/SĐT đó, bạn liên hệ Ban quản trị qua Email / Zalo / Facebook ngay ở màn Quên mật khẩu — admin sẽ hỏi vài thông tin để xác minh đúng là bạn rồi hỗ trợ lấy lại tài khoản nha.",
    "For security, password recovery needs BOTH your registered email and phone. If you don't remember them (or no longer use them), contact the admins via Email / Zalo / Facebook right on the Forgot password screen — they'll verify it's you and help you recover your account.",
    ["khong co email", "khong nho email", "mat email", "quen email", "khong nho so dien thoai", "doi so dien thoai roi", "mat sim", "khong con dung email"]),
  F("deleterestore", "account", "Xoá tài khoản rồi có lấy lại được không?", "Can a deleted account be restored?",
    "Việc xoá tài khoản do Ban quản trị thực hiện theo yêu cầu của bạn. Muốn hỏi tài khoản đã xoá có khôi phục được không, bạn liên hệ Ban quản trị qua Hồ sơ → ⋯ → Trợ giúp & Liên hệ (hoặc Email / Zalo / Facebook ở màn đăng nhập) để được trả lời chính xác nha.",
    "Account deletion is done by the admins on request. To ask whether a deleted account can be restored, contact the admins via Profile → ⋯ → Help & Contact (or Email / Zalo / Facebook on the login screen).",
    ["xoa roi lay lai", "khoi phuc tai khoan", "lay lai tai khoan da xoa", "tai khoan bi xoa", "xoa roi co lay lai duoc khong", "mo lai tai khoan"]),
  F("notif", "account", "Tắt / bật thông báo thế nào?", "Turn notifications on/off?",
    "Hồ sơ → ⋯ → Cài đặt → Thông báo: bấm Bật thông báo đẩy, rồi chọn riêng từng loại: Tin nhắn mới, Người theo dõi mới, Ưu đãi mới từ doanh nghiệp đang theo dõi, Thông báo từ admin, Hoạt động khách quen, Được nhắc tên. Muốn tắt riêng một cuộc trò chuyện thì bấm ⋯ ở cuộc trò chuyện đó → Tắt thông báo.",
    "Profile → ⋯ → Settings → Notifications: enable push, then choose each type (messages, new followers, deals, admin, regulars activity, mentions). To mute one chat: ⋯ on that conversation → Mute.",
    ["thong bao", "tat thong bao", "bat thong bao", "notification", "thong bao day", "tin báo", "những gì được báo", "báo có người tương tác"]),
  F("notifmissing", "account", "Sao mình không nhận được thông báo?", "Why am I not getting notifications?",
    "Bạn kiểm tra giúp mình mấy điều này nha:\n1. Hồ sơ → ⋯ → Cài đặt → Thông báo → đã Bật thông báo đẩy chưa (hoặc bấm Đồng bộ lại)\n2. Trình duyệt/điện thoại có cho phép thông báo không\n3. iPhone: phải cài app ra màn hình chính thì mới nhận được thông báo\n4. Android: vào Cài đặt ứng dụng của app → tắt “Quản lý ứng dụng nếu không dùng”",
    "Check: 1) Profile → ⋯ → Settings → Notifications → push enabled (or tap Resync); 2) notifications allowed in the browser/phone; 3) on iPhone the app must be installed to the Home Screen; 4) on Android turn off “Manage app if unused”.",
    ["khong nhan thong bao", "khong nhan duoc thong bao", "khong co thong bao", "mat thong bao", "thong bao khong den", "khong bao", "khong thay thong bao"]),
  F("theme", "account", "Đổi giao diện tối hoặc ngôn ngữ?", "Dark mode / language?",
    "Hồ sơ → ⋯ → Cài đặt → Giao diện (sáng/tối) và Ngôn ngữ / Language (Tiếng Việt / English).",
    "Profile → ⋯ → Settings → Theme (light/dark) and Language (Vietnamese / English).",
    ["giao dien toi", "che do toi", "dark mode", "chuyen giao dien", "giao dien sang", "sang sang toi", "doi giao dien", "nen sang", "ngon ngu", "tieng anh", "language", "doi mau", "nen den", "nen toi", "man hinh toi", "che do ban dem", "giao dien den"]),
  F("support", "account", "Liên hệ Ban quản trị thế nào?", "How do I contact the admins?",
    "Vào Hồ sơ → ⋯ → Trợ giúp & Liên hệ: Email lienminhliendoanh@gmail.com, Zalo 0339565246 hoặc Facebook Liên Minh Liên Doanh. Hoặc gửi Báo cáo và theo dõi phản hồi ở /bao-cao-cua-toi.",
    "Profile → ⋯ → Help & Contact: email lienminhliendoanh@gmail.com, Zalo 0339565246 or our Facebook page. Or send a Report and track it at /bao-cao-cua-toi.",
    ["lien he", "ban quan tri", "admin", "ho tro", "hotline", "support", "zalo", "email admin", "tro giup"]),
  // (03/12 đợt 10 — đã xem code: ô chọn ảnh ở bài viết / tin nhắn chỉ nhận JPG, PNG, WEBP; xoá bài là xoá hẳn khỏi bảng wall_posts; app không có mục yêu thích / lưu địa điểm, không có cài đặt múi giờ)
  F("novideo", "profile", "Đăng hoặc gửi video được không?", "Can I post or send videos?",
    "Hiện iLomi chỉ đăng và gửi **ảnh** (JPG, PNG, WEBP) ở bài viết, tin nhắn và Cộng đồng — chưa hỗ trợ tải video lên. Muốn chia sẻ video thì dán đường link (YouTube, TikTok…) vào bài hoặc tin nhắn nha. Trong chat 1-1 vẫn gọi video 🎥 được.",
    "iLomi currently supports **photos** only (JPG, PNG, WEBP) in posts, messages and Community — video uploads aren't supported yet. Paste a link (YouTube, TikTok…) instead. Video calls 🎥 still work in 1-1 chats.",
    ["tai video", "dang video", "gui video", "video tiktok", "gui video tiktok", "khong gui duoc video", "up video", "video len", "video khong len", "khong tai duoc video", "gioi han dung luong", "dung luong video"]),
  F("postrestore", "profile", "Khôi phục bài đã xoá được không?", "Can I restore a deleted post?",
    "Bài viết, bình luận và tin nhắn đã xoá là **xoá hẳn** — iLomi không có thùng rác nên không khôi phục được. Lần sau muốn ẩn tạm thì sửa bài thay vì xoá nha.",
    "Deleted posts, comments and messages are **permanently removed** — there's no trash, so they can't be restored.",
    ["khoi phuc bai", "lay lai bai", "bai da xoa", "xoa bai roi", "xoa bai dang roi", "lo tay xoa", "xoa nham bai", "khoi phuc lai bai", "thung rac", "phuc hoi bai", "khoi phuc tin nhan", "lay lai tin nhan da xoa"]),
  // ── 05/12 (Kir trả lời 10 câu hỏi về tính năng; Claude đã xem code từng mục) ──
  F("postphotos", "profile", "Sửa, xoá hay sắp xếp lại ảnh trong bài đã đăng?", "Edit, remove or reorder photos in a post?",
    "Được nha: ở bài của bạn bấm ✏️ (Sửa) → bấm ✕ trên ảnh để bỏ ảnh đó, dùng hai mũi tên ◀ ▶ trên ảnh để đổi thứ tự, bấm ô ➕ để thêm ảnh (tối đa 10 ảnh một bài) → Lưu. Bài phải còn chữ hoặc ít nhất một ảnh.",
    "Yes: on your post tap ✏️ (Edit) → tap ✕ on a photo to remove it, use ◀ ▶ to reorder, tap ➕ to add (up to 10 per post) → Save.",
    ["xoa anh trong bai", "xoa mot anh", "xoa rieng mot tam anh", "xoa rieng mot anh", "giu nguyen bai", "bo anh trong bai", "doi thu tu anh", "sap xep anh", "sap xep lai anh", "sua anh bai dang", "thay anh bai dang", "them anh vao bai", "album", "nhieu anh", "dang nhieu anh", "gioi han may tam hinh", "may tam hinh"]),
  F("postviews", "profile", "Xem được ai đã xem bài đăng của mình không?", "Can I see who viewed my post?",
    "Ai cũng thấy **số lượt xem** của bài (👁 dưới bài, như Facebook / X) — mỗi người xem được tính một lần, chủ bài xem không tính. Còn **ai** đã xem thì không hiện; bạn chỉ thấy tên những người **tương tác**: thả tim ❤️ và bình luận.",
    "Everyone sees a post's view count (👁 under the post, like Facebook / X) — each viewer counts once, the author doesn't count. Who viewed isn't shown; you only see who reacted ❤️ or commented.",
    ["ai da xem bai", "ai xem bai", "luot xem", "luot view", "dem luot xem", "so luot xem", "nguoi xem bai", "biet ai xem", "thong ke luot xem", "view bai", "ai da luot qua", "luot qua bai"]),
  F("activestatus", "account", "Tắt trạng thái đang hoạt động (online) được không?", "Can I hide my active status?",
    "Được nha: Hồ sơ → ⋯ → Cài đặt → **Trạng thái hoạt động** → tắt “Cho người khác thấy khi mình đang hoạt động”. Tắt rồi thì người khác không thấy chấm xanh của bạn; còn bạn **vẫn thấy** ai đang hoạt động như bình thường.",
    "Yes: Profile → ⋯ → Settings → Active status → turn off “Show when you're active”. Others won't see your green dot; you can still see who's active.",
    ["tat online", "an online", "tat onl", "an onl", "thay nguoi khac onl", "onl", "tat trang thai hoat dong", "an trang thai", "dang hoat dong", "cham xanh", "trang thai online", "an minh", "khong cho nguoi khac thay online", "offline"]),
  F("photoquality", "profile", "Ảnh tải lên có bị nén, bị mờ không?", "Are uploaded photos compressed?",
    "Ảnh **không bị làm mờ**: ảnh lớn được thu gọn còn cạnh dài khoảng 1600 điểm ảnh và nén nhẹ để tải nhanh, tiết kiệm dung lượng — xem trên điện thoại vẫn nét. Ảnh nhỏ (dưới khoảng 300 KB) giữ nguyên bản gốc. Nếu thấy mờ, thường do ảnh gốc đã nhỏ hoặc mạng chậm chưa tải xong.",
    "Photos aren't blurred: large photos are resized to about 1600px on the long side and lightly compressed; small ones stay original.",
    ["anh bi mo", "anh mo", "anh bi nen", "dinh dang anh", "dinh dang nao", "ho tro dinh dang", "jpg", "png", "bi be hinh", "anh up len", "up anh", "anh co bi mo", "chat luong anh", "anh khong net", "anh tai len bi mo", "anh bi vo"]),
  F("msgstatus", "chat", "Biết tin nhắn đã gửi hay người kia đã xem chưa?", "Can I tell if a message was sent or seen?",
    "Có: tin hiện trong khung chat là **đã gửi** — dưới tin cuối cùng của bạn có chữ “Đã gửi”; khi người kia mở xem thì đổi thành “Đã xem lúc …”. Gửi lỗi (mất mạng…) thì app báo lỗi và trả lại chữ vào ô nhập để bạn gửi lại.",
    "Yes: your latest message shows “Sent”, then “Seen at …” once they read it. If sending fails you'll see an error and your text stays in the box.",
    ["da gui chua", "tin nhan da gui", "da xem chua", "da xem luc", "da gui voi da xem", "da gui va da xem", "hien da gui", "hien da xem", "da doc chua", "seen", "trang thai tin nhan", "tin nhan dang cho", "gui thanh cong", "nguoi kia doc chua"]),
  F("hidepost", "profile", "Ẩn bài viết với một vài người được không?", "Can I hide a post from certain people?",
    "Hiện chưa có tính năng ẩn bài với từng người — bài trên trang cá nhân ai xem hồ sơ bạn cũng thấy, **trừ người bạn đã chặn** (đã chặn thì hai bên không xem được bài của nhau). Bạn cũng có thể sửa hoặc xoá bài bất cứ lúc nào.",
    "There's no per-person hiding yet — anyone can see your profile posts except people you've blocked.",
    ["an bai", "an bai viet", "an bai voi", "khong cho nguoi khac xem bai", "gioi han nguoi xem", "chi ban be xem", "che do rieng tu bai", "bai rieng tu", "an mot bai viet", "an bai viet khoi", "mot vai nguoi cu the", "khoi mot vai nguoi"]),
  F("photoremove", "profile", "Người khác đăng ảnh có mặt mình thì yêu cầu gỡ được không?", "Someone posted a photo of me — can I request removal?",
    "iLomi chưa có nút yêu cầu gỡ ảnh riêng. Bạn nhắn tin nhờ người đăng gỡ bài; nếu ảnh xúc phạm hoặc lộ thông tin riêng tư thì **báo cáo hồ sơ** người đó (⋯ → Báo cáo) để Ban quản trị xem xét, hoặc chặn người đó.",
    "No dedicated removal request yet — ask the poster, or report their profile (⋯ → Report) so admins can review.",
    ["go anh", "yeu cau go anh", "anh co mat minh", "dang anh minh", "dang hinh minh", "xoa anh cua minh", "go bai co minh"]),
  F("followstate", "profile", "Bấm theo dõi rồi mà vẫn hiện “Theo dõi” là sao?", "I followed but it still says Follow",
    "Thường do bạn theo dõi **trang doanh nghiệp** của họ chứ không phải **trang cá nhân** — hai trang theo dõi riêng. Vào trang cá nhân (bấm tên / ảnh đại diện → Xem trang cá nhân) rồi bấm Theo dõi ở đó. Nếu đúng trang cá nhân mà vẫn sai, thoát ra vào lại cho app tải lại; còn lỗi thì báo Ban quản trị ở Hồ sơ → ⋯ → Trợ giúp & Liên hệ nha.",
    "Usually you followed their business page, not their personal profile — they're separate. Open their profile and follow there.",
    ["theo doi roi", "van hien theo doi", "chua theo doi", "bam theo doi khong duoc", "theo doi khong luu", "follow khong duoc", "loi theo doi"]),
  // 05/12 (bộ ChatGPT APP-001–200): các câu "góc khuất" — mỗi ý đã đối chiếu code / RLS ngày 05/12
  // 05/12 tối — đối chiếu code: Messages.tsx saveEdit (update content + edited_at, chỉ tin chữ của mình, chưa thu hồi) + nhãn i18n "msg.edited"
  F("editmsg", "chat", "Sửa tin nhắn đã gửi được không, người kia có thấy đã sửa không?", "Can I edit a sent message? Will they see it was edited?",
    "Được nha ✏️ Chỉ sửa được **tin chữ của chính bạn** (chưa thu hồi): chạm vào tin → biểu tượng **✏️ Sửa** → sửa xong lưu lại.\n• Tin đã sửa hiện thêm chữ **“(đã chỉnh sửa)”** — người kia thấy được.\n• Nội dung mới **thay hẳn** nội dung cũ, app không giữ bản cũ để xem lại.",
    "Yes — only your own text messages (not unsent ones): tap the message → ✏️ Edit → save. Edited messages show “(edited)” to both sides; the new text replaces the old one and earlier versions aren't kept.",
    ["sua tin nhan", "chinh sua tin nhan", "tin nhan da sua", "tin nhan sua lai", "da chinh sua", "sua tin da gui", "sua lai tin nhan", "edit tin nhan"]),
  F("deleteconvo2", "chat", "Xoá cuộc trò chuyện hay xoá một tin nhắn thì người kia còn thấy không?", "If I delete a conversation or a message, does the other person still see it?",
    "Có **2 cách xoá** như Facebook nha:\n• **Một tin nhắn**: chạm tin → 🗑️ → **Thu hồi với mọi người** (chỉ tin của bạn — mất ở cả hai bên, còn dòng “đã thu hồi”) hoặc **Xoá ở phía bạn** (chỉ ẩn với bạn, người kia vẫn thấy)\n• **Cả cuộc trò chuyện** (danh sách Tin nhắn → nhấn giữ / ⋯ → Xoá, hoặc ⋯ trong khung chat): **Xoá ở phía bạn** (ẩn tin cũ với bạn, tin mới vẫn hiện) hoặc **Xoá ở cả hai bên** (xoá vĩnh viễn, người kia cũng mất)\n• Đã xoá thì không khôi phục được. Sửa tin của mình thì tin hiện chữ (đã sửa)",
    "Two ways, like Facebook: a single message → Unsend for everyone (your own messages; removed for both, an 'unsent' line stays) or Delete for you (hidden only for you). A whole conversation → Delete for you (hides old messages for you; new ones still show) or Delete for both (permanent). Deleted messages can't be restored.",
    ["xoa cuoc tro chuyen", "xoa tin nhan", "thu hoi tin nhan", "thu hoi tin nhan da gui", "tin nhan da gui nham", "go tin nhan", "unsend", "xoa hai ben", "xoa tin nhan hai ben", "ca hai ben", "hai phia", "nguoi kia con thay", "nguoi kia co mat", "xoa tin gui nham", "gui nham tin", "xoa 2 ben", "nguoi kia co con doc", "thu hoi cho tat ca", "thu hoi voi moi nguoi", "gui nham hinh", "gui nham anh", "thu hoi anh"]),
  F("blockold", "chat", "Chặn rồi thì tin nhắn cũ, theo dõi và bỏ chặn thế nào?", "What happens to old messages and follows when I block someone?",
    BLOCK_EFFECTS + "\n• Bỏ chặn: Hồ sơ → ⋯ → Cài đặt → Người dùng đã chặn → Bỏ chặn, hoặc mở khung chat với người đó → ⋯ → Bỏ chặn",
    "Blocking doesn't delete old messages, but you can't message, call, see posts or react. Follows between you are removed both ways. Unblock from Settings → Blocked users or the chat ⋯ menu.",
    ["chan roi tin nhan cu", "tin nhan cu", "chan nham", "lo chan", "bo chan", "mo chan", "chan roi theo doi", "con theo doi nhau", "nguoi da chan", "danh sach chan"]),
  F("unmatch", "quet", "Đã kết nối trên Quẹt mà không muốn nói chuyện nữa thì sao?", "How do I unmatch on Swipe?",
    "Mở khung chat với người đó → ⋯ → **Huỷ kết nối**. Hai bạn không còn trong danh sách Kết nối của nhau (tin nhắn cũ vẫn giữ). Muốn ngừng liên lạc hẳn thì dùng **Chặn**.",
    "Open the chat → ⋯ → Unmatch. You'll leave each other's Connections (old messages stay). To stop contact entirely, Block.",
    ["huy ket noi", "bo ket noi", "unmatch", "khong muon noi chuyen nua", "xoa ket noi", "go ket noi"]),
  F("quetlikes", "quet", "Thích ai đó trên Quẹt thì người đó có biết không?", "Does someone know I liked them on Swipe?",
    "Không nha — thích một chiều thì người kia **không được báo**. Chỉ khi **cả hai cùng thích** mới thành Kết nối, lúc đó hai bên cùng nhận thông báo và nhắn tin được. Lỡ thích nhầm thì bấm ↺ (hoàn tác) ngay — nếu đã thành Kết nối thì hoàn tác cũng huỷ kết nối đó.",
    "No — one-way likes aren't notified. Only when you both like each other does it become a Connection (both notified). Liked by mistake? Tap ↺ undo — it also removes the match if one formed.",
    ["nguoi kia co biet", "co biet minh thich", "biet toi da thich", "thich ho", "nhin thay toi da thich", "thu hoi luot thich", "lo bam thich", "lo thich", "cung bam thich", "thich nhau", "chua thich lai", "thich mot phia", "thich mot chieu", "ho co biet"]),
  F("quetneeds", "quet", "Tạm dừng nhu cầu rồi bật lại, hay đăng nhiều nhu cầu cùng lúc được không?", "Can I pause and reactivate a need, or have several at once?",
    "• **Tạm dừng** rồi muốn dùng tiếp thì vào Quẹt → mục đó → bấm **Kích hoạt lại**, không phải tạo lại từ đầu\n• Mỗi mục (Làm quen, Công việc, Trao đổi, Game…) có nhu cầu riêng — nên vừa tìm việc vừa tìm phòng trọ (mục Trao đổi) cùng lúc được\n• Đang tạm dừng thì người khác không quẹt thấy bạn, nhưng ai đã Kết nối vẫn nhắn tin bình thường",
    "Paused needs can be reactivated (Swipe → that category → Reactivate). Each category has its own need, so job + room hunting at once is fine. Paused needs are hidden from swiping; existing connections can still message you.",
    ["kich hoat lai", "bat lai nhu cau", "tam dung nhu cau", "tao lai tu dau", "nhieu nhu cau", "cung luc", "dong thoi", "vua tim viec vua"]),
  F("quetprivacy", "quet", "Quẹt có lộ địa chỉ nhà mình không?", "Does Swipe reveal my address?",
    "Không nha. Quẹt chỉ hiện **khoảng cách ước tính** (nếu bạn bật định vị khi quẹt) và khu vực bạn tự ghi — không hiện địa chỉ hay vị trí chính xác. Không bật định vị thì người khác không thấy khoảng cách tới bạn.",
    "No. Swipe only shows an approximate distance (if you turn on location while swiping) and the area you typed — never your exact address.",
    ["dia chi nha", "vi tri chinh xac", "lo dia chi", "biet nha", "biet cho o", "khoang cach tinh tu"]),
  F("postpublic", "profile", "Người lạ có xem được bài trên trang cá nhân không? Sửa bài có báo cho ai không?", "Can strangers see my profile posts? Does editing notify anyone?",
    "• Bài trên trang cá nhân là **công khai**: ai mở hồ sơ bạn cũng đọc được, **trừ người đã chặn** (hai bên không xem được bài của nhau). Chưa có chế độ \"chỉ bạn bè\" hay ẩn bài với từng người\n• **Sửa bài** không gửi thông báo cho ai và hiện chưa có nhãn \"đã chỉnh sửa\"\n• Bài đã xoá thì không khôi phục được",
    "Profile posts are public — anyone viewing your profile can read them except people you've blocked. No friends-only mode yet. Editing doesn't notify anyone and there's no 'edited' label yet. Deleted posts can't be restored.",
    ["nguoi la", "nguoi la xem", "ai xem duoc bai", "ai cung xem", "cong khai", "chi ban be", "danh cho ban be", "chua ket ban", "sua bai co thong bao", "sua noi dung bai", "nhan da chinh sua", "da chinh sua"]),
  F("bizfollowers", "biz", "Theo dõi quán thì quán có biết mình không?", "Does a business know who follows it?",
    "Có nha: danh sách **người theo dõi doanh nghiệp** xem được khi bấm vào số người theo dõi trên trang doanh nghiệp (chủ quán thấy tên bạn). Nhận ưu đãi ở quán thì app **tự theo dõi** quán đó và tính bạn vào **Khách quen** của quán. Không muốn nữa thì bấm Bỏ theo dõi.",
    "Yes — tapping a business's follower count shows who follows it (the owner sees your name). Claiming an offer auto-follows the business and counts you as a regular. Unfollow anytime.",
    ["quan co biet", "chu quan co biet", "quan biet ai theo doi", "ai theo doi quan", "nguoi theo doi quan", "danh sach nguoi theo doi"]),
  F("reviewdel", "biz", "Chủ quán có xoá được đánh giá của khách không?", "Can owners delete customer reviews?",
    "Không nha. Chỉ **người viết** mới sửa / xoá đánh giá của mình (hoặc Ban quản trị khi đánh giá vi phạm). Chủ quán **trả lời** công khai được, thấy đánh giá sai sự thật thì bấm **Báo cáo** để Ban quản trị xem xét.",
    "No. Only the reviewer (or admins, for violations) can edit/delete a review. Owners can reply publicly or report it.",
    ["xoa danh gia", "go danh gia", "an danh gia", "danh gia bi xoa", "chu quan xoa", "nut xoa danh gia", "xoa review", "review 1 sao", "bi review", "danh gia oan", "review oan"]),
  F("bizdelete", "biz", "Xoá doanh nghiệp đã đăng hoặc chuyển cho người khác được không?", "Can I delete or transfer a business?",
    "Hiện **chưa có nút tự xoá** hay chuyển doanh nghiệp sang tài khoản khác. Bạn liên hệ Ban quản trị (Hồ sơ → ⋯ → Trợ giúp & Liên hệ) để được hỗ trợ. Muốn tạm ngưng ưu đãi thì ở từng ưu đãi bấm **Tạm ẩn**.",
    "There's no self-serve delete or transfer yet — contact the admins. To pause an offer, tap Hide on it.",
    ["xoa doanh nghiep", "xoa quan", "go doanh nghiep", "ngung hoat dong doanh nghiep", "dong cua tren app", "chuyen quyen", "chuyen doanh nghiep"]),
  // 05/12 tối (bộ GPT-3601–3900 đợt 2): nghi tài khoản bị người lạ đăng nhập — đối chiếu code: chưa có danh sách thiết bị / đăng xuất từ xa (auth.tsx chỉ signOut local)
  F("hacked", "account", "Thấy tài khoản đăng nhập ở máy lạ, nghi bị người khác dùng thì làm sao?", "I think someone else logged into my account — what do I do?",
    "Làm ngay mấy việc này nha 🔐\n• **Đổi mật khẩu** liền: Hồ sơ → ⋯ → Cài đặt (/ho-so?view=settings) → Đổi mật khẩu — chọn mật khẩu mới chưa dùng ở đâu khác\n• Nếu dùng chung mật khẩu đó cho email / tài khoản khác thì **đổi luôn ở đó** (nhất là email đăng nhập)\n• Báo **Ban quản trị** qua Hồ sơ → ⋯ → Trợ giúp & Liên hệ, kể thời điểm thấy lạ\n• **Không đưa mật khẩu hay mã xác nhận cho ai**, kể cả người xưng là admin\nHiện app **chưa có** trang xem / đăng xuất các thiết bị khác.",
    "Change your password right away (Profile → ⋯ → Settings → Change password), change it anywhere else you reused it (especially your email), report to the admins via Help & Contact, and never share your password or codes. There's no device list / remote sign-out yet.",
    ["may la", "thiet bi la", "khong nhan ra", "bi hack", "bi hack tai khoan", "nguoi khac dang nhap", "ai do dang nhap", "dang nhap la", "bi dung trom", "bi chiem tai khoan", "lo mat khau", "lo mat khau roi"]),
  F("multidevice", "account", "Đăng nhập cùng lúc trên điện thoại và máy tính được không?", "Can I be logged in on phone and computer at once?",
    "Được nha — mở iLomi bằng trình duyệt trên máy tính (hoặc cài như app) rồi đăng nhập; dùng cùng một tài khoản trên điện thoại và máy tính cùng lúc bình thường. Hiện app **chưa có** trang xem / đăng xuất các thiết bị khác; nghi ai dùng tài khoản của mình thì **đổi mật khẩu** ngay và báo Ban quản trị.",
    "Yes, you can be logged in on several devices. There's no device list yet — if you suspect misuse, change your password and tell the admins.",
    ["nhieu thiet bi", "may tinh", "hai may", "2 may", "dang nhap tren may tinh", "cung luc", "dien thoai va may tinh", "thiet bi khac", "doi dien thoai", "dien thoai moi"]),
  F("rejected", "start", "Tài khoản bị từ chối duyệt thì sao, đăng ký lại được không?", "My account was rejected — can I register again?",
    "Chưa được duyệt thì app hiện màn **\"Tài khoản đang chờ duyệt\"**. Nếu Ban quản trị **từ chối** hoặc cần **bổ sung thông tin**, màn hình đó ghi rõ kèm **lý do**, và bạn nhận thông báo. Bạn sửa lại thông tin ở Hồ sơ, hoặc liên hệ Ban quản trị (Email / Zalo / Facebook ở Hồ sơ → ⋯ → Trợ giúp & Liên hệ) — đừng tạo nhiều tài khoản mới nha.",
    "Until approved you see the pending screen. If the admins reject your account or need more info, that screen shows the reason and you get a notification. Update your profile or contact the admins rather than creating new accounts.",
    ["bi tu choi", "tu choi tai khoan", "dang ky lai", "duyet chua", "da duoc duyet chua", "xem trang thai duyet", "cho duyet bao lau", "duyet bao lau"]),
  F("pages", "start", "Thông báo, Hướng dẫn, Góp ý, Điều khoản nằm ở đâu?", "Where are Notifications, Guide, Feedback and Terms?",
    "• 🔔 **Thông báo**: biểu tượng chuông (/thong-bao)\n• 📘 **Hướng dẫn** dùng app: /huong-dan\n• 💡 **Góp ý / đề xuất tính năng**: /de-xuat\n• 🚩 **Báo cáo của tôi** (theo dõi phản hồi): /bao-cao-cua-toi\n• 📄 **Điều khoản**, Chính sách bảo mật, Chính sách cookie: ở chân Trang chủ",
    "Notifications: bell (/thong-bao). Guide: /huong-dan. Feedback: /de-xuat. My reports: /bao-cao-cua-toi. Terms, Privacy, Cookies: footer of Home.",
    ["thong bao nam o dau", "xem thong bao", "huong dan", "huong dan su dung", "gop y", "de xuat", "y tuong cai thien", "gui y tuong", "dieu khoan", "quy dinh su dung", "chinh sach bao mat", "chinh sach cookie"]),
  F("questline", "start", "Questline là gì?", "What is Questline?",
    "Questline là **trang kiểm thử nội bộ** của Ban quản trị (danh sách việc để thử từng tính năng trước khi cập nhật) — tài khoản thường không vào được và không cần dùng nha. Điểm của bạn tính từ việc nhận ưu đãi (xem Điểm và cấp bậc).",
    "Questline is an internal admin test checklist — regular accounts can't open it.",
    ["questline", "quest line", "nhiem vu"]),
  F("absent", "start", "App có Story, bình chọn, lưu bài, hẹn giờ đăng, gửi file không?", "Does the app have stories, polls, saved posts, scheduled posts, message search, file sending?",
    "Mấy cái này iLomi **chưa có** nha 🙏\n• Story 24 giờ, bài dạng **bình chọn**, **lưu bài** để đọc sau, **hẹn giờ đăng** bài\n• Gửi **file** PDF / Word (chat gửi được ảnh, GIF, sticker, tin nhắn thoại)\n• **Xuất / tải** toàn bộ tin nhắn ra file\n• Xem **ai đã xem hồ sơ / bài** của mình\n• **Tạm ẩn hồ sơ** (chỉ có xoá tài khoản qua Ban quản trị)\n• Đăng nhập bằng **Zalo / Facebook**, **đồng bộ danh bạ** (chỉ có tên đăng nhập + mật khẩu, hoặc Google)\nMuốn có tính năng nào thì góp ý ở /de-xuat nha 💡",
    "Not available yet: 24h stories, polls, saved posts, scheduled posts, sending PDF/Word files, seeing who viewed your profile, temporarily hiding your profile, Zalo / Facebook login or contact sync (only username + password, or Google). Suggest features at /de-xuat.",
    ["story", "tin 24h", "24 gio", "binh chon", "khao sat", "poll", "luu bai", "doc sau", "hen gio dang", "dat lich", "tu dang", "file pdf", "file word", "gui file", "gui tai lieu", "gui file tai lieu", "ai vua vao xem ho so", "xem ho so cua minh", "tam an ho so", "an ho so", "nut luu", "luu lai de xem sau", "luu bai viet", "hen gio tu dang", "dang tu dong", "story 24", "story 24 tieng", "dang nhap zalo", "dong bo danh ba", "danh ba", "dang nhap facebook", "login zalo", "len lich bai dang", "len lich dang", "bai dang tu chay", "tu chay", "xuat tin nhan", "xuat toan bo tin nhan", "xuat ra file", "luu tru tin nhan"]),
  F("chatsearch", "chat", "Tìm lại tin nhắn cũ trong một cuộc trò chuyện thế nào?", "How do I search old messages in a chat?",
    "Mở khung chat với người đó → bấm **⋯** góc trên → **Tìm trong cuộc trò chuyện** → gõ chữ cần tìm (từ 2 chữ cái). Chạm một kết quả là app nhảy tới đúng tin đó. Ô tìm ở danh sách Tin nhắn thì tìm theo **tên người**.",
    "Open the chat → ⋯ → Search in conversation → type at least 2 letters; tap a result to jump to it. The search box on the Messages list finds people by name.",
    ["tim tin nhan", "tim tin nhan cu", "tim kiem tin nhan", "tim lai tin nhan", "tim chu trong tin nhan", "tim theo tu khoa", "tu khoa tin nhan", "search tin nhan", "tim lai chu", "tim chu", "tim tu khoa", "tim lai tin", "tim lai cau", "cau minh nhan", "doan chat dai", "trong doan chat"]),
  F("nofav", "explore", "Có mục yêu thích / lưu địa điểm không?", "Is there a favorites / saved places list?",
    "iLomi chưa có danh sách yêu thích hay lưu địa điểm. Muốn nhớ một doanh nghiệp thì bấm **Theo dõi** ở trang doanh nghiệp đó (bỏ theo dõi cũng ở đó) — bạn sẽ nhận tin ưu đãi mới của họ.",
    "iLomi has no favorites / saved places list yet. To keep a business, tap **Follow** on its page (unfollow there too).",
    ["dia diem da luu", "danh sach yeu thich", "muc yeu thich", "luu dia diem", "xoa dia diem da luu", "bo yeu thich", "da luu", "luu quan", "luu rieng", "quan minh thich", "quan yeu thich", "danh sach quan", "ghim quan", "len dau danh sach", "ghim len dau", "da bam thich", "bam thich truoc day", "quan da thich"]),
  F("timezone", "account", "Chỉnh múi giờ trong app ở đâu?", "Where do I change the time zone?",
    "iLomi không có cài đặt múi giờ riêng — giờ hiển thị theo **múi giờ của điện thoại / máy tính**. Giờ bị lệch thì vào cài đặt Ngày & giờ của máy, bật “tự động”, rồi mở lại app.",
    "iLomi has no time zone setting — times follow your **device's time zone**. If they're off, fix Date & Time on your device and reopen the app.",
    ["mui gio", "lech gio", "gio hien thi", "sai gio", "time zone", "timezone", "gio viet nam", "chon gio", "song o nuoc ngoai"]),
  F("locperm", "account", "Không muốn chia sẻ vị trí thì sao?", "I don't want to share my location",
    "Không cho vị trí vẫn dùng iLomi bình thường nha. Vị trí chỉ dùng khi bạn chọn **Gần đây** ở Khám phá, bật định vị khi quẹt, hay ghim vị trí doanh nghiệp (khi quẹt, người khác chỉ thấy khoảng cách nếu bạn bật). Muốn tắt: vào cài đặt quyền của trình duyệt / điện thoại cho iLomi → Vị trí → Chặn (Android có thể chọn “vị trí gần đúng”).",
    "You can use iLomi without location. It's only used when you choose Nearby in Explore, enable location while swiping, or pin a business (while swiping, others only see a distance if you turn it on). Turn it off in your browser/phone permissions.",
    ["quyen vi tri", "chia se vi tri", "khong muon chia se vi tri", "tat vi tri", "tat dinh vi", "vi tri chinh xac", "cho phep vi tri", "biet vi tri", "lay vi tri", "yeu cau vi tri", "xin vi tri"]),
  F("logout", "account", "Đăng xuất thế nào? Sao mình bị đăng xuất?", "How do I log out? Why was I logged out?",
    "Đăng xuất: Hồ sơ → ⋯ → Đăng xuất (chỉ đăng xuất trên máy đó). Nếu tự nhiên bị đăng xuất trên Android, bạn vào Cài đặt ứng dụng của app và tắt “Quản lý ứng dụng nếu không dùng”, rồi đăng nhập lại nha.",
    "Log out: Profile → ⋯ → Log out (this device only). If Android logs you out on its own, turn off “Manage app if unused” for the app and log in again.",
    ["dang xuat", "bi dang xuat", "thoat tai khoan", "thoat ra", "thoat ra khoi tai khoan", "thoat khoi tai khoan", "thoat app", "logout", "tu dang xuat"]),
  F("deleteacc", "account", "Xoá tài khoản thế nào?", "How do I delete my account?",
    "Hiện chưa có nút tự xoá tài khoản trong app. Bạn liên hệ Ban quản trị (Hồ sơ → ⋯ → Trợ giúp & Liên hệ) để được hỗ trợ xoá nha.",
    "There's no self-delete button yet — contact the admins via Profile → ⋯ → Help & Contact.",
    ["xoa tai khoan", "huy tai khoan", "khoa tai khoan", "delete account", "xoa acc", "xoa vinh vien tai khoan", "xoa vinh vien"]),
  F("privacy", "account", "Thông tin cá nhân của mình có an toàn không?", "Is my personal data safe?",
    "App chỉ dùng thông tin để vận hành dịch vụ, không bán dữ liệu. Ngày sinh không hiển thị công khai. Chi tiết xem Chính sách bảo mật ở chân Trang chủ. Lomi không bao giờ hỏi mật khẩu hay mã OTP của bạn 🔒",
    "Data is only used to run the service and never sold. Your birthday isn't public. See the Privacy Policy at the bottom of Home. Lomi never asks for your password or OTP 🔒",
    ["bao mat", "an toan thong tin", "du lieu ca nhan", "privacy", "rieng tu", "chinh sach"]),
  F("lomi", "account", "Lomi là ai, hỏi Lomi được gì?", "Who is Lomi?",
    "Mình là Lomi — trợ lý của iLomi 🌱 Mình giỏi mấy việc này:\n• 🔮 Bói Tarot: cứ gõ câu hỏi, vd “bói xem khi nào mình có việc mới”\n• 💬 Tâm sự, tư vấn tình cảm – tâm lý: buồn, áp lực, cãi nhau với người yêu… kể mình nghe nha\n• 🩺 Sức khoẻ thường gặp: kể triệu chứng, mình gợi ý nên làm gì, kiêng gì, khám khoa nào\n• 📱 Cách dùng app, gợi ý quán ăn, tư vấn kinh doanh\nTất cả đều miễn phí nha! Kéo mình đi đâu cũng được, thả sát mép thì mình nấp cho đỡ vướng 😄",
    "I'm Lomi, the iLomi assistant 🌱 Tarot readings, a listening ear (love & wellbeing), common health tips, and help with the app — all free! Drag me anywhere; drop me at the edge to hide 😄",
    ["lomi la ai", "ban la ai", "tro ly", "chatgpt", "chat gpt", "lomi co phai", "hoi lomi cach dung", "dung lomi de hoi", "lomi khong tra loi duoc", "cau hoi phuc tap", "hoi duoc gi", "who are you", "lomi lam duoc gi"]),
  // 06/12 (vòng 11): Lomi có nhớ / lưu chuyện mình kể không — đúng theo code: lịch sử chat lưu trên máy (30 tin gần nhất, AiAssistant saveHistory),
  //   trí nhớ (tên gọi, hoàn cảnh, loại hình kinh doanh) lưu trên máy theo tài khoản, hoàn cảnh tự hết hạn sau 45 ngày (lib/lomiMemory)
  F("lomimemory", "account", "Lomi có nhớ, có lưu lại những gì mình kể không?", "Does Lomi remember our chats?",
    "Có nhớ một chút nha 🌱\n• Lịch sử trò chuyện với Lomi chỉ **lưu trên chính máy của bạn** (khoảng 30 tin gần nhất) — đổi máy khác thì không thấy lại; bấm nút ↻ ở đầu khung chat để xoá\n• Lomi nhớ vài điều bạn **tự kể** để nói chuyện liền mạch: tên gọi, hoàn cảnh (đang ốm, sắp thi…), loại hình kinh doanh — chuyện hoàn cảnh tự quên sau 45 ngày\n• Gõ **“Lomi nhớ gì về mình?”** để xem, **“quên hết đi”** để xoá\n• Có hai thứ được gửi lên máy chủ: câu Lomi **chưa trả lời được** (lưu nguyên văn, không kèm tài khoản, để cải thiện Lomi) và **góp ý** bạn tự bấm gửi (kèm tài khoản, ban quản trị xem). Vì vậy đừng gõ số điện thoại, số giấy tờ hay chuyện riêng của người khác nha",
    "A little: your chat with Lomi is stored only on this device (about the last 30 messages). Lomi remembers a few things you tell it (name, situation, business type) on this device; situations expire after 45 days. Type “what do you remember about me?” to see, “forget everything” to clear. Two things do reach our server: questions Lomi cannot answer (stored as typed, without your account) and feedback you choose to send (with your account).",
    ["lomi co nho", "lomi nho", "co nho minh", "nho ten", "nho so thich", "lan sau nho", "luu noi dung", "lomi co luu", "luu tin nhan voi lomi", "lich su tro chuyen", "nho qua nhieu lan"]),
];

// ── Chuẩn hoá chữ (không dấu, chữ thường) ──
// 14/10: đồng thời ghi lại dạng CÓ DẤU của câu vào sổ của bộ đọc câu (lib/viMatch) — các luật bọc VR(/…/) so chuỗi không dấu
// này nhưng vẫn phân biệt được "là" / "lá", "đau" / "đầu"… theo đúng chữ người dùng gõ.
// 03/12 (engine — đọc một lần): ~600 chỗ gọi normalizeVi, nhiều lớp đọc lại cùng một câu nhiều lần trong một lượt → nhớ kết quả
//   (vẫn ghi sổ dạng có dấu mỗi lần gọi, vì sổ của bộ đọc câu đổi theo lượt).
const NORM_CACHE = new Map<string, string>();
export function normalizeVi(s: string): string {
  const hit = NORM_CACHE.get(s);
  if (hit !== undefined) {
    registerVi(s, hit);
    return hit;
  }
  const out = normalizeViRaw(s);
  if (NORM_CACHE.size > 4000) NORM_CACHE.clear();
  NORM_CACHE.set(s, out);
  registerVi(s, out);
  return out;
}
function normalizeViRaw(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Từ đồng nghĩa / viết tắt hay gặp → quy về một cách viết.
const SYN: [RegExp, string][] = [
  [VN(/\b(khuyến mãi|voucher|deal|coupon|giảm giá|offer|sale)\b/g), "uu dai"],
  [VN(/\b(app này để làm gì|app để làm gì|app này dùng để làm gì|ứng dụng này để làm gì|app này làm được gì|app này có gì)\b/g), "lien minh lien doanh la gi"],
  [VN(/\b(tốn phí|mất tiền|trả phí|có phí|tốn tiền|tính phí|thu phí|free không|miễn phí không)\b/g), "mat phi"],
  [VR(/\b(mk|pass word|password|pw)\b/g), "mat khau"],
  [VR(/\b(tk|acc|account|nick|nik)\b/g), "tai khoan"],
  [VN(/\b(sdt|sđt|số dt|số đt|dt|đt)\b/g), "so dien thoai"],
  [VR(/\b(dn)\b/g), "doanh nghiep"],
  [VN(/\b(dk|đk|dki|đki|đăng kí|đăng ký|dangky|dangki)\b/g), "dang ky"],
  [VR(/\b(matkhau)\b/g), "mat khau"],
  [VN(/\b(noti|notification|thông báo đẩy)\b/g), "thong bao"],
  [VN(/\b(ib|inbox|chat riêng)\b/g), "nhan tin"],
  [VN(/\b(shipper|xe ôm|grab)\b/g), "tai xe"],
  [VR(/\b(swipe)\b/g), "quet"],
  [VR(/\b(ava)\b/g), "anh dai dien"],
  [VN(/\b(k|ko|không|hông|hong|hok|hk)\b/g), "khong"],
  [VN(/\b(dc|đc|được|dk được|đk được)\b/g), "duoc"],
  [VN(/\b(sao|tại sao|vì sao)\b/g), "sao"],
  // 30/09 r6: cách hỏi đời thường ("1 ngày quẹt đc mấy lần", "admin duyệt lâu k")
  [VN(/\b(1 ngày|một ngày|mỗi hôm|1 hôm)\b/g), "moi ngay"],
  [VN(/\b(mấy lần|bao nhiêu lần|mấy lượt|mấy cái)\b/g), "bao nhieu luot"],
  [VN(/\b(duyệt lâu|lâu duyệt|bao giờ được duyệt|khi nào được duyệt|duyệt bao lâu|chờ duyệt lâu)\b/g), "bao lau duoc duyet"],
  [VN(/\b(ad|quản trị viên|ban quản trị)\b/g), "admin"],
  // 01/10 r3 (theo tài liệu Kir): từ tiếng Anh hay chen vào câu Việt — hiểu theo NGHĨA, không bắt gõ tiếng Việt chuẩn.
  // Chỉ quy về một cách viết để so khớp nội bộ; câu hiển thị và câu Lomi đáp không bị "dịch máy móc".
  [VN(/\b(log in|login|sign in|signin)\b/g), "dang nhap"],
  [VR(/\b(log out|logout|sign out|signout)\b/g), "dang xuat"],
  [VN(/\b(sign up|signup)\b/g), "dang ky"],
  [VN(/\b(profile|profle|trang cá nhân của mình)\b/g), "ho so"],
  [VN(/\b(info|infor|information|thông tin chi tiết)\b/g), "thong tin"],
  [VN(/\b(update|cập nhập|up date)\b/g), "cap nhat"],
  [VN(/\b(comment|cmt|com men)\b/g), "binh luan"],
  [VR(/\b(share)\b/g), "chia se"],
  [VN(/\b(like|liked) (bài|post|ảnh|status|bài viết)\b/g), "tha tim $2"],
  [VR(/\b(post|dang post)\b/g), "bai viet"],
  [VN(/\b(member|thành viên vip)\b/g), "thanh vien"],
  [VR(/\b(support|help|helpdesk|cskh)\b/g), "ho tro"],
  [VR(/\b(review|rv)\b/g), "danh gia"],
  [VR(/\b(follow|flw|fl)\b/g), "theo doi"],
  [VR(/\b(unfollow|unfl)\b/g), "bo theo doi"],
  [VR(/\b(video call|call video|facetime)\b/g), "goi video"],
  [VN(/\b(call|gọi call)\b/g), "goi dien"],
  [VR(/\b(group|gr|grp)\b/g), "nhom"],
  [VR(/\b(free)\b/g), "mien phi"],
  [VN(/\b(code|mã code)\b/g), "ma"],
  [VN(/\b(user|người xài)\b/g), "nguoi dung"],
];
// Từ đệm, không mang nghĩa khi so khớp.
const STOP = new Set(
  "la gi the nao sao lam cach o dau duoc khong co toi tui t minh em anh a e oi vay nhi nha nhe voi cho cua va hay thi ma de muon can biet giup huong dan chi hoi di roi nao ai lomi app nay do day cai nhung cac mot nhu nguoi ta vao ra len xuong".split(
    " ",
  ),
);

function canon(text: string): string {
  let n = ` ${normalizeVi(text)} `;
  for (const [re, to] of SYN) n = n.replace(re, to);
  return n.replace(/\s+/g, " ").trim();
}
const tokens = (s: string) => s.split(" ").filter((w) => w && !STOP.has(w));

// Chịu được gõ sai 1 ký tự với từ từ 4 chữ trở lên.
function near(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let diff = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++diff > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return diff + (a.length - i) + (b.length - j) <= 1;
}

// Chỉ mục từ cho từng câu hỏi (tính 1 lần).
type Indexed = { f: Faq; text: string; toks: Set<string>; kws: string[]; qv: string; acc: Map<string, Set<string>> };
let INDEX: Indexed[] | null = null;
function index(): Indexed[] {
  if (INDEX) return INDEX;
  INDEX = FAQS.map((f) => {
    const kws = [...new Set(f.kw.map(canon))]; // bỏ trùng sau khi quy đồng nghĩa (vd "thong bao day" → "thong bao")
    // (20/10 audit: câu mẫu tiếng Việt cũng đi qua cùng bảng che chữ khác nghĩa như câu người dùng — "tài xế ĐANG tới" hai bên cùng là "dangx")
    const qv = canon(maskStrict(f.q.vi, APP));
    const text = ` ${[qv, canon(f.q.en), ...kws].join(" | ")} `;
    return { f, text, toks: new Set(tokens(text.replace(/\|/g, " "))), kws, qv, acc: accVocab(f.q.vi) };
  });
  return INDEX;
}

// 04/12 tối (BAO_CAO §24): chữ CÓ DẤU người dùng gõ phải đúng là chữ của câu mẫu / câu trả lời — trước đây so bỏ dấu nên
//   "bánh không bị BỞ" khớp "yêu cầu BỔ sung", "móng chân" ≈ "mông"… Mỗi mục FAQ giữ các dạng có dấu của từng chữ (bỏ dấu → các dạng có dấu);
//   chữ người dùng gõ có dấu mà mục có chữ đó ở dạng KHÁC dấu (và không có đúng dạng này) thì không tính là trùng.
// (dạng so: chữ bỏ dấu + các dấu sắp xếp — "hoà" = "hòa", chỗ đặt dấu thanh không tính)
//   Chỉ so dấu MŨ / MÓC / TRĂNG và "đ" (ô ≠ ơ ≠ o, ư ≠ u, ă ≠ â ≠ a): khác dấu THANH thì bỏ qua — "sử dụng" vs "dùng" vẫn là một ý.
const accKey = (w: string) => `${normalizeVi(w)}|${[...w.normalize("NFD")].filter((c) => /[\u0302\u0306\u031b]/.test(c)).sort().join("")}${w.includes("đ") ? "đ" : ""}`;
function accVocab(t: string): Map<string, Set<string>> {
  const m = new Map<string, Set<string>>();
  for (const w of t.normalize("NFC").toLowerCase().match(/\p{L}+/gu) ?? []) {
    if (!/\P{ASCII}/u.test(w)) continue;
    const b = normalizeVi(w);
    if (!m.has(b)) m.set(b, new Set());
    m.get(b)!.add(accKey(w));
  }
  return m;
}
function accClash(qAcc: Map<string, string>, acc: Map<string, Set<string>>, w: string): boolean {
  const a = qAcc.get(w);
  if (!a) return false;
  const forms = acc.get(w);
  return !!forms && !forms.has(a);
}
export function scoreAll(text0: string, exactOnly = false): { f: Faq; score: number; cover: number }[] {
  const qAcc = new Map<string, string>();
  for (const w of text0.normalize("NFC").toLowerCase().match(/\p{L}+/gu) ?? []) if (/\P{ASCII}/u.test(w)) qAcc.set(normalizeVi(w), accKey(w));
  // 11/10: "đau chân lắm" gõ có dấu không phải hỏi cách "chặn" người dùng (bỏ dấu thì trùng) — lib/lomiAccent.
  const text = maskStrict(text0, APP);
  const n = ` ${canon(text)} `;
  // Câu toàn từ phổ biến ("lomi là ai", "app này là gì") → vẫn so từng từ, không bỏ từ đệm.
  const qt0 = tokens(n.trim());
  const qt = qt0.length ? qt0 : n.trim().split(" ").filter(Boolean);
  if (!qt.length) return [];
  return index()
    .map(({ f, text: ft, toks, kws, qv, acc }) => {
      let score = 0;
      // 1) Trùng cụm từ khoá: cụm càng dài càng chắc.
      for (const k of kws) {
        if (k && n.includes(` ${k} `) && !k.split(" ").some((w) => accClash(qAcc, acc, w))) score += k.split(" ").length >= 2 ? 3 + k.split(" ").length : qt.length <= 3 ? 3 : 1.5;
      }
      // 2) Trùng nguyên câu hỏi mẫu.
      if (n.includes(` ${qv} `) || n.includes(` ${canon(f.q.en)} `)) score += 12;
      // 3) So từng từ (có chịu gõ sai 1 ký tự) + thưởng cặp từ liền nhau.
      let hit = 0;
      for (const w of qt) {
        if (accClash(qAcc, acc, w)) continue;
        if (toks.has(w)) hit++;
        else if (!exactOnly && w.length >= 4) for (const t of toks) if (near(w, t)) { hit += 0.8; break; }
      }
      for (let i = 0; i + 1 < qt.length; i++) if (ft.includes(` ${qt[i]} ${qt[i + 1]} `)) score += 1.5;
      const cover = hit / qt.length;
      score += hit * cover * 1.6;
      return { f, score, cover };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
}

const DECIDE = VN(/\b(có nên|nên hay không|có cần phải|có nên hay không)\b/);
const HEALTH_TALK = /(?<![\p{L}])(ngủ|giấc|đau|sốt|ho|bệnh|thuốc|chóng mặt|buồn nôn|tiêu chảy|táo bón|khó thở|nấm|móng chân|móng tay|ngứa|mẩn|sưng|viêm|dị ứng|lưỡi|nổi mề đay|tê|nhức)(?![\p{L}])/u;
const APP_NOUN = VN(/\b(app|ứng dụng|membership|hội viên|thành viên|ưu đãi|mã ưu đãi|doanh nghiệp|quẹt|tài khoản|mật khẩu|lomi|liên minh|hồ sơ|bài đăng|nhóm chat|thông báo|đưa đón|tài xế|cộng đồng|xác minh|đăng ký|đăng nhập|ilomi|cuộc trò chuyện|khung chat|hệ thống|khám phá|bản đồ|google maps|bộ lọc)\b/);
// Câu nhờ VIẾT / SÁNG TẠO → không trả lời bằng FAQ.
const CREATIVE =
  VN(/\b(viết (giúp|hộ|dùm|giùm|cho mình|bài|caption|mô tả|nội dung|quảng cáo|content)|soạn|sáng tác|caption|mô tả giúp|ý tưởng cho|đặt tên|slogan|content|bài đăng cho|write|draft)\b/);

/** Câu trả lời chắc chắn nhất (hoặc null nếu chưa đủ chắc). */
const FAQ_NEED: Record<string, RegExp> = {
  // 06/12 (vòng 5): "khách yêu cầu chỉnh sửa thêm ngoài thoả thuận" (chuyện với khách) không phải hồ sơ doanh nghiệp bị yêu cầu bổ sung
  bizstatus: /\b(doanh nghiep|ho so|app|ilomi|duyet|ban quan tri|tu choi|xuat hien|hien thi|len app|tren app|gui thong tin)\b/,
  // 27/11 (bộ test chuyện may rủi): "trúng số có phải đóng thuế không" từng ra câu dòng trạng thái — phải nhắc đúng dòng trạng thái / hồ sơ.
  status: /\b(trang thai|status|ghi chu|ho so|profile|anh dai dien)\b/,
  // 27/11 (bộ ChatGPT): "đi phỏng vấn mà hỏi mức lương mong muốn thì trả lời sao" từng ra cách dùng Quẹt; "thi rớt đại học có được đăng ký xét
  //   tuyển cao đẳng không" từng ra cách đăng ký tài khoản — hai câu này phải nhắc tới app / tài khoản.
  quetjob: /\b(quet|app|ilomi|dang tin|dang bai|muc|tim viec|viec lam them|lam them|tuyen nguoi|tuyen nhan vien|xin viec|kiem viec)\b/,
  // Không suy ra sự cố chỉ từ động từ chung ("lấy lại", "không nhận").
  deleterestore: /\b(xoa|khoi phuc tai khoan|mo lai tai khoan|deleted|restore)\b/,
  hacked: /\b(hack|hacked|may la|thiet bi la|dang nhap la|nguoi la|bi chiem|dung trom|nguoi khac|ai do|lo mat khau|khong nhan ra|trai phep|someone else)\b/,
  register: /\b(tai khoan|app|ilomi|dang nhap|nick|acc|account|thanh vien|ung dung)\b/,
  ridprice: /\b(xe|cuoc|chuyen (xe|di)|dat chuyen|huy chuyen|giao|ship|tai xe|km|dua don|dat xe|grab|taxi|cho nguoi|cho hang|van chuyen|gia app|gia cuoi cung)\b/,
  claimexp: /\b(ma|uu dai|voucher|khuyen mai|code|giam gia|da nhan|nhan lai)\b/,
  // 31/10 (danh sách ChatGPT lần 6): "mỗi tuần ăn cá mấy lần", "nhập sai mật khẩu mấy lần" từng ra số lượt quẹt
  quetlimit: /\b(quet|luot|swipe)\b/,
  // 01/11 (vòng 22): "nhóm máu O là gì" không phải hỏi tạo nhóm chat
  group: /\b(chat|tin nhan|nhan tin|thanh vien|tao nhom|vao nhom|roi nhom|moi nhom|group|truong nhom|them nguoi)\b/,
  // 01/11: "bao nhiêu tuổi thì nên đi khám mắt" là hỏi mốc tuổi cho việc khác, không phải mấy tuổi được dùng app
  // 13/11: "đu đủ có TÁC DỤNG gì" (bỏ dấu "du du … tac dung") từng ra câu "dưới 18 tuổi" — "dụng" trong "tác dụng / công dụng" không phải "dùng app"
  age: /\b(app|ung dung|ilomi|lomi|tai khoan|acc|dang ky|(?<!(?:tac|cong|su) )dung|xai|choi|tham gia|tao)\b/,
  // 01/11: "quán này có ưu đãi không" là hỏi quán có ưu đãi, không phải phàn nàn quán không giữ đúng ưu đãi
  // 12/11 (bộ 1.000 câu): "mình cần THEO DÕI những dấu hiệu gì", "mẫu CHÍNH SÁCH đặt cọc cho quán", "chạy quảng cáo TỐN TIỀN",
  //   "thẻ TÍCH ĐIỂM hay ưu đãi lần sau" — chữ trùng câu hỏi app nhưng không nói về app
  friends: /^(?!.*\b(that long|kho ket ban|cang lon|ban than|tri ky)\b).*\b(ban be|follow|nguoi theo doi|dang theo doi|theo doi( duoc)? (ai|nguoi|ho|ban|minh|toi|lai)|khong theo doi duoc|ket ban|huy theo doi|bo theo doi)\b/,
  privacy: /\b(bao mat|du lieu|thong tin (ca nhan|cua minh|cua toi)|rieng tu|ngay sinh|lo thong tin|ban du lieu)\b/,
  free: /\b(app|ung dung|ilomi|lomi|membership|hoi vien|thanh vien|tai khoan|dung app|xai app|thu phi|phi dich vu|mat phi)\b/,
  points: /\b(cap bac|len hang|hang (dong|bac|vang|kim cuong)|huy hieu|diem (cua minh|cua toi|hoat dong|thuong|ilomi)|bao nhieu diem|diem (va|vs|voi) (bac|cap)|ilomi|app)\b/,
  // 03/12: "vừa bị hủy chuyến du lịch, nhẹ cả người" không phải hỏi huỷ cuốc xe Đưa đón
  ridecancel: /^(?!.*\b(du lich|may bay|chuyen bay|tour|di choi|cong tac)\b)/,
  // 05/12: "Vậy nếu đổi thứ tự thì có sao không?" (câu nối không có lượt trước) từng ra cách sắp xếp ảnh — phải nhắc ảnh / bài
  postphotos: /\b(hinh|photo|bai|album|tam anh|buc anh|cac anh|nhieu anh|mot anh|them anh|xoa anh|bo anh|thay anh|sua anh|sap xep anh|anh (trong|cua|tren|bai))\b/, // (05/12: "anh" cũng là đại từ — "Anh đang phân vân…")
  wall: /^(?!.*\b(chan|block)\b)/,
  // 05/12 tối: "bị CHÊ giọng nói quê mùa" (không phải đánh giá quán), "tủ lạnh có trứng… làm bữa tối được không" (không phải bài công khai)
  reviewreply: /\b(danh gia|review|khach|quan|tra loi|phan hoi|sao|doanh nghiep)\b/,
  postpublic: /\b(bai|ho so|trang|dang|cong khai|xem|ban be)\b/,
  // 05/12 chiều (bộ GPT-3601–4030): "không xứng đáng nhận sự quan tâm", "sợ mọi người nhận ra em không giỏi" — không phải hỏi khách quen / quẹt
  regulars: /\b(khach|uu dai|doanh nghiep|tiem|cua hang|he thong|app|cua quan|chu quan|quan (an|ca phe|cafe|nuoc|minh|em|toi))\b/,
  quetundo: /\b(quet|ho so|hoan tac|bo qua|nut|vuot|swipe)\b/,
  chatsearch: /\b(tin nhan|cuoc tro chuyen|chat|nhan tin|search|da nhan|tro chuyen)\b/,
  postviews: /\b(xem|view|luot xem|luot qua)\b/,
  // 05/12: các FAQ mới phải nhắc đúng chuyện app ("không muốn nói chuyện với ảnh nữa" là tâm sự, "chính sách bảo hành" là làm ăn)
  unmatch: /\b(quet|ket noi|match)\b/,
  pages: /\b(app|ilomi|thong bao|huong dan|gop y|de xuat|dieu khoan|chinh sach (bao mat|cookie)|quy dinh su dung|bao cao cua toi)\b/,
  blockold: /\b(chan|block)\b/,
  quetlikes: /\b(quet|thich|ket noi)\b/,
  quetneeds: /\bnhu cau\b/,
  quetprivacy: /\b(quet|dia chi|vi tri|khoang cach)\b/,
  bizfollowers: /\b(theo doi|follow)\b/,
  multidevice: /\b(dang nhap|tai khoan|thiet bi|may tinh|dien thoai moi|doi dien thoai)\b/,
  rejected: /\b(tai khoan|duyet|dang ky)\b/,
  deleteconvo2: /\b(tin nhan|cuoc tro chuyen|chat|thu hoi)\b/,
  absent: /\b(bai dang|len lich|zalo|danh ba|facebook|xem sau|luu lai|tu dang|story|tin 24|binh chon|poll|luu bai|luu (mot|1|cai) bai|doc lai|doc sau|hen gio|dat lich|tin nhan|file|ho so|dang bai|bai viet|app|ilomi)\b/,
  msgstatus: /^(?!.*\b(thu hoi|go tin|xoa tin|gui nham)\b)/,
  what: /^(?!.*\b(cong dong|quet|uu dai|kham pha|dua don|membership|lomi la|tin dung|khach quen)\b)/,
  support: /\b(lien he|ban quan tri|admin|hotline|zalo|email|tro giup|support|helpdesk|hoi ai|bao ai|ho tro (minh|toi|em|voi|o dau)|ho tro khach hang|can ho tro|nho ho tro)\b/,
  reviewdel: /\b(xoa|go|an|mat|bien mat)\b/,
  // (05/12: "đi đâu cũng sợ người ta nhìn rồi đánh giá" — "đánh giá" = phán xét, không phải viết review)
  review: /\b(viet|cho sao|sao|review|nhan xet|doanh nghiep|quan|tiem|trang|sua|xoa|app)\b/,
  offerbad: /\b(khong giu|khong cho|tu choi|khong nhan|khong ap dung|lua|lua dao|sai|khong dung|bao cao|khieu nai|bung|nuot|khong chiu|gian lan|khong chap nhan|bi tu choi)\b/,
};
/** 05/12: câu này có đủ chữ bắt buộc của FAQ đó không (FAQ_NEED) — dùng cho đường tìm theo nghĩa. */
export function faqNeedOk(id: string, text: string): boolean {
  const need = FAQ_NEED[id];
  return !need || need.test(` ${normalizeVi(text.normalize("NFC").replace(/(^|\s)mà(?=\s|$)/giu, " "))} `);
}
// Chỉ gạt chủ đề bị chối. "Không thấy thông báo", "không có email"
// là mô tả sự cố, cần giữ phủ định để chọn đúng hướng dẫn.
function faqIntent(input: string): string {
  const text = dropCorrected(input);
  return /(?:^|\s)(?:không|chẳng|chả|hông|khong|ko|k)\s+(?:(?:muốn|cần)\s+)?(?:hỏi|hoi|nói|noi|bàn)\s/iu.test(text)
    ? dropNegated(text) : text;
}

// Giữ nguyên dấu và thứ tự từ. Câu mẫu do chính giao diện gợi ý phải
// quay về đúng mục, kể cả khi bộ chấm điểm thích một mục gần nghĩa hơn.
function questionKey(text: string): string {
  return text.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

const questions = new Map<string, Faq>();
for (const f of FAQS) {
  for (const q of [f.q.vi, f.q.en]) questions.set(questionKey(q), f);
}

export function exactFaq(text: string): Faq | undefined {
  if (text.length > 350) return;
  const key = questionKey(text);
  return questions.get(key) ?? questions.get(key
    .replace(/^(?:lomi ơi |lomi )?(?:cho (?:mình|em|anh|chị|tôi) hỏi |mình muốn hỏi )?/u, "")
    .replace(/ (?:ạ|vậy ạ|nhỉ|nha)$/u, ""));
}

/** Ai thực hiện việc chặn? Cùng một động từ nhưng hướng dẫn khác nhau. */
export function blockActor(text: string): "app" | "other" | null {
  const n = normalizeVi(maskStrict(text, APP));
  if (/\b(bi (app|ilomi|ung dung|he thong) (chan|block)|(app|ilomi|ung dung|he thong) (da )?(chan|block) (toi|minh|tui|em|tai khoan))\b/.test(n)) return "app";
  // “Bị làm phiền nên chặn” không có cấu trúc bị động của “bị chặn”.
  if (/\bbi (?:nguoi khac |nguoi ta |nguoi do |nguoi ay |ban ay |ho |ai do |mot nguoi |doi phuong )?(chan|block)\b|\b(nguoi khac|nguoi ta|ho|ai do|nguoi ay|nguoi do|ban ay|doi phuong) (da |co |vua )?(chan|block) (minh|toi|em|tui|anh|chi)\b/.test(n)) return "other";
  return null;
}

// Xét đối tượng + hành động + khía cạnh được hỏi. Đây là các mục dễ
// nhầm nếu chỉ đếm từ chung ("theo dõi", "hạn", "thu hồi", "chặn").
// Có nhiều cách hiểu thì nhường bước cho luồng tách câu / hỏi lại.
export function specificFaq(input: string): Faq | null {
  if (input.length > 260) return null;
  const text = faqIntent(input);
  const n = normalizeVi(maskStrict(text, APP));
  if (!n || /\b(zalo|facebook|messenger|instagram|telegram|tiktok|shopee)\b/.test(n) && !/\bilomi\b/.test(n)) return null;
  const hits = new Set<string>();
  const requested = appRequestId(input);
  if (requested) hits.add(requested);
  const place = /\b(quan|cua hang|doanh nghiep|tiem|shop)\b/.test(n);
  const profile = /\b(dang ky|dang|tao|lap|mo ho so)\b/.test(n);
  const post = /\b(bai viet|dang bai|dang mot bai|bai dang|bai tren trang)\b/.test(n);
  const swipe = /\b(quet|nhu cau|match)\b/.test(n);
  const message = /\b(tin nhan|doan chat|cuoc tro chuyen)\b/.test(n);
  // Câu bị động hoặc đảo chủ thể phải để nhánh xử lý tình huống bị
  // chặn trả lời. Hướng dẫn thao tác chỉ dành cho người chủ động chặn.
  const block = /(?:^|\s)chặn(?!\p{L})/iu.test(text) && !blockActor(text) && /\b(nguoi dung|nguoi khac|tai khoan|tin nhan|binh luan|tha tim|xem bai|nhan tin)\b/.test(n);
  // "Thu hồi" có thể là tin nhắn hoặc một lượt thích. Cần xác định
  // vật được thu hồi trước khi chọn thao tác và phạm vi ảnh hưởng.
  if (!message && !post && /\b(bam thich|quet thich|thich nham|luot thich)\b/.test(n) &&
      /\b(thu hoi|hoan tac|nham|huy luot|bo thich)\b/.test(n) && /\b(nguoi|ai do|quet)\b/.test(n)) hits.add("quetlikes");
  if (place && /\b(bao cao|bao sai|phan anh|bao o dau|bao cho ai)\b/.test(n) &&
      /\b(sai|khong dung|khong chinh xac|gian lan)\b/.test(n) && !/\b(doanh thu|thue|ke toan)\b/.test(n)) hits.add("report");
  // Phân biệt hỏi đường dẫn trong giao diện với yêu cầu tìm địa điểm ngay.
  if (place && /\b(tim|tim kiem|tra cuu)\b/.test(n) &&
      /\b(theo ten|bang ten|o tim kiem|chon danh muc|vao dau|vao muc nao|bam vao dau|dung muc nao)\b/.test(n) &&
      !/\b(duong di|cong vao|loi vao|dang ky|tao ho so)\b/.test(n)) hits.add("search");
  if (/\b(tai xe|cuoc xe|chuyen xe)\b/.test(n) &&
      /\b(doi them|tra them|thu them|phu thu)\b/.test(n) && /\b(gia|tien|thoa thuan)\b/.test(n)) hits.add("ridprice");
  if (block) {
    hits.add(/\b(tin nhan cu|lich su|mat tin nhan|xoa tin nhan|bo chan|theo doi)\b/.test(n) ? "blockold" : "block");
  } else if (message && /\b(xoa|thu hoi)\b/.test(n) && /\b(hai ben|ca hai|nguoi kia|doi phuong|moi nguoi)\b/.test(n)) {
    hits.add("deleteconvo2");
  }
  if (post && /\b(chi|rieng|cong khai|rieng tu|an voi)\b/.test(n) && /\b(ban be|nguoi la|ai xem|ai doc)\b/.test(n)) hits.add("postpublic");
  if (!block && place && /\btheo doi\b/.test(n) && !/\b(bo theo doi|huy|benh|suc khoe|trieu chung|chuyen hang)\b/.test(n)) {
    if (/\b(ai theo doi|ai dang theo doi|co biet|co thay|biet minh|lo danh tinh|danh sach nguoi theo doi)\b/.test(n)) hits.add("bizfollowers");
    else if (/\b(thong tin moi|cap nhat|tin moi|lam sao|cach theo doi|de lam gi)\b/.test(n)) hits.add("follow");
  }
  if (/\b(ma (uu dai|giam gia|khuyen mai)|voucher|ma da nhan)\b/.test(n) &&
      /\b(het han|han dung|thoi han|han su dung|hieu luc|gia han|bao lau|con han)\b/.test(n)) hits.add("claimexp");
  if (place && /\b(uu dai|giam gia|khuyen mai)\b/.test(n) &&
      /\b(khong (giu|ap dung|thuc hien|chap nhan|lam dung)|tu choi ap dung)\b/.test(n)) hits.add("offerbad");
  if (place && profile && !post && !/\b(tuyen|ban lai|co nen|kinh nghiem|von|phap ly|giay phep|thue|mat bang)\b/.test(n)) {
    if (/\b(dang|tao|lap) (duoc )?nhieu (cua hang|doanh nghiep|quan|tiem)\b/.test(n)) hits.add("bizmulti");
    if (/\b(chi ban online|ban (do |hang )?online|khong co cua hang|cua hang that|dia diem co dinh)\b/.test(n)) hits.add("bizonline");
  }
  if (swipe && /\b(nhieu|cung luc|dong thoi)\b/.test(n) && /\b(dang|tao|bat) (nhieu |cung luc )?nhu cau\b/.test(n)) hits.add("quetneeds");
  if (/\b(chuyen xe|cuoc xe|tai xe|dat xe)\b/.test(n) &&
      /\b(hoa hong|chiet khau|thu phi nen tang|phi trung gian)\b/.test(n)) hits.add("ridepay");
  if (/\b(cong dong ilomi|muc cong dong)\b/.test(n) && /\b(la gi|lam gi|la sao)\b/.test(n)) hits.add("community");
  if (hits.size !== 1 || dangerOf(input) || bodyComplaint(text) || HEALTH_TALK.test(text.toLowerCase())) return null;
  const [id] = hits;
  return FAQS.find(f => f.id === id) ?? null;
}

export function matchFaq(text0: string): Faq | null {
  const exact = exactFaq(text0);
  if (exact) return exact;
  // 06/12: chữ nhiều nghĩa đang mang nghĩa ngoài app ("mỗi lần mẹ GỌI ĐIỆN tôi không muốn bắt máy") — bảng nghĩa chung lib/viSense
  // 06/12 (vòng 4): chuyện NGOÀI ĐỜI ở Đà Lạt (đi bộ buổi sáng trời lạnh, gửi xe đi chợ đêm, đèo, săn mây, mua đặc sản) mà không nhắc thứ gì
  //   của app — "giờ nào", "gửi xe", "giá" từng khớp câu hỏi múi giờ / giá cuốc xe
  if (VN(/\b(quán tính|vật lý|hiện tượng|đi bộ|trời lạnh|sương|chợ đêm|chợ đà lạt|đèo|gửi xe|đậu xe|bãi (giữ|đậu|gửi) xe|hồ xuân hương|hồ tuyền lâm|săn mây|đặc sản|dâu tây|mứt|thời tiết|mưa (lớn|to|bất chợt))\b/).test(` ${normalizeVi(text0)} `) && !APP_NOUN.test(` ${normalizeVi(maskStrict(text0, APP))} `) && !VN(/\b(đặt xe|gọi xe|đưa đón|tài xế)\b/).test(` ${normalizeVi(text0)} `)) return null;
  // 06/12 (vòng 3): câu KỂ chuyện vui không hỏi gì ("chắc nụ cười của tôi cần cập nhật phần mềm") không phải hỏi cách dùng app
  if (lightStory(text0) && !/[?]|\b(sao|thế nào|làm sao|được không|ở đâu|không)\s*[?!.…]*\s*$/iu.test(text0.normalize("NFC").trim())) return null;
  // 06/12 (vòng 11): "chỉ muốn biến mất khỏi mọi cuộc trò chuyện", "nằm im không muốn ăn" — nói cảm xúc, không phải hỏi xoá cuộc trò chuyện
  if (VN(/\b(muốn biến mất|biến mất khỏi|không muốn (gặp ai|nói chuyện với ai|tồn tại)|chẳng muốn gặp ai)\b/).test(` ${normalizeVi(text0)} `) && !VN(/\b(tin nhắn|bài|ảnh|app|ilomi)\b/).test(` ${normalizeVi(text0)} `)) return null;
  const intent = faqIntent(text0);
  const text = offSenseMask(intent, "app"); // (phần đính chính "chứ không phải…" cũng bỏ — viMatch.dropCorrected)
  if (!text.trim()) return null;
  // (06/12 vòng 5: chữ dính tới app trong câu đều đang mang nghĩa ngoài đời — "quẹt nhầm thẻ xe buýt, máy trừ tiền hai lượt" — và câu không còn
  //  nhắc thứ gì của app → không phải hỏi app; các chữ còn lại "lượt", "tiền" từng khớp câu hỏi gói thành viên)
  if (offSenseWords(intent, "app").length && !APP_NOUN.test(` ${normalizeVi(maskStrict(text, APP))} `)) return null;
  const n = normalizeVi(text);
  // (05/12: "viết bài trước rồi HẸN GIỜ tự đăng được không" là hỏi tính năng, không phải nhờ viết)
  if (!n || n.length > 300 || (CREATIVE.test(` ${n} `) && !VN(/\b(hẹn giờ|tự đăng|lưu nháp|bản nháp)\b/).test(` ${n} `))) return null;
  // 20/10 (audit): câu hỏi CÓ NÊN làm một việc đời thường ("vậy a có nên nhắn tin trước không") là xin ý kiến, không phải hỏi
  //   CÁCH dùng app — trước đây khớp từ khoá "nhắn tin" và đáp hướng dẫn mở khung chat. Chỉ nhận khi câu nhắc rõ một thứ của app.
  if (DECIDE.test(` ${n} `) && !APP_NOUN.test(` ${normalizeVi(maskStrict(text, APP))} `)) return null;
  // 01/11: câu nói về GIẤC NGỦ / triệu chứng mà không nhắc thứ gì của app ("ngủ được nhưng không ngon giấc") — chữ rời rạc
  //   ("ngon", "ngủ") từng khớp từ khoá "ngôn ngữ" của câu đổi giao diện. Không phải câu hỏi app → để lớp sức khoẻ trả lời.
  //   (so trên chữ CÓ DẤU — bỏ dấu thì "đâu" trùng "đau", "hồ" trùng "ho"; câu gõ không dấu thì bỏ qua bước này)
  if (/\P{ASCII}/u.test(text) && HEALTH_TALK.test(` ${text.normalize("NFC").toLowerCase()} `) && !APP_NOUN.test(` ${normalizeVi(maskStrict(text, APP))} `)) return null;
  // 02/12 (B1 — lib/viAnalyze): câu nói chuyện KINH DOANH của người nói ("kinh doanh lẩu nướng có lời không", "nhập hàng để bán online"),
  //   hoặc kể về quán / việc của NGƯỜI KHÁC ("nhà hàng anh họ mình được lên báo") mà không nhắc thứ gì của app → không phải hỏi cách dùng app.
  // 03/12 (lib/lomiDanger): câu nguy hiểm (bị lộ thông tin cá nhân, bị xâm hại…) không bao giờ là câu hỏi app
  if (dangerOf(text) || cookTip(text)) return null;
  // 05/12 chiều (bộ GPT-3301–3600): xin LỜI KHUYÊN cách viết / cách nói ("nội dung bài nên viết kiểu gì", "khách bình luận, tôi nên nói sao",
  //   "đánh giá 2 sao không nói lý do, tôi trả lời sao") — không phải hỏi nút bấm trong app
  if (VN(/\b(nên )?(viết|nói|trả lời|phản hồi|đáp) (kiểu gì|thế nào|như thế nào|sao)(\s+(cho|để)\b|\s*$)|\b(chủ quán|tôi|em|mình|tui|anh|chị) nên (làm gì|xử lý (sao|thế nào|ra sao))\s*$/).test(` ${n}`.replace(/[?!.…]/g, " ").replace(/ +/g, " ").trimEnd()) && !VN(/\b(app|ilomi|ở đâu|chỗ nào|bấm|nút|mục|trên trang doanh nghiệp|trong app|đánh giá|review)\b/).test(` ${n} `)) return null;
  // (05/12 chiều: "Không cần tìm quán đâu, nhà còn cơm nguội" — gạt việc tìm đi, không phải hỏi cách tìm)
  if (VN(/\b(không cần|đừng|thôi khỏi) (tìm|kiếm)( quán| chỗ)?( đâu| nữa)?\b/).test(` ${n} `) && !VN(/\b(app|ilomi|ở đâu|làm sao)\b/).test(` ${n} `)) return null;
  // 05/12: "đăng bài quảng cáo trên Facebook mà ít người tương tác" — chuyện trên NỀN TẢNG KHÁC, không phải hỏi cách dùng iLomi
  if (VN(/\b(trên|lên|ở|bên) (facebook|fb|zalo|tiktok|shopee|instagram|insta|youtube|google maps|lazada)\b/).test(` ${n} `) && !VN(/\b(ilomi|app này|lomi|liên kết|đồng bộ|chia sẻ sang|chia sẻ lên)\b/).test(` ${n} `)) return null; // (và mẹo bếp: "canh lỡ nêm mặn quá thì cứu sao" không phải "hoàn tác")
  // 03/12 (dev_b16): "ny cũ nhắn tin lại, có nên rep không" — chuyện tình cảm, không phải chặn tin làm phiền trong app
  if (VN(/\b(người yêu|ny|bồ|crush|người cũ|ex|bạn trai|bạn gái|vợ|chồng|anh ấy|cô ấy)( cũ)?( \S+){0,3} (nhắn tin|nhắn|rep|trả lời|gọi)\b/).test(` ${normalizeVi(text)} `) && !APP_NOUN.test(` ${normalizeVi(maskStrict(text, APP))} `)) return null;
  if ((bizAct(text) || otherOwner(text) || bodyComplaint(text)) && !APP_NOUN.test(` ${normalizeVi(maskStrict(text, APP))} `)) return null;
  // 01/11: "không / chưa" ĐỨNG CUỐI câu là từ hỏi có / không, không phải phủ định — "quán này có ưu đãi không" từng khớp
  //   "Quán KHÔNG giữ đúng ưu đãi thì sao" (báo cáo quán). Chỉ bỏ khi câu còn từ khác để chấm điểm.
  const specific = specificFaq(text);
  if (specific) return specific;
  const qTail = text.replace(/\s+(?:không|ko|k|hông|hong|khum|chưa)\s*[?!.…]*\s*$/iu, " ").trim();
  const [best, second] = scoreAll(qTail.split(/\s+/).length >= 3 ? qTail : text);
  if (!best) return null;
  // 30/10 (rà câu hiểu lầm): câu hỏi giá / thời hạn của thứ NGOÀI app ("giá vàng hôm nay bao nhiêu", "cam kết bảo hành bao lâu")
  //   từng khớp từ khoá "bao nhiêu", "bao lâu" của câu hỏi giá cuốc xe / hạn mã ưu đãi. Mấy câu này phải nhắc đúng thứ của app.
  const need = FAQ_NEED[best.f.id];
  // (chữ nối "mà" bỏ dấu trùng "mã" — "tin nhắn gửi bao lâu mà chưa nhận" không phải hỏi hạn mã ưu đãi)
  if (need && !need.test(` ${normalizeVi(text.normalize("NFC").replace(/(^|\s)mà(?=\s|$)/giu, " "))} `)) return null;
  // Đủ chắc: điểm cao, hoặc phủ phần lớn câu hỏi và bỏ xa câu đứng thứ hai.
  const clear = !second || best.score - second.score >= 1.5;
  if (best.score >= 6 || (best.score >= 3.5 && best.cover >= 0.5 && clear)) {
    // 05/12 (bộ APP-001–200): khớp từ khoá chọn một câu, nhưng xét theo NGHĨA (lib/lomiFaqSem) có câu khác giống hẳn hơn — "Tên đăng nhập có đổi
    //   được không" từng ra cách đăng ký (chung chữ "đăng"), "thêm nhiều hình ảnh cho doanh nghiệp" ra "tạo nhiều doanh nghiệp". Chỉ đổi câu, không
    //   đổi chuyện có / không trả lời bằng FAQ.
    const sem = faqNearest(text);
    if (sem && sem.f.id !== best.f.id && sem.score >= 0.6 && sem.score - sem.second >= 0.25 && best.score < 14) {
      const needS = FAQ_NEED[sem.f.id];
      if (!needS || faqNeedOk(sem.f.id, text)) return sem.f;
    }
    return best.f;
  }
  return null;
}

/** Chỉ ghép khi mọi vế đều có lời giải độc lập. Thử khớp nguyên mục
 * trước khi tách tiếp vì câu mẫu cũng có thể chứa "và" hoặc dấu hỏi. */
export function matchFaqList(input: string): Faq[] | null {
  if (input.length > 600 || !/[?;,]|\s(?:và|với lại|ngoài ra)\s/iu.test(input)) return null;
  const text = input.normalize("NFC").trim().replace(/\s+/g, " ").replace(/[?!.…]+$/u, "");
  const boundaries = [...text.matchAll(/(?:[?;]+\s*(?:(?:còn|và|tiện hỏi|ngoài ra)\s+)?|\s+(?:và|với lại|ngoài ra)\s+|,\s*(?:còn|tiện hỏi|và)\s+)/giu)];
  if (!boundaries.length || boundaries.length > 12 || exactFaq(text) || dangerOf(input) || faqIntent(text) !== text) return null;
  const resolve = (part: string) => {
    const n = normalizeVi(part);
    if (!/\b(cach|lam sao|the nao|ra sao|o dau|bao nhieu|may lan|la gi|duoc khong)\b/.test(n)) return null;
    if (/\b(khong|chang|dau) (phai|muon|can|hoi|noi)\b/.test(n)) return null;
    if (bodyComplaint(part) || HEALTH_TALK.test(part.toLowerCase())) return null;
    const f = matchFaq(part);
    if (!f) return null;
    // Từng vế phải tự khớp, không mượn từ của vế kia hoặc dựa vào sửa lỗi gõ.
    const [best, second] = scoreAll(part, true);
    return best?.f.id === f.id && best.cover >= 0.6 && best.score >= 6 &&
      best.score - (second?.score ?? 0) >= 1.5 ? f : null;
  };
  const result: Faq[] = [];
  let start = 0;
  const ends = [...boundaries.map(m => ({ end: m.index!, next: m.index! + m[0].length })), { end: text.length, next: text.length }];
  while (start < text.length) {
    let f: Faq | undefined;
    for (let i = ends.length - 1; i >= 0 && ends[i].end > start; i--) {
      f = exactFaq(text.slice(start, ends[i].end));
      if (f) {
        start = ends[i].next;
        break;
      }
    }
    if (!f) {
      const boundary = ends.find(x => x.end >= start);
      if (!boundary || boundary.end === start) return null;
      f = resolve(text.slice(start, boundary.end)) ?? undefined;
      if (!f) return null;
      start = boundary.next;
    }
    if (result.some(item => item.id === f.id)) return null;
    result.push(f);
  }
  return result.length >= 2 ? result : null;
}

export function matchFaqPair(input: string): [Faq, Faq] | null {
  const list = matchFaqList(input);
  return list?.length === 2 ? [list[0], list[1]] : null;
}

export function faqChoice(input: string, choices: string[]): Faq | "ask" | null {
  const n = normalizeVi(input);
  if (/^(?:vay |the )?(?:lam sao|lam the nao|lam nhu nao|lam kieu gi|o dau|can gi)(?: vay| a| nhi)?$/.test(n)) return "ask";
  const index = resolveReference(input, choices.length);
  if (index === undefined) return null;
  if (index === "ask") return "ask";
  return exactFaq(choices[index]) ?? "ask";
}

// Xét ý hiện tại trước khi dùng lời đáp cũ ở cả hai đường nối mạch.
function followUpText(input: string): string {
  if (dangerOf(input) || cookTip(input)) return "";
  const text = faqIntent(input);
  const n = normalizeVi(text);
  if (!n || CREATIVE.test(" " + n + " ")) return "";
  if (!APP_NOUN.test(" " + normalizeVi(maskStrict(text, APP)) + " ") &&
      (offSenseWords(text, "app").length || bodyComplaint(text) ||
       (/\P{ASCII}/u.test(text) && HEALTH_TALK.test(text.toLowerCase())))) return "";
  return offSenseMask(text, "app");
}

/**
 * Câu hỏi NỐI sau một câu trả lời FAQ (vd vừa hỏi "Quẹt là gì" rồi hỏi "1 ngày quẹt đc mấy lần",
 * "còn đăng doanh nghiệp thì sao"): ưu tiên câu độc lập, chỉ hạ ngưỡng trong nhóm cũ / gợi ý vừa hiện.
 */
export function matchFaqFollowUp(text: string, prevId: string, chips: string[] = []): Faq | null {
  const prev = faqById(prevId);
  if (!prev) return null;
  const exact = exactFaq(text);
  if (exact) return exact;
  text = followUpText(text);
  if (!text) return null;
  const direct = matchFaq(text);
  if (direct) return direct;
  // "Làm sao lấy lại?" là phần đầu của "lấy lại mật khẩu". Chỉ giữ
  // chủ đề nếu toàn bộ phần có nghĩa khớp một cụm đang nói dở.
  const fragment = tokens(canon(text));
  if (fragment.length >= 2 && prev.kw.some((kw) => {
    const words = tokens(canon(kw));
    return words.length > fragment.length && fragment.every((w, i) => words[i] === w);
  })) return prev;
  const chipIds = chips.map((c) => FAQS.find((f) => f.q.vi === c || f.q.en === c)?.id).filter(Boolean) as string[];
  const pool = new Set([...FAQS.filter((f) => f.cat === prev.cat).map((f) => f.id), ...chipIds]);
  pool.delete(prev.id);
  // Ghép ngữ cảnh câu trước để hiểu câu cụt ("tin nhắn nữa", "k có email thì sao").
  const combined = text + " " + prev.q.vi;
  const own = scoreAll(text, true).filter((x) => pool.has(x.f.id) && faqNeedOk(x.f.id, combined));
  // Không để riêng câu cũ quyết định ứng viên.
  const supported = new Set(own.map((x) => x.f.id));
  if (!supported.size) return null;
  const withCtx = scoreAll(combined).filter((x) => supported.has(x.f.id));
  const best = [...own.map((x) => ({ ...x, score: x.score + 1 })), ...withCtx].sort((a, b) => b.score - a.score)[0];
  return best && best.score >= 3 ? best.f : null;
}

// "Thành viên" là đơn vị đếm người khi đứng sau một số. Không đổi
// "gói thành viên", cũng không cộng hai số nếu chưa biết vai trò của chúng.
function countedPeople(n: string): string {
  return numWords(n.replace(/\b(\d+|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi|tram|lam|tu) thanh vien\b/g, "$1 nguoi"));
}

function groupTotal(n: string, limit: number): string | null {
  const m = n.match(/\b(?:dang co|da co|hien co|nhom co|nhom minh co) (\d{1,5}) nguoi (?:(?:roi|gio|minh|muon|thi|co the|moi) )*them (\d{1,5}) nguoi\b/);
  if (!m || /\b(khong (them|moi|muon|co)|chua|tru|bot|roi nhom|xoa|neu khong)\b/.test(n)) return null;
  const count = Number(m[1]);
  const extra = Number(m[2]);
  if (count > limit || !extra) return null;
  const sum = count + extra;
  return 'Nếu thêm ' + extra + ' người thì nhóm sẽ có ' + sum + ' người, ' +
    (sum > limit ? 'vượt giới hạn ' + (sum - limit) + ' người.' : 'vẫn trong giới hạn về số lượng.');
}

/**
 * Câu hỏi nối mà câu trả lời vừa rồi ĐÃ có sẵn ý đó (vd vừa nói "tối đa 50 người" rồi hỏi "tối đa mấy người")
 * → trích đúng câu đó ra. Trả null nếu không có câu nào khớp đủ.
 */
export function answerFromPrev(text: string, prevAnswer: string): string | null {
  const nq = countedPeople(canon(followUpText(text)));
  // Chỉ từ có nghĩa rõ (≥3 chữ cái hoặc là số) — tránh "ho" (họ) trùng "hồ sơ"…
  const qt = [...new Set(tokens(nq))].filter((w) => (w.length >= 3 || /\d/.test(w)) && !["khong", "sao", "biet", "roi", "nua", "thi"].includes(w));
  const qty = VN(/\b(mấy|bao nhiêu|tối đa|tối thiểu|bao lâu)\b/).test(` ${nq} `);
  if (!qt.length) return null;
  const sents = prevAnswer
    .replace(/^(?:Như Lomi vừa nói ở trên nè: |Chưa được đâu — )+/iu, "")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((x) => x.replace(/^(?:•|\d+\.)\s+/, "").trim()).filter((x) => x.length > 8);
  let best: { s: string; hit: number } | null = null;
  for (const x of sents) {
    const st = new Set(tokens(canon(x)));
    const hit = qt.filter((w) => st.has(w)).length;
    if (hit && (!best || hit > best.hit)) best = { s: x, hit };
  }
  // 18/11 (G09-052): hỏi kèm một CON SỐ ("thêm 60 người có được ko") mà câu trước có "tối đa 50 người" → so luôn, trả lời được / không.
  const amounts = [...nq.matchAll(/\b(\d{1,5}) ([a-z]+)\b/g)];
  if (amounts.length) {
    for (const x of sents) {
      const m = canon(x).match(/\b(?:toi da|nhieu nhat|khong qua)(?: \S+){0,3}? (\d{1,5}) (\S+)/);
      if (!m) continue;
      const values = amounts.filter((a) => a[2] === m[2]);
      if (values.length) {
        if (values.length === 2 && m[2] === "nguoi" && /\bnhom\b/.test(canon(x))) {
          const total = groupTotal(nq, Number(m[1]));
          if (total) return x + " " + total;
        }
        // Chỉ biết giới hạn chưa đủ để khẳng định còn chỗ.
        if (values.length === 1 && Number(values[0][1]) > Number(m[1])) return `Chưa được đâu — ${x.replace(/[.!]$/, "")}.`;
        return `${x.replace(/[.!]$/, "")}. Bạn còn cần kiểm tra các điều kiện khác nếu có nha.`;
      }
    }
  }
  // Hỏi số lượng ("tối đa mấy người") → câu có con số và trùng ít nhất 1 từ là đủ.
  if (qty) {
    const unit = nq.match(/\b(?:may|bao nhieu) ([a-z]+)\b/)?.[1];
    if (unit && (!STOP.has(unit) || unit === "nguoi")) {
      const amount = new RegExp("\\b\\d+ " + unit + "\\b");
      return sents.find((x) => amount.test(canon(x))) ?? null;
    }
    const raw = nq.split(" ").filter((w) => w.length >= 2 && !["may", "bao", "nhieu", "la", "co", "khong", "duoc"].includes(w));
    const num = sents.find((x) => /\d/.test(x) && raw.some((w) => ` ${canon(x)} `.includes(` ${w} `)));
    if (num) return num;
  }
  return best && best.hit >= Math.min(2, qt.length) ? best.s : null;
}

/** Vài câu gần nhất để gợi ý khi chưa chắc người dùng hỏi gì. */
export function suggestFaqs(text: string, n = 3): Faq[] {
  return scoreAll(text)
    .filter((x) => x.score >= 1.5)
    .slice(0, n)
    .map((x) => x.f);
}

/** Các bước cùng một việc, ưu tiên theo thứ tự. Một câu có thể thuộc nhiều luồng.
 * Không bù bằng câu ngẫu nhiên cùng danh mục khi đã hết bước liên quan. */
const faqFlows = [
  "register approve rejected age google", "google register multidevice",
  "what home pages lomi", "home community wall", "pages support absent",
  "free membership memberexp", "points questline membership",
  "install update apperror", "apperror support",
  "claim pin claimexp offerlocked offerlist", "offerbad claimexp report support",
  "offerlist search follow", "nearby search directions openhours", "nearby locperm", "openhours directions",
  "follow nofav bizfollowers followstate", "review reviewreply reviewdel",
  "bizcreate bizstatus bizmulti bizonline", "bizonline bizlocation bizcreate",
  "bizedit bizphotos bizlocation bizdelete", "bizpin bizoffer bizedit", "bizpin pin",
  "bizoffer bizbroadcast regulars", "bizreports reviewreply support", "regulars bizfollowers",
  "quetwhat quetfilter quetlimit quetundo", "quetlikes quetconnect unmatch quetundo",
  "quetmanage quetneeds quettrade quetjob", "quetprivacy quetsafety locperm", "quetsafety unmatch report",
  "ridebook ridprice ridepay", "ridetrack ridecancel ridebook", "driveronline ridedriver ridetrack",
  "tip free support",
  "group msgstart msgfeatures call", "msgmanage chatsearch deleteconvo2 editmsg",
  "msgstatus editmsg msgfeatures", "community wall report", "block blockold report", "block unmatch",
  "friends followstate profileview", "profileview status avatar username",
  "postphotos wall photoquality novideo", "postrestore wall postphotos",
  "postviews postpublic hidepost", "photoremove report hidepost",
  "password forgot forgotnoemail", "forgotnoemail support", "deleteacc deleterestore privacy",
  "hacked password logout multidevice", "notif notifmissing msgmanage", "notifmissing support",
  "activestatus privacy msgstatus", "theme timezone pages", "lomi lomimemory privacy",
];

const neighbors = new Map<string, Set<string>>();
for (const flow of faqFlows) {
  const ids = flow.split(" ");
  for (const id of ids) {
    const links = neighbors.get(id) ?? new Set<string>();
    for (const other of ids) if (other !== id) links.add(other);
    neighbors.set(id, links);
  }
}

export function relatedFaqs(f: Faq, n = 2, exclude: string[] = []): Faq[] {
  const result: Faq[] = [];
  for (const id of neighbors.get(f.id) ?? []) {
    if (result.length >= n) break;
    const entry = faqById(id);
    if (entry && !exclude.includes(id)) result.push(entry);
  }
  return result;
}

// Chỉ liên kết số thứ tự với các câu gợi ý thật đang hiển thị.
// Không dùng số trần (số người, số lượt…) hoặc các nút của mảng khác.
export function suggestedFaqChoices(input: string, labels?: string[], origin?: string[], currentId?: string) {
  // Chỉ “câu còn lại” trỏ về nhóm đã chọn. Số thứ tự luôn theo các nút mới.
  if (origin?.length && currentId && asksForRemaining(input) &&
      origin.every(label=>exactFaq(label)) && origin.some(label=>exactFaq(label)?.id===currentId)) return origin;
  if (!labels?.length || !/(?:^|\s)(?:câu|mục|ý|lựa chọn|gợi ý)(?=\s|[.!?…]|$)/iu.test(input.normalize("NFC"))) return;
  if (!labels.every(label => exactFaq(label))) return;
  if (resolveSelection(input, labels.length) !== undefined || resolveReference(input, labels.length) !== undefined) return labels;
}

export const POPULAR_FAQ_IDS = ["claim", "quetwhat", "ridebook", "bizcreate", "notifmissing", "forgot"];
export const faqById = (id: string) => FAQS.find((f) => f.id === id);

// ── Chuyện phiếm: chào, cảm ơn, tạm biệt, khen… (xoay câu cho đỡ lặp) ──
const SMALL: { re: RegExp; vi: string[]; en: string[] }[] = [
  {
    re: VN(/^(xin chào|chào|hello|hi|hey|alo|alô|lomi ơi|lomi|good morning|chào buổi sáng|chào buổi tối)( (lomi|bạn|em|nha|nhé|nhe|ạ|à|a|ơi|nè))*$/),
    vi: [
      "Chào bạn nha 👋 Lomi giúp gì được cho bạn nè?",
      "Hi bạn! Hôm nay bạn cần Lomi giúp chuyện gì nào? 😊",
      "Lomi đây 🌱 Cứ hỏi thoải mái nha, về app, kinh doanh hay bói Tarot đều được!",
    ],
    en: ["Hi there 👋 How can Lomi help?", "Hello! What do you need today? 😊"],
  },
  {
    re: VN(/^(cảm ơn|cám ơn|thanks|thank you|thank|tks|camon|cảm ơn nhiều)\b/),
    vi: ["Không có gì nè 😊 Cần gì cứ hỏi Lomi nha!", "Lomi vui vì giúp được bạn 💚", "Hihi, có gì cứ hỏi tiếp nha!"],
    en: ["You're welcome 😊", "Happy to help 💚"],
  },
  {
    re: VN(/^(tạm biệt|bye|bai bai|goodbye|see you|hẹn gặp lại)\b/),
    vi: ["Tạm biệt nha 👋 Cần gì cứ gọi Lomi!", "Bye bye, chúc bạn một ngày thật vui 💚"],
    en: ["Bye 👋 Call Lomi anytime!", "See you — have a great day 💚"],
  },
  {
    re: VN(/\b(dễ thương|cute|giỏi quá|thông minh|hay quá|yêu lomi|thích lomi|đáng yêu)\b/),
    vi: ["Hihi, cảm ơn bạn nhiều nha 🥰", "Được khen vậy Lomi ngại quá à 😳💚"],
    en: ["Aww, thank you 🥰"],
  },
  {
    re: VN(/^(ok|oke|okie|okay|uh|u|ừ|um|ừm|vâng|dạ|được rồi|hiểu rồi)$/),
    vi: ["Okie 😊 Cần gì thêm cứ hỏi Lomi nha!", "Dạ, có gì cứ gọi Lomi nha 🌱"],
    en: ["Okay 😊 Ask anytime!"],
  },
];
let lastSmall = "";
export function smallTalk(text: string, lang: "vi" | "en"): string | null {
  const n = normalizeVi(text);
  if (!n || n.split(" ").length > 7) return null;
  for (const s of SMALL) {
    if (!s.re.test(n)) continue;
    const pool = (lang === "en" ? s.en : s.vi).filter((x) => x !== lastSmall);
    lastSmall = pool[Math.floor(Math.random() * pool.length)] ?? (lang === "en" ? s.en[0] : s.vi[0]);
    return lastSmall;
  }
  return null;
}

/**
 * 01/11 (vòng 22): câu hỏi CON SỐ về một thứ của app ("mật khẩu tối thiểu mấy ký tự", "mã PIN mấy số", "nhập sai PIN mấy lần thì bị khoá",
 *   "mỗi người đánh giá được mấy lần", "membership giá bao nhiêu") → trích đúng câu có con số trong kho FAQ, thay vì đáp cả hướng dẫn
 *   khác ý (đổi tên đăng nhập, cách nhận ưu đãi) hay gợi ý chung chung. Không có câu nào nói con số đó thì trả null (không bịa số).
 */
const NUM_SUBJ: [RegExp, RegExp][] = [
  [/\bmat khau\b|\bpass(word)?\b/, /\bmat khau\b/],
  [/\bten dang nhap\b|\busername\b/, /\bten dang nhap\b/],
  [/\b(ma )?pin\b/, /\bpin\b/],
  [/\bdanh gia\b|\breview\b/, /\bdanh gia\b/],
  [/\b(goi )?membership\b|\bhoi vien\b/, /\bmembership\b|\bgoi \d/],
  [/\bnhom (chat|tin nhan)\b|\b(tao|moi|1|mot) nhom\b/, /\bnhom\b/],
  [/\b(ma uu dai|ma giam gia|voucher|ma khuyen mai)\b/, /\bma (uu dai|co hieu luc)\b|\bvalid\b/],
  [/\btip\b/, /\btip\b/],
  [/\bgioi thieu\b|\bbio\b/, /\bgioi thieu\b/],
  [/\bdong trang thai\b|\bstatus\b/, /\bky tu\b/],
  [/\bthu vien anh\b|\banh (bia|quan|doanh nghiep)\b/, /\banh\b/],
];
const NUM_UNIT: [RegExp, RegExp][] = [
  [/\b(thang|tuan)\b/, /\d+\s*(thang|tuan)\b/],
  [/\b(ky tu|chu|so|chu so)\b/, /\d+\s*(–|-)?\s*\d*\s*ky tu|\d+\+? characters/],
  [/\blan\b/, /\d+\s*lan\b/],
  [/\bnguoi\b/, /\d+\s*nguoi\b/],
  [/\b(gia|tien|phi)\b/, /\d[\d.]*\s*d\b|\d+k\b/],
  [/\banh\b/, /\d+\s*anh\b/],
  [/\b(phut|bao lau|tieng|gio|het han|hieu luc)\b/, /\d+\s*(phut|gio|tieng|ngay)\b/],
];
export function numFact(text: string): string | null {
  return numFactHit(text)?.s ?? null;
}
/** (05/12) như numFact, kèm id câu FAQ chứa con số — để câu trả lời mang faqId (hỏi nối tiếp đúng mạch). */
export function numFactHit(text: string): { s: string; id: string } | null {
  const n = " " + normalizeVi(faqIntent(text)) + " ";
  // Chỉ so giới hạn trong ngữ cảnh nhóm của ứng dụng, tránh nhóm đi
  // chơi hoặc nhóm máu. Đọc giới hạn từ chính câu trả lời trong kho.
  if (/\bnhom\b/.test(n) && /\b(ilomi|ung dung|app|chat|tin nhan)\b/.test(n) &&
      !/\b(nhom mau|zalo|facebook|messenger|telegram)\b/.test(n) &&
      /\b(them|moi|chua|toi da|gioi han|cho phep|duoc khong)\b/.test(n) &&
      /\b\d+ nguoi\b/.test(countedPeople(n))) {
    const group = faqById("group");
    const answer = group && answerFromPrev(text, group.a.vi);
    if (answer && group && /\d+ nguoi\b/.test(normalizeVi(answer))) return { s: answer, id: group.id };
  }
  if (!/\b(may|bao nhieu|toi da|toi thieu|it nhat|nhieu nhat|gioi han)\b/.test(n)) return null;
  // 05/12: "Membership có lợi ích gì ngoài quẹt không giới hạn" — hỏi QUYỀN LỢI chứ không hỏi con số
  if (/\b(loi ich|quyen loi|co gi|nhung gi|ngoai)\b/.test(n) && !/\b(may|bao nhieu)\b/.test(n)) return null;
  // nhập sai mấy lần thì bị khoá → đơn vị "lần" gắn với chữ "sai"
  const subj = NUM_SUBJ.find(([q]) => q.test(n));
  // (thứ NGOÀI app cùng tên: "mật khẩu wifi", "mã PIN thẻ ngân hàng", "nhóm máu")
  if (!subj || /\b(suc khoe|benh|kham|thuoc|huyet ap|tim mach|wifi|wi fi|the atm|atm|ngan hang|the tin dung|sim|dien thoai|email|gmail|facebook|zalo|nhom mau)\b/.test(n)) return null;
  const unit = NUM_UNIT.find(([q]) => q.test(n.replace(/\b(nhieu|bao nhieu)\b/g, " ")));
  const qt = n.trim().split(" ").filter((w) => w.length >= 3 && !["may", "bao", "nhieu", "toi", "duoc", "khong", "nguoi", "moi", "thi"].includes(w));
  let best: { s: string; sc: number; id: string } | null = null;
  for (const f of FAQS) {
    const fq = normalizeVi(f.q.vi);
    for (const raw of f.a.vi.split(/(?<=[.!?])\s+|\n+/)) {
      const s = raw.replace(/^(?:•|\d+\.)\s+/, "").trim();
      const ns = ` ${normalizeVi(s)} `;
      if (!/\d/.test(s) || !(subj[1].test(ns) || subj[1].test(` ${fq} `))) continue;
      if (unit && !unit[1].test(ns)) continue;
      const sc = (subj[1].test(ns) ? 2 : 0) + qt.filter((w) => ns.includes(` ${w} `)).length;
      if (!best || sc > best.sc) best = { s, sc, id: f.id };
    }
  }
  return best && best.sc >= 2 ? { s: best.s, id: best.id } : null;
}
