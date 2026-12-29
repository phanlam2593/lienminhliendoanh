import { shortcuts } from "./lomiQuickTargets";
// ─────────────────────────────────────────────────────────────────────────────
// BÓI TAROT CỦA LOMI (30/09) — chạy 100% trên máy người dùng: không gọi AI, không tốn lượt,
// không tốn credit, dùng được cả khi offline. Ai cũng bói được, không giới hạn số lần.
// • 78 lá (22 Ẩn Chính + 56 Ẩn Phụ), nội dung tự viết (không chép sách/web).
// • Rút bài random thật bằng crypto.getRandomValues (Fisher–Yates), mỗi lá 50% bị ngược.
// • Lời giải = nghĩa lá (xuôi/ngược) + câu theo chủ đề (chất bài × chủ đề) + nhận xét tổng
//   (nhiều lá Ẩn Chính, chất bài trội, nhiều lá ngược…) + lời khuyên — giọng thân thiện của Lomi.
// ─────────────────────────────────────────────────────────────────────────────

import { practical, type PracticalKey, guides, positionPrompt, type GuideKey, type LongSpread } from "./tarotGuidance";
import type { TarotTopics } from "./tarotTopics";
import { normalizeVi } from "@/lib/lomiFaq";
import { VR, VN, dropNegated } from "@/lib/viMatch";

type L = "vi" | "en";
type T2 = { vi: string; en: string };

export type TarotTopic = "general" | "love" | "work" | "money" | "travel" | "study" | "health";
export type TarotSpread = "one" | "ppf" | "sca" | "five" | "celtic"; // 1 lá · QK–HT–TL · TH–TT–LK · 5 lá phân tích sâu · Celtic Cross 10 lá
export type TarotSuit = "major" | "wands" | "cups" | "swords" | "pentacles";
export type TarotDraw = { id: number; rev: boolean };
// kind (30/09 r2): kiểu câu hỏi — daily (thông điệp hôm nay), open (hỏi chung), timing (khi nào),
// yesno (có/không), choice (A hay B). question = câu người dùng hỏi; pos = nhãn vị trí từng lá.
export type TarotKind = "daily" | "open" | "timing" | "yesno" | "choice";
export type TarotReading = {
  topic: TarotTopic;
  spread: TarotSpread;
  cards: TarotDraw[];
  /** Lá bổ sung giữ trải gốc và các mã đã rút, không lồng cả chuỗi tin nhắn. */
  original?: Omit<TarotReading, "original" | "usedIds">;
  usedIds?: number[];
  focusedIndices?: number[];
  remainingTopics?: TarotTopics;
  at: number;
  kind?: TarotKind;
  question?: string;
  /** Cả câu người dùng gõ (có phần kể chuyện) — để đọc tâm lý đúng hơn. */
  context?: string;
  /** Ý câu hỏi (vd "feelings", "quit", "nextmonth") — quyết định tên vị trí lá & cách chốt (xem INTENTS). */
  intent?: string;
  pos?: T2[];
  /** Đang nói chuyện một người ốm / vừa từ chối một câu hỏi y khoa → mở bài bằng giọng trầm, không dùng lời dẫn vui đùa. */
  sober?: boolean;
};

export const TAROT_TOPICS: { id: TarotTopic; emoji: string; vi: string; en: string }[] = [
  { id: "general", emoji: "🌿", vi: "Tổng quan", en: "General" },
  { id: "love", emoji: "💞", vi: "Tình cảm", en: "Love" },
  { id: "work", emoji: "💼", vi: "Công việc", en: "Work" },
  { id: "money", emoji: "💰", vi: "Tài chính", en: "Money" },
  { id: "travel", emoji: "✈️", vi: "Đi xa · giấy tờ", en: "Travel · paperwork" },
  { id: "study", emoji: "📚", vi: "Học tập", en: "Study" },
  { id: "health", emoji: "💚", vi: "Sức khoẻ", en: "Health" },
];

export const TAROT_SPREADS: { id: TarotSpread; n: number; vi: string; en: string; pos: T2[] }[] = [
  { id: "one", n: 1, vi: "1 lá · Thông điệp hôm nay", en: "1 card · Today's message", pos: [{ vi: "Thông điệp", en: "Message" }] },
  {
    id: "ppf",
    n: 3,
    vi: "3 lá · Quá khứ – Hiện tại – Tương lai",
    en: "3 cards · Past – Present – Future",
    pos: [
      { vi: "Quá khứ", en: "Past" },
      { vi: "Hiện tại", en: "Present" },
      { vi: "Tương lai", en: "Future" },
    ],
  },
  {
    id: "five",
    n: 5,
    vi: "5 lá · Phân tích sâu",
    en: "5 cards · Deep reading",
    pos: [
      { vi: "Hiện tại", en: "Present" },
      { vi: "Nguyên nhân", en: "Cause" },
      { vi: "Điều ẩn giấu", en: "Hidden factor" },
      { vi: "Lời khuyên", en: "Advice" },
      { vi: "Kết quả", en: "Outcome" },
    ],
  },
  {
    id: "celtic",
    n: 10,
    vi: "Celtic Cross · 10 lá chuyên sâu",
    en: "Celtic Cross · 10 cards",
    pos: [
      { vi: "Hiện tại", en: "Present" },
      { vi: "Thử thách", en: "Challenge" },
      { vi: "Gốc rễ", en: "Foundation" },
      { vi: "Quá khứ gần", en: "Recent past" },
      { vi: "Điều tốt nhất có thể", en: "Best outcome" },
      { vi: "Tương lai gần", en: "Near future" },
      { vi: "Bản thân bạn", en: "Yourself" },
      { vi: "Người xung quanh", en: "Environment" },
      { vi: "Hy vọng & nỗi sợ", en: "Hopes & fears" },
      { vi: "Kết quả", en: "Outcome" },
    ],
  },
  {
    id: "sca",
    n: 3,
    vi: "3 lá · Tình huống – Thử thách – Lời khuyên",
    en: "3 cards · Situation – Challenge – Advice",
    pos: [
      { vi: "Tình huống", en: "Situation" },
      { vi: "Thử thách", en: "Challenge" },
      { vi: "Lời khuyên", en: "Advice" },
    ],
  },
];

// ── 22 lá Ẩn Chính ──
// [tên VI, tên EN, biểu tượng, xuôi VI, ngược VI, xuôi EN, ngược EN]
type Row = [string, string, string, string, string, string, string];
const MAJOR: Row[] = [
  ["Chàng Khờ", "The Fool", "🎒", "Một khởi đầu mới đang mở ra. Cứ nhẹ nhàng bước tới với tâm thế hồn nhiên, không cần biết trước hết mọi thứ đâu.", "Bạn đang hơi liều, hoặc ngược lại là chần chừ mãi chưa dám bước. Dừng lại tính kỹ một chút rồi hẵng đi.", "A fresh, carefree beginning — daring to step out before seeing the whole road.", "A bit reckless, or hesitating too long; look before you leap."],
  ["Nhà Ảo Thuật", "The Magician", "🪄", "Bạn đang có trong tay đủ thứ cần thiết rồi đó — kỹ năng, ý tưởng, cơ hội. Việc còn lại là bắt tay vào làm.", "Có năng lực mà chưa dùng đúng chỗ, hoặc có người đang nói hay hơn làm. Để ý những lời hứa hẹn quá ngọt nha.", "You have every tool you need to turn ideas into reality.", "Talent is being misused, or someone isn't being genuine."],
  ["Nữ Tư Tế", "The High Priestess", "🌙", "Hãy tin vào cảm nhận của mình. Có những điều không cần ai nói, tự bạn đã lờ mờ biết câu trả lời rồi.", "Bạn đang lờ đi tiếng nói bên trong, hoặc có chuyện gì đó chưa được nói ra. Im lặng một chút để nghe lòng mình.", "Trust your intuition — the answer is already within you.", "You're ignoring your inner voice, or something is hidden."],
  ["Nữ Hoàng", "The Empress", "🌾", "Giai đoạn đủ đầy và ấm áp. Những gì bạn chăm chút đang dần đơm hoa kết trái.", "Bạn lo cho mọi người nhiều quá mà quên mất bản thân. Dành chút thời gian chiều chuộng mình đi.", "Abundance, nurturing and creativity are blooming around you.", "You're giving so much that you forget to care for yourself."],
  ["Hoàng Đế", "The Emperor", "👑", "Sự kỷ luật và vững vàng sẽ giúp bạn nắm chắc tình hình. Lúc này cần một kế hoạch rõ ràng và giữ đúng lời.", "Hoặc bạn đang quá cứng nhắc, hoặc mọi thứ đang hơi mất kiểm soát. Nới chỗ cần nới, siết chỗ cần siết.", "Discipline and steadiness put you in control.", "Too rigid, or losing control; time to rebalance."],
  ["Giáo Hoàng", "The Hierophant", "📜", "Nghe lời khuyên của người đi trước sẽ có lợi. Những cách làm quen thuộc, đã được kiểm chứng đang hợp với bạn.", "Đã đến lúc bạn tìm cách làm của riêng mình, không nhất thiết phải theo khuôn mẫu nữa.", "Mentors and trusted traditions will guide you.", "Time to write your own rules instead of following the template."],
  ["Tình Nhân", "The Lovers", "💞", "Sự hoà hợp và một lựa chọn quan trọng — hãy chọn theo điều trái tim bạn thật sự tin.", "Có chút lệch nhịp: hai người không còn chung hướng, hoặc bạn đang chọn điều chưa thật đúng với mình.", "Harmony, and an important choice made from the heart.", "Imbalance in a relationship, or values drifting apart."],
  ["Cỗ Xe Chiến", "The Chariot", "🏇", "Bạn đang có đà để tiến lên. Giữ vững tay lái và quyết tâm, bạn sẽ tới được nơi mình muốn.", "Bạn bị kéo về quá nhiều phía nên hơi mất phương hướng. Chọn một mục tiêu chính và tập trung vào đó.", "Willpower and determination carry you forward.", "Pulled in too many directions; losing your way."],
  ["Sức Mạnh", "Strength", "🦁", "Sức mạnh thật sự của bạn nằm ở sự kiên nhẫn và mềm mỏng, chứ không phải ở việc gồng lên.", "Dạo này bạn hơi thiếu tự tin, hoặc để cảm xúc lấn át. Nhớ là bạn mạnh mẽ hơn bạn nghĩ nhiều.", "True strength comes from patience and gentleness.", "Self-doubt or emotions taking over; believe in yourself a little more."],
  ["Ẩn Sĩ", "The Hermit", "🏮", "Lùi lại một bước, cho mình chút thời gian yên tĩnh để suy nghĩ. Câu trả lời sẽ rõ dần.", "Bạn thu mình hơi lâu rồi đó. Ra ngoài gặp gỡ, trò chuyện với mọi người sẽ giúp ích nhiều.", "Step back and reflect — things will become clearer.", "You've been alone a while; time to reconnect."],
  ["Vòng Quay Số Phận", "Wheel of Fortune", "🎡", "Vận may đang xoay chiều theo hướng tốt. Một bước ngoặt tích cực có thể đến bất ngờ.", "Giai đoạn hơi lận đận, nhưng vòng quay nào rồi cũng xoay tiếp. Cứ bình tĩnh, chuyện sẽ khác thôi.", "Luck is turning; a positive turning point is coming.", "A bumpy phase — but every wheel keeps turning."],
  ["Công Lý", "Justice", "⚖️", "Mọi chuyện sẽ được phân định công bằng, rõ ràng. Bạn làm đúng thì sẽ nhận lại xứng đáng.", "Có điều gì đó chưa sòng phẳng, hoặc ai đó đang né trách nhiệm. Rõ ràng mọi thứ từ đầu sẽ đỡ rắc rối.", "Fairness and clarity — you reap what you sow.", "Something isn't fair, or someone is dodging responsibility."],
  ["Người Treo Ngược", "The Hanged Man", "🙃", "Tạm dừng lại và thử nhìn chuyện này từ một góc khác — có khi lối ra nằm ở chỗ bạn chưa để ý.", "Bạn đang chờ đợi mà không rõ mình chờ điều gì. Đừng hy sinh hay trì hoãn thêm nếu không đáng.", "Pausing to see things from another angle opens a new path.", "Waiting without reason; don't sacrifice for nothing."],
  ["Cái Chết", "Death", "🦋", "Đừng sợ tên lá bài nha! Lá này chỉ nói một giai đoạn đang khép lại để một chương mới bắt đầu.", "Bạn đang cố níu giữ điều đã cũ vì ngại thay đổi. Buông ra một chút sẽ nhẹ lòng hơn.", "One chapter ends so a new one can begin — a needed change.", "Holding on to the old out of fear of change."],
  ["Tiết Chế", "Temperance", "🍶", "Vừa đủ là đẹp. Giữ cân bằng và kiên nhẫn, mọi thứ sẽ hoà hợp dần.", "Có gì đó đang quá đà — làm quá, tiêu quá, hay nghĩ quá. Điều chỉnh lại nhịp sống một chút nha.", "Balance, patience and moderation bring peace.", "Something is overdone; adjust your rhythm."],
  ["Ác Quỷ", "The Devil", "⛓️", "Để ý những thói quen hay cám dỗ đang níu chân bạn. Nhận ra được là đã thoát được một nửa rồi.", "Bạn đang dần gỡ được một ràng buộc cũ. Cảm giác tự do đang quay lại đó.", "Watch the habits or temptations holding you back.", "You're breaking free of an old attachment — freedom is near."],
  ["Tòa Tháp", "The Tower", "🗼", "Có thể sắp có một thay đổi bất ngờ làm xáo trộn mọi thứ. Nghe đáng sợ, nhưng nó dọn chỗ để bạn xây lại vững hơn.", "Né tránh thay đổi chỉ khiến nó đến muộn hơn thôi. Chủ động đối diện sẽ đỡ bị bất ngờ.", "A sudden upheaval clears the old so you can rebuild stronger.", "Avoiding change only delays it."],
  ["Ngôi Sao", "The Star", "⭐", "Lá của hy vọng và chữa lành. Cứ tin vào điều tốt đẹp phía trước, bạn đang đi đúng hướng.", "Bạn đang hơi mất niềm tin. Nhẹ nhàng với bản thân, rồi hy vọng sẽ quay lại.", "Hope, healing and faith in the future.", "Faith is a little shaken; be gentle with yourself."],
  ["Mặt Trăng", "The Moon", "🌕", "Mọi thứ còn mờ mờ, chưa rõ ràng. Đừng vội kết luận, cũng đừng để nỗi lo dẫn đường.", "Sương mù đang tan dần, sự thật từ từ lộ ra. Bạn sẽ sớm thấy rõ hơn.", "Things aren't clear yet — don't rush to conclusions.", "The fog is lifting; the truth is surfacing."],
  ["Mặt Trời", "The Sun", "☀️", "Một trong những lá đẹp nhất! Niềm vui, thành công và năng lượng tích cực đang ở bên bạn.", "Niềm vui vẫn ở đó, chỉ là bạn đang hơi mệt. Nhìn mọi thứ lạc quan hơn một chút nha.", "Joy, success and bright positive energy.", "The joy is still there — just look on the bright side."],
  ["Phán Xét", "Judgement", "📯", "Một lời thức tỉnh — cơ hội để làm mới bản thân và bắt đầu lại tốt hơn.", "Bạn đang tự trách mình hơi nhiều. Bỏ qua lỗi cũ đi, ai cũng xứng đáng có cơ hội thứ hai.", "An awakening and a chance to renew yourself.", "Don't be so hard on yourself; let old mistakes go."],
  ["Thế Giới", "The World", "🌍", "Một hành trình đang khép lại thật trọn vẹn. Bạn xứng đáng tự hào về chặng đường đã qua.", "Chỉ còn một chút nữa là xong rồi, đừng bỏ dở giữa chừng nha.", "Completion and wholeness — a journey beautifully closed.", "Almost there; don't quit now."],
];

// ── 56 lá Ẩn Phụ: 4 chất × 14 lá (Át, 2–10, Tiểu Đồng, Hiệp Sĩ, Hoàng Hậu, Vua) ──
// [xuôi VI, ngược VI, xuôi EN, ngược EN]
type MRow = [string, string, string, string];
const RANKS: { vi: string; en: string; short: string }[] = [
  { vi: "Át", en: "Ace", short: "A" },
  ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({
    vi: ["Hai", "Ba", "Bốn", "Năm", "Sáu", "Bảy", "Tám", "Chín", "Mười"][n - 2],
    en: ["Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][n - 2],
    short: String(n),
  })),
  { vi: "Tiểu Đồng", en: "Page", short: "P" },
  { vi: "Hiệp Sĩ", en: "Knight", short: "Kn" },
  { vi: "Hoàng Hậu", en: "Queen", short: "Q" },
  { vi: "Vua", en: "King", short: "K" },
];

const SUITS: { id: Exclude<TarotSuit, "major">; vi: string; en: string; emoji: string; rows: MRow[] }[] = [
  {
    id: "wands",
    vi: "Gậy",
    en: "Wands",
    emoji: "🔥",
    rows: [
      ["Một ý tưởng hay cảm hứng mới đang bừng lên. Cứ nắm lấy và bắt đầu thôi!", "Hứng khởi đang chững lại, kế hoạch mãi chưa khởi động được. Có khi bạn cần thêm chút động lực.", "A spark of inspiration or a new plan ignites.", "Enthusiasm stalls; plans are slow to start."],
      ["Bạn đang đứng trước nhiều hướng đi và bắt đầu lên kế hoạch cho bước tiếp theo.", "Bạn hơi ngại bước ra khỏi vùng an toàn — nghĩ nhiều mà chưa dám làm.", "Planning ahead and looking to the next step.", "Afraid to leave your comfort zone."],
      ["Những nỗ lực trước đây bắt đầu có kết quả, cơ hội mở rộng đang đến gần.", "Kết quả đến chậm hơn bạn mong. Kiên nhẫn thêm chút, đừng bỏ cuộc lúc này.", "Efforts start to bloom; room to expand is coming.", "Results are slower than hoped; be patient."],
      ["Có chuyện vui đáng ăn mừng! Một giai đoạn ổn định, ấm cúng bên người thân.", "Có chút lấn cấn nhỏ trong nhà hoặc trong nhóm. Nói chuyện với nhau là ổn thôi.", "Joy, stability and something to celebrate.", "Minor unrest at home or in the group."],
      ["Xung quanh hơi nhiều va chạm, cạnh tranh — nhưng đây cũng là dịp để bạn thể hiện mình.", "Tốt nhất nên tránh những cuộc tranh cãi không đáng. Giữ hoà khí sẽ lợi hơn.", "Competition and clashing ideas — a chance to shine.", "Avoid unnecessary conflict."],
      ["Chiến thắng và sự công nhận đang đến. Bạn xứng đáng được khen đó!", "Bạn chưa được ghi nhận xứng đáng, hoặc đang hơi thiếu tự tin vào thành quả của mình.", "Victory and recognition.", "Not getting due credit, or lacking confidence."],
      ["Bạn cần giữ vững lập trường trước áp lực. Đừng để người khác làm mình lung lay.", "Bạn đang thấy quá tải, muốn buông xuôi. Nghỉ một chút rồi tính tiếp cũng được.", "Standing your ground under pressure.", "Feeling overwhelmed, wanting to give up."],
      ["Mọi thứ đang chuyển động rất nhanh, tin tức có thể đến dồn dập.", "Có chút trễ hẹn, trục trặc, hoặc bạn đang vội quá. Chậm lại một nhịp nha.", "Things move fast; news arrives quickly.", "Delays, hiccups or too much haste."],
      ["Bạn đã đi gần tới đích rồi. Mệt thì mệt, nhưng cố thêm chút nữa thôi!", "Bạn đang kiệt sức thật sự. Nghỉ ngơi không phải là bỏ cuộc đâu.", "Stay resilient — you're nearly there.", "Exhausted; you need real rest."],
      ["Bạn đang ôm quá nhiều việc cùng lúc. Có những thứ nên nhờ người khác phụ.", "Đã đến lúc buông bớt gánh nặng. Không phải việc gì bạn cũng phải tự làm.", "Carrying too many responsibilities at once.", "Time to put some burdens down."],
      ["Tin vui đang đến, kèm theo sự tò mò muốn thử điều mới.", "Ý tưởng thì hay mà hay bỏ dở. Thử theo đuổi đến cùng một việc xem sao.", "Good news, curiosity and a spirit of adventure.", "Great ideas but little follow-through."],
      ["Năng lượng mạnh mẽ, dám nghĩ dám làm — rất hợp để hành động ngay.", "Hơi nóng vội và bốc đồng. Nghĩ kỹ trước khi lao vào nha.", "Bold, passionate action.", "Hasty and impulsive."],
      ["Bạn đang rất tự tin và cuốn hút, người xung quanh dễ được bạn truyền cảm hứng.", "Có chút ghen tị hoặc tự ti đang len lỏi. Bạn không cần so sánh mình với ai cả.", "Confident, magnetic and full of energy.", "A bit jealous or insecure."],
      ["Bạn có tầm nhìn và dám dẫn dắt. Đây là lúc đứng ra cầm lái.", "Cẩn thận kẻo trở nên độc đoán, hoặc đặt kỳ vọng quá cao cho mình và người khác.", "A visionary leader who dares to act.", "Domineering or expecting too much."],
    ],
  },
  {
    id: "cups",
    vi: "Cốc",
    en: "Cups",
    emoji: "💧",
    rows: [
      ["Một cảm xúc mới, một mối quan hệ mới đang chớm nở. Lòng bạn đang mở ra.", "Bạn đang kìm nén cảm xúc bên trong. Cho phép mình được buồn, được vui thật lòng.", "New feelings and affection are blooming.", "Emotions are being held back."],
      ["Một sự kết nối hai chiều thật đẹp — hai bên hiểu và trân trọng nhau.", "Có chút lệch pha, hiểu lầm nho nhỏ. Một cuộc nói chuyện thật lòng sẽ gỡ được.", "A mutual connection, harmony and understanding.", "Disconnection or a small misunderstanding."],
      ["Niềm vui bên bạn bè, những buổi tụ tập, ăn mừng. Vui lắm đó!", "Vui chơi hơi quá đà, hoặc có người thứ ba chen vào chuyện của bạn.", "Friendship, gatherings and celebration.", "Overindulgence, or a third party interfering."],
      ["Bạn đang hơi chán, dễ bỏ lỡ những điều tốt đang được trao tới ngay trước mắt.", "Bạn bắt đầu mở lòng và sẵn sàng đón nhận điều mới rồi.", "A bit bored, missing what's being offered.", "Starting to open up again."],
      ["Bạn đang tiếc nuối điều đã mất. Nhưng quay lại nhìn xem, vẫn còn những điều quý giá ở đó.", "Nỗi buồn đang dần qua. Bạn đang từ từ đứng dậy được rồi.", "Grieving a loss — yet something precious remains.", "Slowly moving past the sadness."],
      ["Những kỷ niệm đẹp, một người cũ, hay cảm giác bình yên như hồi còn nhỏ.", "Bạn đang mắc kẹt trong quá khứ hơi lâu. Hiện tại cũng có nhiều điều đáng trân trọng.", "Sweet memories, old friends or innocence.", "Stuck in the past."],
      ["Quá nhiều lựa chọn khiến bạn mơ mộng mà khó quyết. Tỉnh táo chọn cái thực tế nhất nha.", "Bạn đang dần tỉnh ra và nhìn mọi thứ rõ ràng hơn.", "Many options; easy to daydream.", "Clearer and more grounded now."],
      ["Bạn đang rời bỏ điều không còn khiến mình hạnh phúc — đi để tìm điều tốt hơn.", "Biết là nên đi mà vẫn chưa nỡ rời. Hỏi lòng mình thêm lần nữa.", "Walking away from what no longer makes you happy.", "Knowing you should go but afraid to leave."],
      ["Điều ước của bạn có thể thành sự thật! Một cảm giác hài lòng, mãn nguyện.", "Bề ngoài thì ổn, nhưng bên trong vẫn thấy thiếu thiếu điều gì đó.", "A wish come true; contentment.", "Satisfied on the surface, not inside."],
      ["Hạnh phúc trọn vẹn, gia đình êm ấm, mọi người yêu thương nhau.", "Kỳ vọng và thực tế đang hơi vênh nhau. Bớt so sánh sẽ thấy nhẹ lòng hơn.", "Complete happiness and a warm home.", "Expectations and reality don't match."],
      ["Có thể có một lời tỏ tình, một tin nhắn dễ thương, hay một ý tưởng sáng tạo bất ngờ.", "Cảm xúc còn non nớt, dễ tổn thương. Đừng vội trao hết niềm tin.", "A sweet message, a confession or a creative idea.", "Immature feelings; easily hurt."],
      ["Một lời mời lãng mạn, một người đến với tấm lòng chân thành.", "Hứa thì nhiều mà làm chẳng bao nhiêu — cẩn thận những lời quá ngọt.", "A romantic offer from a sincere heart.", "Big promises, little action."],
      ["Bạn đang rất tinh tế, biết lắng nghe và thấu hiểu người khác.", "Bạn nhạy cảm quá mức và quên chăm sóc cảm xúc của chính mình.", "Empathetic, gentle and a good listener.", "Oversensitive and neglecting yourself."],
      ["Bạn giữ được sự cân bằng giữa lý trí và cảm xúc — rất đáng tin cậy.", "Cảm xúc đang thất thường, lúc nắng lúc mưa. Hít thở sâu trước khi phản ứng nha.", "Balancing head and heart.", "Moody and unpredictable."],
    ],
  },
  {
    id: "swords",
    vi: "Kiếm",
    en: "Swords",
    emoji: "⚔️",
    rows: [
      ["Mọi thứ đang sáng tỏ. Một ý tưởng sắc bén hoặc một sự thật cuối cùng cũng được nói ra.", "Đầu óc đang rối, thông tin nhiễu loạn. Đừng vội tin hết những gì nghe được.", "Clarity, a sharp idea or a truth spoken.", "Muddled thinking, noisy information."],
      ["Bạn đang phân vân giữa hai lựa chọn và cố né, chưa muốn quyết.", "Đến lúc phải quyết rồi, né mãi cũng không giải quyết được gì.", "Torn between two choices.", "Time to decide — stop avoiding it."],
      ["Có một nỗi buồn hay tổn thương cần được thừa nhận. Khóc được thì cứ khóc.", "Vết thương đang lành dần. Bạn đang ổn hơn từng ngày.", "Sadness or hurt that needs acknowledging.", "The wound is healing."],
      ["Bạn cần nghỉ ngơi để hồi phục năng lượng. Đừng ép mình quá.", "Bạn đã sẵn sàng quay lại sau khoảng thời gian nghỉ ngơi.", "Rest and recovery.", "Returning after a break."],
      ["Thắng được một trận cãi mà mất nhiều hơn được. Cân nhắc xem có đáng không nha.", "Đã đến lúc làm hoà, bỏ qua chuyện cũ.", "Winning at a cost — weigh the price of arguing.", "Making peace, letting go."],
      ["Bạn đang rời xa khó khăn để hướng tới nơi bình yên hơn.", "Muốn đi tiếp mà vẫn còn vướng bận chuyện cũ.", "Leaving trouble behind for calmer waters.", "Still tied to the past."],
      ["Để ý chuyện thiếu minh bạch, hoặc ai đó đang đi đường tắt.", "Sự thật dần lộ ra, chuyện gì khuất tất rồi cũng rõ.", "Watch for hidden motives or shortcuts.", "The truth comes out."],
      ["Bạn đang thấy bị mắc kẹt — nhưng thật ra lối ra gần hơn bạn nghĩ.", "Bạn đang thoát ra khỏi những suy nghĩ tự trói buộc mình.", "Feeling trapped — but the way out is closer than you think.", "Breaking free of limiting thoughts."],
      ["Lo âu, nghĩ nhiều đến mất ngủ. Nhiều khi chuyện không tệ như mình tưởng đâu.", "Nỗi lo đang giảm dần, bạn đang nhẹ lòng hơn.", "Anxiety and sleepless overthinking.", "Worries are easing."],
      ["Có thể bạn đang chạm đáy — nhưng từ đây chỉ có đi lên thôi.", "Bạn đang hồi phục sau một giai đoạn khó khăn.", "Hitting bottom — only up from here.", "Recovering after a hard time."],
      ["Sự tò mò, ham học hỏi, và có tin tức mới sắp đến.", "Nói nhiều mà làm ít, hoặc dễ bị cuốn vào chuyện thị phi.", "Curious, eager to learn, fresh news.", "All talk, gossip."],
      ["Hành động quyết liệt, nói thẳng nói thật.", "Hấp tấp quá, lời nói dễ làm người khác tổn thương.", "Decisive action, straight talk.", "Rash words that can hurt."],
      ["Bạn sắc sảo, độc lập và nhìn mọi chuyện rất rõ ràng.", "Bạn đang hơi lạnh lùng, khắt khe với người khác — và với cả chính mình.", "Sharp, independent and clear.", "A bit cold or harsh."],
      ["Lý trí, công bằng và có nguyên tắc — bạn đưa ra quyết định rất chuẩn.", "Cẩn thận kẻo dùng lý lẽ để áp đặt người khác.", "Rational, fair and principled.", "Using logic to control others."],
    ],
  },
  {
    id: "pentacles",
    vi: "Tiền",
    en: "Pentacles",
    emoji: "🪙",
    rows: [
      ["Một cơ hội mới về tiền bạc hoặc công việc đang xuất hiện. Nắm lấy nha!", "Cơ hội dễ bị tuột mất nếu không tính toán kỹ.", "A new opportunity in money or work.", "An opportunity may slip; plan more carefully."],
      ["Bạn đang xoay xở nhiều việc cùng lúc khá khéo léo.", "Quá nhiều việc, lịch trình rối tung. Sắp xếp lại thứ tự ưu tiên nha.", "Juggling several things skillfully.", "Overloaded, messy schedule."],
      ["Làm việc nhóm hiệu quả, tay nghề của bạn được ghi nhận.", "Mọi người phối hợp chưa ăn ý — cần rõ ràng ai làm việc gì.", "Great teamwork; your skills are recognized.", "Poor coordination."],
      ["Bạn đang giữ chặt tài chính, biết tiết kiệm.", "Hoặc là giữ khư khư quá, hoặc là chi tiêu mất kiểm soát. Cân bằng lại nha.", "Holding on to money, saving well.", "Too tight-fisted, or spending out of control."],
      ["Có chút khó khăn tạm thời. Đừng ngại nhờ người khác giúp đỡ.", "Tình hình đang dần khởi sắc, qua cơn khó rồi.", "Temporary hardship — don't be shy to ask for help.", "Things are improving."],
      ["Cho và nhận — bạn giúp người và cũng được người giúp lại.", "Sự cho đi đang chưa cân bằng; đừng để ai lợi dụng lòng tốt của bạn.", "Giving and receiving; generosity and support.", "Unbalanced giving."],
      ["Kiên nhẫn chờ thành quả, và nhân tiện xem lại hướng đi của mình.", "Bạn đang sốt ruột vì mãi chưa thấy kết quả.", "Patiently awaiting results; reassessing.", "Impatient for results."],
      ["Chăm chỉ rèn luyện, trau dồi tay nghề mỗi ngày — rồi sẽ giỏi thôi.", "Làm cho có, thiếu tập trung. Chất lượng quan trọng hơn số lượng.", "Diligent practice, honing your craft.", "Going through the motions."],
      ["Bạn tự chủ và sung túc nhờ chính nỗ lực của mình. Tự hào đi!", "Hoặc đang phụ thuộc người khác, hoặc tiêu xài hơi quá tay.", "Independent and comfortable through your own effort.", "Dependence or overspending."],
      ["Ổn định lâu dài: tiền bạc, nhà cửa, gia đình đều vững.", "Tài chính trong nhà có chút lấn cấn, cần ngồi lại tính toán.", "Long-term stability, wealth and family.", "Family finances are shaky."],
      ["Bạn đang học điều mới, có cơ hội nhỏ nhưng chắc chắn.", "Mơ hơi xa thực tế, hoặc chần chừ chưa bắt tay vào.", "Learning something new; small but solid chances.", "Unrealistic or procrastinating."],
      ["Chậm mà chắc, đều đặn và đáng tin cậy.", "Hơi trì trệ, an phận quá. Thử làm mới mình chút.", "Steady, reliable, dependable.", "Stagnant, too comfortable."],
      ["Bạn chu đáo, thực tế và rất biết vun vén.", "Bạn đang lo toan cho người khác nhiều quá mà quên mình.", "Caring, practical and resourceful.", "Worrying too much about others."],
      ["Thành công và vững vàng về tài chính — bạn đang ở vị thế tốt.", "Cẩn thận kẻo đặt nặng chuyện tiền bạc quá mức.", "Success and financial security.", "Too focused on money."],
    ],
  },
];

// ── Câu theo chủ đề: chất bài × chủ đề × xuôi/ngược ──
const TOPIC_LINE: Record<TarotSuit, Record<Exclude<TarotTopic, "general">, [string, string, string, string]>> = {
  major: {
    love: ["Về tình cảm, đây là dấu hiệu của một chuyện quan trọng — đáng để bạn nghiêm túc.", "Về tình cảm, có một bài học lớn bạn nên nhìn thẳng vào.", "In love, this points to something significant — take it seriously.", "There's a big lesson in love worth facing."],
    work: ["Về công việc, một bước ngoặt đáng kể đang đến gần.", "Về công việc, giai đoạn này hơi thử thách nhưng sẽ giúp bạn trưởng thành.", "At work, a meaningful turning point is coming.", "Work is testing you, but helping you grow."],
    money: ["Về tiền bạc, sắp có thay đổi lớn — chuẩn bị tinh thần đón nhận nha.", "Về tiền bạc, nên xem lại tổng thể, đừng quyết định vội.", "Big changes in money — be ready.", "Review your finances as a whole; don't rush decisions."],
    travel: ["Về chuyện đi xa, giấy tờ, mọi thứ đang ở một bước chuyển lớn.", "Về hồ sơ, giấy tờ, nên rà lại thật kỹ, đừng nóng vội.", "Travel and paperwork are at a big turning point.", "Double-check your documents; don't rush."],
    study: ["Về học hành, bạn đang ở một bước ngoặt quan trọng.", "Về học hành, có lẽ nên thay đổi cách học một chút.", "Your studies are at an important turning point.", "Time to rethink how you study."],
    health: ["Về tinh thần, bạn đang ở một giai đoạn chuyển mình — cho bản thân thời gian để quen dần.", "Về tinh thần, bài nhắc bạn đừng gồng một mình; chuyện sức khoẻ thì cứ theo lời bác sĩ.", "In spirit, you're in a turning phase — give yourself time to settle.", "Don't carry it all alone; for anything health-related, follow your doctor."],
  },
  wands: {
    love: ["Chuyện tình cảm đang có lửa, nhiều hứng khởi và chủ động.", "Chuyện tình cảm dễ nóng giận hoặc nhanh chán — giữ lửa đều đều thôi nha.", "Love is fiery, exciting and proactive.", "Quick tempers or fading sparks — keep the fire steady."],
    work: ["Công việc đang có động lực, rất hợp để khởi động dự án mới.", "Công việc dễ kiểu cháy nhanh tắt nhanh — chia sức cho đều nha.", "Motivated at work — great time to start something new.", "Burning bright then out; pace yourself."],
    money: ["Tiền bạc đến từ sự chủ động và dám làm.", "Về tiền, tránh đầu tư theo cảm hứng nhất thời.", "Money comes from initiative and boldness.", "Avoid impulse investments."],
    travel: ["Chuyện đi xa đang có năng lượng dịch chuyển mạnh — hợp để chủ động nộp hồ sơ, lên đường.", "Chuyện đi xa dễ vội vàng — kiểm tra kỹ giấy tờ trước khi nộp nha.", "Strong movement energy — a good time to apply and go.", "Easy to rush; check your papers before submitting."],
    study: ["Việc học đang hăng say, hợp để bắt đầu một khoá mới.", "Việc học dễ nản giữa chừng — chia nhỏ mục tiêu ra nha.", "Eager to learn — great time to start a new course.", "Easy to lose steam; break goals into small steps."],
    health: ["Năng lượng đang lên — hợp để vận động nhẹ, ra ngoài hít thở.", "Đừng cố sức quá, hôm nay cho mình nghỉ một nhịp.", "Your energy is up — a good day to move and get some air.", "Don't push too hard; allow yourself a pause today."],
  },
  cups: {
    love: ["Tình cảm là điểm sáng lúc này — cứ mở lòng ra nha.", "Cảm xúc hai bên đang hơi rối, nói chuyện thật lòng sẽ ổn hơn.", "Love is the bright spot — open your heart.", "Feelings are tangled; an honest talk will help."],
    work: ["Không khí làm việc dễ chịu, đồng nghiệp hợp nhau.", "Cảm xúc cá nhân đang ảnh hưởng tới công việc.", "A pleasant workplace with good colleagues.", "Emotions are spilling into work."],
    money: ["Tiền bạc đủ đầy, có thể thoải mái chi cho vài niềm vui nhỏ.", "Cẩn thận kiểu chi tiêu theo cảm xúc nha.", "Money is comfortable; room for small joys.", "Watch emotional spending."],
    travel: ["Chuyến đi hứa hẹn nhiều niềm vui và những kết nối mới.", "Bạn còn lăn tăn về chuyến đi — hỏi lòng mình thật kỹ.", "The trip brings joy and new connections.", "Mixed feelings about the trip; listen to your heart."],
    study: ["Học cùng bạn bè sẽ vui và tiến bộ nhanh hơn.", "Tâm trạng đang kéo việc học xuống, nghỉ ngơi chút rồi học tiếp.", "Learning with friends helps you grow.", "Your mood is affecting your studies."],
    health: ["Tinh thần thoải mái, có người thân quan tâm — đó là chỗ dựa quý.", "Lo lắng đang làm bạn mệt thêm, thả lỏng tâm trí một chút nha.", "At ease and cared for — that's a precious support.", "Worry is wearing you out; let your mind relax."],
  },
  swords: {
    love: ["Trong mối quan hệ, cần nói chuyện rõ ràng, thẳng thắn với nhau.", "Dễ hiểu lầm vì lời nói — nhẹ nhàng với nhau hơn chút nha.", "Clear, honest communication is needed.", "Words may cause misunderstandings — be gentler."],
    work: ["Công việc hợp để phân tích, lên kế hoạch và ra quyết định.", "Công việc đang áp lực, dễ tranh luận — giữ cái đầu lạnh nha.", "Good time to analyze, plan and decide.", "Pressure and debates at work; keep a cool head."],
    money: ["Tính toán kỹ trước mọi khoản chi.", "Bạn lo chuyện tiền hơi nhiều — ghi lại chi tiêu sẽ thấy đỡ hơn.", "Think carefully before every expense.", "Money worries run high — tracking spending will help."],
    travel: ["Chuyện giấy tờ cần sắp xếp rõ ràng, chuẩn bị hồ sơ thật chỉn chu.", "Có thể vướng thủ tục, thông tin rối — hỏi thêm người có kinh nghiệm.", "Get your information in order and prepare a tidy file.", "Possible red tape — ask someone experienced."],
    study: ["Đầu óc đang minh mẫn, rất hợp để ôn thi.", "Áp lực thi cử đang cao — nhớ ngủ đủ nha.", "A clear mind — great for exam prep.", "Exam pressure is high; get enough sleep."],
    health: ["Đầu óc sáng rõ — hợp để sắp xếp lại nếp sinh hoạt cho gọn.", "Nghĩ nhiều quá dễ mất ngủ — tối nay cho đầu óc nghỉ sớm nha.", "A clear head — good for tidying up your daily routine.", "Overthinking costs sleep — let your mind rest early tonight."],
  },
  pentacles: {
    love: ["Tình cảm bền vững, xây từ những điều giản dị, thực tế.", "Đừng để chuyện tiền bạc chen vào tình cảm.", "Steady love built on practical things.", "Don't let money come between you."],
    work: ["Công việc ổn định, chăm chỉ sẽ được đền đáp xứng đáng.", "Công việc hơi dậm chân tại chỗ, nên học thêm kỹ năng mới.", "Stable work; diligence pays off.", "Work feels stuck; refresh your skills."],
    money: ["Tài chính thuận lợi, hợp để tích luỹ.", "Nên siết lại chi tiêu và tránh rủi ro lúc này.", "Finances look good — time to save.", "Tighten spending and avoid risks."],
    travel: ["Tài chính và giấy tờ vững vàng thì mọi thứ sẽ thuận lợi.", "Chi phí, chứng minh tài chính cần chuẩn bị kỹ hơn.", "Solid finances and papers make things smooth.", "Costs or proof of funds need more preparation."],
    study: ["Chăm chỉ đều đặn sẽ cho kết quả chắc chắn.", "Việc học chưa đều, lập một lịch học cụ thể nha.", "Steady effort brings solid results.", "Inconsistent study; make a concrete schedule."],
    health: ["Ăn uống, nghỉ ngơi điều độ là cách tự chăm mình tốt nhất hôm nay.", "Chậm mà chắc — kiên nhẫn với bản thân thêm chút nha.", "Regular meals and rest are today's best self-care.", "Slow and steady — be patient with yourself."],
  },
};

const ADVICE: Record<TarotSuit, [string, string, string, string]> = {
  major: ["Tin vào dòng chảy và mạnh dạn đón nhận thay đổi.", "Chậm lại, lắng nghe bản thân trước khi bước tiếp.", "Trust the flow and embrace change.", "Slow down and look inward before moving on."],
  wands: ["Hành động ngay khi còn hứng khởi!", "Nghỉ một nhịp để nạp lại năng lượng rồi đi tiếp.", "Act while the spark is alive!", "Take a breath and recharge."],
  cups: ["Làm theo trái tim và dám chia sẻ cảm xúc thật.", "Chăm sóc cảm xúc của chính mình trước đã.", "Follow your heart and share how you feel.", "Take care of your own feelings first."],
  swords: ["Nghĩ cho rõ rồi nói thẳng điều cần nói.", "Bớt nghĩ ngợi, cho đầu óc được thả lỏng chút.", "Think it through, then say what needs saying.", "Stop overthinking; give your mind a rest."],
  pentacles: ["Kiên trì từng bước nhỏ, thành quả sẽ đến.", "Xem lại kế hoạch và chi tiêu cho thực tế hơn.", "Keep taking small steady steps — results will come.", "Review your practical plans and spending."],
};

// ── Tra cứu lá bài (id 0–21: Ẩn Chính; 22–77: Ẩn Phụ theo thứ tự Gậy, Cốc, Kiếm, Tiền) ──
export const TAROT_DECK_SIZE = 78;
const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];

export type TarotCardInfo = { id: number; suit: TarotSuit; name: T2; symbol: string; corner: string; up: T2; rev: T2 };

export function tarotCard(id: number): TarotCardInfo {
  if (id < 22) {
    const r = MAJOR[id];
    return { id, suit: "major", name: { vi: r[0], en: r[1] }, symbol: r[2], corner: ROMAN[id], up: { vi: r[3], en: r[5] }, rev: { vi: r[4], en: r[6] } };
  }
  const s = SUITS[Math.floor((id - 22) / 14)];
  const k = (id - 22) % 14;
  const rank = RANKS[k];
  const row = s.rows[k];
  return {
    id,
    suit: s.id,
    name: { vi: `${rank.vi} ${s.vi}`, en: `${rank.en} of ${s.en}` },
    symbol: s.emoji,
    corner: rank.short,
    up: { vi: row[0], en: row[2] },
    rev: { vi: row[1], en: row[3] },
  };
}


// ── Rút bài: Fisher–Yates bằng crypto.getRandomValues ──
function randInt(n: number): number {
  try {
    const buf = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / n) * n; // bỏ phần dư để không lệch xác suất
    do crypto.getRandomValues(buf);
    while (buf[0] >= limit);
    return buf[0] % n;
  } catch {
    return Math.floor(Math.random() * n);
  }
}

/** Chia trước khi chọn, mỗi tụ ba lá từ cùng một bộ. */
export function dealTarotPiles() {
  const cards = drawCards(9);
  return [0, 3, 6].map(i => cards.slice(i, i + 3));
}

function drawCards(n: number, exclude: number[] = []): TarotDraw[] {
  const deck = Array.from({ length: TAROT_DECK_SIZE }, (_, i) => i).filter((i) => !exclude.includes(i));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, n).map((id) => ({ id, rev: randInt(2) === 1 }));
}

const pick = <X,>(arr: X[]) => arr[randInt(arr.length)];

// ─────────────────────────────────────────────────────────────────────────────
// HỎI – ĐÁP TỰ NHIÊN (30/09 r2, theo ý Kir): người dùng gõ câu hỏi tự do ("bói tarot xem khi nào
// mình có visa đi Úc") → Lomi tự nhận ra loại câu hỏi và rút bài trả lời thẳng câu đó, không hiện
// bảng chọn. Chỉ gõ "bói tarot" thì Lomi hỏi lại bằng lời: "bạn muốn hỏi bài điều gì?".
// ─────────────────────────────────────────────────────────────────────────────

/** Bỏ dấu + chữ thường, GIỮ NGUYÊN độ dài chuỗi (để cắt câu gốc theo vị trí tìm được). */
function fold(s: string): string {
  let out = "";
  for (const ch of s.split("")) {
    const c = ch === "đ" || ch === "Đ" ? "d" : (ch.normalize("NFD")[0] ?? ch);
    out += c.toLowerCase()[0] ?? c;
  }
  return out;
}

const TRIG =
  VN(/(?<![a-z])(tài lộc[^.?!]{0,40}xem\s+vui|xem\s+vui[^.?!]{0,30}tài lộc|(?:điều|chuyện) gì bất ngờ đang chờ|xem\s+(?:một\s+|1\s+)?thông điệp|xem\s+năng lượng\s+(?:tình cảm|tình yêu|tình duyên|công việc|tiền bạc|tài chính)|lá\s+bài(?=\s+(?:hôm nay|tuần|tháng|năm|dành|muốn|nói|cho|có|về))|bài\s+(?:có\s+)?(?:lời khuyên|gợi ý|thông điệp)\s+(?:gì|nào)|thông điệp\s+(?:nào|gì)\s+dành\s+cho|xem\s+(?:thử\s+|vui\s+)?(?:xem\s+)?(?:vận may|vận số)|(?:cho mình|cho em|cho tôi)\s+(?:một\s+|1\s+)?thông điệp\s+(?:cho|dành cho)\s+(?:tuần|ngày|tháng|năm|hôm nay)|(?:xem|bốc|rút|trải|lật)\s+(?:(?:thử|giúp|giùm|dùm|cho|hộ)(?:\s+(?:mình|em|tôi|tui|anh|chị|tớ|con|bạn))?\s+)?(?:1|một|3|ba|5|năm|10|mười)\s+lá|bói\s+tarot|xem\s+tarot|tarot|bói\s+bài|rút\s+bài|trải\s+bài|xem\s+bài\s+(?:(?:1|một|3|ba|5|năm|10|mười)\s+lá|tarot)|xem\s+bài(?=\s+(?:giúp|giùm|dùm|cho)\s)|xem\s+bói|bói\s+toán|rút\s+(?:1|một|3|ba|5|năm|10|mười)\s+lá|rút\s+(?:cho|giúp|giùm|dùm|hộ)(?:\s+(?:mình|em|tôi|tui|anh|chị|tớ|con|bạn|t|e|a))?\s+(?:1|một|3|ba|5|năm|10|mười)\s+lá|trải\s+(?:1|một|3|ba|5|năm|10|mười)\s+lá|bói\s+(?:1|một|3|ba|5|năm|10|mười)\s+lá|bói)(?![a-z])/g);

function findTrigger(orig: string, f: string): { start: number; end: number } | null {
  TRIG.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TRIG.exec(f))) {
    // "boi" đứng một mình chỉ tính khi gõ đúng "bói" (hoặc "boi" liền "tarot/bài"…); tránh "bơi", "bồi", "bới".
    if (m[1] === "boi") {
      const o = orig[m.index + 1];
      if (o !== "ó" && o !== "Ó") continue;
    }
    return { start: m.index, end: m.index + m[0].length };
  }
  return null;
}

const LEAD =
  VR(/^[\s,.:;!?\-–—…"“”'()]*(?:(?:xem|giup|dum|gium|ho|cho|em|anh|a|e|minh|toi|tui|voi|thu|coi|ve|la|muon|oi|lomi|ban|chi|bai(?!\s+hoc)|tarot|cai|cua|dc|duoc|hoi|nhu the nao|tiep(?=\s*:))(?![a-z])|(?:1|mot|3|ba|5|nam|10|muoi)\s+la(?![a-z])|celtic\s+cross(?![a-z])|celtic(?![a-z])|trai\s+(?:5|10|nam|muoi)\s+la(?![a-z])|[\s,.:;!?\-–—…"“”'()]+)/);
const TRAIL =
  VR(/(?:(?:^|[\s,.:;!\-–—…]+)(?:(?:giup|dum|gium|ho|voi)(?:\s+(?:em|anh|minh|toi|tui|mk|a|e|t))?|nha|nhe|ne|di|nhen|hen|lomi|oi|ik|xem|coi|thu|(?:\d+|mot|hai|ba|vai|may)\s+la(?:\s+bai)?)(?![a-z]))+[\s,.:;!\-–—…]*$|[\s,.:;!\-–—…]+$/);

/** Cắt bớt các chữ đệm ở 2 đầu ("xem giúp em …", "… nha") — làm trên bản bỏ dấu, cắt trên câu gốc. */
function clean(orig: string): string {
  let s = orig;
  for (let guard = 0; guard < 12; guard++) {
    const f = fold(s);
    const a = f.match(LEAD);
    if (a && a[0].length) {
      s = s.slice(a[0].length);
      continue;
    }
    const b = f.match(TRAIL);
    if (b && b[0].length && b.index !== undefined) {
      s = s.slice(0, b.index);
      continue;
    }
    break;
  }
  return s.trim().replace(/^["“”']+|["“”']+$/g, "").trim();
}

const FILLER_RE =
  VR(/^((cho|giup|dum|gium|ho|minh|em|anh|toi|tui|ban|may|vai|\d+|mot|hai|ba|nam|la|bai|tarot|di|nha|nhe|voi|thu|coi|xem|cai|nao|ne|luon|lien|nhanh|phat|chut|xiu|coi thu|boi|rut)[\s,.!?…]*)*$/);
const nWords = (x: string) => x.split(/\s+/).filter(Boolean).length;
const DAILY_RE = VN(/(?<![a-z])(hôm nay|thông điệp|1 lá|một lá|today)(?![a-z])/);

/** Câu gõ có ý muốn bói không? Trả về câu hỏi bóc ra (rỗng nếu chưa hỏi gì cụ thể). */
/**
 * 06/12 (vòng 6): "lá bài tẩy của đối thủ trong đàm phán", "giữ bài khi thương lượng", "quân bài cuối cùng", "lá bài chiến lược của công ty",
 * "bài tẩy trong trò chơi dân gian" — chữ "bài" nghĩa bóng / trò chơi, không phải xin bói.
 */
export function tarotMetaphor(text: string): boolean {
  const f = ` ${normalizeVi(text)} `;
  return VN(/\b(bài tẩy|lá bài tẩy|quân bài|giữ bài|lật bài|lá bài (chiến lược|cuối cùng|quyết định)|con bài)\b/).test(f) && VN(/\b(đối thủ|đàm phán|thương lượng|chiến lược|công ty|sếp|cuộc họp|trò chơi|chơi bài|đánh bài|kinh doanh|đối tác)\b/).test(f) && !VN(/\b(tarot|bói|rút bài|xem bài|trải bài)\b/).test(f);
}
export function detectTarot(text: string): { question: string; daily: boolean } | null {
  const f = fold(text);
  if (tarotMetaphor(text)) return null;
  const m = findTrigger(text, f);
  // 05/11: "lá bài hôm nay của tôi", "quẻ hôm nay của mình" — không có chữ bói / rút nhưng rõ là xin lá bài trong ngày
  if (!m && VN(/^(lá bài|quẻ|quẻ bói) (hôm nay|của tôi|của tui|của mình|cho tôi|cho mình|ngày hôm nay)( của (tôi|tui|mình|em|anh))?( là gì| là lá nào| là lá gì| thế nào| ra sao| sao)?( (vậy|ta|nè|đây|nhỉ))?\s*\??$/).test(f.trim())) return { question: "", daily: true }; // (02/12: "… là gì")
  // 05/11: "hôm nay bài gì", "hôm nay quẻ gì" (bộ đề "nói kiểu khác")
  if (!m && VN(/^(hôm nay|nay) (bài|lá bài|lá|quẻ) (gì|nào|sao)( (vậy|ta|đây|nè|nhỉ))?\s*\??$/).test(f.trim())) return { question: "", daily: true };
  if (!m) return null;
  const tail = text.slice(m.end).trim();
  // Chữ A đứng ngay trước “hay B” là tên phương án, không phải đại từ.
  let after = /^A\s+(hay|hoặc)\s+/u.test(tail) ? tail : clean(tail);
  const before = clean(text.slice(0, m.start));
  // Phần sau chữ "bói" chỉ là chữ đệm ("… bói cho mấy lá đi", "bói giùm 3 lá") → câu hỏi nằm ở phía trước.
  if (FILLER_RE.test(fold(after).trim())) after = "";
  let q = nWords(after) >= 2 ? after : nWords(before) >= 2 ? before : after || before;
  // Phần còn lại chỉ là chữ hỏi / phủ định ("không", "hk", "được không", "chưa") → chưa có câu hỏi thật
  // (01/10 r2: "lomi biết bói toán hk" từng bị rút 3 lá với câu hỏi "không").
  if (VR(/^(toan|khong|ko|k|hk|hong|hok|hem|khum|chua|duoc khong|dc khong|duoc ko|duoc|ha|hả|chu|nhi|a|vay|khong vay|khong ta|khong ha|nua|nua khong|di|nha|nhe|giup|cho|minh|toi|tui|em|anh|chi|ban|lomi|biet|co biet|co|gioi|hay|the nao|ra sao|sao|[\s?!.,…])*$/).test(fold(q).trim())) q = "";
  // 01/11 (hiểu câu vòng 20): "rút một lá thôi" — "thôi / đi / nha / luôn" chỉ là chữ đệm, không phải câu hỏi
  if (/^(thoi|thoi nha|di|nha|nhe|luon|nao|coi|xem|thu|thu xem|cai|1 la|mot la|mot la thoi|1 la thoi)$/.test(fold(q).trim())) q = "";
  const fq = fold(q).trim();
  const dailyOnly = !fq || VN(/^(cho )?(hôm nay|thông điệp( hôm nay)?|ngày hôm nay|today)\s*\??$/).test(fq);
  if (dailyOnly) q = "";
  return { question: q, daily: !q && DAILY_RE.test(f) };
}

/** Hỏi Lomi CÓ BIẾT bói không ("lomi biết bói toán hk", "bạn xem tarot được không", "có bói bài không")
 *  — là hỏi khả năng, KHÔNG phải nhờ bói ngay; đừng rút bài. */
export function isTarotAbilityAsk(text: string): boolean {
  const f = fold(text).replace(/[?!.,…]/g, " ").replace(/\s+/g, " ").trim();
  return VN(/(^|\s)(biết|có biết|có thể|có|làm được|rảnh|giỏi|hiểu|xài được|dùng được)\s+(bói|xem bói|bói toán|bói bài|xem tarot|bói tarot|tarot|rút bài|xem bài)(\s+(toán|tarot|bài))?(\s+(không|ko|k|hk|hông|hong|hok|hem|khum|hả|ha|chứ|chu|được không|đc không|được ko|thật không|thiệt hông|thiệt hong|không vậy|không ta))?\s*$/).test(f)
    || VN(/(^|\s)(bói|xem bói|bói toán|bói bài|xem tarot|tarot|rút bài)(\s+(toán|tarot|bài))?\s+(được không|đc không|được ko|được hông|được hong|được hk)\s*$/).test(f) && !VN(/\b(cho|giúp|dùm|giùm|hộ)\b/).test(f)
    || VN(/(^|\s)(tarot|bói toán|bói tarot)\s+(là gì|là sao|nghĩa là gì|hoạt động sao|có đúng không|có thật không|có chính xác không|có tin được không)\s*$/).test(f);
}

/** Đang chờ người dùng nói câu hỏi → câu này có phải "thông điệp hôm nay" không. */
export function isDailyAsk(text: string) {
  const f = fold(text).trim();
  return VN(/^(cho |xem |rút )?(thông điệp( hôm nay)?|hôm nay|ngày hôm nay|1 lá|một lá|today('s message)?)\s*[?.!]*$/).test(f);
}
export function isTarotMore(text: string) {
  if (/\b(?:rut them|rut tiep) (?:tien|von|ho so|don|tiet kiem|\d+ (?:trieu|nghin|ngan|dong))\b/.test(fold(text))) return false;
  if (/\b(khong|dung|khoi|thoi|chua|ko) (?:can |muon )?(?:rut|boc|lat|them|lam ro)\b/.test(fold(text))) return false;
  return VN(/(?<![a-z])(rút thêm|thêm 1 lá|thêm một lá|làm rõ|rút 1 lá nữa|rút thêm 1 lá|rút tiếp|bốc thêm|lật thêm|thêm lá nữa|draw one more|one more card)(?![a-z])/).test(fold(text));
}
export function isTarotRedo(text: string) {
  if (/\brut lai (?:tien|von|don|ho so|tin nhan|loi noi|quyet dinh)\b/.test(fold(text))) return false;
  if (/\b(khong|dung|khoi|thoi|chua|ko) (?:can |muon )?(?:rut|boi|xao) lai\b/.test(fold(text))) return false;
  return VN(/(?<![a-z])(bói lại|rút lại|xáo lại|redraw|draw again)(?![a-z])/).test(fold(text));
}
export function isTarotCancel(text: string) {
  return /^(?:thoi|khong|ko|huy|khoi|de sau|no|cancel|stop)(?: di| nhe| nha| a| vay| thoi| duoc roi| cam on| lomi)*$/.test(fold(text).replace(/[?!.,…]/g, " ").replace(/\s+/g, " ").trim());
}
/** 11/10 — "thôi không bói nữa", "đừng bói nữa", "khỏi rút bài" — người dùng muốn DỪNG bói: có chữ "bói" nhưng không phải nhờ bói.
 *  (Trước đây câu này bị rút luôn 3 lá cho câu hỏi "Thôi không?".) */
export function isTarotStop(text: string, inReading = false): boolean {
  const f = fold(text).replace(/[?!.,…]/g, " ").replace(/\s+/g, " ").trim();
  if (f.split(" ").length > 9 || /(?:^|\s)dùng\s/iu.test(text.normalize("NFC"))) return false;
  // Chặn sớm chỉ khi cả câu là lệnh dừng. Câu còn ý khác để lớp chuyển chủ đề xử lý.
  if (inReading) return /^(?:thoi )?(?:(?:minh|em|anh|toi) )?(?:dung|khong|ko|khoi|ngung|thoi)(?: can| muon)? (?:boi|boi lai|tarot|xem boi|xem tarot|xem nua|rut bai|rut them|rut lai|xao lai|trai bai)(?: la| bai| tarot| nua| nhe| nha| di| a| lomi)*$/.test(f);
  return VN(/(?<![a-z])(thôi|không|ko|k|dừng|khỏi|chưa|hết|ngưng|nghỉ|chán)( (muốn|cần|có|thêm|phải))?( (xem|rút|trải))? (bói|bài|tarot|lá nào)(?![a-z])/).test(f) && !VN(/(?<![a-z])(sao|tại sao|vì sao|được không|đc không|có nên)(?![a-z])/).test(f);
}
/** 11/10 — câu hỏi bài mang tính CHẨN ĐOÁN ("mình có bị bệnh gì không", "tarot nói a bị ung thư hả", "có thai không", "sống được bao lâu"):
 *  lá bài không trả lời được chuyện có bệnh hay không → Lomi nói thẳng điều đó thay vì trải bài. Câu hỏi tinh thần / hồi phục
 *  ("bao giờ khoẻ lại", "bệnh có mau khỏi không") vẫn bói như cũ với lời nhắc hỏi bác sĩ. */
export function tarotMedicalAsk(question: string): boolean {
  const f = ` ${fold(question).replace(/[?!.,…]/g, " ").replace(/\s+/g, " ").trim()} `;
  if (VN(/ (bị|mắc|dính|có) (bệnh|ung thư|khối u|u ác|u não|tiểu đường|hiv|sida|lao|trầm cảm|vô sinh|ung bướu|tai biến|đột quỵ|bệnh nan y)( gì| nào| nặng)? /).test(f) && !VN(/ (khỏi|hết|qua khỏi|bình phục|hồi phục|đỡ hơn|khỏe lại) /).test(f)) return true;
  if (VN(/ (bệnh gì|bị gì vậy|bị sao vậy|có thai không|có bầu không|có thai chưa|có bầu chưa|dính bầu|sống được bao lâu|còn sống bao lâu|bao giờ chết|khi nào chết|có chết không|chẩn đoán) /).test(f)) return true;
  return false;
}

function detectTopic(f: string, noHealth = false): TarotTopic {
  if (!noHealth && VN(/(?<![a-z])(bệnh|hết bệnh|khỏi bệnh|bị ốm|ốm đau|ốm nặng|uống thuốc|thuốc men|toa thuốc|đơn thuốc|thuốc này|sức khỏe|bác sĩ|bệnh viện|khám bệnh|xét nghiệm|phẫu thuật|mổ tim|bị sốt|sốt cao|cảm cúm|bị cảm|đau bụng|đau đầu|đau lưng|nhức đầu|mang thai|có bầu|health|sick|illness|medicine|doctor)(?![a-z])/).test(f))
    return "health";
  if (VN(/(?<![a-z])quay lại (làm việc|công ty|chỗ làm|đi làm|nghề cũ)(?![a-z])/).test(f)) return "work";
  if (VN(/(?<![a-z])(tình cảm|tình yêu|người yêu|crush|người ấy|hẹn hò|yêu|ny|vợ|chồng|kết hôn|cưới|chia tay|quay lại|ex|love|dating|boyfriend|girlfriend|marry)(?![a-z])/).test(f))
    return "love";
  // "khai trương", "thị trường" không phải trường học; "thì" bỏ dấu cũng thành "thi" — chỉ nhận "thi" khi rõ là thi cử
  // (01/10 r3: "khi nào nên khai trương tiệm" bị bói thành chuyện học hành — Claude test thật trên app).
  if (VN(/(?<![a-z])(khai trương|mở tiệm|mở quán|mở cửa hàng|mở shop|mở spa|mở tiệm)(?![a-z])/).test(f)) return "money";
  if (VN(/(?<![a-z])(học|du học|đại học|bằng cấp|ielts|toeic|exam|study|school|thi cử|thi đậu|thi đỗ|thi rớt|thi trượt|kỳ thi|đi thi|ôn thi|bài thi|thi tốt nghiệp|thi đại học|thi bằng)(?![a-z])|(?<![a-z])(?<!khai |thi )trường(?! hợp| phòng| nhóm| ban| đoàn| ca| hợp)(?![a-z])/).test(f)) return "study";
  if (VN(/(?<![a-z])(visa|nước ngoài|du lịch|xuất cảnh|định cư|xuất khẩu lao động|hộ chiếu|chuyến đi|đi (úc|mỹ|nhật|hàn|canada|đức|anh|pháp|đài loan|sing|thái)|travel|trip|abroad|passport)(?![a-z])/).test(f))
    return "travel";
  if (VN(/(?<![a-z])(công việc|sự nghiệp|việc làm|công ty|sếp|phỏng vấn|xin việc|tìm việc|kiếm việc|tìm được việc|kiếm được việc|có việc|thất nghiệp|mất việc|đi làm|thăng chức|nghỉ việc|chuyển việc|work|job|career|interview|promotion|boss)(?![a-z])/).test(f))
    return "work";
  if (VN(/(?<![a-z])(tiền|tài chính|trả (hết )?nợ|khoản nợ|vay nợ|đầu tư|kinh doanh|buôn bán|mở quán|làm ăn|lương|thu nhập|money|invest|business|salary)(?![a-z])/).test(f))
    return "money";
  return "general";
}

export function needsChoicePair(question: string): boolean {
  const f = fold(question);
  if (!/\b(?:nen chon|phan van|can nhac|lua chon|chon giua)\b/.test(f)) return false;
  const parts = f.split(/\s+(?:hay|hoac)(?: la)?\s+/);
  return parts.length > 2 && parts.every(part => part.trim() && !/^(?:khong|chua|ko)\b/.test(part));
}

// Giữ nguyên chữ của hai phương án. Bộ lọc từ đệm cho cả câu có thể
// xóa tên “A”, động từ “đi” hoặc phần phân biệt hai tên gần giống nhau.
function choiceOptions(q: string, folded: string): [string, string] | undefined {
  const between = folded.match(/^(?:(?:(?:minh|toi|em|anh|chi|tui) )?(?:dang )?(?:phan van|can nhac|do du|lua chon|nen chon|chon|so sanh) )?giua (.+?) va (.+)$/);
  const pair = between ?? folded.match(/^(.*?)\s+(hay la|hoac la|hay|hoac|or)\s+(.+)$/);
  if (!pair) return;
  const right = pair[between ? 2 : 3];
  if (/\b(?:hay|hoac|or)\b/.test(right)) return;
  if (/^(?:khong|ko|k|chua|not)(?: (?:vay|nhi|a|ha|nhe|day|ta|ban|lomi))*\s*[?!.]*$/.test(right)) return;
  if (between && !/\b(?:phan van|can nhac|do du|chon|so sanh)\b/.test(folded)) return;
  const left = pair[1].trim();
  if (!between && pair[2] === "hay") {
    const explicit = /\b(?:nen|chon|giua|which|should|choose|phan van|can nhac)\b/.test(left);
    const subject = /\b(?:minh|toi|em|anh|ban|ho|nguoi ay|no|chung ta|sep|hai dua|nguoi yeu|bo me|chung minh|tui|dong nghiep)$/.test(left);
    if ((!explicit && /\b(?:thuong|rat|van|cu|cung)$/.test(left)) || /\b(?:lam gi khi|lam sao khi|vi sao|tai sao)\b/.test(left)) return;
    const namedPair = /^[A-Z]\s+hay\s+[A-Z][?.!]*$/u.test(q);
    if (!explicit && !namedPair && (subject || !/\?\s*$/.test(q) || nWords(left) > 6 || nWords(right) > 6)) return;
  }
  const start = between ? folded.indexOf("giua ") + 5 : 0;
  let a = q.slice(start, start + pair[1].length).trim();
  let b = q.slice(q.length - right.length).trim();
  if (!between) {
    const prefix = left.match(/^.*?\b(?:nen chon giua|nen chon|nen|chon giua|chon|giua|should i|choose|phan van|can nhac)\s+/);
    if (prefix) a = a.slice(prefix[0].length);
  }
  const tail = fold(b).match(/(?:,?\s+(?:(?:minh|toi|em|anh|chi) )?(?:nen )?(?:chon )?(?:ben|cai|huong|phuong an) nao|\s+(?:thi tot hon|tot hon|nhi|day))?\s*[?.!…]*$/);
  if (tail) b = b.slice(0, tail.index).trim();
  b = b.replace(/\s+(?:ạ|nhé|nha)$/iu, "").trim();
  if (!a || !b || nWords(a) > 8 || nWords(b) > 8 || a.toLowerCase() === b.toLowerCase()) return;
  return [a, b];
}

function detectKind(q: string): { kind: TarotKind; options?: [string, string] } {
  const f = fold(q);
  // A hay B — chỉ khi có dấu hiệu lựa chọn (chữ "hay" còn nghĩa là "thường": "mình hay cãi nhau…").
  if (/\b(vi sao|tai sao|ly do gi)\b/.test(f)) return { kind: "open" };
  const options = choiceOptions(q, f);
  if (options) return { kind: "choice", options };
  // “Mấy tháng nay” kể hoàn cảnh, “mấy tháng nữa” hỏi thời điểm.
  // Chỉ bỏ cụm kể quá khứ, giữ câu hỏi thật nếu nằm ở vế sau.
  const timingText = f.replace(/\b(?:may (?:tuan|thang|nam)|bao lau) (?:nay|qua|roi|truoc)\b|\b(?:tuan|thang|nam) nao cung\b|\b(?:chua|khong) bao gio\b/g, " ");
  if (/\b(khi nao|bao gio|bao lau|luc nao|(?:tuan|thang|nam) nao|thang may|may (?:tuan|thang)|bao nhieu (?:lau|tuan|thang)|when|how long)\b/.test(timingText))
    return { kind: "timing" };
  if (
    VR(/(?<![a-z])(khong|ko|chua|k|hok|hong|hem|khum|hk|kh|hn|kg)\s*[?.!…]*\s*$/).test(f) ||
    VN(/(?<![a-z])(liệu|có nên|nên không|có phải|có được|được không|will|should|can i|is it|am i|do i|does)(?![a-z])/).test(f)
  )
    return { kind: "yesno" };
  return { kind: "open" };
}

const P = (vi: string, en: string): T2 => ({ vi, en });
const POS: Record<Exclude<TarotKind, "choice">, T2[]> = {
  daily: [P("Thông điệp", "Message")],
  open: [P("Tình huống", "Situation"), P("Thử thách", "Challenge"), P("Lời khuyên", "Advice")],
  timing: [P("Hiện tại", "Now"), P("Điều cần làm", "To do"), P("Thời điểm", "Timing")],
  yesno: [P("Hiện tại", "Now"), P("Trở ngại", "Obstacle"), P("Kết quả", "Outcome")],
};


/** Rút bài cho 1 câu hỏi (rỗng = thông điệp hôm nay). */
/** Người dùng xin trải bài riêng trong câu gõ: "5 lá", "10 lá / Celtic Cross", "quá khứ – hiện tại – tương lai". */
export function spreadFromText(text: string): "five" | "celtic" | "ppf" | null {
  const f = ` ${fold(text).replace(VR(/[^a-z0-9 ]+/g), " ").replace(/\s+/g, " ")} `;
  if (VN(/ (celtic|10 lá|mười lá|chữ thập) /).test(f)) return "celtic";
  if (VN(/ (5 lá|năm lá) /).test(f)) return "five";
  if (VN(/ quá khứ .*hiện tại .*tương lai /).test(f)) return "ppf";
  return null;
}
/** 11/10: người dùng xin đúng MỘT lá cho một câu hỏi ("rút 1 lá xem hôm nay sao") — trước đây vẫn ra 3 lá. */
export function oneCardAsk(text: string): boolean {
  const f = ` ${fold(text).replace(VR(/[^a-z0-9 ]+/g), " ").replace(/\s+/g, " ")} `;
  return VN(/ (1|một) lá /).test(f) && !VN(/ (thêm|nữa) /).test(f);
}
const ONE_POS = "Lá trả lời";
const SPREAD_GROUPS: Record<"five" | "celtic" | "ppf", Group[]> = {
  ppf: ["state", "state", "result"],
  five: ["state", "block", "block", "action", "result"],
  celtic: ["state", "block", "state", "state", "result", "phase", "state", "state", "block", "result"],
};
export function drawForQuestion(question: string, context?: string): TarotReading {
  const q = question.normalize("NFC").trim();
  if (!q) return { topic: "general", spread: "one", cards: drawCards(1), at: Date.now(), kind: "daily", question: "", pos: POS.daily };
  const { kind, options } = detectKind(q);
  const ctxAll = context?.trim() || undefined;
  // 11/10: phần đi kèm chỉ để báo SỐ LÁ ("trải 5 lá về tiền bạc", "… 10 lá") không phải "chuyện đang kể" → vẫn dùng để chọn trải bài,
  // nhưng không ghi vào context (lời giải khỏi mở đầu "Nối tiếp chuyện mình đang nói lúc nãy" khi chưa hề có chuyện nào).
  const told = ctxAll
    ? fold(ctxAll).replace(fold(q), " ").replace(VN(/(?<![a-z0-9])(bói|tarot|xem|rút|trải|bài|lá|celtic|cross|\d+|một|ba|năm|mười|về|chuyện|cho|giúp|giùm|mình|em|anh|a|à|ạ|e|đi|nha|nhé|nhe|thử|coi)(?![a-z0-9])/g), " ").replace(VR(/[^a-z]+/g), " ").trim().split(" ").filter(Boolean).length >= 2
    : false;
  const ctx = told ? ctxAll : undefined;
  // Chủ đề đọc từ câu hỏi; nếu câu hỏi chung chung thì xem thêm phần kể chuyện xung quanh.
  const t0 = detectTopic(fold(dropNegated(q))); // (06/12 vòng 10: chủ đề nằm trong phần người dùng CHỐI không tính)
  const t1 = t0 === "general" && ctxAll ? detectTopic(fold(dropNegated(ctxAll))) : t0;
  // 12/10: bộ bài KHÔNG còn đọc theo chủ đề "sức khoẻ" (lá bài nói về thể trạng, thuốc men, chuyện khỏi bệnh). Câu hỏi y khoa bị chặn
  // ở cửa bói (lib/lomiTarotGate) trước khi tới đây; đây là chốt thứ hai — có lọt tới thì cũng chỉ đọc như một câu hỏi chung.
  // (Mấy câu "Về sức khoẻ…" trong BANK / healthAnswer vì vậy không còn đường nào dẫn tới; giữ lại để kiểu dữ liệu không đổi.)
  // 15/10: câu có chữ y khoa nhưng KHÔNG hỏi chuyện bệnh ("con có nên học bác sĩ không") → đọc theo chủ đề còn lại (học hành…), không rơi về "chung chung".
  const topic: TarotTopic = t1 === "health" ? detectTopic(fold(t0 === "health" ? q : (ctxAll ?? q)), true) : t1;
  if (kind === "choice" && options)
    return {
      topic,
      spread: "sca",
      cards: drawCards(2),
      at: Date.now(),
      kind,
      question: q,
      context: ctx,
      intent: detectIntent(q, kind)?.id,
      pos: options.map((o) => P(capFirst(o), capFirst(o))),
    };
  const it = detectIntent(q, kind);
  // Trải bài riêng người dùng xin (5 lá / Celtic Cross / QK–HT–TL) được ưu tiên hơn vị trí theo ý câu hỏi.
  const sp = spreadFromText(`${ctxAll ?? ""} ${q}`);
  if (sp) {
    const def = TAROT_SPREADS.find((x) => x.id === sp)!;
    return { topic, spread: sp, cards: drawCards(def.n), at: Date.now(), kind, question: q, context: ctx, intent: it?.id, pos: def.pos };
  }
  if (oneCardAsk(`${ctxAll ?? ""} ${q}`)) return { topic, spread: "one", cards: drawCards(1), at: Date.now(), kind, question: q, context: ctx, intent: it?.id, pos: [P(ONE_POS, "Answer")] };
  const positions = needsTimingPositions(kind, it) ? undefined : it?.pos;
  const plan = practicalKey(q, topic, kind);
  const ipos = plan ? practical[plan].labels : contactAsk(q, topic, kind) ? ["Lý do muốn mở lời", "Ranh giới giữa hai người", "Cách tiếp cận"]
    : typeof positions === "function" ? positions(q) : positions;
  return {
    topic,
    spread: "sca",
    cards: drawCards(3),
    at: Date.now(),
    kind,
    question: q,
    context: ctx,
    intent: it?.id,
    pos: ipos ? ipos.map((x) => P(x, x)) : POS[kind as Exclude<TarotKind, "choice">],
  };
}

/** Rút thêm 1 lá làm rõ cho lượt bói trước (không trùng các lá đã ra). */
export function drawClarifier(prev: TarotReading): TarotReading {
  const original = prev.original ?? prev;
  const used = prev.usedIds ?? prev.cards.map(c => c.id);
  if (used.length >= TAROT_DECK_SIZE) throw new RangeError("Tarot deck exhausted");
  const cards = drawCards(1, used);
  return {
    original,
    usedIds: [...used, cards[0].id],
    topic: prev.topic,
    spread: "one",
    cards,
    at: Date.now(),
    kind: "open",
    question: prev.question ?? "",
    pos: [P("Lá làm rõ", "Clarifier")],
    ...(prev.context ? { context: prev.context } : {}),
    ...(prev.sober ? { sober: true } : {}),
  };
}

// Điểm "thuận" của 1 lá: xuôi +1, ngược −1; vài lá sáng (Nhà Ảo Thuật, Hoàng Hậu, Bánh Xe, Ngôi Sao,
// Mặt Trời, Thế Giới) cộng thêm; lá nặng (Ác Quỷ, Toà Tháp, Mặt Trăng, 3/5/8/9/10 Kiếm, 5 Cốc, 5 Tiền,
// 10 Gậy) xuôi thì trừ, ngược lại hơi dịu.
function cardScore(d: TarotDraw): number {
  const c = tarotCard(d.id);
  let s = d.rev ? -1 : 1;
  if (c.suit === "major") {
    if (!d.rev && [1, 3, 10, 17, 19, 21].includes(d.id)) s += 1;
    if (!d.rev && [15, 16, 18].includes(d.id)) s -= 2;
    if (d.rev && d.id === 15) s = 1;
    return s;
  }
  const k = (d.id - 22) % 14;
  const hard =
    (c.suit === "swords" && [2, 4, 7, 8, 9].includes(k)) ||
    (c.suit === "cups" && k === 4) ||
    (c.suit === "pentacles" && k === 4) ||
    (c.suit === "wands" && k === 9);
  if (hard) s = d.rev ? 0 : -1;
  return s;
}

function timingPhrase(d: TarotDraw, en: boolean): string {
  const c = tarotCard(d.id);
  const nm = en ? c.name.en : c.name.vi;
  let body: string;
  if (c.suit === "major") {
    body = d.rev
      ? en
        ? "it may take longer than you hope — finish what's still pending first."
        : "chuyện này có thể lâu hơn bạn mong một chút — làm xong vài việc còn dang dở trước đã nha."
      : en
        ? "it comes with a clear turning point, possibly sudden — mostly when you're truly ready."
        : "chuyện này sẽ đến cùng một bước ngoặt rõ ràng, có khi khá bất ngờ — thường là đúng lúc bạn thật sự sẵn sàng."
  } else {
    const k = (d.id - 22) % 14;
    if (k <= 9) {
      const n = k + 1;
      const monthly = c.suit === "cups" || c.suit === "pentacles";
      const unit = en ? (monthly ? (n > 1 ? "months" : "month") : n > 1 ? "weeks" : "week") : monthly ? "tháng" : "tuần";
      body = en ? `roughly within ${n} ${unit}` : `chuyện này có thể đến trong khoảng ${n} ${unit} tới`;
      if (c.suit === "swords") body += en ? ", though things may feel rushed" : ", dù quãng chờ có thể hơi căng thẳng";
      body += d.rev ? (en ? " — reversed, so maybe a bit later than that." : " — lá ngược nên có thể trễ hơn chút.") : ".";
    } else {
      const court: [string, string][] = [
        ["sắp có tin rồi đó — để ý tin nhắn, email trong thời gian tới nha.", "news is coming soon — watch your messages."],
        ["mọi thứ sẽ chuyển động nhanh thôi, sớm hơn bạn nghĩ.", "things will move fast — fairly soon."],
        ["cần thêm chút thời gian vun vén, tầm vài tháng nữa.", "it needs some nurturing — a few months."],
        ["chuyện này sẽ đến khi mọi thứ đã chín muồi — cần kiên nhẫn thêm chút.", "when everything is ripe and stable — be patient."],
      ];
      body = en ? court[k - 10][1] : court[k - 10][0];
      if (d.rev) body += en ? " (Reversed: possibly delayed.)" : " (Lá ngược: có thể chậm hơn.)";
    }
  }
  return en ? `The “${nm}” card suggests ${body}` : `Lá ${nm} cho thấy ${body}`;
}

/** Trả lời thẳng câu "có nên…/có… không" — gắn với chủ đề ({S}) để nghe như đang nói chuyện thật. */
function yesnoAnswer(cards: TarotDraw[], S: string, should: boolean): string {
  const total = cards.reduce((acc, d, i) => acc + cardScore(d) * (i === cards.length - 1 ? 2 : 1), 0);
  if (should) {
    if (total >= 3) return `NÊN nha! Bài khá ủng hộ ${S} đó 😄`;
    if (total >= 1) return `Nghiêng về NÊN — ${S} ổn đó, miễn là bạn giữ chừng mực.`;
    if (total === 0) return `Lưng chừng — ${S} làm cũng được mà không cũng chẳng sao, tuỳ tâm trạng bạn nha.`;
    if (total >= -2) return `Chưa nên lắm — bài hơi ngại ${S} lúc này, cân nhắc thêm chút nha.`;
    return `Lá bài bảo thôi, lần này bỏ qua ${S} đi nha 😅`;
  }
  if (total >= 3) return `Có vẻ là CÓ nha! Năng lượng quanh ${S} khá thuận đó.`;
  if (total >= 1) return `Nghiêng về CÓ — nhưng ${S} cần bạn chủ động thêm chút nữa.`;
  if (total === 0) return `Chưa rõ ràng lắm — ${S} còn tuỳ vào những gì bạn làm từ giờ.`;
  if (total >= -2) return `Hiện tại ${S} hơi khó, có thể chưa phải lúc — đừng nản nha.`;
  return `Lá bài nói là chưa đâu 😅 ${capFirst(S)} có lẽ nên đổi cách, hoặc chờ thời điểm khác.`;
}

/** Hỏi chuyện bệnh có khỏi không → không phán “có/không”, chỉ nói năng lượng + nhắc làm đúng lời bác sĩ. */
function healthAnswer(cards: TarotDraw[]): string {
  const total = cards.reduce((acc, d, i) => acc + cardScore(d) * (i === cards.length - 1 ? 2 : 1), 0);
  if (total >= 1)
    return "Năng lượng bài khá tích cực — tinh thần tốt sẽ giúp mau khoẻ lại. Cứ uống thuốc đúng giờ, đúng liều, ăn uống nghỉ ngơi đầy đủ nha.";
  if (total === 0) return "Bài cho thấy cơ thể cần thêm chút thời gian — khỏi bệnh là chuyện từ từ, đừng sốt ruột nha.";
  return "Bài nhắc bạn kiên nhẫn và đừng chủ quan — uống thuốc đúng chỉ định, nếu vài hôm chưa đỡ hoặc thấy nặng hơn thì quay lại bác sĩ liền nha.";
}

function yesnoPhrase(cards: TarotDraw[], en: boolean): string {
  const total = cards.reduce((acc, d, i) => acc + cardScore(d) * (i === cards.length - 1 ? 2 : 1), 0);
  if (total >= 3) return en ? "Looks like a YES! The cards feel quite favorable." : "Có vẻ là CÓ nha! Năng lượng các lá khá thuận đó.";
  if (total >= 1) return en ? "Leaning YES — but it needs a bit more effort from you." : "Nghiêng về CÓ, nhưng cần bạn chủ động thêm chút nữa.";
  if (total === 0) return en ? "Not clear yet — it depends on what you do from here." : "Chưa rõ ràng lắm — kết quả còn tuỳ vào những gì bạn làm từ giờ.";
  if (total >= -2) return en ? "A bit tough right now — maybe not the moment yet. Don't lose heart!" : "Hiện tại hơi khó, có thể chưa phải lúc — đừng nản nha.";
  return en ? "The cards say not yet 😅 Maybe try a different approach or wait for a better time." : "Lá bài nói là chưa đâu 😅 Có lẽ nên đổi cách, hoặc chờ thời điểm khác nha.";
}

// ── Ghép lời giải ──
// ── Từ khoá ý nghĩa của từng lá (cụm danh từ ngắn) — để ghép câu gắn với CHỦ ĐỀ người hỏi (30/09 r3) ──
// [VI xuôi, VI ngược, EN xuôi, EN ngược]
type KW = [string, string, string, string];
const KW_MAJOR: KW[] = [
  ["một khởi đầu mới, dám bước đi", "sự liều lĩnh hoặc chần chừ", "a fresh start", "recklessness or hesitation"],
  ["sự chủ động và đủ khả năng", "năng lực chưa dùng đúng chỗ", "initiative and skill", "wasted potential"],
  ["trực giác và tiếng nói bên trong", "những điều còn giấu kín", "intuition", "hidden things"],
  ["sự đủ đầy, được chăm chút", "việc cho đi quá nhiều mà quên mình", "abundance and care", "neglecting yourself"],
  ["kỷ luật và kế hoạch rõ ràng", "sự cứng nhắc hoặc mất kiểm soát", "discipline and structure", "rigidity or lost control"],
  ["lời khuyên của người đi trước", "khuôn mẫu cũ không còn hợp", "trusted guidance", "outdated rules"],
  ["sự hoà hợp và lựa chọn từ trái tim", "sự lệch nhịp, chọn chưa đúng", "harmony and a heartfelt choice", "misalignment"],
  ["quyết tâm và đà tiến lên", "sự phân tán, mất phương hướng", "drive and momentum", "scattered direction"],
  ["sự kiên nhẫn và mềm mỏng", "sự tự ti, cảm xúc lấn át", "patient strength", "self-doubt"],
  ["một khoảng lặng để suy ngẫm", "sự thu mình quá lâu", "time to reflect", "too much isolation"],
  ["vận may đang xoay chiều", "một giai đoạn lận đận tạm thời", "a lucky turn", "a temporary rough patch"],
  ["sự công bằng, rõ ràng", "điều chưa sòng phẳng", "fairness", "unfairness"],
  ["một khoảng dừng để nhìn góc khác", "sự trì hoãn không cần thiết", "a pause for perspective", "needless delay"],
  ["một chương mới sau khi khép lại cái cũ", "sự níu kéo điều đã cũ", "an ending that makes room", "clinging to the past"],
  ["sự cân bằng và kiên nhẫn", "sự quá đà", "balance and patience", "excess"],
  ["những ràng buộc và cám dỗ", "việc thoát khỏi ràng buộc cũ", "attachments and temptation", "breaking free"],
  ["một thay đổi bất ngờ", "sự né tránh thay đổi", "sudden change", "avoiding change"],
  ["hy vọng và sự chữa lành", "chút mất niềm tin", "hope and healing", "shaken faith"],
  ["những điều còn mơ hồ", "sự thật dần sáng tỏ", "uncertainty", "clarity returning"],
  ["niềm vui và thành công", "chút mệt mỏi làm mờ niềm vui", "joy and success", "dimmed joy"],
  ["sự thức tỉnh, cơ hội làm lại", "sự tự trách quá mức", "a wake-up call", "self-blame"],
  ["sự hoàn thành trọn vẹn", "việc còn dang dở", "completion", "unfinished business"],
];
const KW_MINOR: Record<Exclude<TarotSuit, "major">, KW[]> = {
  wands: [
    ["một nguồn cảm hứng mới", "hứng khởi bị chững lại", "fresh inspiration", "stalled enthusiasm"],
    ["việc lên kế hoạch cho bước tiếp theo", "nỗi ngại bước ra vùng an toàn", "planning ahead", "fear of leaving your comfort zone"],
    ["những cơ hội mở rộng", "kết quả đến chậm", "room to expand", "slow results"],
    ["niềm vui và sự ổn định", "chút lấn cấn trong nhà hoặc trong nhóm", "joy and stability", "friction at home or in the team"],
    ["sự cạnh tranh, va chạm", "những tranh cãi không đáng", "competition", "pointless conflict"],
    ["chiến thắng và sự công nhận", "cảm giác chưa được ghi nhận", "victory and recognition", "lack of recognition"],
    ["việc giữ vững lập trường", "cảm giác quá tải", "standing your ground", "overwhelm"],
    ["những chuyển động nhanh, tin tức dồn dập", "sự trễ hẹn, vội vàng", "fast movement and news", "delays or haste"],
    ["sự kiên cường ở chặng cuối", "sự kiệt sức", "resilience near the finish", "exhaustion"],
    ["gánh nặng trách nhiệm", "việc buông bớt gánh nặng", "heavy responsibility", "letting burdens go"],
    ["tin vui và tinh thần khám phá", "ý tưởng hay nhưng thiếu kiên trì", "good news and curiosity", "ideas without follow-through"],
    ["hành động mạnh mẽ, nhiệt huyết", "sự nóng vội, bốc đồng", "bold action", "impulsiveness"],
    ["sự tự tin, cuốn hút", "chút ghen tị hoặc tự ti", "confidence and charm", "jealousy or insecurity"],
    ["tầm nhìn và khả năng dẫn dắt", "sự độc đoán, kỳ vọng quá cao", "vision and leadership", "being domineering"],
  ],
  cups: [
    ["một cảm xúc mới đang chớm nở", "những cảm xúc bị kìm nén", "new feelings", "bottled-up feelings"],
    ["sự kết nối hai chiều", "chút lệch pha, hiểu lầm", "a mutual connection", "misunderstanding"],
    ["niềm vui bạn bè, sum họp", "sự quá đà hoặc người thứ ba", "friendship and celebration", "overindulgence or a third party"],
    ["sự chán nản, dễ bỏ lỡ", "việc mở lòng trở lại", "boredom and missed chances", "opening up again"],
    ["sự tiếc nuối điều đã mất", "việc dần vượt qua nỗi buồn", "grief over a loss", "moving past sadness"],
    ["kỷ niệm đẹp, người cũ", "sự mắc kẹt trong quá khứ", "sweet memories", "being stuck in the past"],
    ["quá nhiều lựa chọn, dễ mơ mộng", "sự tỉnh táo trở lại", "too many options", "clarity returning"],
    ["việc rời bỏ điều không còn hợp", "sự lưỡng lự chưa nỡ rời đi", "walking away", "reluctance to leave"],
    ["một điều ước thành sự thật", "sự hài lòng chưa trọn", "a wish come true", "incomplete satisfaction"],
    ["hạnh phúc trọn vẹn, gia đình êm ấm", "kỳ vọng và thực tế còn vênh", "complete happiness", "expectations vs reality"],
    ["một tin nhắn dễ thương, lời tỏ tình", "cảm xúc non nớt, dễ tổn thương", "a sweet message", "fragile feelings"],
    ["một lời mời lãng mạn, chân thành", "những lời hứa hẹn quá ngọt", "a sincere romantic offer", "empty promises"],
    ["sự tinh tế, thấu cảm", "sự nhạy cảm quá mức", "empathy", "oversensitivity"],
    ["sự cân bằng giữa lý trí và cảm xúc", "cảm xúc thất thường", "emotional balance", "moodiness"],
  ],
  swords: [
    ["sự sáng tỏ, một sự thật được nói ra", "thông tin rối, nhiễu loạn", "clarity and truth", "confusion"],
    ["sự phân vân giữa hai lựa chọn", "một quyết định không thể né thêm", "indecision", "a decision you can't avoid"],
    ["một nỗi buồn cần được thừa nhận", "vết thương đang lành dần", "heartache", "healing"],
    ["sự nghỉ ngơi, hồi phục", "việc quay lại sau thời gian nghỉ", "rest and recovery", "returning after a break"],
    ["cái giá của tranh cãi", "sự làm hoà", "the cost of conflict", "making peace"],
    ["việc rời xa khó khăn", "những vướng bận cũ", "moving on from trouble", "lingering baggage"],
    ["sự thiếu minh bạch", "sự thật dần lộ ra", "hidden motives", "the truth coming out"],
    ["cảm giác bị mắc kẹt", "việc thoát khỏi suy nghĩ tự trói mình", "feeling trapped", "breaking mental chains"],
    ["nỗi lo âu, nghĩ quá nhiều", "nỗi lo đang vơi dần", "anxiety", "easing worries"],
    ["một điểm chạm đáy trước khi đi lên", "sự hồi phục sau khó khăn", "hitting bottom", "recovery"],
    ["sự tò mò, tin tức mới", "chuyện thị phi, nói nhiều làm ít", "curiosity and news", "gossip"],
    ["hành động quyết liệt, nói thẳng", "sự hấp tấp trong lời nói", "decisive action", "rash words"],
    ["sự sắc sảo, độc lập", "sự lạnh lùng, khắt khe", "sharp independence", "coldness"],
    ["lý trí và nguyên tắc", "sự áp đặt bằng lý lẽ", "reason and principle", "controlling logic"],
  ],
  pentacles: [
    ["một cơ hội mới về tiền bạc, công việc", "cơ hội dễ tuột mất", "a new money or work opportunity", "a slipping chance"],
    ["sự xoay xở khéo léo", "sự quá tải, lịch trình rối", "skillful juggling", "overload"],
    ["việc làm việc nhóm hiệu quả", "sự phối hợp chưa ăn ý", "teamwork", "poor coordination"],
    ["sự giữ gìn, tiết kiệm", "sự khư khư hoặc chi tiêu quá tay", "saving and security", "hoarding or overspending"],
    ["khó khăn tạm thời", "dấu hiệu khởi sắc", "temporary hardship", "things improving"],
    ["sự cho và nhận", "sự cho đi chưa cân bằng", "giving and receiving", "unbalanced giving"],
    ["sự kiên nhẫn chờ thành quả", "sự sốt ruột", "patience for results", "impatience"],
    ["sự chăm chỉ rèn luyện", "sự làm cho có, thiếu tập trung", "diligent practice", "half-hearted effort"],
    ["sự tự chủ, sung túc", "sự phụ thuộc hoặc tiêu xài quá tay", "independence and comfort", "dependence or overspending"],
    ["sự ổn định lâu dài", "chút bất ổn tài chính trong nhà", "long-term stability", "family money worries"],
    ["cơ hội nhỏ mà chắc", "sự chần chừ, thiếu thực tế", "small solid chances", "procrastination"],
    ["sự đều đặn, chắc chắn", "sự trì trệ", "steady progress", "stagnation"],
    ["sự chu đáo, biết vun vén", "việc lo toan cho người khác quá nhiều", "practical care", "over-caring for others"],
    ["sự vững vàng về tài chính", "việc đặt nặng tiền bạc", "financial security", "money obsession"],
  ],
};
function kwRow(d: TarotDraw): KW {
  const c = tarotCard(d.id);
  return c.suit === "major" ? KW_MAJOR[d.id] : KW_MINOR[c.suit][(d.id - 22) % 14];
}
function kw(d: TarotDraw, en: boolean): string {
  const row = kwRow(d);
  return en ? (d.rev ? row[3] : row[2]) : d.rev ? row[1] : row[0];
}
// Đổi cách diễn đạt theo chủ đề, giữ nguyên nghĩa gốc để chấm chiều lá.
// Hạng trong từng chất tính từ Át (1) đến Vua (14).
type ContextWords = Partial<Record<number, [string | null, string | null]>>;
const neutralCups: ContextWords = {
  3: ["sự hỗ trợ của tập thể", "sự thiếu gắn kết trong nhóm"],
  6: ["kinh nghiệm tích lũy từ trước", null],
  10: ["cảm giác hài lòng và gắn bó", null],
  11: ["một lời nhắn đáng chú ý", null],
  12: ["một lời mời chân thành", null],
};
const neutralPentacles: ContextWords = {
  1: ["một cơ hội để bắt đầu từ việc nhỏ", null],
  3: ["sự phối hợp ăn ý", null],
  4: ["nhu cầu giữ ổn định", "nỗi sợ mất đi điều quen thuộc"],
  9: ["khả năng tự chủ", "sự lệ thuộc"],
  10: [null, "nền tảng chưa vững"],
  14: ["sự vững vàng", "việc đặt nặng kết quả trước mắt"],
};
function optionTopic(r: TarotReading, i: number): TarotTopic {
  const topic = detectTopic(fold(r.pos?.[i]?.vi ?? ""));
  return topic === "general" || topic === "health" ? r.topic : topic;
}

function readingKeyword(r: TarotReading, d: TarotDraw): string {
  const topic = r.kind === "choice" ? optionTopic(r, r.cards.indexOf(d)) : r.topic;
  const suit = tarotCard(d.id).suit;
  const rank = (d.id - 22) % 14 + 1;
  if (suit === "cups" && rank === 3 && d.rev) return "sự thiếu đồng điệu";
  const words = suit === "cups" && topic !== "love" ? neutralCups
    : suit === "pentacles" && topic !== "money" && topic !== "work" ? neutralPentacles : undefined;
  return words?.[rank]?.[d.rev ? 1 : 0] ?? kw(d, false);
}
// Không phải lá ngược nào cũng xấu, lá xuôi nào cũng tốt (vd Năm Tiền ngược = khởi sắc, Chín Kiếm xuôi = lo âu).
// Chọn câu dẫn theo "nặng/nhẹ" của từ khoá để lời giải không tự mâu thuẫn ("đang vướng sự hồi phục").
const SOFT_REV = new Set([
  "việc thoát khỏi ràng buộc cũ", "sự thật dần sáng tỏ", "việc buông bớt gánh nặng", "việc mở lòng trở lại",
  "việc dần vượt qua nỗi buồn", "sự tỉnh táo trở lại", "vết thương đang lành dần", "việc quay lại sau thời gian nghỉ",
  "sự làm hoà", "sự thật dần lộ ra", "việc thoát khỏi suy nghĩ tự trói mình", "nỗi lo đang vơi dần",
  "sự hồi phục sau khó khăn", "dấu hiệu khởi sắc",
]);
const HARD_UP = new Set([
  "những ràng buộc và cám dỗ", "những điều còn mơ hồ", "gánh nặng trách nhiệm", "sự cạnh tranh, va chạm",
  "sự chán nản, dễ bỏ lỡ", "sự tiếc nuối điều đã mất", "quá nhiều lựa chọn, dễ mơ mộng", "sự phân vân giữa hai lựa chọn",
  "một nỗi buồn cần được thừa nhận", "cái giá của tranh cãi", "sự thiếu minh bạch", "cảm giác bị mắc kẹt",
  "nỗi lo âu, nghĩ quá nhiều", "khó khăn tạm thời",
  "một thay đổi bất ngờ", // 15/10: Tòa Tháp xuôi là lá biến động — không đọc thành "mọi thứ khá thuận"
]);
function hard(d: TarotDraw): boolean {
  const row = kwRow(d);
  return d.rev ? !SOFT_REV.has(row[1]) : HARD_UP.has(row[0]);
}

// ── Chủ đề người hỏi: bóc phần "lõi" của câu hỏi → "chuyện visa đi Úc" ──
const Q_PHRASES = [
  "khi nao", "bao gio", "bao lau", "luc nao", "the nao", "ra sao", "nhu the nao", "nhu nao", "co nen", "tai sao", "vi sao",
  "lieu rang", "lieu", "co phai", "duoc khong", "hay khong", "co duoc khong", "sap toi", "bao nhieu",
];
const TIME_PHRASES = [
  "hom nay", "toi nay", "sang nay", "chieu nay", "dem nay", "ngay mai", "tuan nay", "tuan sau", "tuan toi", "thang nay",
  "thang sau", "thang toi", "nam nay", "nam sau", "sap toi", "co nen", "nen",
];
const LEAD_W = new Set(["a", "e", "anh", "em", "minh", "toi", "tui", "t", "co", "thi", "nen", "se", "duoc", "ban", "hay", "la", "ve", "cua"]);
const TRAIL_W = new Set(["khong", "ko", "k", "hok", "hong", "hem", "khum", "hk", "kh", "chua", "nhi", "nha", "vay", "the", "a", "sao", "nao", "nhe", "di", "ha", "ta", "day", "ne"]);
const TOPIC_NOUN: Record<TarotTopic, string> = {
  general: "chuyện này",
  love: "chuyện tình cảm",
  work: "chuyện công việc",
  money: "chuyện tiền bạc",
  travel: "chuyện đi xa, giấy tờ",
  study: "chuyện học hành",
  health: "chuyện sức khoẻ",
};
function subjectOf(q: string, topic: TarotTopic): string {
  let w = q.replace(/[?!.,…"“”]+/g, " ").split(/\s+/).filter(Boolean);
  const f = () => w.map((x) => fold(x).replace(VR(/[^a-z0-9]/g), ""));
  for (const ph of Q_PHRASES) {
    const parts = ph.split(" ");
    let fw = f();
    for (let i = 0; i + parts.length <= fw.length; i++) {
      if (parts.every((p, k) => fw[i + k] === p)) {
        w.splice(i, parts.length);
        fw = f();
        i--;
      }
    }
  }
  // Bỏ mốc thời gian ("hôm nay", "tháng này"…) và chữ "nên" để chủ đề gọn: "hôm nay mình nên đi nhậu" → "chuyện đi nhậu".
  for (const ph of TIME_PHRASES) {
    const parts = ph.split(" ");
    let fw2 = f();
    for (let i = 0; i + parts.length <= fw2.length; i++) {
      if (parts.every((p, k) => fw2[i + k] === p) && w.length > parts.length) {
        w.splice(i, parts.length);
        fw2 = f();
        i--;
      }
    }
  }
  let fw = f();
  while (w.length && LEAD_W.has(fw[0])) {
    w.shift();
    fw = f();
  }
  while (w.length && TRAIL_W.has(fw[fw.length - 1])) {
    w.pop();
    fw = f();
  }
  if (w.length >= 2 && fw[w.length - 2] === "cua") w = w.slice(0, -2); // "... của mình"
  // Câu dài, nhiều chữ nói kiểu miệng ("ổng cho uống uống hết bệnh") → dùng tên chủ đề cho gọn, dễ đọc.
  if (!w.length || w.length > 5) return TOPIC_NOUN[topic];
  const core = w.join(" ");
  return fold(core).startsWith("chuyen") ? core : `chuyện ${core}`;
}
function capFirst(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

type Role = "now" | "todo" | "timing" | "obstacle" | "outcome" | "situation" | "challenge" | "advice" | "message" | "option" | "clarify";
const ROLES: Record<Exclude<TarotKind, "choice">, Role[]> = {
  daily: ["message"],
  open: ["situation", "challenge", "advice"],
  timing: ["now", "todo", "timing"],
  yesno: ["now", "obstacle", "outcome"],
};
// Câu mở đầu cho từng vị trí — ghép chủ đề ({S}) + từ khoá lá ({k}); [VI xuôi, VI ngược, EN xuôi, EN ngược].
const FRAME: Record<Role, [string, string, string, string]> = {
  now: ["Lúc này, {S} đang mang năng lượng của {k}.", "Lúc này, {S} đang hơi vướng {k}.", "Right now this carries the energy of {k}.", "Right now this is tangled in {k}."],
  todo: ["Để mọi thứ suôn sẻ, lá này nhắc bạn để tâm tới {k}.", "Để mọi thứ suôn sẻ, bạn cần gỡ bỏ {k}.", "To make it work, lean into {k}.", "To make it work, let go of {k}."],
  timing: ["Về thời điểm, lá này mang tín hiệu của {k}.", "Về thời điểm, lá này còn vướng {k} nên có thể cần thêm chút thời gian.", "For timing, this card signals {k}.", "For timing, {k} may slow things a little."],
  obstacle: ["Điều bạn cần lưu tâm trong {S} là {k}.", "Điều có thể cản trở {S} chính là {k}.", "What to watch in this is {k}.", "What may block this is {k}."],
  outcome: ["Kết quả của {S} nghiêng về {k}.", "Kết quả của {S} có thể còn vướng {k}.", "The outcome leans toward {k}.", "The outcome may still carry {k}."],
  situation: ["Tình hình {S} hiện đang xoay quanh {k}.", "Tình hình {S} hiện đang vướng {k}.", "The situation revolves around {k}.", "The situation is caught up in {k}."],
  challenge: ["Điều thử thách bạn lúc này liên quan tới {k}.", "Thử thách lớn nhất ở đây là {k}.", "Your challenge relates to {k}.", "The biggest challenge is {k}."],
  advice: ["Lời khuyên của bài: hãy để tâm tới {k}.", "Lời khuyên của bài: gỡ bỏ {k} là mọi thứ sẽ nhẹ hơn.", "The advice: lean into {k}.", "The advice: release {k} and things get lighter."],
  message: ["Năng lượng hôm nay của bạn là {k}.", "Hôm nay bạn có thể hơi vướng {k}.", "Today's energy is {k}.", "Today you may bump into {k}."],
  option: ["Nếu chọn “{O}”, bài cho thấy {k}.", "Nếu chọn “{O}”, có thể sẽ vướng {k}.", "If you choose “{O}”, the cards show {k}.", "If you choose “{O}”, watch out for {k}."],
  clarify: ["Lá làm rõ cho {S}: {k}.", "Lá làm rõ cho {S}: cẩn thận {k}.", "The clarifier shows {k}.", "The clarifier warns of {k}."],
};
function frame(role: Role, d: TarotDraw, S: string, en: boolean, O = ""): string {
  const t = FRAME[role][(en ? 2 : 0) + (hard(d) ? 1 : 0)];
  return t.replace("{S}", S).replace("{k}", kw(d, en)).replace("{O}", O);
}

const TOPIC_INTRO: Record<TarotTopic, [string[], string[]]> = {
  general: [["Lomi xáo bài rồi nè ✨", "Hít một hơi… Lomi đã rút bài cho bạn ✨", "Bài đã sẵn sàng, cùng xem nha 🔮"], ["Cards are shuffled ✨", "Here's your reading 🔮"]],
  love: [["Chuyện tình cảm thì Lomi xáo bài thật kỹ nè 💞", "Để Lomi xem trái tim bạn đang được bài nói gì nha 💞"], ["Matters of the heart — Lomi shuffled carefully 💞"]],
  work: [["Chuyện công việc hả, để Lomi xem bài nha 💼", "Sự nghiệp là chuyện lớn, Lomi rút bài kỹ nè 💼"], ["Work question — let's see what the cards say 💼"]],
  money: [["Chuyện tiền bạc thì phải xem kỹ nè 💰", "Để Lomi xem túi tiền của bạn sắp tới thế nào nha 💰"], ["Money matters — let's take a careful look 💰"]],
  travel: [["Chuyện đi xa, giấy tờ… Lomi rút bài liền nha ✈️", "Hành trình sắp tới của bạn đây, cùng xem nha ✈️"], ["Travel and paperwork — here's your reading ✈️"]],
  health: [["Lomi mong bạn mau khoẻ nè 💚 Cùng xem bài nói gì nha", "Chuyện sức khoẻ thì Lomi xem thật nhẹ nhàng nè 💚"], ["Wishing you good health 💚 Let's see the cards"]],
  study: [["Chuyện học hành hả, cố lên nha! Lomi xem bài nè 📚", "Để Lomi xem việc học của bạn sắp tới ra sao nha 📚"], ["Studies — let's see what the cards say 📚"]],
};

// ── Bối cảnh cụ thể của câu hỏi (chi tiết hơn chủ đề): tìm việc khác đang đi làm, người cũ khác crush… ──
type Scene =
  | "jobseek" | "work" | "business" | "newlove" | "ex" | "crush" | "love" | "money" | "travel" | "study" | "health"
  | "fun" | "future" | "self" | "others" | "general" | "lottery";
function sceneOf(q: string, topic: TarotTopic, context?: string): Scene {
  const f = ` ${fold(`${context ?? ""} ${q}`)} `.replace(/[?!.,…"“”]/g, " ");
  const has = (re: RegExp) => re.test(f);
  if (topic === "health") return "health";
  if (has(VN(/ (thất nghiệp|tìm việc|kiếm việc|xin việc|có việc|mất việc|bị đuổi|nghỉ việc rồi|chưa có việc|phỏng vấn|nộp cv|nộp hồ sơ xin) /))) return "jobseek";
  if (has(VN(/ (tìm được việc|kiếm được việc|có việc làm|bao giờ có việc|khi nào có việc) /))) return "jobseek";
  // Làm ăn / đầu tư / dự án / cửa hàng (hỏi chuyện kinh doanh, khác hỏi chuyện đi làm)
  if (has(VN(/ (đầu tư|làm ăn|hùn vốn|góp vốn|mở quán|kinh doanh|buôn bán|startup|dự án|cửa hàng|quán của mình|tiệm của mình|shop của mình|khai trương) /))) return "business";
  if (topic === "work") return "work";
  // Độc thân / vừa thất tình muốn có người mới — khác hẳn hỏi chuyện quay lại với người cũ.
  if (has(VN(/ (người yêu mới|có người yêu|kiếm người yêu|tìm người yêu|độc thân|bị ế|ế quá|vẫn ế|còn ế|gặp đúng người|người mới|chưa có người yêu|gặp được ai) /)) && !has(VN(/ quay lại /)))
    return "newlove";
  if (has(VN(/ (người yêu cũ|người cũ|ny cũ|ex|quay lại|tái hợp|chia tay) /))) return "ex";
  // 15/10 (Tarot bám câu hỏi): "người ấy CÒN yêu / còn thương…" là chuyện của một mối quan hệ đã có — không đọc kiểu crush ("sợ bị từ chối").
  if (has(VN(/ (còn yêu|còn thương|hết yêu|hết thương|còn tình cảm) /))) return "love";
  if (has(VN(/ (cãi nhau|giận nhau|mâu thuẫn|chiến tranh lạnh) /)) && topic === "love") return "love";
  if (has(VN(/ (crush|nhắn tin|tỏ tình|làm quen|bắt chuyện|người ấy|thích (anh|em|bạn|người)|có thích mình) /))) return "crush";
  if (topic === "love") return "love";
  if (topic === "money" || topic === "travel" || topic === "study") return topic;
  if (has(VN(/ (nhậu|rượu|bia|đi chơi|quẩy|tiệc|bar|pub) /))) return "fun";
  // Người khác (sếp, bạn bè, đồng nghiệp, "người đó"…) — không phải chuyện tình cảm
  if (has(VN(/ (người đó|người kia|sếp|đồng nghiệp|bạn bè|bạn thân|người a|anh a|chị a|họ nghĩ|họ nhìn|ý định|biến mất|mất liên lạc) /))) return "others";
  // Bản thân / hướng đi
  if (has(VN(/ (mắc kẹt|bế tắc|cản trở|tập trung vào|bài học|hướng đi|bản thân mình|phù hợp với mình|hợp với mình|định hướng|dậm chân) /))) return "self";
  // Tương lai gần
  if (has(VN(/ (tháng tới|tháng sau|sắp tới|vài tháng|nửa năm|năm tới|năm sau|tương lai|sắp xuất hiện|chuẩn bị cho|hôm nay của mình) /))) return "future";
  return "general";
}
type Tpl = [string, string]; // [bài thuận, bài thử thách]
type SceneBank = { noun?: string; state: Tpl; action: Tpl; block: Tpl; result: Tpl; tip: Tpl; phase?: Tpl };
// {k} = ý chính của lá (cụm danh từ), {S} = chủ đề người hỏi ("chuyện visa đi Úc").
const SCENE: Record<Scene, SceneBank> = {
  jobseek: {
    noun: "chuyện tìm việc",
    state: [
      "Áp vào chuyện tìm việc, lá này cho thấy bạn vẫn đang giữ được {k}. Về mặt tâm lý, giữ được tinh thần tích cực là “vốn” quý nhất của người đang tìm việc: ai còn tin vào năng lực của mình thì thường kiên trì lâu hơn — và kiên trì mới là thứ quyết định kết quả.",
      "Áp vào chuyện tìm việc, lá này phản ánh bạn đang vướng {k}. Không có việc một thời gian, bị từ chối vài lần thì rất dễ tự nghi ngờ bản thân — đó là phản ứng tâm lý bình thường, không phải bằng chứng là bạn kém.",
    ],
    action: [
      "Với việc tìm việc, lá này khuyên bạn dựa vào {k}. Cụ thể là chủ động hơn một chút: nhắn người quen trong ngành, chỉnh CV cho từng vị trí thay vì gửi một bản cho tất cả.",
      "Với việc tìm việc, điều cần gỡ là {k}. Khi lo cả bức tranh lớn, đầu óc dễ quá tải và mình đâm ra trì hoãn; chia nhỏ mục tiêu mỗi ngày (vd 2 hồ sơ thật chỉn chu) sẽ giúp bạn thấy mình đang tiến lên.",
    ],
    block: [
      "Điều cần để ý khi tìm việc là {k} — dùng đúng lúc, đây sẽ là điểm cộng khi đi phỏng vấn.",
      "Thứ có thể cản bước bạn lúc này là {k}. Nhận diện được nó là đã gỡ được một nửa rồi.",
    ],
    result: [
      "Kết quả nghiêng về {k} — tín hiệu khá tốt cho một công việc phù hợp đang tới.",
      "Kết quả còn vướng {k}, nghĩa là có thể phải qua thêm vài vòng thử. Coi mỗi buổi phỏng vấn là một lần luyện tập, bạn sẽ khá lên thấy rõ.",
    ],
    tip: [
      "Việc nên làm ngay: mỗi ngày gửi vài hồ sơ được chỉnh riêng cho từng chỗ, và nhắn hỏi thăm người quen — rất nhiều công việc đến từ lời giới thiệu.",
      "Việc nên làm ngay: giữ nhịp sinh hoạt đều (dậy đúng giờ, vận động nhẹ) để tinh thần không đi xuống, rồi đặt một mục tiêu nhỏ mỗi ngày cho việc nộp hồ sơ.",
    ],
  },
  work: {
    noun: "chuyện công việc",
    state: [
      "Ở chỗ làm, lá này cho thấy bạn đang có {k}. Khi thấy mình làm chủ được công việc, người ta thường làm tốt hơn và dễ được ghi nhận hơn.",
      "Ở chỗ làm, lá này phản ánh bạn đang vướng {k}. Áp lực kéo dài dễ khiến mình mệt và nhìn mọi thứ tiêu cực hơn thực tế.",
    ],
    action: [
      "Trong công việc, bài khuyên bạn phát huy {k} — mạnh dạn đề xuất ý tưởng, nhận thêm phần việc bạn làm giỏi.",
      "Trong công việc, điều cần gỡ là {k}. Thử nói chuyện thẳng thắn với sếp hoặc đồng nghiệp về điều đang làm bạn vướng.",
    ],
    block: ["Điều cần để ý là {k} — biết tận dụng sẽ giúp bạn nổi bật.", "Thứ có thể cản bạn là {k} — đừng để nó kéo tinh thần làm việc xuống."],
    result: ["Kết quả nghiêng về {k} — công sức của bạn có khả năng được đền đáp.", "Kết quả còn vướng {k}, nên chuẩn bị thêm phương án dự phòng cho chắc."],
    tip: [
      "Ghi lại những việc bạn đã làm tốt — lúc cần đề xuất tăng lương hay chuyển vị trí sẽ có “bằng chứng” rõ ràng.",
      "Sắp việc theo thứ tự ưu tiên, nghỉ ngắn giữa giờ, và đừng ôm hết mọi thứ một mình.",
    ],
  },
  business: {
    noun: "chuyện làm ăn",
    state: [
      "Với chuyện làm ăn, lá này cho thấy đang có {k} — nền tảng khá ổn để phát triển.",
      "Với chuyện làm ăn, lá này phản ánh đang vướng {k}. Kinh doanh nào cũng có lúc chững, quan trọng là nhìn đúng chỗ nghẽn.",
    ],
    action: [
      "Bài khuyên bạn dựa vào {k}: thử một chương trình nhỏ trước, xem khách phản hồi ra sao rồi mới làm lớn.",
      "Điều cần gỡ là {k}. Xem lại chi phí, bớt những khoản không mang lại khách — giữ được tiền cũng là lời.",
    ],
    block: ["Điều cần để ý là {k} — đó có thể là lợi thế cạnh tranh của bạn.", "Rủi ro nằm ở {k} — tính kỹ trước khi rót thêm vốn."],
    result: ["Kết quả nghiêng về {k} — có khả năng phát triển tốt.", "Kết quả còn vướng {k}, nên đi từng bước nhỏ và giữ vốn dự phòng."],
    tip: [
      "Ghi chép thu – chi mỗi tuần; số liệu rõ ràng thì quyết định mới chắc.",
      "Đừng dồn hết vốn một lần — chia nhỏ, thử nghiệm, cái nào hiệu quả mới mở rộng.",
    ],
  },
  future: {
    noun: "thời gian tới",
    state: ["Thời gian tới mở đầu bằng năng lượng của {k} — một khởi điểm khá dễ chịu.", "Thời gian tới có thể mở đầu hơi vướng {k}. Biết trước để chuẩn bị là đã thắng một nửa rồi."],
    action: ["Điều nên chuẩn bị là {k} — càng sẵn sàng, cơ hội tới càng dễ nắm.", "Điều cần gỡ trước là {k}; dọn dẹp xong thì đường sẽ thoáng hơn."],
    block: ["Điều đáng chú ý là {k}.", "Cần để ý {k} — đừng để nó làm bạn bất ngờ."],
    result: ["Xa hơn một chút, mọi thứ nghiêng về {k}.", "Xa hơn một chút có thể còn vướng {k}, nên giữ sẵn phương án dự phòng."],
    tip: [
      "Viết ra 3 mục tiêu nhỏ cho thời gian tới và bắt đầu từ cái dễ nhất.",
      "Giữ sức khoẻ và một khoản tiền dự phòng — nền vững thì chuyện gì tới cũng xoay xở được.",
    ],
  },
  self: {
    noun: "hướng đi của bạn",
    state: ["Nhìn vào bên trong, lá này cho thấy bạn đang có {k} — đó là điểm tựa của bạn.", "Nhìn vào bên trong, lá này cho thấy bạn đang vướng {k}. Nhận ra được điều này là bước đầu để thay đổi."],
    action: ["Điều nên tập trung là {k} — dồn sức vào đây bạn sẽ thấy mình tiến lên rõ.", "Điều cần buông bớt là {k}; nhẹ đi một chút thì mới bước nhanh được."],
    block: ["Điều cần để ý trong mình là {k}.", "Thứ đang cản bạn chính là {k} — nó thường nằm trong suy nghĩ nhiều hơn ngoài đời."],
    result: ["Nếu đi đúng hướng, bạn sẽ chạm tới {k}.", "Nếu cứ giữ nguyên như cũ, bạn có thể còn vướng {k} — đổi một thói quen nhỏ thôi cũng khác nhiều."],
    tip: [
      "Mỗi tối dành 5 phút ghi lại một điều mình làm tốt trong ngày — sự tự tin lớn lên từ đó.",
      "Chọn MỘT việc nhỏ để thay đổi trong tuần này và làm đều đặn — thay đổi lớn bắt đầu từ việc nhỏ.",
    ],
  },
  others: {
    noun: "mối quan hệ này",
    state: ["Trong mắt người đó, lá này cho thấy {k}. Nhìn chung họ khá thiện cảm với bạn.", "Trong mắt người đó, lá này phản ánh {k}. Có thể giữa hai người còn điều chưa hiểu nhau."],
    action: ["Để mối quan hệ tốt hơn, hãy dựa vào {k}.", "Để mối quan hệ nhẹ nhàng hơn, cần gỡ bớt {k}."],
    block: ["Điều cần để ý giữa hai người là {k}.", "Thứ có thể tạo khoảng cách là {k}."],
    result: ["Mối quan hệ nghiêng về {k} — chiều hướng khá ổn.", "Mối quan hệ có thể còn vướng {k}, cần thêm thời gian và sự rõ ràng."],
    tip: [
      "Chủ động hỏi han, cảm ơn hoặc giúp một việc nhỏ — thiện cảm lớn lên từ những điều nhỏ.",
      "Giữ khoảng cách vừa đủ, nói chuyện rõ ràng, đừng đoán ý người khác quá nhiều.",
    ],
  },
  newlove: {
    noun: "chuyện tìm một người mới",
    state: [
      "Với chuyện tìm một người mới, lá này cho thấy bạn đang có {k}. Sau một lần tổn thương, việc lòng mình dần mở ra lại là dấu hiệu bạn đang hồi phục tốt.",
      "Với chuyện tìm một người mới, lá này phản ánh bạn đang vướng {k}. Vừa trải qua chuyện buồn thì thu mình, nghi ngờ bản thân là phản ứng rất bình thường — trái tim cần thời gian để lành.",
    ],
    action: [
      "Bài khuyên bạn dựa vào {k}: mở rộng vòng bạn bè, nhận lời những buổi cà phê, đi chơi — người phù hợp thường đến từ những kết nối rất đời thường.",
      "Điều cần gỡ là {k}. Đừng vội lao vào mối quan hệ mới chỉ để quên người cũ; chăm cho bản thân trước, bạn sẽ thu hút đúng người hơn.",
    ],
    block: ["Điều cần để ý là {k} — đó chính là điểm thu hút của bạn.", "Thứ có thể cản là {k} — đừng để vết thương cũ khiến bạn đóng cửa với người mới."],
    result: ["Kết quả nghiêng về {k} — một người mới có thể sắp xuất hiện.", "Kết quả còn vướng {k} — có lẽ nên cho mình thêm thời gian chữa lành."],
    tip: [
      "Chăm chút bản thân, ra ngoài nhiều hơn, thử mục Làm quen trên Quẹt — gặp gỡ nhiều thì cơ hội gặp đúng người cũng nhiều hơn.",
      "Cho mình thời gian buồn, ngủ đủ, gặp bạn bè thân — khi lòng nhẹ rồi thì người mới đến cũng trọn vẹn hơn.",
    ],
  },
  ex: {
    noun: "chuyện với người cũ",
    state: [
      "Với người cũ, lá này cho thấy giữa hai người vẫn còn {k}. Tâm lý học gọi cảm giác còn vương vấn này là “chuyện chưa khép lại” — cảm xúc cũ còn đó nên mình mới hay nghĩ tới.",
      "Với người cũ, lá này phản ánh bạn đang vướng {k}. Khi một mối quan hệ kết thúc, mình vẫn quen có người đó trong cuộc sống — nên nhớ nhung là chuyện bình thường.",
    ],
    action: [
      "Bài khuyên bạn dựa vào {k}: nếu muốn nối lại, hãy bắt đầu nhẹ nhàng, như hai người bạn hỏi thăm nhau.",
      "Điều cần gỡ là {k}. Trước khi nghĩ tới chuyện quay lại, hãy hỏi lòng mình: mình nhớ người đó, hay nhớ cảm giác không cô đơn?",
    ],
    block: ["Điều cần để ý là {k} — đó có thể là cầu nối giữa hai người.", "Thứ có thể cản là {k} — những lý do khiến hai người chia tay có thể vẫn còn đó."],
    result: ["Kết quả nghiêng về {k} — cánh cửa chưa đóng hẳn đâu.", "Kết quả còn vướng {k} — có lẽ đây là lúc chăm cho bản thân hơn là chờ đợi."],
    tip: [
      "Nếu liên lạc lại, hãy nói chuyện thật lòng về điều từng khiến hai người xa nhau, đừng chỉ nhắc kỷ niệm đẹp.",
      "Dành thời gian cho bạn bè, sở thích riêng — khi lòng nhẹ hơn, bạn sẽ biết rõ mình thật sự muốn gì.",
    ],
  },
  crush: {
    noun: "chuyện với người ấy",
    state: [
      "Trong chuyện với người ấy, lá này cho thấy đang có {k}. Khi thích ai đó, mình hay soi từng tín hiệu nhỏ — lần này năng lượng khá tích cực đó.",
      "Trong chuyện với người ấy, lá này phản ánh bạn đang vướng {k}. Sợ bị từ chối là nỗi sợ rất tự nhiên — ai đứng trước người mình thích cũng vậy.",
    ],
    action: [
      "Bài khuyên bạn dựa vào {k}: chủ động một bước nhỏ và tự nhiên thôi — một tin nhắn hỏi thăm, một lời rủ đi cà phê.",
      "Điều cần gỡ là {k}. Đừng đoán ý người ta quá nhiều; một câu hỏi thẳng mà nhẹ nhàng thường hiệu quả hơn cả tuần suy diễn.",
    ],
    block: ["Điều cần để ý là {k} — đó chính là điểm khiến bạn thu hút.", "Thứ có thể cản là {k} — cẩn thận kẻo mình tự làm khó mình."],
    result: ["Kết quả nghiêng về {k} — khả năng người ta đáp lại là có đó.", "Kết quả còn vướng {k} — có thể cần thêm thời gian để hai người hiểu nhau hơn."],
    tip: [
      "Cứ là chính mình và giữ nhịp tự nhiên — sự thoải mái là điều hấp dẫn nhất.",
      "Đừng dồn hết cảm xúc vào một người; giữ cuộc sống của mình thật vui, ai hợp sẽ tự đến gần.",
    ],
  },
  love: {
    noun: "chuyện tình cảm",
    state: [
      "Trong chuyện tình cảm, lá này cho thấy đang có {k}. Cảm giác an toàn và được thấu hiểu là nền móng của mọi mối quan hệ bền.",
      "Trong chuyện tình cảm, lá này phản ánh đang vướng {k}. Khi thiếu cảm giác an toàn, mình dễ nghĩ nhiều và hiểu lầm cả những điều nhỏ.",
    ],
    action: [
      "Bài khuyên dựa vào {k} — dành thời gian thật sự cho nhau, nói ra điều mình trân trọng ở đối phương.",
      "Điều cần gỡ là {k}. Nói bằng “mình cảm thấy…” thay vì “bạn lúc nào cũng…” sẽ giúp hai người bớt phòng thủ.",
    ],
    block: ["Điều cần để ý là {k} — giữ được điều này thì tình cảm sẽ bền.", "Thứ có thể cản là {k} — đừng để nó tích tụ thành khoảng cách."],
    result: ["Kết quả nghiêng về {k} — mối quan hệ có hướng đi tốt.", "Kết quả còn vướng {k} — cần cả hai cùng cố gắng thêm."],
    tip: [
      "Giữ những thói quen nhỏ: một lời hỏi thăm, một bữa ăn chung — tình cảm lớn lên từ những điều nhỏ.",
      "Chọn một lúc bình tĩnh để nói chuyện thật lòng, lắng nghe nhiều hơn là tranh cãi đúng sai.",
    ],
  },
  money: {
    noun: "chuyện tiền bạc",
    state: [
      "Về tiền bạc, lá này cho thấy bạn đang có {k}. Cảm giác làm chủ được tài chính giúp mình quyết định sáng suốt hơn.",
      "Về tiền bạc, lá này phản ánh đang vướng {k}. Lo về tiền làm đầu óc bị “chật”, dễ quyết định vội — nên bình tĩnh trước đã.",
    ],
    action: [
      "Bài khuyên bạn dựa vào {k} — lập kế hoạch rõ ràng cho khoản tiền sắp tới.",
      "Điều cần gỡ là {k}. Ghi lại chi tiêu trong 1–2 tuần sẽ giúp bạn thấy tiền đang “chảy” đi đâu.",
    ],
    block: ["Điều cần để ý là {k} — tận dụng tốt sẽ giúp tiền sinh sôi.", "Thứ có thể cản là {k} — cẩn thận những khoản chi theo cảm xúc."],
    result: ["Kết quả nghiêng về {k} — tài chính có chiều hướng khá lên.", "Kết quả còn vướng {k} — nên giữ một khoản dự phòng cho chắc."],
    // 15/10: vị trí theo mốc thời gian (đầu / giữa / cuối tháng…) đọc theo dòng tiền, không chỉ "khá thuận" chung chung.
    phase: [
      "Về tiền bạc, khoảng này mang năng lượng của {k} — dòng tiền khá thuận, chỉ cần giữ nhịp chi tiêu đều.",
      "Về tiền bạc, khoảng này có thể vướng {k} — nên chậm các khoản chi lớn và để ý dòng tiền hơn một chút.",
    ],
    tip: [
      "Trích một phần để tiết kiệm ngay khi nhận tiền, đừng đợi cuối tháng mới để dành.",
      "Tạm hoãn khoản chi lớn, ưu tiên việc thiết yếu và tránh vay mượn thêm lúc này.",
    ],
  },
  travel: {
    state: [
      "Với {S}, lá này cho thấy đang có {k} — mọi thứ đang chuyển động theo hướng tốt.",
      "Với {S}, lá này phản ánh đang vướng {k}. Chờ kết quả giấy tờ là giai đoạn dễ sốt ruột nhất, vì phần lớn nằm ngoài tầm kiểm soát của mình.",
    ],
    action: [
      "Bài khuyên bạn dựa vào {k} — chủ động chuẩn bị trước những gì có thể: hồ sơ, tài chính, lịch trình.",
      "Điều cần gỡ là {k}. Tập trung vào phần mình kiểm soát được (hồ sơ đầy đủ, đúng hạn), phần còn lại cứ để thời gian lo.",
    ],
    block: ["Điều cần để ý là {k} — đây là lợi thế của bạn.", "Thứ có thể cản là {k} — rà lại hồ sơ thật kỹ để khỏi bị trả về."],
    result: ["Kết quả nghiêng về {k} — khả năng suôn sẻ là khá cao.", "Kết quả còn vướng {k} — có thể cần bổ sung giấy tờ hoặc chờ thêm một chút."],
    tip: [
      "Chuẩn bị sẵn bản sao giấy tờ và kế hoạch chi tiết để có tin là lên đường được ngay.",
      "Lập danh sách giấy tờ cần có, kiểm tra từng mục, và hỏi thêm người đã từng làm để tránh sai sót.",
    ],
  },
  study: {
    noun: "chuyện học hành",
    state: [
      "Về học hành, lá này cho thấy bạn đang có {k} — tinh thần học đang tốt.",
      "Về học hành, lá này phản ánh đang vướng {k}. Áp lực thi cử làm mình khó ghi nhớ hơn — nên bớt lo cũng là một cách học.",
    ],
    action: [
      "Bài khuyên bạn dựa vào {k} — tự kiểm tra bằng cách làm đề sẽ nhớ lâu hơn nhiều so với đọc đi đọc lại.",
      "Điều cần gỡ là {k}. Học theo từng phiên ngắn (khoảng 25–30 phút rồi nghỉ) giúp tập trung tốt hơn ngồi lì cả buổi.",
    ],
    block: ["Điều cần để ý là {k} — đó là điểm mạnh khi đi thi.", "Thứ có thể cản là {k} — đừng để nó lấy mất giấc ngủ, vì ngủ đủ giúp não ghi nhớ bài."],
    result: ["Kết quả nghiêng về {k} — công sức sẽ được đền đáp.", "Kết quả còn vướng {k} — cần đều đặn hơn một chút."],
    tip: [
      "Giữ lịch học đều mỗi ngày và ôn lại bài cũ theo chu kỳ, kiến thức sẽ nằm lâu hơn.",
      "Ngủ đủ giấc, chia nhỏ bài, và nhờ bạn bè hoặc thầy cô giảng lại phần khó.",
    ],
  },
  health: {
    noun: "chuyện sức khoẻ",
    state: [
      "Về sức khoẻ, lá này mang năng lượng của {k}. Tinh thần tốt không thay được thuốc, nhưng giúp mình ăn được, ngủ ngon — nền tảng để hồi phục.",
      "Về sức khoẻ, lá này phản ánh đang vướng {k}. Lúc mệt, mình hay lo nhiều hơn — mà lo lắng lại làm cơ thể căng thêm.",
    ],
    action: [
      "Bài khuyên bạn dựa vào {k} — uống thuốc đúng liều, ăn uống và nghỉ ngơi như bác sĩ dặn.",
      "Điều cần gỡ là {k}. Có gì chưa yên tâm về cách điều trị thì cứ hỏi lại bác sĩ, hoặc đi khám thêm ở chỗ khác.",
    ],
    block: ["Điều cần để ý là {k} — giữ được điều này sẽ giúp hồi phục nhanh hơn.", "Thứ có thể cản là {k} — đừng cố sức hay tự ý bỏ thuốc giữa chừng nha."],
    result: ["Kết quả nghiêng về {k} — tín hiệu tích cực cho việc hồi phục.", "Kết quả còn vướng {k} — cơ thể có thể cần thêm thời gian, đừng sốt ruột."],
    tip: [
      "Uống thuốc đúng giờ, uống đủ nước, ngủ sớm — mấy việc nhỏ này giúp cơ thể hồi phục rất nhiều.",
      "Nếu vài hôm chưa đỡ hoặc thấy nặng hơn, quay lại bác sĩ hoặc khám ở nơi khác để có thêm ý kiến nha.",
    ],
  },
  fun: {
    state: [
      "Với {S}, lá này mang năng lượng của {k} — tâm trạng đang khá hợp để vui chơi.",
      "Với {S}, lá này phản ánh bạn đang vướng {k}. Đôi khi mình muốn đi chơi vì cần xả stress — cũng tốt, miễn đừng quá đà.",
    ],
    action: ["Bài khuyên bạn dựa vào {k} — vui có chừng mực mới là vui trọn vẹn.", "Điều cần gỡ là {k}. Hẹn giờ về trước khi đi sẽ giúp bạn không bị cuốn theo cuộc vui."],
    block: ["Điều cần để ý là {k}.", "Thứ có thể cản là {k} — cẩn thận kẻo cuộc vui thành chuyện không vui."],
    result: ["Kết quả nghiêng về {k} — một buổi vui vẻ đang chờ bạn.", "Kết quả còn vướng {k} — có khi hôm nay nghỉ ngơi thì hơn."],
    tip: ["Vui thì vui, nhưng về nhà an toàn nha — đã uống thì gọi xe.", "Nếu đang mệt, ở nhà nghỉ một hôm cũng là cách tự thương mình đó."],
  },
  general: {
    state: ["Với {S}, lá này cho thấy đang có {k} — một khởi điểm khá tốt.", "Với {S}, lá này phản ánh bạn đang vướng {k}. Nhận ra được điều này đã là một bước tiến rồi."],
    action: ["Bài khuyên bạn dựa vào {k} để đi tiếp.", "Điều cần gỡ là {k} — bắt đầu từ một việc nhỏ nhất bạn làm được ngay hôm nay."],
    block: ["Điều cần để ý là {k} — tận dụng cho tốt nha.", "Thứ có thể cản là {k} — nhận diện sớm để tránh."],
    result: ["Kết quả nghiêng về {k} — chiều hướng khá tích cực.", "Kết quả còn vướng {k} — có thể cần thêm thời gian hoặc một cách làm khác."],
    tip: ["Cứ tin vào cảm nhận của mình và bước từng bước chắc chắn.", "Chậm lại một nhịp, viết ra điều mình lo nhất rồi xử lý từng phần."],
  },
  // 15/10: hỏi TRÚNG SỐ / xổ số — kết quả là ngẫu nhiên, nên lá bài chỉ đọc về tâm thế chờ đợi & chuyện tiền mua vé,
  // không bao giờ đọc thành "sắp có tiền / sẽ trúng", và không lạc sang việc làm hay đầu tư.
  lottery: {
    noun: "chuyện mua vé số",
    state: [
      "Đặt vào chuyện mua vé số, lá này nói về tâm thế của bạn: {k}. Đó là cách bạn đang chờ kết quả — không phải dấu hiệu con số nào sẽ về.",
      "Đặt vào chuyện mua vé số, lá này mang sắc thái {k} — ở chuyện chờ kết quả, đó là dấu hiệu dễ kỳ vọng nhiều hoặc sốt ruột mà chưa thấy chuyển biến. Lá bài phản ánh cảm xúc, không báo trước kết quả.",
    ],
    action: [
      "Ở chuyện tiền mua vé, lá này mang biểu tượng {k} — Lomi đọc là tiền đang được dùng có tính toán, giữ đúng mức mình đã định là được; đây không phải dấu hiệu sắp có tiền thưởng.",
      "Ở chuyện tiền mua vé, lá này nhắc về {k}: dấu hiệu dễ chi quá tay hoặc mua thêm để “gỡ”. Đây là chỗ cần siết lại.",
    ],
    block: [
      "Điều nên giữ là {k} — coi tờ vé như một niềm vui nhỏ: trúng thì mừng, không trúng cũng không ảnh hưởng gì tới sinh hoạt.",
      "Điều cần giữ là đừng để {k} cuốn mình đi — đặt giới hạn rõ ràng trước khi mua.",
    ],
    result: [
      "Lá ở vị trí này mang sắc thái {k} — tích cực về mặt biểu tượng, nhưng không phải lời hứa trúng thưởng.",
      "Lá ở vị trí này mang sắc thái {k} — nhắc giữ kỳ vọng vừa phải, chứ không có nghĩa là chắc chắn trượt.",
    ],
    tip: [
      "Đặt sẵn một mức tiền mua vé cố định mỗi tuần — mức mà mất đi cũng không ảnh hưởng ăn ở, sinh hoạt. Không vay mượn để mua vé hay đánh đề, và đừng mua thêm để “gỡ”. Cũng đừng dùng Tarot để chọn số hay đoán kết quả — xổ số là ngẫu nhiên.",
      "Đặt sẵn một mức tiền mua vé cố định mỗi tuần — mức mà mất đi cũng không ảnh hưởng ăn ở, sinh hoạt. Không vay mượn để mua vé hay đánh đề, và đừng mua thêm để “gỡ”. Cũng đừng dùng Tarot để chọn số hay đoán kết quả — xổ số là ngẫu nhiên.",
    ],
  },
};
type Group = "state" | "action" | "block" | "result" | "time" | "phase";
const ROLE_GROUP: Record<Role, Group> = {
  now: "state", situation: "state", message: "state", clarify: "state",
  todo: "action", advice: "action",
  obstacle: "block", challenge: "block",
  outcome: "result", option: "result",
  timing: "time",
};
// Vị trí theo mốc thời gian (sáng/chiều/tối, đầu/giữa/cuối tháng, từng cặp tháng…)
const PHASE_TPL: Tpl = [
  "Khoảng này mang năng lượng của {k} — đoạn này khá thuận.",
  "Khoảng này có thể vướng {k} — nên chậm lại và cẩn thận hơn một chút.",
];
const TIME_TPL: Tpl = [
  "Về thời điểm, lá này mang năng lượng của {k} — một tín hiệu tốt: khi bạn đã chuẩn bị đủ, {S} sẽ đến đúng lúc.",
  "Về thời điểm, lá này còn vướng {k} — {S} có thể cần thêm chút thời gian, hãy dùng khoảng chờ này để chuẩn bị kỹ hơn.",
];
// Hai lá có vai trò ngang nhau. Đọc mỗi hướng theo chủ đề riêng của nó.
function choiceLine(r: TarotReading, i: number): string {
  const d = r.cards[i];
  const topic = optionTopic(r, i);
  const prompts: Partial<Record<TarotTopic, [string, string]>> = {
    work: ["Ở hướng này, bạn sẽ học được kỹ năng nào mà mình muốn dùng lâu dài?", "Điều kiện làm việc nào bạn cần xác nhận trước khi đồng ý?"],
    study: ["Bạn muốn dùng điều mình học được vào việc gì?", "Bạn đã tính đủ thời gian và chi phí để theo đến cùng chưa?"],
    love: ["Điều gì cho thấy hai người cùng mong muốn hướng này?", "Ranh giới nào bạn muốn giữ để cảm thấy an toàn và được tôn trọng?"],
    money: ["Bạn có thể kiểm tra lợi ích dự kiến bằng số liệu nào?", "Nếu thu nhập thấp hơn dự tính, bạn có đủ tiền trang trải chi phí thiết yếu không?"],
    travel: ["Chuyến đi có thể giúp bạn thực hiện mục tiêu nào?", "Điều gì cần chuẩn bị nếu lịch trình thay đổi?"],
  };
  const side = cardLean(d) < 0 ? 1 : 0;
  const repeated = i === 1 && optionTopic(r, 0) === topic && (cardLean(r.cards[0]) < 0) === (side === 1);
  const prompt = repeated
    ? side ? "So với hướng đầu, rủi ro nào ở đây dễ giảm bớt hơn?" : "Hướng này có lợi thế cụ thể nào mà lựa chọn đầu chưa có?"
    : prompts[topic]?.[side] ?? (side ? "Bạn có thể chấp nhận điều gì phải đánh đổi?" : "Điểm nào ở hướng này phù hợp nhất với điều bạn cần?");
  return `${capFirst(readingKeyword(r, d))}. ${prompt}`;
}

const fillT = (t: string, k: string, S: string) => t.replace("{k}", k).replace("{S}", S);
const lcFirst = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);

// ── Nghĩa theo LĨNH VỰC (30/09 r7, theo mẫu Kir gửi): cùng một lá nhưng hỏi việc làm khác hỏi tình cảm ──
// [việc làm xuôi, việc làm ngược, tình cảm xuôi, tình cảm ngược]
const MAJOR_DOMAIN: [string, string, string, string][] = [
  ["Trong công việc, đây là lá của khởi đầu mới — có thể là một ngành, một chỗ làm bạn chưa từng thử. Dám nhận cơ hội lạ chính là điểm mấu chốt.", "Về công việc, lá này nhắc đừng nhảy vào việc gì quá vội chỉ vì sốt ruột, nhưng cũng đừng chần chừ mãi mà không nộp hồ sơ.", "Trong tình cảm, đây là năng lượng mới mẻ, hồn nhiên — một mối quan hệ nhẹ nhàng, không toan tính.", "Trong tình cảm, có chút bồng bột hoặc chần chừ; nghĩ kỹ rồi hãy bước tiếp."],
  ["Về công việc, bạn đã có đủ kỹ năng và “đồ nghề” — chỉ cần chủ động thể hiện. Đây là lá rất tốt cho phỏng vấn, tự giới thiệu bản thân.", "Về công việc, năng lực của bạn chưa được thể hiện đúng chỗ — có thể CV chưa làm nổi điểm mạnh, hoặc đang ứng tuyển chưa đúng hướng.", "Trong tình cảm, bạn có sức hút và biết cách bắt chuyện; chủ động là có kết quả.", "Trong tình cảm, cẩn thận những lời nói ngọt mà hành động không đi kèm."],
  ["Về công việc, câu trả lời chưa lộ hết — có những chuyện đang âm thầm diễn ra phía sau (hồ sơ đang được xem, có người đang cân nhắc bạn). Tin vào trực giác khi chọn nơi làm.", "Về công việc, có điều bạn chưa được biết hết; hỏi rõ thông tin trước khi quyết định.", "Trong tình cảm, có những cảm xúc chưa nói ra — cả hai đều đang dè dặt quan sát nhau.", "Trong tình cảm, có điều đang bị giấu; cần thẳng thắn với nhau hơn."],
  ["Về công việc, đây là lá của sinh sôi — nỗ lực bắt đầu đơm hoa, môi trường làm việc dễ chịu.", "Về công việc, bạn đang cho đi nhiều mà chưa nhận lại tương xứng; đừng tự hạ giá bản thân.", "Trong tình cảm, là sự ấm áp, được chăm sóc — mối quan hệ đang được nuôi dưỡng tốt.", "Trong tình cảm, bạn lo cho người kia mà quên chăm lo chính mình."],
  ["Về công việc, lá này nói về quy củ, kỷ luật — hợp với công ty có tổ chức hoặc vị trí cần trách nhiệm.", "Về công việc, có thể gặp môi trường áp đặt, hoặc chính bạn đang quá cứng nhắc với tiêu chuẩn của mình.", "Trong tình cảm, là sự vững chãi, che chở — có người muốn nghiêm túc.", "Trong tình cảm, sự kiểm soát hoặc cứng nhắc đang làm người kia ngột ngạt."],
  ["Về công việc, hợp với con đường quen thuộc: nơi ổn định, được người đi trước dìu dắt, hoặc cơ hội đến qua người giới thiệu.", "Về công việc, cách làm cũ không còn hợp; thử một hướng khác ngoài khuôn khổ quen thuộc.", "Trong tình cảm, hướng tới cam kết nghiêm túc, được gia đình ủng hộ.", "Trong tình cảm, hai người khác quan điểm hoặc chịu áp lực từ gia đình, khuôn mẫu."],
  ["Về công việc, đây là lá của lựa chọn đúng với giá trị bản thân — một công việc bạn thật sự thấy hợp, hoặc một mối hợp tác tốt.", "Về công việc, điều bạn muốn và điều đang có còn lệch nhau; xem lại tiêu chí chọn việc.", "Trong tình cảm, đây là lá rất đẹp — sự hoà hợp, hai người chọn nhau bằng trái tim.", "Trong tình cảm, có lệch nhịp hoặc lựa chọn chưa đúng; cần nói chuyện thật lòng."],
  ["Về công việc, đây là lá của quyết tâm và tiến lên — càng chủ động, kết quả càng đến nhanh.", "Về công việc, bạn đang bị kéo về quá nhiều hướng; chọn một mục tiêu rõ rồi dồn sức vào đó.", "Trong tình cảm, chủ động theo đuổi sẽ có kết quả.", "Trong tình cảm, mỗi người một hướng, thiếu sự đồng lòng."],
  ["Về công việc, sức mạnh nằm ở sự kiên nhẫn và bình tĩnh — giữ vững tinh thần là vượt qua được giai đoạn khó.", "Về công việc, sự tự ti đang kéo bạn xuống nhiều hơn là thực lực — bạn giỏi hơn bạn nghĩ đó.", "Trong tình cảm, sự dịu dàng và kiên nhẫn sẽ cảm hoá được người kia.", "Trong tình cảm, cảm xúc đang lấn át lý trí, dễ tổn thương."],
  ["Về công việc, đây là lúc lùi lại để nhìn rõ mình muốn gì — dùng thời gian này học thêm, định hướng lại là rất đáng.", "Về công việc, đừng thu mình quá lâu; cơ hội cần bạn bước ra và kết nối.", "Trong tình cảm, bạn đang cần khoảng lặng để hiểu mình trước khi hiểu người.", "Trong tình cảm, sự thu mình đang tạo khoảng cách."],
  ["Về công việc, vận đang xoay chiều — một thay đổi thuận lợi có thể tới khá bất ngờ.", "Về công việc, đang ở vòng lận đận tạm thời — nhưng bánh xe nào rồi cũng quay.", "Trong tình cảm, duyên đang tới, có thể gặp đúng người vào lúc không ngờ.", "Trong tình cảm, chưa đúng thời điểm; đừng cố ép."],
  ["Về công việc, làm đúng sẽ được đánh giá công bằng — hợp đồng, giấy tờ, thoả thuận rõ ràng.", "Về công việc, đọc kỹ hợp đồng và điều khoản; có điều chưa sòng phẳng.", "Trong tình cảm, cần sự công bằng — cho và nhận cân bằng.", "Trong tình cảm, có một bên đang chịu thiệt."],
  ["Về công việc, đây là giai đoạn chờ có chủ đích — thử nhìn theo góc khác, có thể bạn đang tìm chưa đúng chỗ.", "Về công việc, đừng trì hoãn nữa; chờ thêm cũng không làm cơ hội tự tới.", "Trong tình cảm, tạm dừng để nhìn lại, bớt cái tôi một chút.", "Trong tình cảm, chờ đợi mà không rõ mình chờ điều gì."],
  ["Về công việc, một chương cũ khép lại để mở chương mới — rất có thể là chuyển ngành hoặc một kiểu công việc khác trước đây.", "Về công việc, bạn đang níu hình mẫu công việc cũ; buông ra sẽ thấy nhiều lựa chọn hơn.", "Trong tình cảm, kết thúc cái cũ để bắt đầu lại — không phải điềm xấu đâu.", "Trong tình cảm, đang níu kéo điều đã hết."],
  ["Về công việc, mọi thứ đến từ từ và cân bằng — kiên nhẫn, kết hợp nhiều kỹ năng sẽ tìm được chỗ phù hợp.", "Về công việc, đang có sự quá đà: nộp tràn lan, hoặc ngược lại buông hẳn — tìm lại nhịp vừa phải.", "Trong tình cảm, hoà hợp, nhẹ nhàng, hợp để đi lâu dài.", "Trong tình cảm, mất cân bằng — một người đang cho quá nhiều."],
  ["Về công việc, cẩn thận những lời mời hấp dẫn quá mức, hoặc công việc giữ chân bằng tiền nhưng bào mòn bạn.", "Về công việc, bạn đang thoát khỏi một ràng buộc cũ — tự do chọn hướng mới.", "Trong tình cảm, có sự ràng buộc, ghen tuông hoặc phụ thuộc cảm xúc.", "Trong tình cảm, bạn đang dần gỡ được ràng buộc không lành mạnh."],
  ["Về công việc, thay đổi đột ngột — có thể làm bạn chao đảo, nhưng dọn đường cho điều phù hợp hơn.", "Về công việc, bạn đang né một thay đổi không thể tránh; chủ động đón nhận sẽ đỡ sốc hơn.", "Trong tình cảm, một cú sốc hoặc một sự thật bất ngờ.", "Trong tình cảm, né tránh vấn đề chỉ làm nó lớn thêm."],
  ["Về công việc, đây là lá của hy vọng — sau giai đoạn khó, mọi thứ bắt đầu sáng dần, bạn đang đi đúng hướng.", "Về công việc, bạn hơi mất niềm tin sau vài lần không như ý — đừng để nó dập tắt động lực.", "Trong tình cảm, là sự chữa lành và hy vọng.", "Trong tình cảm, niềm tin đang lung lay tạm thời."],
  ["Về công việc, thông tin còn mơ hồ — đừng tin vội lời hứa hẹn, tìm hiểu kỹ nơi làm trước khi nhận.", "Về công việc, mọi thứ đang dần rõ ra; bạn sẽ sớm biết mình nên đi hướng nào.", "Trong tình cảm, còn nhiều mập mờ, dễ suy diễn.", "Trong tình cảm, sự thật đang dần sáng tỏ."],
  ["Về công việc, đây là một trong những lá đẹp nhất — thành công, được công nhận, tin vui rõ ràng.", "Về công việc, kết quả vẫn tốt nhưng chậm hơn mong đợi; đừng để mệt mỏi làm mờ niềm vui.", "Trong tình cảm, vui vẻ, rõ ràng, đàng hoàng.", "Trong tình cảm, vẫn ổn nhưng hơi nhạt."],
  ["Về công việc, một lời gọi mới — có thể là cơ hội quay lại lĩnh vực cũ, hoặc ai đó từ trước liên hệ lại.", "Về công việc, đừng tự trách vì những lựa chọn trước; bài học có rồi, giờ là lúc làm lại.", "Trong tình cảm, cơ hội làm lại, nhìn nhận lại mối quan hệ.", "Trong tình cảm, vẫn còn tự trách hoặc chưa tha thứ được."],
  ["Về công việc, hoàn thành một giai đoạn, bước sang cấp độ mới — có thể là môi trường rộng hơn trước.", "Về công việc, còn việc dang dở cần khép lại trước khi bước tiếp.", "Trong tình cảm, viên mãn, trọn vẹn.", "Trong tình cảm, còn điều chưa trọn cần hoàn thiện."],
];
// Lá phụ: nghĩa theo từng lá cho VIỆC LÀM và TÌNH CẢM — [việc xuôi, việc ngược, tình xuôi, tình ngược] (Át → Vua)
const MINOR_DOMAIN: Record<Exclude<TarotSuit, "major">, [string, string, string, string][]> = {
  wands: [
    ["Về công việc, một cơ hội hoặc ý tưởng mới đang nhen nhóm — hợp để bắt đầu ngay khi còn hứng khởi.", "Về công việc, có ý tưởng mà chưa bắt đầu được, hoặc cơ hội bị hoãn lại; đừng để hứng khởi nguội đi.", "Trong tình cảm, có một sự rung động mới, nhiều hào hứng.", "Trong tình cảm, lửa đang hơi nguội hoặc bắt đầu chưa đúng lúc."],
    ["Về công việc, bạn đang lên kế hoạch cho bước tiếp theo và nhìn ra những lựa chọn xa hơn — kể cả việc ở nơi khác.", "Về công việc, ngại bước ra khỏi vùng an toàn nên cứ đứng yên ở chỗ cũ.", "Trong tình cảm, đang cân nhắc tương lai, tính chuyện lâu dài.", "Trong tình cảm, còn do dự, chưa dám quyết."],
    ["Về công việc, những gì bạn gieo trước đây bắt đầu có hồi âm — cơ hội mở rộng, có khi từ nơi xa.", "Về công việc, phản hồi đến chậm hơn mong đợi; cần kiên nhẫn chờ.", "Trong tình cảm, mối quan hệ có triển vọng, hướng về tương lai.", "Trong tình cảm, mong đợi chưa được đáp lại như ý."],
    ["Về công việc, có chuyện đáng ăn mừng — một cột mốc, hoặc một môi trường làm việc thân thiện.", "Về công việc, có chút lấn cấn trong nhóm, hoặc chưa thấy mình thuộc về nơi làm.", "Trong tình cảm, ấm cúng, có thể tính chuyện ra mắt, về chung.", "Trong tình cảm, có chút không yên giữa hai người hoặc trong nhà."],
    ["Về công việc, cạnh tranh khá gắt, nhiều người cùng giành một vị trí — cần làm nổi bật điểm khác biệt của mình.", "Về công việc, tránh những tranh cãi không đáng, tập trung vào việc của mình.", "Trong tình cảm, hay cãi nhau vặt, mỗi người một ý.", "Trong tình cảm, những va chạm đang lắng xuống."],
    ["Về công việc, đây là lá của chiến thắng và được công nhận — tin vui, được chọn.", "Về công việc, bạn thấy mình chưa được ghi nhận xứng đáng; đừng để nó làm nản lòng.", "Trong tình cảm, tự hào về nhau, mối quan hệ được công nhận.", "Trong tình cảm, cần được quan tâm, ghi nhận nhiều hơn."],
    ["Về công việc, cần giữ vững lập trường, bảo vệ giá trị của mình (vd khi thương lượng lương).", "Về công việc, đang quá tải, dễ buông xuôi — chỉ chọn những “trận” đáng theo thôi.", "Trong tình cảm, cần bảo vệ mối quan hệ trước tác động bên ngoài.", "Trong tình cảm, mệt vì phải gồng quá lâu."],
    ["Về công việc, mọi thứ chuyển động nhanh — tin tức, lời mời, lịch phỏng vấn có thể tới dồn dập.", "Về công việc, có sự trễ hẹn, chậm phản hồi; đừng vội kết luận.", "Trong tình cảm, tin nhắn qua lại nhiều, mọi thứ tiến triển nhanh.", "Trong tình cảm, dễ hiểu lầm vì vội vàng hoặc trễ hẹn."],
    ["Về công việc, bạn đã đi gần tới đích — mệt nhưng đừng bỏ cuộc lúc này.", "Về công việc, đang kiệt sức; nghỉ một nhịp rồi tính tiếp.", "Trong tình cảm, còn chút phòng thủ vì từng tổn thương, nhưng vẫn kiên trì.", "Trong tình cảm, mệt mỏi, muốn buông."],
    ["Về công việc, đang ôm quá nhiều trách nhiệm — cẩn thận nhận việc quá sức.", "Về công việc, bạn bắt đầu biết buông bớt gánh nặng, ưu tiên điều quan trọng.", "Trong tình cảm, một người đang gồng gánh quá nhiều.", "Trong tình cảm, cùng chia sẻ gánh nặng sẽ nhẹ hơn."],
    ["Về công việc, có tin vui hoặc lời mời mới, hợp để học thêm một kỹ năng.", "Về công việc, ý tưởng nhiều mà thiếu kiên trì theo đến cùng.", "Trong tình cảm, một lời rủ rê, một tin nhắn thú vị.", "Trong tình cảm, cảm xúc thất thường, nhanh chán."],
    ["Về công việc, hành động mạnh mẽ — hợp để chủ động nộp hồ sơ, đi gặp người.", "Về công việc, cẩn thận nóng vội, quyết định bốc đồng.", "Trong tình cảm, một người đầy nhiệt huyết, theo đuổi mạnh mẽ.", "Trong tình cảm, đến nhanh thì đi cũng nhanh."],
    ["Về công việc, bạn tự tin và cuốn hút — thể hiện bản thân là điểm mạnh khi phỏng vấn.", "Về công việc, chút tự ti hoặc so sánh với người khác đang kéo bạn lại.", "Trong tình cảm, bạn đang rất thu hút và tự tin.", "Trong tình cảm, có chút ghen tuông hoặc bất an."],
    ["Về công việc, tầm nhìn và khả năng dẫn dắt — hợp vị trí quản lý hoặc tự làm chủ.", "Về công việc, kỳ vọng quá cao hoặc độc đoán có thể gây mâu thuẫn.", "Trong tình cảm, một người chín chắn, dám cam kết.", "Trong tình cảm, muốn kiểm soát, áp đặt."],
  ],
  cups: [
    ["Về công việc, một công việc khiến bạn thật sự thấy vui, đúng với điều mình thích.", "Về công việc, bạn đang làm vì phải làm chứ không vì thích, cảm xúc bị kìm nén.", "Trong tình cảm, một cảm xúc mới chớm nở, rất đẹp.", "Trong tình cảm, cảm xúc bị kìm nén, chưa dám mở lòng."],
    ["Về công việc, một mối hợp tác hoặc đồng nghiệp rất hợp ý.", "Về công việc, lệch pha với đối tác hoặc đồng nghiệp.", "Trong tình cảm, hai người có sự kết nối hai chiều — lá rất đẹp cho chuyện tình cảm.", "Trong tình cảm, lệch pha, dễ hiểu lầm."],
    ["Về công việc, môi trường vui vẻ, có bạn bè giới thiệu cơ hội.", "Về công việc, vui chơi quá đà đang ảnh hưởng tới việc.", "Trong tình cảm, vui vẻ, được bạn bè vun vào.", "Trong tình cảm, có người thứ ba hoặc sự xen vào."],
    ["Về công việc, đang chững lại, chưa thấy cơ hội nào thật sự vừa ý — có khi cơ hội ở ngay đó mà mình chưa để ý.", "Về công việc, bạn bắt đầu mở lòng đón nhận lựa chọn mới.", "Trong tình cảm, hơi chán, thờ ơ, dễ bỏ lỡ tín hiệu từ người khác.", "Trong tình cảm, bắt đầu mở lòng trở lại."],
    ["Về công việc, còn tiếc nuối một cơ hội đã mất — nhưng phía sau vẫn còn những cơ hội khác.", "Về công việc, bạn đang dần vượt qua thất vọng, sẵn sàng thử lại.", "Trong tình cảm, tiếc nuối, buồn vì điều đã mất.", "Trong tình cảm, vết thương đang lành dần."],
    ["Về công việc, cơ hội có thể đến từ người quen cũ hoặc chỗ làm cũ.", "Về công việc, đừng mãi so sánh với công việc trước đây.", "Trong tình cảm, kỷ niệm đẹp — có thể người cũ quay lại.", "Trong tình cảm, đang mắc kẹt trong quá khứ."],
    ["Về công việc, nhiều lựa chọn quá, dễ mơ mộng — cần chọn cái thực tế nhất.", "Về công việc, bạn đang tỉnh táo lại, nhìn rõ đâu là lựa chọn thật.", "Trong tình cảm, nhiều mộng tưởng, dễ lý tưởng hoá người kia.", "Trong tình cảm, tỉnh táo nhìn rõ mối quan hệ."],
    ["Về công việc, rời bỏ điều không còn hợp để tìm hướng tốt hơn.", "Về công việc, biết là nên đổi mà vẫn chưa nỡ rời.", "Trong tình cảm, ra đi vì mối quan hệ không còn làm mình hạnh phúc.", "Trong tình cảm, lưỡng lự, chưa nỡ buông."],
    ["Về công việc, điều ước dễ thành thật — hài lòng với kết quả.", "Về công việc, bề ngoài ổn nhưng bên trong vẫn thấy thiếu.", "Trong tình cảm, hài lòng, như ý.", "Trong tình cảm, hài lòng chưa trọn."],
    ["Về công việc, một nơi làm như gia đình, cân bằng công việc và cuộc sống.", "Về công việc, kỳ vọng và thực tế còn vênh.", "Trong tình cảm, trọn vẹn, hướng tới gia đình — lá rất đẹp.", "Trong tình cảm, kỳ vọng và thực tế còn vênh."],
    ["Về công việc, một lời mời dễ thương hoặc một ý tưởng sáng tạo.", "Về công việc, còn non kinh nghiệm, dễ tự ái khi bị góp ý.", "Trong tình cảm, một tin nhắn dễ thương, một lời tỏ tình.", "Trong tình cảm, cảm xúc còn non nớt."],
    ["Về công việc, một lời mời hấp dẫn, hợp với việc sáng tạo.", "Về công việc, lời hứa hẹn ngọt quá — kiểm chứng kỹ trước khi nhận.", "Trong tình cảm, một lời mời lãng mạn, chân thành.", "Trong tình cảm, hứa hẹn quá ngọt, cẩn thận nha."],
    ["Về công việc, sự tinh tế, thấu cảm là điểm mạnh — hợp nghề chăm sóc, dịch vụ.", "Về công việc, dễ bị cảm xúc chi phối, nhạy cảm quá mức.", "Trong tình cảm, thấu hiểu, dịu dàng.", "Trong tình cảm, nhạy cảm quá, dễ tổn thương."],
    ["Về công việc, cân bằng lý trí và cảm xúc — xử lý mọi chuyện chín chắn.", "Về công việc, cảm xúc thất thường ảnh hưởng quyết định.", "Trong tình cảm, một người chín chắn, bao dung.", "Trong tình cảm, cảm xúc thất thường, khó đoán."],
  ],
  swords: [
    ["Về công việc, sự sáng tỏ — bạn nhìn rõ mình muốn gì, có một quyết định dứt khoát.", "Về công việc, thông tin đang rối, đừng quyết vội.", "Trong tình cảm, một sự thật được nói ra rõ ràng.", "Trong tình cảm, hiểu lầm vì thông tin nhiễu."],
    ["Về công việc, đang phân vân giữa hai lựa chọn và né quyết định.", "Về công việc, đến lúc phải chọn rồi, né thêm không được nữa.", "Trong tình cảm, né tránh cảm xúc thật, chưa dám đối diện.", "Trong tình cảm, buộc phải đưa ra quyết định."],
    ["Về công việc, một nỗi thất vọng (bị từ chối, bị chê) cần được thừa nhận để đi tiếp.", "Về công việc, nỗi buồn đang qua dần.", "Trong tình cảm, tổn thương, đau lòng.", "Trong tình cảm, vết thương đang lành."],
    ["Về công việc, cần nghỉ ngơi, nạp lại năng lượng trước khi tiếp tục.", "Về công việc, bạn đã sẵn sàng quay lại sau thời gian nghỉ.", "Trong tình cảm, cần một khoảng lặng.", "Trong tình cảm, sẵn sàng kết nối lại."],
    ["Về công việc, thắng mà mất nhiều — cân nhắc xem có đáng tranh không.", "Về công việc, làm hoà, bỏ qua mâu thuẫn để đi tiếp.", "Trong tình cảm, cãi thắng mà mất lòng.", "Trong tình cảm, làm hoà."],
    ["Về công việc, đang rời xa giai đoạn khó, chuyển sang chỗ yên ổn hơn.", "Về công việc, còn vướng bận chuyện cũ nên chưa đi tiếp được.", "Trong tình cảm, đang cùng nhau đi qua giai đoạn khó.", "Trong tình cảm, còn vướng bận chuyện cũ."],
    ["Về công việc, cẩn thận thông tin chưa minh bạch, đọc kỹ điều khoản.", "Về công việc, sự thật dần lộ ra.", "Trong tình cảm, có điều chưa thật lòng.", "Trong tình cảm, sự thật dần lộ ra."],
    ["Về công việc, cảm giác bị mắc kẹt — nhưng phần lớn là do mình tự giới hạn mình.", "Về công việc, bạn đang thoát ra khỏi suy nghĩ tự trói buộc.", "Trong tình cảm, thấy bế tắc, mắc kẹt.", "Trong tình cảm, đang dần thoát ra."],
    ["Về công việc, lo âu, mất ngủ vì chuyện việc làm — nỗi lo thường lớn hơn thực tế.", "Về công việc, nỗi lo đang vơi dần.", "Trong tình cảm, suy nghĩ quá nhiều, lo lắng.", "Trong tình cảm, nỗi lo dịu đi."],
    ["Về công việc, một điểm chạm đáy — nhưng đáy rồi thì chỉ còn đi lên.", "Về công việc, đang hồi phục sau cú vấp.", "Trong tình cảm, một kết thúc đau lòng.", "Trong tình cảm, hồi phục sau tổn thương."],
    ["Về công việc, tò mò, ham học — có tin tức mới.", "Về công việc, cẩn thận chuyện thị phi, nói nhiều làm ít.", "Trong tình cảm, đang tìm hiểu, dò hỏi.", "Trong tình cảm, lời ra tiếng vào."],
    ["Về công việc, hành động quyết liệt, nói thẳng.", "Về công việc, hấp tấp trong lời nói và quyết định.", "Trong tình cảm, thẳng thắn, chủ động.", "Trong tình cảm, dễ nói lời làm tổn thương."],
    ["Về công việc, sắc sảo, độc lập — lợi thế ở vị trí cần phân tích.", "Về công việc, khắt khe quá với người khác và chính mình.", "Trong tình cảm, tỉnh táo, rõ ràng, không để cảm xúc che mắt.", "Trong tình cảm, lạnh lùng, khắt khe."],
    ["Về công việc, lý trí, nguyên tắc — hợp vai trò chuyên môn.", "Về công việc, áp đặt bằng lý lẽ.", "Trong tình cảm, một người lý trí, đáng tin.", "Trong tình cảm, lạnh lùng, áp đặt."],
  ],
  pentacles: [
    ["Về công việc, một cơ hội vật chất thực sự — offer, công việc mới hoặc nguồn thu mới. Đây là lá rất đẹp khi hỏi chuyện việc làm.", "Về công việc, cơ hội có đó nhưng dễ tuột nếu không chuẩn bị kỹ.", "Trong tình cảm, một khởi đầu vững chắc, thực tế.", "Trong tình cảm, còn tính toán, chưa chắc chắn."],
    ["Về công việc, xoay xở khéo nhiều việc cùng lúc — có thể làm thêm việc tạm để giữ nhịp.", "Về công việc, quá tải, lịch trình rối.", "Trong tình cảm, cân bằng giữa tình cảm và cuộc sống.", "Trong tình cảm, bận quá nên xao nhãng nhau."],
    ["Về công việc, làm việc nhóm hiệu quả, kỹ năng được đánh giá cao.", "Về công việc, phối hợp chưa ăn ý.", "Trong tình cảm, cùng nhau vun đắp.", "Trong tình cảm, chưa đồng lòng."],
    ["Về công việc, giữ chặt thứ đang có — an toàn nhưng ít phát triển.", "Về công việc, chi tiêu hoặc giữ khư khư quá mức.", "Trong tình cảm, muốn giữ chặt, sợ mất.", "Trong tình cảm, chiếm hữu hoặc buông lỏng quá."],
    ["Về công việc, khó khăn tài chính tạm thời — đừng ngại nhờ người quen giúp đỡ, giới thiệu.", "Về công việc, tình hình đang khởi sắc, qua cơn khó rồi.", "Trong tình cảm, cảm giác bị bỏ rơi.", "Trong tình cảm, đang dần ấm lại."],
    ["Về công việc, có người giúp đỡ, nâng đỡ bạn.", "Về công việc, chuyện cho và nhận chưa cân bằng.", "Trong tình cảm, cho và nhận hài hoà.", "Trong tình cảm, một bên đang cho quá nhiều."],
    ["Về công việc, kiên nhẫn chờ thành quả — bạn đã gieo đủ rồi.", "Về công việc, sốt ruột vì chưa thấy kết quả.", "Trong tình cảm, vun đắp chậm mà chắc.", "Trong tình cảm, sốt ruột, muốn nhanh."],
    ["Về công việc, đây là lá của kỹ năng và bắt tay vào làm rất rõ — càng chủ động rèn nghề, gửi hồ sơ, hỏi người quen thì càng dễ kích hoạt cơ hội.", "Về công việc, làm cho có, thiếu tập trung.", "Trong tình cảm, chăm chút cho nhau từng chút.", "Trong tình cảm, đang lơ là nhau."],
    ["Về công việc, tự chủ, sung túc — thành quả từ nỗ lực của chính mình.", "Về công việc, phụ thuộc hoặc tiêu xài quá tay.", "Trong tình cảm, tự tin, độc lập.", "Trong tình cảm, phụ thuộc cảm xúc."],
    ["Về công việc, ổn định lâu dài, nơi làm có nền tảng vững.", "Về công việc, có bất ổn về tài chính.", "Trong tình cảm, bền vững, hướng tới gia đình.", "Trong tình cảm, lấn cấn chuyện tiền bạc, gia đình."],
    ["Về công việc, cơ hội nhỏ mà chắc — một khoá học, một việc làm thử.", "Về công việc, chần chừ, thiếu thực tế.", "Trong tình cảm, tìm hiểu chậm rãi, nghiêm túc.", "Trong tình cảm, còn chần chừ."],
    ["Về công việc, đều đặn, chắc chắn — tiến chậm mà chắc.", "Về công việc, trì trệ, an phận quá.", "Trong tình cảm, một người đáng tin, kiên định.", "Trong tình cảm, đều đều quá thành nhàm."],
    ["Về công việc, chu đáo, biết vun vén — hợp việc quản lý, chăm sóc.", "Về công việc, lo toan quá nhiều cho người khác.", "Trong tình cảm, ấm áp, biết chăm lo.", "Trong tình cảm, quên chăm lo bản thân."],
    ["Về công việc, vững vàng tài chính, có vị trí.", "Về công việc, đặt nặng tiền bạc quá.", "Trong tình cảm, một người vững chãi, có trách nhiệm.", "Trong tình cảm, thực dụng quá."],
  ],
};
type Domain = "career" | "love" | "general";
const DOMAIN_OF: Record<Scene, Domain> = {
  // 15/10: tiền bạc / làm ăn / xổ số KHÔNG dùng nghĩa "Về công việc…" (nộp hồ sơ, phỏng vấn) — đọc theo mẫu riêng của bối cảnh đó.
  jobseek: "career", work: "career", money: "general", business: "general", lottery: "general", newlove: "love",
  future: "general", self: "general", others: "general",
  ex: "love", crush: "love", love: "love",
  travel: "general", study: "general", health: "general", fun: "general", general: "general",
};
function domainText(d: TarotDraw, dom: Domain): string {
  const c = tarotCard(d.id);
  if (dom === "general") return "";
  const j = (dom === "career" ? 0 : 2) + (d.rev ? 1 : 0);
  return c.suit === "major" ? MAJOR_DOMAIN[d.id][j] : MINOR_DOMAIN[c.suit][(d.id - 22) % 14][j];
}

// Khung thời gian cụ thể (quy ra tháng/năm tính từ hôm nay) cho câu hỏi "bao giờ / khi nào".
function timingWindow(d: TarotDraw): { lo: number; hi: number; unit: "tuần" | "tháng"; note: string } {
  const c = tarotCard(d.id);
  if (c.suit === "major")
    return d.rev
      ? { lo: 3, hi: 6, unit: "tháng", note: "lá Ẩn Chính ngược nên có thể lâu hơn bạn mong một chút" }
      : { lo: 1, hi: 3, unit: "tháng", note: "đi kèm một bước ngoặt khá rõ" };
  const k = (d.id - 22) % 14;
  let w: { lo: number; hi: number; unit: "tuần" | "tháng"; note: string };
  if (k <= 9) {
    const n = k + 1;
    const monthly = c.suit === "cups" || c.suit === "pentacles";
    w = monthly ? { lo: n, hi: n + 2, unit: "tháng", note: "" } : { lo: n, hi: n + 2, unit: "tuần", note: "" };
  } else
    w = [
      { lo: 2, hi: 4, unit: "tuần" as const, note: "để ý tin nhắn, email trong thời gian này" },
      { lo: 1, hi: 3, unit: "tuần" as const, note: "mọi thứ chuyển động khá nhanh" },
      { lo: 2, hi: 3, unit: "tháng" as const, note: "cần chút thời gian vun vén" },
      { lo: 3, hi: 6, unit: "tháng" as const, note: "khi mọi thứ đã chín muồi" },
    ][k - 10];
  if (d.rev) w = { ...w, hi: w.hi + (w.unit === "tuần" ? 2 : 1), note: w.note || "lá ngược nên có thể trễ hơn chút" };
  return w;
}
// Lấy ngày Việt Nam một lần từ thời điểm rút. Phép cộng theo tháng chỉ
// cần tháng đích, tránh ngày 31 tràn sang tháng sau khi tháng đích ngắn.
function calendarRange(w: ReturnType<typeof timingWindow>, at: number) {
  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric",
  }).format(new Date(Number.isFinite(at) ? at : Date.now()));
  const [day, month, year] = date.split("/").map(Number);
  const label = (n: number) => {
    const dt = w.unit === "tuần"
      ? new Date(Date.UTC(year, month - 1, day + 7 * n))
      : new Date(Date.UTC(year, month - 1 + n, 1));
    return `tháng ${dt.getUTCMonth() + 1}/${dt.getUTCFullYear()}`;
  };
  const start = label(w.lo);
  const end = label(w.hi);
  return { date, range: start === end ? `trong ${start}` : `từ ${start} đến ${end}` };
}

function timingIndex(r: TarotReading) {
  const index = readingGroups(r).lastIndexOf("time");
  return r.cards[index] ? index : r.cards.length - 1;
}

function timingSummary(r: TarotReading, explain = false) {
  const index = timingIndex(r);
  const d = r.cards[index];
  const w = timingWindow(d);
  const { date, range } = calendarRange(w, r.at);
  const card = tarotCard(d.id);
  const span = `khoảng ${w.lo}–${w.hi} ${w.unit}`;
  const clue = `lá ${card.name.vi}${d.rev ? " ngược" : ""}`;
  const result = `${clue} gợi ${span} tính từ ngày rút ${date} (giờ Việt Nam), tức ${range}.`;
  if (!explain) return `${result} Đây là mốc tượng trưng để nhìn lại tiến độ, không đảm bảo sự việc sẽ xảy ra.`;
  const rank = (d.id - 22) % 14 + 1;
  const rule = card.suit === "major"
    ? "Với lá Ẩn Chính, Lomi dùng khung 1–3 tháng khi xuôi và 3–6 tháng khi ngược."
    : rank > 10 ? "Với lá hoàng gia, Lomi dùng khung riêng theo cấp bậc của lá."
    : `Với lá số, Lomi lấy số ${rank} trên lá làm mốc đầu và cộng 2 để có mốc cuối. Bộ Gậy và Kiếm tính theo tuần, bộ Cốc và Tiền tính theo tháng.`;
  const reverse = d.rev && card.suit !== "major" ? ` Lá ngược nên mốc cuối được cộng thêm ${w.unit === "tuần" ? "2 tuần" : "1 tháng"}.` : "";
  return `Ở vị trí thứ ${index + 1}, ${result} ${rule}${reverse} Đây là quy ước đọc bài, không phải lịch hẹn chắc chắn.`;
}

/** Chỉ nhận câu nối ngắn, không lấy mốc cũ cho một câu hỏi mới có chủ ngữ riêng. */
export function tarotTimeFollowUp(reading: TarotReading, text: string): string | undefined {
  const r = reading.original ?? reading;
  const n = normalizeVi(text);
  const explain = /^(?:(?:vi sao|tai sao|sao) (?:lai )?(?:la |ra )?(?:khoang|moc|thoi gian) (?:do|nay|ay)|(?:moc|khoang) (?:nay|do) tinh (?:nhu )?the nao)$/.test(n);
  const when = /^(?:(?:vay|the|con|roi|cu the|chinh xac|la|tam|khoang|thi|phai doi|doi) )*(?:bao gio|khi nao|bao lau|(?:may|bao nhieu) (?:tuan|thang)|thang (?:may|nao)|tuan (?:may|nao)|ngay (?:may|nao)|luc nao|tinh tu (?:hom|ngay|luc|thang|khi) nao)(?: nua| thi| vay| nhi| a| ha| ban| lomi| moi toi| la toi| moi duoc)*$/.test(n);
  if (!when && !explain) return;
  const scene = sceneOfReading(r);
  if (scene === "lottery" || r.sober || scene === "health" || r.intent === "third") return readingConclusion(r);
  if (r.kind !== "timing") {
    if (!r.question || explain) return;
    return `Trải bài về “${r.question.replace(/[?？]+$/u, "")}” chưa có lá thời điểm. Bạn muốn hỏi khi nào điều gì sẽ xảy ra?`;
  }
  if (explain) return timingSummary(r, true);
  const exact = /\b(ngay may|chinh xac|ngay nao)\b/.test(n) && !n.includes("tinh tu");
  return (exact ? "Tarot không xác định được ngày chính xác. " : "") + readingConclusion(r);
}

// Gợi ý bói tiếp theo bối cảnh (hiện thành nút bấm; có chữ "Bói" nên bấm là bói luôn).
const SCENE_NEXT: Record<Scene, string[]> = {
  jobseek: ["Bói tiếp: công việc sắp tới hợp ngành gì", "Bói tiếp: môi trường làm việc sắp tới thế nào", "Bói tiếp: thu nhập công việc mới có ổn không"],
  work: ["Bói tiếp: có nên nhảy việc không", "Bói tiếp: sếp đánh giá mình thế nào", "Bói tiếp: năm nay có tăng lương không"],
  business: ["Bói tiếp: có nên mở rộng kinh doanh không", "Bói tiếp: tài chính vài tháng tới thế nào", "Bói tiếp: khách hàng sắp tới thế nào"],
  future: ["Bói tiếp: tháng tới có chuyện gì đáng chú ý", "Bói tiếp: mình cần chuẩn bị cho điều gì", "Bói tiếp: 3–6 tháng tới cuộc sống thay đổi thế nào"],
  self: ["Bói tiếp: điều gì đang cản trở mình", "Bói tiếp: mình nên tập trung vào điều gì", "Bói tiếp: hướng đi nào phù hợp với mình"],
  others: ["Bói tiếp: người đó có ý định gì", "Bói tiếp: mối quan hệ giữa mình và người đó sẽ thay đổi ra sao", "Bói một lá cho hôm nay"],
  newlove: ["Bói tiếp: người sắp tới của mình là người thế nào", "Bói tiếp: mình đã sẵn sàng cho mối quan hệ mới chưa", "Bói tiếp: có nên quay lại với người cũ không"],
  ex: ["Bói tiếp: người cũ còn nghĩ về mình không", "Bói tiếp: mình có nên chủ động liên lạc không", "Bói tiếp: sắp tới tình cảm của mình thế nào"],
  crush: ["Bói tiếp: người ấy nghĩ gì về mình", "Bói tiếp: mình có nên tỏ tình không", "Bói tiếp: khi nào hai đứa thân hơn"],
  love: ["Bói tiếp: người ấy nghĩ gì về mình", "Bói tiếp: mối quan hệ này có lâu dài không", "Bói tiếp: khi nào mình gặp đúng người"],
  money: ["Bói tiếp: có nên đầu tư lúc này không", "Bói tiếp: khi nào tài chính ổn định hơn", "Bói tiếp: nguồn thu mới sẽ đến từ đâu"],
  travel: ["Bói tiếp: chuyến đi có suôn sẻ không", "Bói tiếp: mình nên chuẩn bị giấy tờ gì cho chuyến đi", "Bói tiếp: cuộc sống ở nơi mới thế nào"],
  study: ["Bói tiếp: kỳ thi sắp tới thế nào", "Bói tiếp: mình có hợp ngành đang học không", "Bói tiếp: có nên học thêm không"],
  health: ["Bói một lá cho hôm nay", "Bói tiếp: tinh thần mình dạo này thế nào"],
  fun: ["Bói một lá cho hôm nay", "Bói tiếp: cuối tuần này có gì vui không"],
  general: ["Bói một lá cho hôm nay", "Bói tiếp: tháng này của mình thế nào"],
  lottery: ["Bói một lá cho hôm nay", "Bói tiếp: tuần này của mình thế nào"],
};
// ─────────────────────────────────────────────────────────────────────────────
// Ý CÂU HỎI (30/09 r10, theo danh sách câu hay hỏi Kir gửi) — mỗi kiểu câu hỏi có trải bài riêng:
// tên vị trí lá, cách đọc từng vị trí, câu mở/kết kiểu “thầy bói – phù thủy”, cách chốt câu trả lời.
// ─────────────────────────────────────────────────────────────────────────────
type Lean = [string, string, string]; // [bài thuận, lưng chừng, nhiều thử thách]
type Intent = {
  id: string;
  re: RegExp; // so trên câu hỏi đã bỏ dấu, có khoảng trắng 2 đầu
  kinds?: TarotKind[]; // chỉ áp dụng cho các kiểu này (mặc định: mọi kiểu trừ choice)
  scene?: Scene; // bối cảnh khi câu hỏi chưa rõ bối cảnh
  force?: boolean; // luôn dùng scene này
  pos?: string[] | ((q: string) => string[]);
  groups?: Group[];
  lean?: Lean;
  answer?: string; // chốt kiểu “chỉ ra điều gì” — {k1} {k2} {k3} {go3} {res3}
  intro: string[];
  outro: string[];
  next?: string[];
  invest?: boolean;
  generalOnly?: boolean; // chỉ dùng khi câu hỏi không nói rõ chủ đề (tình cảm / công việc / tiền…)
};
const monthOf = (add: number) => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + add);
  return d.getMonth() + 1;
};
const DIRECTION: Lean = [
  "đang đi theo chiều hướng khá sáng — chỉ cần bạn tiếp tục vun",
  "đang ở thế lưng chừng — có cả điểm thuận lẫn điểm cần để ý, chưa nghiêng hẳn về bên nào",
  "đang có khá nhiều thử thách — nên chậm lại và điều chỉnh một chút",
];
const INTENTS: Intent[] = [
  // ❤️ Tình cảm
  {
    id: "third",
    re: VN(/ (người thứ ba|tuesday|ngoại tình|có ai khác|bắt cá hai tay|lăng nhăng|lằng nhằng|có người khác|thêm ai|phản bội) /),
    scene: "love",
    pos: ["Hiện tại của mối quan hệ", "Điều đang ẩn giấu", "Sự thật sẽ lộ ra"],
    groups: ["state", "block", "result"],
    lean: [
      "nghiêng về KHÔNG có ai chen vào — mối quan hệ khá an toàn",
      "chưa rõ ràng — có điều hai người cần nói chuyện thẳng thắn",
      "có dấu hiệu bất ổn — nên nói chuyện rõ ràng với nhau thay vì tự đoán",
    ],
    intro: ["Câu hỏi này nặng lòng lắm… Lomi thắp nến, soi thật kỹ nha 🕯️", "Để Lomi lật từng lớp màn xem có bóng ai khác không nha 🔍"],
    outro: [
      "Đừng vội kết luận chỉ vì một trải bài — nói chuyện thẳng thắn vẫn là cách rõ nhất 🌙",
      "Niềm tin giống ly nước đầy, giữ thì khó mà làm đổ thì dễ — cẩn thận với cả nghi ngờ lẫn im lặng nha 💧",
    ],
  },
  {
    id: "whenlove",
    re: VN(/ (khi nào|bao giờ|lúc nào) .*(người yêu|gặp đúng người|có đôi|lấy chồng|lấy vợ|kết hôn|có người thương|thoát ế) /),
    kinds: ["timing"],
    scene: "newlove",
    force: true,
    pos: ["Bạn lúc này", "Điều cần mở lòng", "Thời điểm duyên tới"],
    groups: ["state", "action", "time"],
    intro: ["Sợi chỉ đỏ của bạn đang được kéo về phía nào đây… Lomi xem nha 🧶", "Để Lomi hỏi thử các vì sao xem người ấy đang ở đâu trên đường tới nha ✨"],
    outro: [
      "Duyên đến vào lúc mình sống vui nhất — cứ rạng rỡ là người đúng sẽ nhận ra bạn 🌸",
      "Người đúng không đến sớm, cũng không đến muộn — mà đến đúng lúc bạn sẵn sàng 🌙",
    ],
  },
  {
    // 15/10: "người ấy CÒN yêu / còn thương anh không?" — mối quan hệ đã có, hỏi tình cảm hiện giờ của người kia.
    // Chốt theo kiểu cảm xúc (còn / chưa rõ / đang nguội), không trả lời kiểu thời điểm ("chưa phải lúc").
    id: "stilllove",
    re: VN(/ (còn yêu|còn thương|hết yêu|hết thương|còn tình cảm) /),
    kinds: ["yesno", "open"],
    scene: "love",
    force: true,
    pos: ["Tình cảm hiện tại của người ấy", "Điều đang chắn giữa hai người", "Chiều hướng tình cảm"],
    groups: ["state", "block", "result"],
    lean: [
      "nghiêng về CÒN — tình cảm vẫn hiện diện khá rõ, dù có thể chưa được nói ra",
      "chưa rõ ràng — tình cảm có đó nhưng đang bị kìm lại hoặc lẫn với những vướng mắc khác",
      "nghiêng về tình cảm đang nguội hoặc bị chắn — hiện chưa thấy người ấy thể hiện điều bạn mong",
    ],
    intro: ["Câu hỏi này chạm vào lòng nhiều lắm… để Lomi lắng nghe xem trái tim người ấy giờ ra sao nha 🌙", "Để Lomi soi xem sợi dây tình cảm giữa hai người còn ấm không nha 💞"],
    outro: [
      "Tình cảm thật thì sẽ lộ ra qua hành động — quan sát cách người ấy đối xử với bạn sẽ rõ hơn mọi lá bài 🌙",
      "Dù bài nói gì, bạn vẫn xứng đáng được thương một cách rõ ràng và trọn vẹn 💚",
    ],
    next: ["Bói tiếp: người ấy nghĩ gì về mình", "Bói tiếp: mối quan hệ này có lâu dài không", "Bói tiếp: mình nên làm gì để hai người hiểu nhau hơn"],
  },
  {
    id: "feelings",
    re: VN(/ (có tình cảm|thích mình|yêu mình|có ý với mình|có thương mình|còn yêu mình|còn thương mình|để ý mình|có cảm tình|thương mình không|(có thích|có yêu|có thương|có ý với|có tình cảm với) (anh|em|tôi|tui|tớ)(?! ấy)) /),
    scene: "crush",
    lean: [
      "nghiêng về CÓ — người ấy có cảm tình với bạn khá rõ",
      "chưa rõ ràng — có chút để ý nhưng người ấy còn dè dặt, chưa thể hiện",
      "nghiêng về CHƯA — hiện chưa thấy tín hiệu tình cảm rõ từ phía người ấy",
    ],
    pos: ["Cảm xúc của người ấy", "Điều người ấy giữ trong lòng", "Hướng đi của hai người"],
    groups: ["state", "block", "result"],
    intro: ["Cùng nhìn lại những tín hiệu trong cách hai người trò chuyện nhé."],
    outro: [
      "Tình cảm thật thì không cần đoán quá lâu — nó sẽ tự lộ ra qua hành động 🌙",
      "Dù bài nói gì, bạn vẫn xứng đáng được thương một cách rõ ràng và trọn vẹn 💚",
    ],
  },
  {
    id: "thinks",
    re: VN(/ (nghĩ gì về mình|nghĩ sao về mình|nhìn mình thế nào|nhìn nhận mình|đánh giá mình|ấn tượng về mình|nghĩ về mình thế nào|thấy mình thế nào) /),
    scene: "others",
    pos: ["Ấn tượng bên ngoài", "Cảm nhận bên trong", "Điều họ chưa nói ra"],
    groups: ["state", "state", "block"],
    answer: "người đó nhìn bạn qua lăng kính của {k1}, trong lòng thì có {k2}, còn điều họ chưa nói ra là {k3}.",
    intro: ["Để Lomi thử bước vào suy nghĩ của người ấy một chút nha… suỵt 🤫", "Mỗi người là một cuốn sách — để Lomi mở trang viết về bạn ra xem nha 📖"],
    outro: [
      "Người khác nghĩ gì là việc của họ, còn bạn là ai là do bạn chọn — đừng để một ánh nhìn định nghĩa mình nha 🌿",
      "Muốn biết chắc nhất thì một câu hỏi nhẹ nhàng, thật lòng vẫn hơn trăm lần đoán 🌙",
    ],
  },
  {
    id: "comeback",
    re: VN(/ (biến mất|mất liên lạc|không liên lạc|rời xa mình|bỏ đi|không còn liên lạc|bặt vô âm tín) /),
    scene: "others",
    pos: ["Lý do rời đi", "Hiện tại của họ", "Khả năng quay lại"],
    groups: ["block", "state", "result"],
    intro: ["Có những người đi mà chưa kịp nói lời tạm biệt… để Lomi tìm dấu chân họ nha 👣"],
    outro: ["Người đến rồi đi là chuyện của duyên — giữ lòng mình nhẹ nhàng, ai thuộc về mình sẽ tự quay về 🌙"],
  },
  {
    id: "exback",
    re: VN(/ (quay lại|tái hợp|người cũ|người yêu cũ|ny cũ) /),
    kinds: ["yesno", "open"],
    scene: "ex",
    pos: ["Điều còn đọng lại", "Điều ngăn cách", "Khả năng quay lại"],
    groups: ["state", "block", "result"],
    intro: ["Chuyện cũ thường để lại dư âm lâu hơn mình nghĩ… để Lomi xem sợi dây ấy còn không nha 🕯️", "Để Lomi gõ cửa quá khứ một chút, xem còn ai đứng chờ không nha 🚪"],
    outro: [
      "Có người quay lại để ở lâu, có người quay lại chỉ để mình học cách buông — cả hai đều đáng nha 🌙",
      "Dù cửa mở hay đóng, bạn vẫn luôn có quyền chọn bình yên cho mình 💚",
    ],
  },
  {
    id: "lovefuture",
    re: VN(/^(?=.* (tình cảm|tình yêu|chuyện yêu|duyên) )(?=.* (thời gian tới|sắp tới|tháng tới|tháng sau|năm nay|năm tới|vài tháng|tương lai) )/),
    kinds: ["open", "yesno"],
    scene: "love",
    pos: ["Hiện tại", "Chuyển động sắp tới", "Kết quả"],
    groups: ["state", "phase", "result"],
    lean: DIRECTION,
    intro: ["Để Lomi xem trái tim bạn sắp bước sang mùa nào nha 🌸", "Chuyện tình cảm sắp tới hả… Lomi xáo bài thật chậm, thật kỹ nè 💞"],
    outro: ["Tình yêu đến vào lúc mình vui vẻ với chính mình nhất — cứ sống rạng rỡ nha 🌸", "Dù mùa nào, bạn vẫn xứng đáng được thương một cách dịu dàng 💚"],
  },
  {
    id: "direction",
    re: VN(/ (đi về đâu|sẽ ra sao|có lâu dài|lâu dài không|tương lai của (hai|chúng)|có bền lâu|đi đến đâu|kết quả của mối quan hệ|có kết quả) /),
    kinds: ["open", "yesno"],
    scene: "love",
    pos: ["Hiện tại của mối quan hệ", "Thử thách phía trước", "Hướng đi sắp tới"],
    groups: ["state", "block", "result"],
    lean: DIRECTION,
    intro: ["Để Lomi trải con đường của hai bạn ra xem nó dẫn về đâu nha 🛤️", "Mỗi mối quan hệ là một hành trình — cùng xem chặng tiếp theo của hai bạn nè 🌙"],
    outro: [
      "Tình cảm như cây non, không tự lớn nếu không ai tưới — bài chỉ nói hướng, còn vun là việc của hai người 🌱",
      "Điều quan trọng không phải là đi được bao xa, mà là đi cùng nhau có vui không 💞",
    ],
  },
  // 💼 Công việc
  {
    id: "quit",
    re: VN(/ (nghỉ việc|chuyển việc|nhảy việc|đổi việc|bỏ việc|nghỉ làm|đổi công ty|chuyển công ty) /),
    scene: "work",
    force: true,
    pos: ["Nếu ở lại", "Nếu ra đi", "Lời khuyên"],
    groups: ["result", "result", "action"],
    next: ["Bói tiếp: công việc mới có phù hợp không", "Bói tiếp: sự nghiệp thời gian tới thay đổi thế nào", "Bói tiếp: tài chính vài tháng tới thế nào"],
    intro: ["Ở hay đi luôn là câu hỏi khó nhất… để Lomi đặt hai con đường lên bàn cho bạn xem 🕯️", "Để Lomi soi thử cả hai cánh cửa — cửa đang mở và cửa sắp mở nha 🚪"],
    outro: [
      "Đừng rời đi chỉ vì mệt một ngày, cũng đừng ở lại chỉ vì sợ thay đổi — chọn vì con người bạn muốn trở thành 🌿",
      "Trước khi quyết, thử viết ra 3 điều bạn cần nhất ở một công việc — câu trả lời thường nằm sẵn trong đó 📝",
    ],
  },
  {
    id: "newjob",
    re: VN(/ (công việc mới|chỗ làm mới|công ty mới|việc mới) .*(phù hợp|hợp|ổn|tốt|thế nào) /),
    scene: "work",
    force: true,
    pos: ["Bạn và công việc mới", "Điều cần thích nghi", "Triển vọng"],
    groups: ["state", "block", "result"],
    intro: ["Công việc mới như đôi giày mới — để Lomi xem có vừa chân bạn không nha 👟", "Để Lomi xem duyên giữa bạn và chỗ làm mới thế nào nè 💼"],
    outro: ["Tháng đầu ở chỗ mới ai cũng lóng ngóng — cho mình ba tháng rồi hẵng đánh giá nha 🌱", "Hợp hay không, bạn sẽ cảm nhận rõ nhất qua việc sáng thứ Hai mình có muốn đi làm không đó 😄"],
  },
  {
    id: "careerfuture",
    re: VN(/^(?=.* (sự nghiệp|công việc|việc làm) )(?=.* (thời gian tới|sắp tới|thay đổi|năm nay|năm tới|tương lai|vài tháng|tháng tới|tháng sau|như thế nào|thế nào|ra sao) )/),
    scene: "work",
    force: true,
    pos: ["Hiện tại", "Chuyển động sắp tới", "Kết quả"],
    groups: ["state", "phase", "result"],
    lean: DIRECTION,
    intro: ["Để Lomi xem bản đồ sự nghiệp của bạn đang vẽ tiếp những đường nào nha 🗺️", "Các lá bài về công việc đã xếp hàng — cùng xem chặng tới nha 💼"],
    outro: ["Sự nghiệp là cuộc chạy đường dài — giữ sức, giữ lửa, và đừng so với ai cả 🏃", "Cơ hội thường đến với người đã chuẩn bị sẵn — học thêm một kỹ năng nhỏ ngay từ tuần này nha 📚"],
  },
  // 💰 Tiền bạc & làm ăn
  {
    id: "invest",
    re: VN(/ (đầu tư|làm ăn|hùn vốn|góp vốn|mở quán|mở tiệm|mở shop|startup|khởi nghiệp) /),
    scene: "business",
    force: true,
    pos: ["Thời cơ hiện tại", "Rủi ro cần tính", "Kết quả có thể"],
    groups: ["state", "block", "result"],
    invest: true,
    intro: ["Chuyện tiền nong làm ăn thì Lomi soi kỹ lắm nè 🪙", "Để Lomi gieo quẻ xem thời vận làm ăn của bạn ra sao nha 💰"],
    outro: ["Buôn có bạn, bán có phường — đừng đi một mình, hỏi thêm người có kinh nghiệm nha 🤝", "Tiền vào từ từ mà chắc vẫn hơn vào nhanh ra nhanh — chắc tay trước, lớn sau 🌱"],
  },
  {
    id: "bizgrowth",
    re: VN(/ (kinh doanh|cửa hàng|quán|tiệm|shop|doanh nghiệp|dự án) .*(phát triển|đông khách|ổn định|khởi sắc|làm ăn|thành công|có tiền) /),
    scene: "business",
    force: true,
    pos: ["Sức khoẻ kinh doanh hiện tại", "Điểm cần cải thiện", "Triển vọng"],
    groups: ["state", "action", "result"],
    lean: DIRECTION,
    intro: ["Để Lomi xem vận làm ăn của chỗ bạn đang lên hay đang lắng nha 📈", "Lomi xáo bài cầu cho chỗ bạn đông khách nè 🧧"],
    outro: ["Khách quen là vốn quý nhất — giữ được một khách quen còn hơn kéo mười khách lạ 💚", "Muốn đông khách thì đăng ưu đãi trên iLomi thử xem, Lomi giúp nghĩ ý tưởng cho nè 😉"],
    next: [shortcuts.promo, "Bói tiếp: tài chính vài tháng tới thế nào"],
  },
  {
    // 15/10: hỏi TRÚNG SỐ / xổ số tách khỏi "tiền lớn": kết quả ngẫu nhiên → kết luận thẳng là bài không xác định được,
    // đọc lá theo tâm thế chờ đợi + chuyện tiền mua vé; lời khuyên đặt giới hạn, không vay để chơi.
    id: "lottery",
    re: VN(/ (trúng số|xổ số|vé số|trúng vé|vietlott|đánh đề|lô đề|số đề|độc đắc|jackpot) /),
    scene: "lottery",
    force: true,
    pos: ["Tâm thế chờ đợi", "Chuyện tiền mua vé", "Điều cần giữ"],
    groups: ["state", "action", "block"],
    intro: ["Lomi trải bài cho câu hỏi này — nói trước: bài sẽ đọc tâm thế và cách bạn chi cho vé số, chứ không đoán được con số nào sẽ về nha 🎟️"],
    outro: ["Vé số là một niềm vui nhỏ — giữ nó nhỏ thì vui mới trọn 🎟️", "Tiền mua vé nên là tiền “chơi”, không phải tiền ăn, tiền nhà hay tiền đi vay nha 🌿"],
    next: ["Bói một lá cho hôm nay", "Bói tiếp: tuần này của mình thế nào"],
  },
  {
    id: "bigmoney",
    re: VN(/ (khoản tiền lớn|tiền lớn|làm giàu|phát tài|giàu to|hoạnh tài|có tiền lớn) /),
    scene: "money",
    force: true,
    pos: ["Vận tiền hiện tại", "Cơ hội sắp đến", "Điều cần giữ"],
    groups: ["state", "result", "block"],
    intro: ["Để Lomi lắc thử cây tiền xem có quả nào sắp rụng không nha 🌳💰", "Thần tài có ghé nhà bạn không đây… Lomi xem liền 🧧"],
    outro: ["Tiền lớn thường đến từ nhiều dòng tiền nhỏ được giữ kỹ — giữ được mới là của mình 💰", "Nhớ nha: cơ hội thật hiếm khi hứa lời nhanh — cái gì hứa quá hời thì cẩn thận 🔍"],
  },
  {
    id: "moneyfuture",
    re: VN(/^(?=.* (tài chính|tiền bạc|tiền nong|thu nhập) )(?=.* (tháng tới|vài tháng|sắp tới|năm nay|thời gian tới|3 tháng) )/),
    scene: "money",
    force: true,
    // 15/10: hỏi "tháng tới" (một tháng) → đọc đầu / giữa / cuối tháng đó; hỏi "vài tháng / 3 tháng / sắp tới" → ba tháng liền.
    pos: (q) => {
      const f = ` ${fold(q)} `;
      if (VN(/ (tháng tới|tháng sau) /).test(f) && !VN(/ (vài tháng|mấy tháng|3 tháng|ba tháng) /).test(f)) {
        const m = monthOf(1);
        return [`Đầu tháng ${m}`, `Giữa tháng ${m}`, `Cuối tháng ${m}`];
      }
      return [`Tháng ${monthOf(1)}`, `Tháng ${monthOf(2)}`, `Tháng ${monthOf(3)}`];
    },
    groups: ["phase", "phase", "phase"],
    lean: DIRECTION,
    intro: ["Để Lomi mở sổ tài chính của vũ trụ ra xem vài tháng tới của bạn nha 📒", "Lomi lật từng tháng một, xem túi tiền của bạn đi lên hay đi xuống nè 💰"],
    outro: ["Tiền không lớn vì kiếm nhiều, mà lớn vì giữ được — trích để dành ngay khi nhận lương nha 🐷", "Tháng nào bài hơi tối thì tháng đó chi tiêu chậm lại chút là được, đừng lo quá 🌿"],
  },
  // 🔮 Tương lai gần
  {
    id: "today",
    re: VN(/ (hôm nay của mình|ngày hôm nay (sẽ|thế nào|ra sao)|hôm nay (sẽ|thế nào|ra sao)) /),
    scene: "future",
    force: true,
    pos: ["Buổi sáng", "Buổi chiều", "Buổi tối"],
    groups: ["phase", "phase", "phase"],
    lean: DIRECTION,
    intro: ["Lomi chia ngày của bạn làm ba khúc — sáng, chiều, tối — xem mỗi khúc mang màu gì nha ☀️🌤️🌙", "Ba lá cho ba buổi trong ngày, cùng xem hôm nay bạn gặp gì nha ✨"],
    outro: ["Buổi nào bài hơi tối thì buổi đó làm chậm lại, uống ly nước, hít thở sâu là ổn 🌿", "Chúc bạn một ngày gặp toàn người dễ thương 💚"],
  },
  {
    id: "halfyear",
    generalOnly: true,
    re: VN(/ (3 6 tháng|3 đến 6 tháng|3 tới 6 tháng|nửa năm|6 tháng tới|vài tháng tới|thời gian tới) /),
    scene: "future",
    pos: () => [`Tháng ${monthOf(1)}–${monthOf(2)}`, `Tháng ${monthOf(3)}–${monthOf(4)}`, `Tháng ${monthOf(5)}–${monthOf(6)}`],
    groups: ["phase", "phase", "phase"],
    lean: DIRECTION,
    intro: ["Để Lomi nhìn xa hơn một chút — nửa năm tới của bạn trông thế nào nha 🔭", "Ba lá, ba chặng đường — cùng xem nửa năm tới của bạn nè 🗺️"],
    outro: ["Nửa năm trôi nhanh lắm — đặt một mục tiêu nhỏ cho mỗi chặng là thấy mình đi xa rồi 🌱", "Tương lai không cố định đâu, bài chỉ vẽ hướng gió — tay lái vẫn là của bạn ⛵"],
  },
  {
    id: "nextmonth",
    generalOnly: true,
    re: VN(/ (tháng tới|tháng sau) /),
    scene: "future",
    pos: () => {
      const m = monthOf(1);
      return [`Đầu tháng ${m}`, `Giữa tháng ${m}`, `Cuối tháng ${m}`];
    },
    groups: ["phase", "phase", "phase"],
    lean: DIRECTION,
    intro: ["Lomi lật lịch sang tháng mới, xem các vì sao sắp xếp gì cho bạn nè 🌙", "Tháng mới, trang mới — để Lomi đọc trước vài dòng cho bạn nha 📅"],
    outro: ["Tháng nào cũng có ngày mưa ngày nắng — biết trước để mang dù là được rồi ☂️", "Đánh dấu vài ngày quan trọng trong tháng và chuẩn bị sớm một chút nha 📌"],
  },
  {
    id: "prepare",
    generalOnly: true,
    re: VN(/ (chuẩn bị (cho|gì)|cần chuẩn bị|nên chuẩn bị) /),
    scene: "future",
    pos: ["Điều sắp đến", "Điều cần chuẩn bị", "Kết quả nếu sẵn sàng"],
    groups: ["phase", "action", "result"],
    answer: "điều bạn cần chuẩn bị nhất là {k2} — sẵn sàng rồi thì kết quả sẽ nghiêng về {k3}.",
    intro: ["Người khôn chuẩn bị trước cơn mưa — để Lomi xem trời sắp đổi gió gì nha 🌬️"],
    outro: ["Chuẩn bị không phải để lo, mà để khi chuyện tới mình mỉm cười được 😊"],
  },
  {
    id: "coming",
    generalOnly: true,
    re: VN(/ (điều gì sắp|chuyện gì sắp|sắp xuất hiện|sắp đến với mình|điều gì đang đến|có gì mới) /),
    scene: "future",
    pos: ["Điều đang tới gần", "Cơ hội đi kèm", "Điều cần chú ý"],
    groups: ["phase", "result", "block"],
    answer: "thứ đang tới gần bạn mang dáng dấp của {k1}, đi kèm cơ hội {k2} — chỉ cần để ý {k3}.",
    intro: ["Có gì đó đang gõ cửa nhà bạn… để Lomi hé mắt nhìn trước nha 👀", "Quả cầu pha lê đang hiện lên vài hình ảnh mờ mờ… Lomi đọc cho bạn nè 🔮"],
    outro: ["Điều mới đến thường mang hình dạng lạ — mở lòng một chút là nhận ra nó thôi 🌸"],
  },
  // 🧠 Bản thân
  {
    id: "stuck",
    re: VN(/ (mắc kẹt|bế tắc|dậm chân tại chỗ|luẩn quẩn|kẹt ở đâu) /),
    scene: "self",
    force: true,
    pos: ["Gốc rễ", "Điều đang giữ chân", "Lối ra"],
    groups: ["state", "block", "action"],
    answer: "chỗ bạn đang kẹt bắt nguồn từ {k1}, bị giữ chân bởi {k2} — còn lối ra nằm ở {k3}.",
    intro: ["Mắc kẹt giống như lạc trong sương — để Lomi thắp đèn soi đường cho bạn nha 🏮", "Để Lomi gỡ từng nút thắt một nha, từ từ thôi 🧶"],
    outro: ["Đôi khi không phải mình kẹt, mà là mình đang đứng yên chờ đủ can đảm — và bạn có đủ mà 💚"],
  },
  {
    id: "blocker",
    re: VN(/ (cản trở|ngăn cản|điều gì đang cản|đang ngăn|điều gì đang giữ) /),
    scene: "self",
    force: true,
    pos: ["Điều cản bên ngoài", "Điều cản bên trong", "Cách vượt qua"],
    groups: ["block", "block", "action"],
    answer: "thứ cản bạn nhiều nhất là {k2} ở bên trong mình; muốn vượt qua, hãy {go3}.",
    intro: ["Để Lomi soi xem hòn đá nào đang chắn đường bạn nha 🪨", "Có khi thứ cản mình lại nằm ngay trong túi mình… Lomi xem thử nè 🔍"],
    outro: ["Nhận ra được vật cản là đã bước qua được nửa đường rồi đó 🌿"],
  },
  {
    id: "focus",
    re: VN(/ (tập trung vào|nên tập trung|ưu tiên gì|nên làm gì|nên ưu tiên) /),
    scene: "self",
    force: true,
    pos: ["Điều bạn đang dồn sức", "Điều nên buông bớt", "Điều đáng tập trung"],
    groups: ["state", "block", "action"],
    answer: "điều đáng tập trung nhất lúc này là {k3}; còn {k2} thì nên buông bớt.",
    intro: ["Ôm nhiều quá thì tay nào cũng mỏi — để Lomi chỉ ra đâu là thứ đáng giữ nha 🎯"],
    outro: ["Làm ít mà đúng vẫn hơn làm nhiều mà rối — chọn một việc và làm thật tốt nha ✨"],
  },
  {
    id: "lesson",
    re: VN(/ (bài học) /),
    scene: "self",
    force: true,
    pos: ["Bài học", "Vì sao nó đến", "Cách vượt qua"],
    groups: ["state", "block", "action"],
    answer: "bài học của bạn lúc này là {k1}; nó đến vì {k2}, và cách vượt qua là {go3}.",
    intro: ["Vũ trụ hay gửi bài học trong những hình dạng lạ lắm… để Lomi dịch giùm nha 📜"],
    outro: ["Bài học nào học xong rồi thì sẽ không phải học lại nữa — bạn đang lớn lên đó 🌱"],
  },
  {
    id: "path",
    re: VN(/ (hướng đi|hợp với mình|phù hợp với mình|nên đi đường nào|làm nghề gì|định hướng|con đường nào) /),
    scene: "self",
    force: true,
    pos: ["Điểm mạnh của bạn", "Điều cần tránh", "Hướng nên đi"],
    groups: ["state", "block", "action"],
    answer: "hướng hợp với bạn gắn với {k3}, dựa trên điểm mạnh là {k1} — chỉ cần tránh {k2}.",
    intro: ["Để Lomi trải tấm bản đồ đời bạn ra, xem mũi tên đang chỉ về đâu nha 🧭", "Mỗi người có một con đường riêng — cùng xem đường của bạn nè 🛤️"],
    outro: ["Đường nào cũng có dốc — chọn con đường mà lúc mệt bạn vẫn muốn đi tiếp nha 🌄"],
  },
  // 👥 Người khác
  {
    id: "theirintent",
    re: VN(/ (ý định|muốn gì ở mình|có ý đồ|định làm gì|có ác ý|có ý gì|toan tính) /),
    scene: "others",
    pos: ["Mục đích bề ngoài", "Cảm xúc thật", "Hành động sắp tới"],
    groups: ["state", "state", "result"],
    answer: "bề ngoài họ thể hiện {k1}, bên trong là {k2}, và sắp tới có thể {res3}.",
    intro: ["Để Lomi nhìn qua lớp vỏ bên ngoài, xem người ấy thật sự nghĩ gì nha 🎭"],
    outro: ["Hãy tin vào hành động nhiều hơn lời nói — thời gian sẽ cho bạn câu trả lời rõ nhất ⏳"],
  },
  {
    id: "relchange",
    re: VN(/ (mối quan hệ|quan hệ) .*(thay đổi|ra sao|thế nào|đi về đâu) /),
    kinds: ["open", "yesno"],
    scene: "others",
    pos: ["Hiện tại", "Điều sẽ thay đổi", "Kết quả"],
    groups: ["state", "phase", "result"],
    lean: DIRECTION,
    intro: ["Mối quan hệ nào cũng có mùa — để Lomi xem hai bạn đang ở mùa nào nha 🍂"],
    outro: ["Mối quan hệ tốt không tự nhiên mà có — chỉ cần một bên chủ động là mọi thứ khác liền 🌿"],
  },
  // 🎯 Hai lựa chọn — chỉ đổi lời mở/kết
  {
    id: "choice",
    re: / /,
    kinds: ["choice"],
    next: ["Bói tiếp: mình nên tập trung vào điều gì", "Bói tiếp: điều gì đang cản trở mình", "Bói một lá cho hôm nay"],
    intro: [
      "Đứng giữa hai ngả đường thì ai cũng phân vân — để Lomi đặt hai lá lên cân nha ⚖️",
      "Hai con đường, hai lá bài — cùng xem bên nào đang vẫy tay với bạn nè 🛤️",
    ],
    outro: [
      "Có khi bài không chọn giùm, mà chỉ giúp bạn nghe rõ tiếng lòng mình hơn thôi 🕯️",
      "Tung đồng xu cũng được — lúc đồng xu đang bay, bạn sẽ biết mình mong mặt nào 😉",
    ],
  },
];
/** Bối cảnh của lượt bói: ý câu hỏi có bối cảnh riêng thì ưu tiên khi câu chưa rõ bối cảnh (hoặc luôn, nếu force). */
function sceneOfReading(r: TarotReading): Scene {
  // Ưu tiên câu hỏi hiện tại, chỉ dùng chuyện cũ để bổ sung khi thiếu chủ đề.
  const current = dropNegated(r.question ?? "");
  const direct = sceneOf(current, r.topic);
  const base = direct === "general" ? sceneOf(current, r.topic, r.context) : direct;
  const it = intentById(r.intent);
  if (it?.scene && (it.force || base === "general" || (base === "love" && it.scene === "crush"))) return it.scene;
  return base;
}
function detectIntent(q0: string, kind: TarotKind): Intent | undefined {
  const q = dropNegated(q0); // (06/12 vòng 10: "KHÔNG hỏi chuyện yêu đương đâu, chỉ tò mò tài lộc" — bỏ phần chối trước khi chọn kiểu trải bài)
  const f = ` ${fold(q).replace(/[?!.,…"“”–-]/g, " ").replace(/\s+/g, " ")} `;
  const topic = detectTopic(fold(q));
  const general = topic === "general";
  return INTENTS.find((it) => !(it.id === "exback" && topic === "work") && !(it.id === "focus" && !general) && (it.kinds ? it.kinds.includes(kind) : kind !== "choice") && (!it.generalOnly || general) && it.re.test(f));
}
const intentById = (id?: string) => (id ? INTENTS.find((x) => x.id === id) : undefined);
const MYSTIC_OPEN = [
  "Lomi thắp nến, xáo bài ba lần… các lá bài đã chọn bạn rồi đó 🕯️",
  "Quả cầu pha lê của Lomi vừa sáng lên một chút ✨",
  "Gió lùa qua bộ bài, vài lá tự trượt ra — mình cùng xem nha 🌙",
  "Hít một hơi thật sâu, nghĩ thật rõ về câu hỏi… bài đã lật 🔮",
];
const MYSTIC_CLOSE: Record<Domain, string[]> = {
  career: ["Bài chỉ gợi đường, còn bước chân là của bạn — cứ vững vàng mà đi nha 💼", "Công sức không bao giờ mất đi đâu cả, nó chỉ đang chờ đúng lúc để nở hoa 🌱"],
  love: ["Trái tim biết đường của nó — bài chỉ cầm đèn soi giùm thôi 💞", "Thương mình trước, rồi người đúng sẽ thương bạn đúng cách 🌙"],
  general: ["Lá bài đã nói xong phần của nó, phần còn lại là của bạn đó ✨", "Mong những lá bài hôm nay giúp lòng bạn nhẹ đi một chút 🌿"],
};

// Only prompts shipped with this deck may use the direct redraw path.
// Keep the original question (including date ranges) separate from the UI verb.
export const NEXT_READING_LABELS = [...new Set([
  ...Object.values(SCENE_NEXT).flat(),
  ...INTENTS.flatMap(intent => intent.next ?? []),
].filter(label => label.startsWith("Bói tiếp: ")))];
const nextKey = (label:string) => label.normalize("NFC").toLowerCase()
  .replace(/[–—]/gu,"-").replace(/[?.!]+$/u,"").replace(/\s+/gu," ").trim();
const nextQuestions = new Map(NEXT_READING_LABELS.map(label =>
  [nextKey(label), label.slice("Bói tiếp: ".length)] as const));
// Compatibility for travel suggestions already stored in chat history.
nextQuestions.set(nextKey("Bói tiếp: cần chuẩn bị gì thêm cho hồ sơ"), "mình nên chuẩn bị giấy tờ gì cho chuyến đi");
export function nextReadingQuestion(label:string) {
  return nextQuestions.get(nextKey(label));
}

export function tarotFollowUps(r: TarotReading): string[] {
  if (!r.question || r.cards.length < 2) return [];
  const it = intentById(r.intent);
  if (r.kind === "choice") return ["Phương án A thì sao?", "Phương án B thì sao?", "So sánh lại hai lựa chọn"];
  if (r.kind === "timing" && !r.sober && r.intent !== "third" && !["lottery", "health"].includes(sceneOfReading(r)))
    return ["Vì sao lại là khoảng đó?", "Vậy mình nên làm gì?", "Rút thêm"];
  if (guideFor(r) || longSpread(r)) return ["Vì sao Lomi kết luận vậy?", "Vậy mình nên làm gì?", "Rút thêm"];
  return it?.next ?? SCENE_NEXT[sceneOfReading(r)];
}
// ── Câu dẫn xoay vòng (30/09 r8, theo ý Kir): mở đầu, danh sách lá, "quá trình", kết luận đều có nhiều
// cách nói; nhớ câu vừa dùng (trên máy) để 2 lần bói liền nhau không bị trùng.
function rotate(key: string, n: number): number {
  const k = `lmld:tarot-rot:${key}`;
  let last = -1;
  try {
    last = Number(localStorage.getItem(k) ?? -1);
  } catch {
    /* không có localStorage (test) */
  }
  let i = randInt(n);
  if (n > 1 && i === last) i = (i + 1 + randInt(n - 1)) % n;
  try {
    localStorage.setItem(k, String(i));
  } catch {
    /* bỏ qua */
  }
  return i;
}
const vary = (key: string, arr: string[]) => arr[rotate(key, arr.length)];
const OPEN_BY_DOMAIN: Record<Domain, string[]> = {
  career: [
    "Chuyện công việc thì Lomi trải bài kỹ cho bạn nha 💼",
    "Để Lomi xem con đường sự nghiệp sắp tới của bạn nè 💼",
    "Hít một hơi thật sâu… bài về công việc của bạn đã sẵn sàng ✨",
    "Okie, Lomi xáo bài xem chuyện làm ăn, công việc liền 🔮",
  ],
  love: [
    "Chuyện trái tim thì Lomi xáo bài thật chậm nè 💞",
    "Để Lomi xem các lá bài nói gì về chuyện tình cảm của bạn nha 💞",
    "Hít một hơi thật sâu, nghĩ về điều bạn đang mong… bài đã sẵn sàng ✨",
    "Okie, chuyện tình cảm là Lomi xem kỹ lắm nè 🔮",
  ],
  general: [
    "Được nè 😌 Lomi xáo bài liền.",
    "Hít một hơi thật sâu… bài đã sẵn sàng ✨",
    "Okie, để Lomi xem các lá bài muốn nói gì với bạn nha 🔮",
    "Lomi trải bài cho bạn đây ✨",
  ],
};
const DISCLAIMER = [
  "Mình đọc theo hướng định hướng – tâm lý, xem để tham khảo chứ không phải lời tiên tri chắc chắn nha.",
  "Tarot giống một tấm gương để mình nhìn lại bản thân — nghe để tham khảo, quyết định vẫn là của bạn nha.",
  "Bài không quyết định thay bạn được, nhưng có thể giúp bạn nhìn mọi chuyện rõ hơn một chút.",
  "Xem như một góc nhìn thêm để tham khảo thôi nha, đừng coi là chắc chắn 100% 😉",
];

const JOURNEY = [
  "Điều thú vị là bộ {names} giống một quá trình:\n{stages}.",
  "Nhìn cả {n} lá cạnh nhau, câu chuyện hiện ra khá rõ:\n{stages}.",
  "Ghép {names} lại, Lomi thấy một mạch khá liền:\n{stages}.",
  "Nếu đọc cả trải bài như một hành trình thì sẽ là:\n{stages}.",
  "Cả {n} lá đang kể một câu chuyện nhỏ:\n{stages}.",
];
/** Lời giải tiếng Việt theo mẫu Kir thích: liệt kê lá → giải từng lá theo chủ đề → quá trình của cả trải bài
 *  → khung thời gian cụ thể (nếu hỏi "bao giờ") → kết luận thẳng câu hỏi → gợi ý bói tiếp. */
// ── 03/10: đọc bài như một người đọc thật — giữ chi tiết câu hỏi, đọc theo vị trí,
// đọc MỐI LIÊN HỆ giữa các lá và MẠCH CÂU CHUYỆN của cả trải, thay vì cộng điểm từng lá rời ──

/**
 * Nghiêng sáng / trung lập / vướng của một lá.
 * Lá NGƯỢC mềm (SOFT_REV — vd "sự thật dần sáng tỏ") KHÔNG tính là xấu: chỉ tính trung lập.
 * Đây là tín hiệu chính cho mạch câu chuyện & kết luận; điểm số chỉ còn là tín hiệu phụ.
 */
function cardLean(d: TarotDraw): 1 | 0 | -1 {
  if (hard(d)) return -1; // lá vướng thật (HARD_UP xuôi, hoặc ngược cứng)
  return cardScore(d) > 0 ? 1 : 0;
}

/** Mạch câu chuyện của cả trải bài — khung diễn giải, không phải dự đoán chắc chắn. */
type Arc = "mixed" | "up" | "down" | "bright" | "heavy" | "open";
function storyArc(cards: TarotDraw[]): Arc {
  const first = cardLean(cards[0]);
  const last = cardLean(cards[cards.length - 1]);
  if (cards.length === 3 && last > 0 && cardLean(cards[1]) < 0) return "mixed";
  if (last > first) return "up"; // vướng → sáng: áp lực → nhận ra → hành động
  if (last < first) return "down"; // thuận → vướng: cần chậm lại ở đoạn cuối
  if (first > 0) return "bright";
  if (first < 0) return "heavy";
  return "open"; // mạch còn ngỏ — hướng đi do bước tiếp theo của bạn
}

/** Câu nối giữa hai lá liền nhau: lá sau bổ nghĩa / chuyển hướng / làm rõ lá trước. */
function linkPhrase(prev: TarotDraw, cur: TarotDraw): string {
  const a = cardLean(prev);
  const b = cardLean(cur);
  if (b > a)
    return vary("link-up", ["Nhưng rồi mọi thứ bắt đầu chuyển —", "Điểm ngoặt nằm ở đây —", "Từ đó, câu chuyện đổi hướng —"]);
  if (b < a)
    return vary("link-down", ["Tuy nhiên, có điều cần để ý —", "Chỉ là đường tới đó có đoạn hơi khúc khuỷu —", "Nhưng chưa hết —"]);
  return vary("link-same", ["Cùng một mạch với lá trước —", "Lá này nói tiếp đúng điều lá trước đang nói —", "Nối tiếp mạch đó,"]);
}

/** Một mẫu câu chuyện cho CẢ trải bài (thay cho việc chỉ nối từ khoá bằng mũi tên). */
const ARC_STORY: Record<Arc, string[]> = {
  mixed: ["Từ {k1}, điều cần xem kỹ là {k2}. Lá cuối gợi {k3}, nhưng khả năng thuận lợi này còn phụ thuộc vào cách bạn xử lý trở ngại ở lá giữa."],
  up: [
    "Câu chuyện của bạn đi từ {k1}, qua {k2}, và mở ra ở {k3} — kiểu “áp lực → nhận ra → hành động”: đoạn đầu hơi chật vật nhưng càng về sau càng sáng.",
    "Mạch bài đi lên rõ rệt: bắt đầu với {k1}, lật mặt vấn đề ở {k2}, và kết lại bằng {k3}. Những gì đang nặng sẽ dần được gỡ.",
  ],
  down: [
    "Khởi đầu với {k1} khá thuận, nhưng {k2} cho thấy điểm cần chậm lại, và {k3} nhắc rằng kết quả phụ thuộc vào cách bạn xử lý đoạn giữa.",
    "Câu chuyện mở đầu sáng ({k1}) rồi gặp nút ở {k2}; {k3} ở cuối không phải dấu xấu — là lời nhắc đừng chạy quá nhanh qua đoạn đó.",
  ],
  bright: [
    "Cả trải bài cùng một mạch sáng: {k1} → {k2} → {k3}. Mọi thứ đang đi đúng nhịp — việc của bạn là giữ đều, đừng tự làm phức tạp thêm.",
  ],
  heavy: [
    "Cả trải bài đang nói về một giai đoạn cần gỡ: {k1} → {k2} → {k3}. Không phải dấu xấu đâu — là lời nhắc đi chậm lại và xử lý từng nút một.",
  ],
  open: [
    "Mạch bài khá cân: {k1} → {k2} → {k3}. Không có lá nào kéo hẳn về phía thuận hay phía vướng — các lá đang bổ sung cho nhau hơn là đối lập.",
  ],
};

/** 06/10 (question anchor): câu hỏi có/không của CHÍNH người dùng, dùng nguyên văn ở phần kết luận —
 *  để "người ấy có còn tình cảm với mình không?" được trả lời đúng câu đó, không bị thay bằng mẫu theo bối cảnh
 *  ("chuyện với người ấy có thành không"). Không dùng cho câu hỏi "bao giờ / ở đâu / thế nào…" (đã có cách đọc riêng). */
function ownYesNoAsk(q: string): string | null {
  const s = q.replace(/[?？!.…\s]+$/u, "").trim();
  const words = s.split(/\s+/).filter(Boolean).length;
  if (words < 3 || words > 16) return null;
  if (VR(/(bao giờ|khi nào|lúc nào|mấy|bao nhiêu|ở đâu|là ai|như thế nào|ra sao|thế nào|vì sao|tại sao)/iu).test(s)) return null;
  if (!VR(/(không|chưa|hông)$/iu).test(s)) return null;
  return s.charAt(0).toLowerCase() + s.slice(1);
}

/** 15/10: mạch chuyện cho câu hỏi xổ số — ghép 3 lá theo vị trí (tâm thế → tiền mua vé → điều cần giữ), không hứa trúng. */
function lotteryStory(c1: TarotDraw, c2: TarotDraw, c3: TarotDraw): string {
  const r = (d: TarotDraw) => cardLean(d) < 0;
  const k = (d: TarotDraw) => kw(d, false);
  const a = r(c1) ? `tâm thế đang vướng ${k(c1)} (dễ kỳ vọng hoặc sốt ruột chờ kết quả)` : `tâm thế khá nhẹ nhàng với ${k(c1)}`;
  const b = r(c2) ? `chuyện tiền mua vé có dấu hiệu cần siết lại (${k(c2)})` : `chuyện tiền mua vé đang trong tầm kiểm soát (${k(c2)})`;
  const c = r(c3) ? `lá cuối nhắc đừng để ${k(c3)} cuốn mình đi` : `lá cuối khuyên giữ ${k(c3)}`;
  const rel =
    r(c1) === r(c3)
      ? r(c1)
        ? "Lá đầu và lá cuối cùng chỉ về một chỗ: kỳ vọng đang nặng hơn mức nên có."
        : "Lá đầu và lá cuối cùng một nhịp: bạn đang chơi khá thoải mái — giữ được vậy là ổn."
      : r(c1)
        ? "Lá cuối kéo lại cho lá đầu: kỳ vọng hơi cao, nhưng vẫn có cách giữ mọi chuyện vừa phải."
        : "Lá cuối đối lập với lá đầu: tâm thế thì nhẹ, nhưng cần để ý để niềm vui nhỏ không thành thói quen tốn kém.";
  return `Ghép ba lá lại trong chuyện mua vé số: ${a}; ${b}; và ${c}. ${rel} Ba lá nói về cách bạn chờ đợi và chi tiêu cho tấm vé — không nói con số nào sẽ về.`;
}

function needsTimingPositions(kind: TarotKind, it?: Intent): boolean {
  return kind === "timing" && !it?.groups?.includes("time") && it?.scene !== "lottery";
}

function readingGroups(r: TarotReading): Group[] {
  const kind = r.kind ?? "open";
  const it = intentById(r.intent);
  const special = r.spread === "five" || r.spread === "celtic" || r.spread === "ppf" ? r.spread : null;
  if (!special && needsTimingPositions(kind, it)) return ["state", "action", "time"];
  return special
    ? SPREAD_GROUPS[special].map((g, i, a) => (kind === "timing" && i === a.length - 1 ? "time" : g))
    : kind !== "choice" && it?.groups
      ? it.groups
      : kind === "choice"
        ? ["result", "result"]
        : ROLES[kind as Exclude<TarotKind, "choice">].map((x) => ROLE_GROUP[x]);
}

function longSpread(r: TarotReading): LongSpread | undefined {
  if (r.spread !== "five" && r.spread !== "celtic") return;
  if (r.sober || r.kind === "choice" || ["health", "lottery"].includes(sceneOfReading(r))) return;
  if (r.spread === "five" && r.cards.length === 5) return "five";
  if (r.spread === "celtic" && r.cards.length === 10) return "celtic";
}

function practicalKey(q: string, topic: TarotTopic, kind?: TarotKind): PracticalKey | undefined {
  if (kind === "timing" || kind === "choice") return;
  const f = normalizeVi(dropNegated(q));
  if (/\b(vi sao|tai sao|nguyen nhan|phong van|xo so|trung so|nguoi thu ba)\b/.test(f)) return;
  if (/\b(tang luong|tang muc luong|xin len luong|xet luong|dam phan luong)\b/.test(f)) return "raise";
  if (/\b(tra (?:het |duoc |xong )?no|het no|thoat no|no nan)\b/.test(f) && !/\b(doi no|tra no cho (minh|toi|em))\b/.test(f)) return "debt";
  if (/\b(dau tu|gop von|bo von)\b/.test(f) && !/\b(dau tu (?:cho |vao )?(ban than|hoc|tinh cam|thoi gian))\b/.test(f)) return "capital";
  if (/\b(?:nen|muon|dinh|can) (?:chu dong )?(?:to tinh|bay to tinh cam)\b/.test(f) && !/\b(ho|nguoi ay|anh ay|co ay) (?:co )?nen\b/.test(f)) return "confess";
  if (topic === "study" && /\b(thi|on thi|dau dai hoc|do dai hoc|dau cap|do cap|trung tuyen|diem chuan)\b/.test(f)) return "exam";
}

function isPractical(key?: GuideKey): key is PracticalKey {
  return !!key && key in practical;
}

// Đọc hiện tại, trở ngại, hành động và kết quả. Vị trí hy vọng không phải kết quả.
function decisionCards(r: TarotReading) {
  return r.spread === "celtic" ? [0, 1, 6, 7, 9].map(i => r.cards[i]) : r.cards;
}

function practicalSummary(r: TarotReading, key: PracticalKey) {
  const guide = practical[key];
  const cards = decisionCards(r);
  const last = cards[cards.length - 1];
  const obstacle = cards.find(d => cardLean(d) < 0);
  const ready = !obstacle && cardLean(last) > 0;
  const focus = obstacle ?? last;
  const name = tarotCard(focus.id).name.vi;
  const position = r.pos?.[r.cards.indexOf(focus)]?.vi;
  const reason = cards.length === 1 || !position ? `Lá ${name} gợi ${readingKeyword(r, focus)}.`
    : obstacle && cardLean(last) > 0
      ? `Dù ${tarotCard(last.id).name.vi} là tín hiệu thuận, đừng bỏ qua ${name} ở vị trí “${position}”.`
      : `Điểm đáng chú ý là lá ${name} ở vị trí “${position}”.`;
  const loan = key === "capital" && /\b(vay|muon tien|don bay)\b/.test(normalizeVi(dropNegated(r.question ?? "")));
  const decision = loan ? "đừng lấy trải bài làm căn cứ vay tiền đầu tư. Hãy tính xem bạn có trả được cả gốc và lãi nếu mất vốn không"
    : key === "confess" && contactDecision(r) === "stop" ? "hãy tôn trọng yêu cầu giữ khoảng cách và đừng liên lạc thêm"
    : ready ? guide.ready : guide.caution;
  return `${decision}. ${reason} ${guide.limit}`;
}

function contactAsk(question: string, topic: TarotTopic, kind?: TarotKind): boolean {
  if (kind === "choice" || kind === "timing") return false;
  if (topic !== "love" && !(topic === "general" && /\b(nguoi cu|crush|nyc)\b/.test(fold(dropNegated(question))))) return false;
  const f = fold(dropNegated(question));
  return !/\b(vi sao|tai sao|nguyen nhan|nguoi thu ba)\b/.test(f)
    && /\bnen (?:chu dong )?(?:nhan tin|nhan lai|nhan cho|lien lac|bat chuyen|mo loi)\b/.test(f)
    && !/\b(ho|nguoi ay|nguoi cu|anh ay|co ay|ban ay) (?:co )?nen\b/.test(f);
}

// Một lá thuận ở cuối không xóa những vướng mắc ở hai vị trí trước.
function contactDecision(r: TarotReading) {
  const f = fold([r.context, r.question].join(" "))
    .replace(/\b(?:chua|khong) (?:he |tung )?(?:chan|block)\b/g, " ");
  if (/\b(?:da chan|chan minh|chan em|block|dung (?:nhan|lien lac)|khong (?:muon|cho) (?:minh |em )?(?:nhan|lien lac)|yeu cau giu khoang cach)\b/.test(f))
    return "stop";
  const signals = decisionCards(r).map(cardLean);
  if (signals.includes(-1)) return "wait";
  return signals[signals.length - 1] > 0 && (signals.length === 1 || signals.slice(0, -1).includes(1)) ? "send" : "unclear";
}

function contactStep(r: TarotReading, follow = false): string {
  switch (contactDecision(r)) {
    case "stop": return "Hãy tôn trọng khoảng cách họ yêu cầu. Đừng dùng tài khoản khác hoặc nhờ người khác chuyển lời.";
    case "send": return guides.contact[follow ? "follow" : "step"];
    case "wait": return follow ? "Để bản nháp qua một đêm rồi đọc lại. Bạn muốn hỏi thăm hay đang cần họ trấn an mình?" : "Thử viết điều bạn muốn nói vào ghi chú và khoan gửi. Nếu họ đã đề nghị ngừng liên lạc, hãy tôn trọng điều đó.";
    case "unclear": return "Hãy xem lại lần trò chuyện gần nhất. Nếu tin trước vẫn chưa được trả lời, hãy để họ chủ động.";
  }
}

function guideFor(r: TarotReading): GuideKey | undefined {
  if (r.sober || r.kind === "timing" || r.kind === "choice") return;
  if (r.original || ["health", "lottery"].includes(sceneOfReading(r)) || r.intent === "third") return;
  const single = r.spread === "one" && r.cards.length === 1;
  if (!single && !(r.spread === "sca" && r.cards.length === 3) && !longSpread(r)) return;
  const plan = practicalKey(r.question ?? "", r.topic, r.kind);
  if (plan) return plan;
  const f = fold(dropNegated(r.question ?? ""));
  if (/\b(vi sao|tai sao|nguyen nhan)\b/.test(f)) return;
  if (contactAsk(r.question ?? "", r.topic, r.kind)) return "contact";
  if (single) return;
  if (r.intent === "quit" && /\b(nen|can|muon|dinh|lieu)\b/.test(f)) return "quit";
  if (r.intent === "exback" && r.topic === "love" && sceneOfReading(r) === "ex" && /\b(quay lai|tai hop)\b/.test(f)) return "reunion";
  if (r.intent === "thinks" && r.topic === "work") return "feedback";
  if (r.topic === "love" && ["thinks", "stilllove", "feelings"].includes(r.intent ?? "")) return "feelings";
  if (!r.intent && sceneOfReading(r) === "jobseek" && /\bphong van\b/.test(f)) return "interview";
}

function guidedLine(r: TarotReading, key: GuideKey, i: number): string {
  const d = r.cards[i];
  const prompt = guides[key].prompts[i][cardLean(d) < 0 ? 1 : 0];
  return `${capFirst(readingKeyword(r, d))}. ${prompt}`;
}

function spreadStory(r: TarotReading, shape: LongSpread): string {
  const name = (i: number) => tarotCard(r.cards[i].id).name.vi;
  const subject = SCENE[sceneOfReading(r)].noun;
  const start = subject ? `Về ${subject}, ` : "";
  const end = shape === "five" ? 4 : 9;
  const outcome = r.kind === "timing" ? `${name(end)} gợi mốc thời gian để nhìn lại tiến độ.`
    : cardLean(r.cards[end]) > 0 ? `${name(end)} gợi một khả năng thuận lợi nếu bạn xử lý được điểm vướng này.`
    : cardLean(r.cards[end]) < 0 ? `${name(end)} nhắc bạn chuẩn bị cho trường hợp mọi việc chưa diễn ra như mong muốn.`
    : `${name(end)} để ngỏ kết quả. Hãy xem phản hồi thực tế trước khi quyết.`;
  if (shape === "five")
    return `${start}${name(1)} gợi nguyên nhân có thể nằm ở ${readingKeyword(r, r.cards[1])}. Đặt cạnh ${name(2)}, điều cần kiểm chứng thêm là ${readingKeyword(r, r.cards[2])}. Lời khuyên từ ${name(3)} là chú ý đến ${readingKeyword(r, r.cards[3])}. ${outcome}`;
  return `${start}${name(1)} gợi thử thách trước mắt là ${readingKeyword(r, r.cards[1])}. ${name(4)} cho thấy điều bạn kỳ vọng, còn ${name(5)} gợi bước gần nhất. Để thu hẹp khoảng cách đó, hãy xem phần mình có thể thay đổi ở ${name(6)} và ảnh hưởng của người khác ở ${name(7)}. ${outcome}`;
}

export function readingNextStep(r: TarotReading): string {
  const base = r.original ?? r;
  const key = guideFor(base);
  const scene = sceneOfReading(base);
  const step = key === "contact" ? contactStep(base, true) : key ? guides[key].follow : base.sober || scene === "health"
    ? "Nếu bạn đang lo về sức khỏe, hãy trao đổi với bác sĩ."
    : base.kind === "choice" && base.pos
      ? `Thử ghi một lợi ích và một điều phải đánh đổi cho mỗi hướng “${base.pos[0].vi}” và “${base.pos[1].vi}”. Điều nào bạn khó chấp nhận nhất?`
      : SCENE[scene].tip[storyArc(base.cards) !== "mixed" && toneTotal(base.cards) >= 1 ? 0 : 1];
  return `${step}\n\nBài chỉ gợi một góc nhìn, quyết định vẫn là ở bạn.`;
}

// Phần đọc đầu nối các vị trí. Khi người dùng hỏi vì sao, giải riêng căn cứ của kết luận.
function guidedStory(r: TarotReading, key: GuideKey): string {
  const [first, middle, last] = r.cards;
  const a = tarotCard(first.id).name.vi;
  const b = tarotCard(middle.id).name.vi;
  const c = tarotCard(last.id).name.vi;
  if (isPractical(key)) {
    const [start, risk, action] = practical[key].labels.map(lcFirst);
    const end = cardLean(middle) < 0 && cardLean(last) > 0
      ? `Dù ${c} gợi một hướng thuận cho ${action}, bạn vẫn cần xử lý điểm vướng ở ${b} trước.`
      : `Đọc hai lá này cùng ${c}, hãy dùng ${action} để kiểm tra xem điều gì thực sự khả thi.`;
    return `${a} giúp bạn nhìn lại ${start}. ${b} đặt trọng tâm vào ${risk}. ${end}`;
  }
  switch (key) {
    case "contact": {
      const opening = `${a} gợi ${readingKeyword(r, first)}, còn ${b} nhắc bạn cân nhắc ${readingKeyword(r, middle)}.`;
      const ending = cardLean(last) > 0 && [first, middle].some(d => cardLean(d) < 0)
        ? `Dù ${c} gợi ${readingKeyword(r, last)}, một cơ hội trò chuyện chưa có nghĩa là người ấy sẵn lòng đáp lại.`
        : `Khi cân nhắc cách mở lời, ${c} gợi ${readingKeyword(r, last)}. Hãy phân biệt mong muốn của bạn với phản hồi thực tế của họ.`;
      return `${opening} ${ending}`;
    }
    case "quit":
      return `${a} đặt câu hỏi về điều bạn còn muốn giữ ở chỗ cũ. ${b} hướng sự chú ý sang những gì bạn sẽ đánh đổi nếu đi. Hãy dùng ${c} để so cả hai công việc theo cùng một tiêu chí.`;
    case "reunion":
      return `${a} nói về điều bạn còn lưu luyến. ${b} nhắc đến lý do hai người xa nhau. ${cardLean(middle) < 0 && cardLean(last) > 0 ? `Dù ${c} gợi hy vọng, cảm giác vui khi gặp lại chưa cho biết vấn đề cũ đã được giải quyết.` : `Đọc cùng ${c}, câu hỏi quan trọng là cả hai có sẵn lòng làm khác đi lần này không.`}`;
    case "feedback":
      return `Từ ${a} đến ${b}, hãy phân biệt việc bạn đã làm với cách bạn nghĩ người khác đánh giá việc đó. ${c} gợi một điểm để trao đổi trong lần nhận phản hồi tới.`;
    case "feelings":
      return `${a} gợi cách bạn cảm nhận sự gần gũi, còn ${b} đặt ra điều bạn chưa chắc chắn. Đọc đến ${c}, hãy xem những tín hiệu ấy có lặp lại trong hành động thường ngày của họ không.`;
    case "interview":
      return `${a} và ${b} giúp bạn chọn một điểm mạnh và một điều còn cần luyện tập. Với ${c}, hãy nghĩ xem bạn sẽ chứng minh năng lực ấy bằng tình huống thực tế nào.`;
  }
}

export function choiceFollowUp(r: TarotReading, text: string) {
  const base = r.original ?? r;
  if (base.kind !== "choice" || base.pos?.length !== 2 || base.cards.length !== 2) return;
  const n = normalizeVi(text);
  if (/^(?:so sanh|can nhac)(?: lai)? (?:hai|2|ca hai) (?:lua chon|ben|phuong an|huong)$/.test(n))
    return { content: readingReason(base), tarotRef: { ...r, focusedIndices: [] }, quick: tarotFollowUps(base) };
  const label = n.replace(/^(?:(?:vay|the|con|neu|minh|chon|xem ky|giai thich) )+/, "")
    .replace(/ (?:thi sao|ra sao|the nao|co gi|co y nghia gi)$/, "");
  const option = label.match(/^(?:phuong an|lua chon|huong|ben|cach) (?:thu |so )?(a|b|1|2|mot|hai|nhat|dau|sau|kia|con lai)$/)?.[1];
  let index: number;
  if (option === "kia" || option === "con lai") {
    const focus = r.focusedIndices ?? base.focusedIndices;
    if (focus?.length !== 1) return { content: "Bạn muốn xem kỹ phương án A hay B?", tarotRef: r, quick: tarotFollowUps(base).slice(0, 2) };
    index = 1 - focus[0];
  } else if (option) {
    index = /^(a|1|mot|nhat|dau)$/.test(option) ? 0 : 1;
  } else {
    if (!/^(?:con |neu |vay |chon |xem ky |giai thich )/.test(n) && !/ (thi sao|ra sao)$/.test(n)) return;
    const matches = base.pos.map(p => normalizeVi(p.vi) === label);
    if (matches[0] === matches[1]) return;
    index = matches.indexOf(true);
  }
  const content = readingCardAt(base, index);
  if (!content) return;
  return { content, tarotRef: { ...r, focusedIndices: [index] }, quick: ["Còn phương án kia?", "Nếu ngược thì sao?", "So sánh lại hai lựa chọn"] };
}

export function readingReason(r: TarotReading): string {
  const base = r.original ?? r;
  const key = guideFor(base);
  const [a, b, c] = base.cards;
  const name = (d: TarotDraw) => tarotCard(d.id).name.vi;
  const groups = readingGroups(base);
  const last = base.cards[base.cards.length - 1];
  const scene = sceneOfReading(base);
  if (base.sober || scene === "health" || scene === "lottery") return readingConclusion(base);
  const shape = longSpread(base);
  if ((key === "contact" || key === "confess") && contactDecision(base) === "stop") return contactStep(base);
  if (isPractical(key)) {
    const cards = decisionCards(base);
    const pivot = cards.find(d => cardLean(d) < 0) ?? last;
    const i = base.cards.indexOf(pivot);
    return `${name(pivot)} ở vị trí “${base.pos?.[i]?.vi ?? practical[key].labels[0]}” gợi ${readingKeyword(base, pivot)}. ${practical[key].prompts[1][cardLean(pivot) < 0 ? 1 : 0]} ${practical[key].limit}`;
  }
  if (shape && base.kind !== "timing") {
    const action = base.cards[shape === "five" ? 3 : 6];
    const contrast = shape === "five"
      ? `Lá thứ ba (${name(c)}) nói về điều cần kiểm chứng.`
      : `Lá thứ năm (${name(base.cards[4])}) chỉ là khả năng tốt nhất, còn lá thứ chín (${name(base.cards[8])}) phản ánh hy vọng và lo lắng.`;
    return `${contrast} Lomi đối chiếu hiện tại (${name(a)}) với kết quả (${name(last)}), rồi xem ${name(action)} gợi bạn có thể làm gì. ${name(last)} gợi ${readingKeyword(base, last)}. Đây là một hướng để cân nhắc, không phải dự báo chắc chắn.`;
  }
  if (key === "quit" || (base.kind === "choice" && b && base.pos)) {
    const [left, right] = key === "quit" ? ["Ở lại", "Ra đi"] : base.pos!.map(p => p.vi);
    const diff = cardScore(a) - cardScore(b);
    const comparison = diff === 0 ? "Hai hướng có tín hiệu ngang nhau" : `Hướng “${diff > 0 ? left : right}” có tín hiệu thuận hơn`;
    return `“${left}” gắn với ${name(a)} (${readingKeyword(base, a)}), còn “${right}” gắn với ${name(b)} (${readingKeyword(base, b)}). ${comparison}.${key === "quit" ? ` ${name(c)} là lời khuyên chung cho cả hai hướng.` : ""}`;
  }
  if (base.kind === "timing") return base.intent === "third" ? readingConclusion(base) : timingSummary(base, true);
  if (!b) return readingCardAt(base, 0) ?? readingConclusion(base);
  const pivot = base.cards[groups.indexOf("block")] ?? b;
  if (key === "contact") {
    const obstacle = base.cards.find(d => cardLean(d) < 0);
    return obstacle ? `Lá ${name(obstacle)} gợi ${readingKeyword(base, obstacle)}. Vì thế, hãy cân nhắc cả lý do bạn muốn nhắn lẫn việc người ấy có sẵn lòng trò chuyện hay không.`
      : `${name(a)} nói về động lực của bạn, ${name(b)} về ranh giới và ${name(c)} về cách mở lời. Không lá nào có thể xác nhận họ sẽ đáp lại.`;
  }
  if (key === "reunion") return `${name(a)} gợi ${readingKeyword(base, a)}. Khi đặt cạnh ${name(b)}, điều đáng hỏi là hai bạn đã giải quyết được chuyện từng khiến mình xa nhau chưa. ${name(c)} ${cardLean(c) > 0 ? "mở ra khả năng đối thoại, nhưng một cuộc trò chuyện tốt chưa đủ để quyết định quay lại." : "nhắc bạn đừng vội quyết khi còn điều chưa rõ."}`;
  if (key === "feedback" || key === "feelings") return `${name(a)} gợi ${readingKeyword(base, a)}, còn ${name(b)} gợi ${readingKeyword(base, b)}. Đọc cùng ${name(c)}, Lomi sẽ tách điều bạn quan sát được khỏi điều bạn đang đoán về họ.`;
  if (key === "interview") return `Từ ${name(a)} đến ${name(b)}, điều cần chuẩn bị thêm là ${readingKeyword(base, b)}. ${name(c)} giúp bạn nhìn lại cách thể hiện năng lực, không quyết định kết quả tuyển dụng.`;
  return `Lomi đọc ${name(a)} ở vị trí “${base.pos?.[0]?.vi ?? "Hiện tại"}” cùng ${name(pivot)} (${readingKeyword(base, pivot)}). ${name(last)} ở vị trí “${base.pos?.[base.cards.length - 1]?.vi ?? "Kết quả"}” ${cardLean(last) > cardLean(a) ? "gợi một hướng thuận hơn" : cardLean(last) < cardLean(a) ? "nhắc bạn thận trọng" : "tiếp nối sắc thái ban đầu"} qua hình ảnh ${readingKeyword(base, last)}.`;
}

/** Không thay câu người dùng bằng câu hỏi có/không mặc định của chủ đề. */
function readingConclusion(r: TarotReading): string {
  const q = (r.question ?? "").replace(/[?？.!…\s]+$/u, "");
  const subject = q ? `Với “${q}”, ` : "";
  const scene = sceneOfReading(r);
  const it = intentById(r.intent);
  const kind = r.kind ?? "open";
  const groups = readingGroups(r);
  const arc = storyArc(r.cards);
  const [c1, c2, c3] = r.cards;
  const last = r.cards[r.cards.length - 1];
  const special = ["five", "celtic", "ppf"].includes(r.spread);
  if (scene === "lottery")
    return `${subject}Tarot KHÔNG thể xác định ${kind === "timing" ? "khi nào bạn trúng số" : "bạn có trúng số hay không"}. Kết quả xổ số là ngẫu nhiên. Các lá chỉ gợi ý cách nhìn lại kỳ vọng và giới hạn chi tiêu.`;
  if (scene === "health" || r.sober)
    return `${subject}lá ${tarotCard(last.id).name.vi} gợi bạn suy ngẫm về ${readingKeyword(r, last)}. Đây chỉ là một góc nhìn về tinh thần, không dự đoán tình trạng sức khỏe.`;
  if (kind === "choice" && r.pos && c2) {
    const [a, b] = r.pos.map(p => p.vi);
    const diff = cardScore(c1) - cardScore(c2);
    return diff === 0
      ? `Hai lựa chọn “${a}” và “${b}” ngang nhau. Hãy so sánh điều bạn cần nhất với cái giá của từng lựa chọn.`
      : `Giữa “${a}” và “${b}”, trải bài nghiêng về “${diff > 0 ? a : b}” vì lá ${tarotCard(diff > 0 ? c1.id : c2.id).name.vi} gợi ${readingKeyword(r, diff > 0 ? c1 : c2)}.`;
  }
  if (it?.id === "third")
    return `${subject}Tarot không thể xác nhận có người thứ ba hay không. Lá ${tarotCard(c1.id).name.vi} gợi ${readingKeyword(r, c1)}. Hãy tách điều bạn đã quan sát được khỏi điều bạn đang lo trước khi nói chuyện với người ấy.`;
  if (kind === "timing") return subject + timingSummary(r);
  const guide = guideFor(r);
  if (isPractical(guide)) return subject + practicalSummary(r, guide);
  if (guide === "contact") {
    const decision = contactDecision(r);
    const obstacle = decisionCards(r).find(d => cardLean(d) < 0);
    if (decision === "stop") return subject + "hãy giữ khoảng cách và không liên lạc thêm. Ranh giới họ đặt ra quan trọng hơn bất kỳ lá bài nào.";
    if (decision === "wait" && obstacle) return subject + `chưa nên vội nhắn tin. Lá ${tarotCard(obstacle.id).name.vi} gợi ${readingKeyword(r, obstacle)}, một điểm cần nhìn lại trước khi mở lời.`;
    if (decision === "send") return subject + "có thể cân nhắc nhắn tin hỏi thăm nếu họ vẫn muốn giữ liên lạc. Trải bài không cho biết họ sẽ trả lời thế nào.";
    return subject + "chưa đủ căn cứ để quyết định có nên nhắn tin lúc này.";
  }
  if (!c3) {
    if (["stilllove", "feelings", "thinks", "theirintent"].includes(it?.id ?? ""))
      return `${subject}lá ${tarotCard(c1.id).name.vi} gợi ${readingKeyword(r, c1)}. Tarot không thể đọc được suy nghĩ của người khác. Hãy đối chiếu lời nói với hành động của họ.`;
    const meaning = `lá ${tarotCard(c1.id).name.vi} gợi ${readingKeyword(r, c1)}`;
    if (kind !== "yesno") return `${subject}${meaning}.`;
    const signal = cardLean(c1);
    const advice = /\bnen\b/.test(fold(q));
    const lean = signal === 0 ? "chưa có hướng rõ ràng"
      : signal > 0 ? (advice ? "nghiêng về NÊN" : "nghiêng về CÓ")
      : (advice ? "nghiêng về CHƯA NÊN" : "nghiêng về KHÔNG");
    return `${subject}trải bài ${lean}. ${capFirst(meaning)}.`;
  }
  const resIdx = groups.lastIndexOf("result");
  const resLean = cardLean(r.cards[resIdx] ?? last);
  // bucket: 0 = sáng, 1 = lưng chừng, 2 = vướng — quyết định bởi mạch chuyện & lá kết quả, không chỉ tổng điểm
  const bucket: 0 | 1 | 2 =
    arc === "up" || arc === "bright" || (arc === "open" && resLean > 0) ? 0 : (arc === "down" || arc === "heavy") && resLean < 0 ? 2 : 1;
  const f = fold(q);
  const should = VN(/(?<![a-z])(nên|should)(?![a-z])/).test(f);
  const anchor = `lá ${tarotCard(last.id).name.vi} gợi ${readingKeyword(r, last)}`;
  if (guide === "interview") {
    const outlook = ["có điểm thuận lợi", "vẫn còn điểm chưa rõ", "có trở ngại cần chuẩn bị thêm"][bucket];
    return `${subject}trải bài ${outlook}. ${capFirst(anchor)}. Kết quả tuyển dụng chỉ được xác nhận khi bên tuyển dụng phản hồi.`;
  }
  if (guide === "feedback")
    return `${subject}để hiểu cách họ nhìn nhận bạn, hãy xin phản hồi về một việc cụ thể. ${capFirst(anchor)}. Lá bài không thể thay lời đánh giá của họ.`;
  if (["stilllove", "feelings", "thinks", "theirintent"].includes(it?.id ?? "") && !/\b(vi sao|tai sao|lam gi|lam sao)\b/.test(f)) {
    const focus = it?.id === "thinks" ? "cách họ nhìn nhận bạn" : it?.id === "theirintent" ? "ý định của họ" : "tình cảm của người ấy";
    const signal = ["khả năng kết nối", "điều còn chưa rõ giữa hai người", "trở ngại trong giao tiếp"][bucket];
    return `${subject}trải bài gợi ${signal}. ${capFirst(anchor)}. Để hiểu ${focus}, hãy đối chiếu lời nói với hành động của họ. Tarot không thể đọc được suy nghĩ của người khác.`;
  }
  if (guide === "reunion") {
    const advice = cardLean(last) > 0 && cardLean(c2) >= 0
      ? "có thể cân nhắc tìm hiểu lại nếu cả hai cùng muốn và đã thay đổi cách xử lý bất đồng"
      : "chưa nên vội quay lại. Điều cần làm rõ trước là chuyện từng khiến hai người chia tay đã thay đổi thế nào";
    return `${subject}${advice}. Tarot không thể xác nhận người kia có muốn quay lại hay không.`;
  }
  if (guide === "quit" && special) {
    const step = r.cards[r.spread === "five" ? 3 : 6];
    const decision = cardLean(last) > 0 && cardLean(c2) >= 0 ? "có thể cân nhắc chuyển việc khi đã kiểm tra điều kiện ở nơi mới" : "chưa nên vội nghỉ khi còn điểm chưa rõ";
    return `${subject}${decision}. Lá ${tarotCard(step.id).name.vi} gợi ${readingKeyword(r, step)}. Trước khi quyết, hãy đối chiếu điều này với thu nhập và điều kiện làm việc thực tế.`;
  }
  if (guide === "quit" || (it?.id === "quit" && !special && kind === "yesno")) {
    const diff = cardScore(c2) - cardScore(c1);
    const choice = diff === 0 ? "hai hướng ở lại và chuyển việc còn ngang nhau" : diff > 0 ? "bài nghiêng về chuyển việc" : "bài nghiêng về ở lại lúc này";
    return `${subject}${choice}. Lá ${tarotCard(c3.id).name.vi} gợi ${readingKeyword(r, c3)} khi cân nhắc điều bạn muốn giữ ở công việc tiếp theo.`;
  }
  if (kind === "open" && !ownYesNoAsk(q)) {
    const obstacle = r.cards[groups.indexOf("block")] ?? c2;
    if (/\b(vi sao|tai sao|ly do|nguyen nhan)\b/.test(f))
      return `${subject}điểm đáng xem lại là ${readingKeyword(r, obstacle)} (lá ${tarotCard(obstacle.id).name.vi}). Đây là một giả thiết để đối chiếu với điều đã xảy ra, chưa đủ để kết luận nguyên nhân.`;
    if (/\b(lam gi|lam sao|cach nao|chu y|luu y|can lam|nen lam|cai thien)\b/.test(f)) {
      const action = r.cards[groups.indexOf("action")] ?? last;
      const tip = scene === "money" && /\b(tra (het )?no|khoan no|vay no)\b/.test(f)
        ? "Hãy liệt kê số dư, lãi suất và hạn thanh toán từng khoản nợ để lập kế hoạch trả phù hợp với thu nhập."
        : SCENE[scene].tip[bucket === 0 ? 0 : 1];
      return `${subject}lá ${tarotCard(action.id).name.vi} gợi bạn chú ý đến ${readingKeyword(r, action)}. ${tip}`;
    }
    if (it?.answer && !special) {
      const answer = it.answer
        .replace("{k1}", readingKeyword(r, c1)).replace("{k2}", readingKeyword(r, c2)).replace("{k3}", readingKeyword(r, c3))
        .replace("{go3}", cardLean(c3) < 0 ? `gỡ bỏ ${readingKeyword(r, c3)}` : `dựa vào ${readingKeyword(r, c3)}`)
        .replace("{res3}", cardLean(c3) < 0 ? `còn vướng ${readingKeyword(r, c3)}` : `nghiêng về ${readingKeyword(r, c3)}`);
      return `${subject}${answer}`;
    }
    if ((!should || /\b(gi|nao|sao|the nao)\b/.test(f)) && !it?.lean) return `${subject}trải bài ${DIRECTION[bucket]}. Điểm đáng chú ý là ${readingKeyword(r, obstacle)}, còn ${anchor}.`;
  }
  const lean = it?.lean && !(it.lean === DIRECTION && ownYesNoAsk(q)) ? it.lean[bucket]
    : bucket === 1 ? "còn lưng chừng, chưa đủ cơ sở để nghiêng về một phía"
    : should ? (bucket === 0 ? "nghiêng về NÊN" : "nghiêng về CHƯA NÊN lúc này")
    : bucket === 0 ? "nghiêng về CÓ" : "nghiêng về KHÔNG ở thời điểm này";
  if (arc === "mixed")
    return `${subject}trải bài ${lean}. Dù ${anchor}, lá ${tarotCard(c2.id).name.vi} vẫn nhắc bạn lưu ý đến ${readingKeyword(r, c2)}.`;
  return `${subject}trải bài ${lean}. Trong đó, ${anchor}.`;
}

function readingNarrativeVi(r: TarotReading): string {
  const kind = r.kind ?? "open";
  const q = r.question ?? "";
  const it = intentById(r.intent);
  const scene = sceneOfReading(r);
  const bank = SCENE[scene];
  const dom = DOMAIN_OF[scene];
  const sub = subjectOf(q, r.topic);
  const S =
    bank.noun && (sub === TOPIC_NOUN[r.topic] || ["jobseek", "health", "future", "self", "others"].includes(scene)) ? bank.noun : sub;
  const groups = readingGroups(r);
  const special = r.spread === "five" || r.spread === "celtic" || r.spread === "ppf";
  const pos = r.pos ?? [];
  const rough = (d: TarotDraw) => cardLean(d) < 0;
  const cardName = (d: TarotDraw) => {
    const c = tarotCard(d.id);
    return `${c.name.vi} (${c.name.en})${d.rev ? " · ngược" : ""}`;
  };
  const posName = (i: number) => (kind === "choice" ? `${i === 0 ? "A" : "B"}. Nếu chọn “${pos[i]?.vi ?? ""}”` : (pos[i]?.vi ?? ""));
  const arc = storyArc(r.cards);
  const guide = guideFor(r);
  const shape = longSpread(r);
  const out: string[] = [];

  // 1) Mở đầu ngắn — vào thẳng vấn đề, giữ nguyên câu hỏi và các chi tiết (người / việc / mốc thời gian)
  const qShow = capFirst(q.replace(/\s+/g, " ").replace(/[.!…]+$/, ""));
  const intro = `${r.context ? `${vary("ctx-nod", ["Nối tiếp chuyện mình đang nói lúc nãy —", "Vẫn mạch chuyện nãy giờ của mình —"])} ` : ""}${
    r.sober ? "Lomi trải bài cho câu hỏi này nha 🔮" : kind === "timing" && scene !== "lottery" && it?.id !== "third"
      ? "Mình sẽ đọc lá cuối để gợi một khoảng thời gian cho câu hỏi của bạn."
      : shape ? (shape === "five" ? "Mình cùng nhìn từ nguyên nhân đến bước bạn có thể làm tiếp theo." : "Mình sẽ tách điều bạn mong muốn, ảnh hưởng xung quanh và kết quả có thể xảy ra.") : guide ? guides[guide].intro : it ? vary(`intro-${it.id}`, it.intro) : vary(`open-${dom}`, [...OPEN_BY_DOMAIN[dom], ...MYSTIC_OPEN])
  } ${vary("disc", DISCLAIMER)}\nCâu hỏi: “${qShow}${/[?]$/.test(qShow) ? "" : "?"}”`;
  out.push(intro);
  const usedTails = new Set<string>();
  // 2) Từng lá: đọc THEO VỊ TRÍ (hiện trạng / trở ngại / lời khuyên / kết quả…), lá sau nối mạch lá trước
  r.cards.forEach((d, i) => {
    const c = tarotCard(d.id);
    const meaning = d.rev ? c.rev.vi : c.up.vi;
    const g = groups[i] ?? "state";
    const tpl = g === "time" ? TIME_TPL : g === "phase" ? (bank.phase ?? PHASE_TPL) : bank[g];
    const apply = fillT(tpl[rough(d) ? 1 : 0], readingKeyword(r, d), S);
    const lines = [`**🃏 ${i + 1}. ${cardName(d)} — ${posName(i)}**`];
    if (g === "time" && scene !== "lottery" && !r.sober && r.intent !== "third") {
      const w = timingWindow(d);
      out.push(`${lines[0]}\n${capFirst(readingKeyword(r, d))}. ${w.note ? capFirst(w.note) + "." : "Mốc thời gian của lá này được tính từ lúc bạn rút bài."}`);
      return;
    }
    if (kind === "choice") {
      out.push(`${lines[0]}\n${choiceLine(r, i)}`);
      return;
    }
    if (shape && g !== "time") {
      const prompt = positionPrompt(shape, i, rough(d), guide);
      out.push(`${lines[0]}\n${capFirst(readingKeyword(r, d))}. ${prompt}`);
      return;
    }
    if (guide) {
      out.push([...lines, guidedLine(r, guide, i)].join("\n"));
      return;
    }
    if (i > 0) lines.push(linkPhrase(r.cards[i - 1], d));
    // Xổ số: bỏ câu nghĩa chung của lá ("cơ hội tiền bạc… nắm lấy nha!") — dễ đọc thành hứa có tiền; chỉ giữ cách đọc theo vị trí.
    if (scene !== "lottery") lines.push(meaning);
    const dt = domainText(d, dom);
    if (dt) {
      lines.push(dt);
      // Đã có nghĩa theo lĩnh vực → chỉ thêm phần góc nhìn tâm lý / việc cụ thể (câu sau của mẫu), tránh lặp ý.
      const tail = apply.split(/(?<=[.!?])\s+/).slice(1).join(" ");
      if (g === "phase") lines.push(apply);
      else if (tail && (g === "state" || g === "action") && !usedTails.has(tail)) {
        usedTails.add(tail); // trải nhiều lá: không lặp lại cùng một câu nhận xét
        lines.push(tail);
      }
    } else lines.push(apply);
    out.push(lines.join("\n"));
  });

  // 3) 🔗 Mạch câu chuyện — một câu chuyện cho cả trải bài (áp lực → nhận ra → hành động…)
  if (shape) {
    out.push(`**🔗 Mạch câu chuyện**\n${spreadStory(r, shape)}`);
  } else if (guide) {
    out.push(`**🔗 Mạch câu chuyện**\n${guidedStory(r, guide)}`);
  } else if (r.cards.length >= 3) {
    // Trải 10 lá: kể theo trục chính (Hiện tại → Thử thách → Tương lai gần → Kết quả) cho gọn, dễ theo.
    const keyCards = r.spread === "celtic" ? [0, 1, 5, 9].map((i) => r.cards[i]) : r.cards;
    const story0 = vary(`arc-${arc}`, ARC_STORY[arc])
      .replace("{k1}", readingKeyword(r, keyCards[0]))
      .replace("{k2}", readingKeyword(r, keyCards[1]))
      .replace("{k3}", readingKeyword(r, keyCards[2]));
    // 15/10: mạch chuyện neo vào ĐÚNG chuyện người hỏi (không kể một câu chuyện chung chung); xổ số có cách kể riêng.
    const story =
      scene === "lottery" && !special
        ? lotteryStory(keyCards[0], keyCards[1], keyCards[2])
        : bank.noun && scene !== "general"
          ? `Đặt vào ${bank.noun}, ${lcFirst(story0)}`
          : story0;
    out.push(`**🔗 Mạch câu chuyện**\n${story}\n(${keyCards.map((d) => tarotCard(d.id).name.vi).join(" → ")})`);
  }

  // Tóm tắt và lần đọc đầu dùng chung vị trí, chiều lá và câu hỏi.
  const conclusion = readingConclusion(r);
  out.push(`**🔮 Kết luận**\n${conclusion}`);

  // 5) ⚠️ Điều cần lưu ý — chỉ nhắc khi thật sự có lá vướng (lá ngược mềm không tính là vướng)
  const weakest = r.cards.map((d, i) => ({ d, i, sc: cardScore(d) })).sort((a, b) => a.sc - b.sc)[0];
  if (kind !== "choice" && !guide && !shape && weakest && rough(weakest.d) && scene !== "lottery")
    out.push(
      `**⚠️ Điều cần lưu ý**\n${vary("caution", [
        "Đừng để {k} kéo bạn lại — đây là điểm cần giữ nhất trong trải bài (lá {n} ở vị trí “{p}”).",
        "Lá {n} ở vị trí “{p}” nhắc bạn cẩn thận với {k}. Nhận ra sớm thì xử lý nhẹ nhàng hơn nhiều.",
      ])
        .replace("{k}", readingKeyword(r, weakest.d))
        .replace("{n}", tarotCard(weakest.d.id).name.vi)
        .replace("{p}", posName(weakest.i).replace(VR(/^Nếu chọn “|”$/g), ""))}`,
    );

  // Không lặp lại việc cụ thể nếu kết luận đã nêu bước tiếp theo.
  if (guide) out.push(`**💡 Lời khuyên**\n${guide === "contact" ? contactStep(r) : guides[guide].step}`);
  else if (!bank.tip.some(t => conclusion.includes(t)) && !/\btra (het )?no\b/.test(fold(q)) && kind !== "choice") {
    const tip = bank.tip[arc !== "mixed" && toneTotal(r.cards) >= 1 ? 0 : 1];
    const outro = (it ? vary(`outro-${it.id}`, it.outro) : vary(`close-${dom}`, MYSTIC_CLOSE[dom])).trim();
    out.push(`**💡 Lời khuyên**\n${tip}\n“${outro}”`);
  }

  if (r.topic === "health")
    out.push("💚 Lá bài chỉ để mình thêm tinh thần thôi nha — chuyện thuốc men, khỏi hay chưa thì bác sĩ mới là người trả lời chính xác nhất.");
  if (VN(/(?<![a-z])(nhậu|rượu|bia|say)(?![a-z])/).test(fold(q))) out.push("🍻 Bài nói gì thì nói, đi nhậu nhớ uống vừa phải và đã uống thì đừng lái xe nha!");
  if (it?.invest && guide !== "capital")
    out.push("💡 Lá bài chỉ để tham khảo tinh thần thôi nha — quyết định bỏ vốn nên dựa trên số liệu thật, tìm hiểu kỹ và hỏi thêm người có kinh nghiệm.");

  return out.join("\n\n");
}

// ── 💭 Đọc tâm lý người hỏi: câu hỏi nói lên điều gì về cảm xúc của họ ──
// Dựa trên CÂU HỎI (không dựa vào lá rút ngẫu nhiên) nên hỏi lại / bói lại vẫn nhất quán, và luôn đúng trọng tâm.
function hashStr(x: string): number {
  let h = 7;
  for (let i = 0; i < x.length; i++) h = (h * 31 + x.charCodeAt(i)) >>> 0;
  return h;
}
function insightText(q: string, topic: TarotTopic, kind: TarotKind, context?: string): string {
  const f = ` ${fold(context ?? q)} `;
  const scene = sceneOf(q, topic, context);
  const has = (re: RegExp) => re.test(f);
  const h = hashStr(fold(q));
  const one = (arr: string[]) => arr[h % arr.length];
  let base: string;
  if (topic === "health" && has(VN(/ (tào lao|qua loa|không tin|không yên tâm|dở tệ|tệ quá|kham dom|kham au|nghi ngờ|sơ sài) /)))
    base = one([
      "Lomi hiểu nè — đi khám mà thấy bác sĩ làm qua loa thì ai cũng bất an, uống thuốc cũng không yên lòng. Cảm giác nghi ngờ đó là bình thường, vì bạn đang lo cho sức khoẻ của mình. Nếu vẫn không yên tâm, bạn hoàn toàn có thể đi khám thêm ở một nơi khác để có ý kiến thứ hai.",
      "Nghe là thấy bạn đang vừa mệt vừa bực rồi 🥺 Khi không tin người khám cho mình, mình sẽ cứ lấn cấn mãi. Bài chỉ giúp bạn nhẹ lòng thôi — muốn chắc ăn thì khám lại ở chỗ khác cũng là quyền của bạn nha.",
    ]);
  else if (topic === "health")
    base = one([
      "Lomi đoán bạn (hoặc người thân) đang mệt và mong mau khoẻ lắm. Lúc ốm, mình hay sốt ruột muốn biết “bao giờ mới hết” — cảm giác đó rất bình thường.",
      "Câu hỏi này cho thấy bạn đang lo cho sức khoẻ và muốn được yên tâm. Khi cơ thể chưa khoẻ, tâm trạng cũng dễ chùng xuống theo.",
    ]);
  else if (scene === "newlove")
    base = one([
      "Thất tình là một nỗi đau thật sự — có nghiên cứu còn cho thấy não xử lý nỗi đau chia tay khá giống đau thể chất. Việc bạn đã nghĩ tới chuyện có người mới cho thấy bạn đang dần muốn bước tiếp, và đó là tín hiệu tốt.",
      "Lomi đoán bạn đang vừa buồn vừa mong có ai đó ở bên. Muốn được yêu thương là nhu cầu rất bình thường — chỉ cần mình đừng vội vì cô đơn mà chọn sai người.",
    ]);
  else if (topic === "love" && has(VN(/ (người cũ|ex|quay lại|tái hợp|chia tay) /)))
    base = one([
      "Có vẻ bạn vẫn còn vương vấn chuyện cũ. Nhớ một người không có nghĩa là mình yếu đuối — chỉ là trái tim cần thêm thời gian.",
      "Lomi cảm nhận bạn đang lưng chừng giữa buông và giữ. Câu hỏi này giống như bạn muốn biết mình còn nên hy vọng không.",
    ]);
  else if (topic === "love" && has(VN(/ (nhắn tin|tỏ tình|ruru|rủ đi|hẹn|làm quen|bắt chuyện) /)))
    base = one([
      "Bạn đang muốn tiến thêm một bước nhưng còn sợ bị từ chối — nên mới muốn chắc chắn trước khi làm. Ai cũng vậy hết á.",
      "Lomi đoán bạn đã nghĩ tới chuyện này nhiều lần rồi. Phân vân lâu thường là vì mình thật sự để tâm tới người ta.",
    ]);
  else if (topic === "love")
    base = one([
      "Có một người đang chiếm khá nhiều suy nghĩ của bạn dạo này. Bạn muốn biết mối quan hệ đang đi về đâu để yên lòng hơn.",
      "Câu hỏi này cho thấy bạn đang cần cảm giác an toàn trong tình cảm — muốn biết mình có đang được trân trọng không.",
    ]);
  else if (scene === "jobseek")
    base = one([
      "Thất nghiệp là một trong những giai đoạn áp lực nhất — không chỉ chuyện tiền mà còn là cảm giác chững lại, mất phương hướng so với người khác. Nếu bạn đang thấy vậy thì hoàn toàn bình thường nha. Câu hỏi “bao giờ” cho thấy bạn đang rất mong một điểm sáng để bám vào.",
      "Lomi hiểu cảm giác mỗi ngày mở điện thoại chờ tin phản hồi mà chưa thấy gì. Giai đoạn không có việc dễ làm mình tự ti, dù thật ra đó chỉ là một khúc quanh chứ không nói lên giá trị của bạn.",
    ]);
  else if (topic === "work")
    base = one([
      "Lomi đoán công việc đang tạo cho bạn chút áp lực, và bạn muốn biết nỗ lực của mình có được đền đáp không.",
      "Có vẻ bạn đang đứng trước một thay đổi trong công việc — vừa muốn tiến lên, vừa ngại rủi ro. Cân nhắc kỹ là điều tốt.",
    ]);
  else if (topic === "money")
    base = one([
      "Chuyện tiền bạc đang làm bạn bận lòng một chút. Hỏi vậy là bạn muốn có cảm giác ổn định, an tâm hơn về tương lai.",
      "Lomi đoán bạn đang tính toán cho một kế hoạch nào đó và muốn chắc là mình đi đúng hướng.",
    ]);
  else if (topic === "travel")
    base = one([
      "Bạn đang háo hức xen lẫn hồi hộp — chuẩn bị bao nhiêu thứ rồi nên rất mong mọi chuyện suôn sẻ.",
      "Chờ kết quả giấy tờ là giai đoạn dễ sốt ruột nhất. Lomi hiểu cảm giác mỗi ngày mở điện thoại xem có tin gì chưa đó.",
    ]);
  else if (topic === "study")
    base = one([
      "Lomi đoán bạn đang chịu chút áp lực học hành, muốn biết công sức mình bỏ ra có xứng đáng không.",
      "Câu hỏi này cho thấy bạn rất có trách nhiệm với việc học — chỉ là đang hơi lo về kết quả thôi.",
    ]);
  else if (has(VN(/ (nhậu|rượu|bia|đi chơi|quẩy|tiệc) /)))
    base = one([
      "Nghe là biết bạn đang cần xả hơi một chút sau mấy ngày bận rộn rồi 😄 Muốn vui mà vẫn hơi lăn tăn nên mới hỏi bài nè.",
      "Lomi đoán trong lòng bạn đã muốn đi lắm rồi, chỉ cần thêm một cái gật đầu thôi 😄",
    ]);
  else
    base = one([
      "Lomi cảm nhận chuyện này đang nằm trong đầu bạn khá lâu rồi. Khi mình hỏi bài, thường là vì muốn có thêm chút chắc chắn.",
      "Câu hỏi này cho thấy bạn đang cần một góc nhìn khác để quyết định cho nhẹ lòng.",
    ]);
  let tail = "";
  if (kind === "timing") tail = " Chờ đợi mà chưa biết khi nào thì dễ sốt ruột lắm, nên mình xem bài để lòng nhẹ hơn nha.";
  else if (kind === "choice") tail = " Đứng giữa hai ngả thì sợ chọn sai là chuyện thường — thật ra lựa chọn nào cũng dạy mình điều gì đó.";
  else if (kind === "yesno" && has(VN(/ (nên|có nên) /))) tail = " Thường thì khi hỏi “có nên không”, trong lòng mình đã nghiêng về một phía rồi đó.";
  if (has(VN(/ (lo|sợ|buồn|mệt|chán|stress|áp lực|hoảng) /))) tail += " Lomi thấy bạn đang hơi lo — hít sâu một hơi trước đã nha 💚";
  return base + tail;
}

// Câu dẫn theo VỊ TRÍ + sắc thái lá (khi đã có chủ đề cụ thể, không ghép từ khoá của lá để tránh lạc đề
// kiểu "chuyện sức khoẻ đang vướng chi tiêu quá tay").
const ROLE_LEAD: Record<Role, [string, string]> = {
  now: ["Hiện tại khá thuận:", "Hiện tại còn chút vướng:"],
  todo: ["Điều giúp mọi thứ suôn sẻ:", "Điều cần điều chỉnh:"],
  timing: ["Về thời điểm:", "Về thời điểm, có thể cần kiên nhẫn thêm:"],
  obstacle: ["Điều cần lưu tâm:", "Điều có thể cản trở:"],
  outcome: ["Kết quả khả quan:", "Kết quả còn chút trắc trở:"],
  situation: ["Tình hình đang khá ổn:", "Tình hình đang hơi rối:"],
  challenge: ["Thử thách nhẹ thôi:", "Thử thách lớn nhất:"],
  advice: ["Lời khuyên:", "Lời khuyên:"],
  message: ["Thông điệp:", "Thông điệp:"],
  option: ["Nếu chọn “{O}” — khá ổn:", "Nếu chọn “{O}” — cần cân nhắc:"],
  clarify: ["Lá làm rõ:", "Lá làm rõ:"],
};
// Câu hỏi chung (không rõ chủ đề) — câu theo chất bài, không dùng từ khoá chuyên biệt của lá (tiền, tình…).
const GENERAL_LINE: Record<TarotSuit, [string, string, string, string]> = {
  major: ["Đây là chuyện khá quan trọng với bạn — một bước chuyển đang tới.", "Có một bài học lớn trong chuyện này, đừng vội kết luận.", "", ""],
  wands: ["Năng lượng chủ động đang cao — dám làm là có kết quả.", "Dễ hăng lúc đầu rồi nản — giữ nhịp đều đều nha.", "", ""],
  cups: ["Cảm xúc đang tích cực, làm theo trái tim là ổn.", "Cảm xúc hơi rối, lắng lòng lại một chút trước đã.", "", ""],
  swords: ["Suy nghĩ rõ ràng, quyết dứt khoát sẽ giúp bạn.", "Nghĩ nhiều dễ rối — bớt lo xa, tập trung việc trước mắt.", "", ""],
  pentacles: ["Chắc chắn, thực tế và từ từ là thắng.", "Tính toán thực tế hơn, đừng để chuyện nhỏ thành lớn.", "", ""],
};
// Câu chốt theo chủ đề — [bài thuận, bài nhiều thử thách].
const CLOSING: Record<TarotTopic, [string, string]> = {
  general: ["Cứ bình tĩnh làm theo cảm nhận của mình, mọi chuyện sẽ ổn thôi.", "Chậm lại một nhịp, suy nghĩ kỹ rồi hãy quyết nha."],
  love: ["Cứ chân thành và để mọi thứ tự nhiên, tình cảm sẽ đến đúng lúc.", "Đừng vội, cho nhau thêm thời gian và nói chuyện thật lòng nha."],
  work: ["Cứ tự tin làm tốt phần mình, cơ hội đang mở ra đó.", "Giữ bình tĩnh, làm chắc từng việc nhỏ, giai đoạn khó rồi sẽ qua."],
  money: ["Tình hình khá ổn, cứ chi tiêu có kế hoạch là yên tâm.", "Siết lại chi tiêu, tránh quyết định vội là sẽ ổn dần."],
  travel: ["Chuẩn bị hồ sơ chỉn chu rồi thả lỏng chờ tin vui nha.", "Rà lại giấy tờ thật kỹ, kiên nhẫn thêm chút là được."],
  study: ["Cứ đều đặn như vậy, kết quả sẽ xứng đáng với công sức.", "Chia nhỏ mục tiêu, nghỉ ngơi đủ rồi học tiếp, đừng tự ép mình quá."],
  health: ["Giữ tinh thần lạc quan và làm đúng lời bác sĩ dặn, mọi thứ sẽ ổn dần nha.", "Nghỉ ngơi nhiều hơn, làm đúng lời bác sĩ, và đừng ngại đi khám lại nếu chưa đỡ nha."],
};

// Nhìn chung cả trải bài sáng hay tối — để phần Tóm lại có một câu kết luận rõ ràng.
// Cùng một thước đo với phần "Trả lời nhanh" để kết luận trước sau như một.
function toneTotal(cards: TarotDraw[]): number {
  return cards.reduce((acc, d, i) => acc + cardScore(d) * (i === cards.length - 1 ? 2 : 1), 0);
}
function trendLine(cards: TarotDraw[]): string {
  const t = toneTotal(cards);
  if (t >= 3) return "Nhìn chung cả trải bài khá sáng sủa.";
  if (t >= 1) return "Nhìn chung bài nghiêng về phía thuận, chỉ cần để ý một chút.";
  if (t === 0) return "Bài có sáng có tối — kết quả phụ thuộc nhiều vào cách bạn xử lý.";
  return "Bài đang nhắc bạn chậm lại và kiên nhẫn thêm một chút.";
}

// ── Ghép lời giải: từng lá gắn với chủ đề + phần “Tóm lại” nối các lá thành một câu chuyện ──
// 09/10 — bài CHIÊM NGHIỆM (đang nói chuyện một người ốm): nghĩa gốc của vài lá có chữ "hồi phục", "chữa lành" (Bốn Kiếm: "nghỉ ngơi để
// hồi phục", Mười Kiếm ngược: "đang hồi phục sau khó khăn", Ngôi Sao: "hy vọng và chữa lành"). Ở mạch này mấy chữ đó dễ bị nghe thành
// lời đoán bệnh sẽ khỏi → đổi sang chữ chỉ nói về tinh thần. (Thấy ở test chuỗi: khoảng 1/13 lần rút trúng các lá đó.)
const SOBER_WORDS: [RegExp, string][] = [
  [VR(/nghỉ ngơi để hồi phục năng lượng/g), "nghỉ ngơi để nạp lại năng lượng"],
  [VR(/sự nghỉ ngơi, hồi phục/g), "sự nghỉ ngơi, lấy lại thăng bằng"],
  [VR(/sự hồi phục sau khó khăn/g), "việc đứng dậy sau khó khăn"],
  [VR(/đang hồi phục sau/g), "đang đứng dậy sau"],
  [VR(/hồi phục/g), "lấy lại thăng bằng"],
  [VR(/sự chữa lành/g), "sự xoa dịu"],
  [VR(/chữa lành/g), "xoa dịu"],
  [VR(/mau khoẻ|mau khỏe/g), "vững lòng"],
];
const soberText = (r: TarotReading, text: string) => (r.sober ? SOBER_WORDS.reduce((x, [re, to]) => x.replace(re, to), text) : text);
export function readingText(r: TarotReading, lang: L): string {
  const text = readingTextRaw(r, lang);
  return lang !== "en" ? soberText(r, text) : text;
}
function readingTextRaw(r: TarotReading, lang: L): string {
  const en = lang === "en";
  // Tiếng Việt, có câu hỏi, trải 2–3 lá → lời giải kiểu kể chuyện (nghĩa lá → áp vào câu hỏi → tóm lại).
  if (!en && r.question && r.cards.length >= 2) return readingNarrativeVi(r);
  // Lá bài hôm nay (1 lá, không câu hỏi) → bản giải CHI TIẾT theo từng mặt, khác với popup (chỉ có nghĩa ngắn).
  if (r.original && !r.question && r.cards.length === 1) {
    const d = r.cards[0];
    const card = tarotCard(d.id);
    const meaning = d.rev ? card.rev : card.up;
    return en ? "Clarifier — " + card.name.en + (d.rev ? " (reversed)" : "") + "\n\n" + meaning.en
      : "Lá làm rõ cho thông điệp hôm nay — **" + card.name.vi + "** (" + (d.rev ? "ngược" : "xuôi") + ")\n\n" + meaning.vi;
  }
  if (!en && !r.question && r.cards.length === 1) return dailyDetailVi(r.cards[0]);
  if (!en && r.original && r.cards.length === 1) {
    const base = r.original;
    const key = guideFor(base);
    if (key) {
      const d = r.cards[0];
      const label = tarotCard(d.id).name.vi + (d.rev ? " · ngược" : "");
      const prompt = (key === "contact" || key === "confess") && contactDecision(base) === "stop"
        ? contactStep(base) : guides[key].prompts[2][cardLean(d) < 0 ? 1 : 0];
      return `Lá làm rõ cho “${base.question}” — **${label}**\n${capFirst(readingKeyword(base, d))}. ${prompt}\n\nLá bổ sung chỉ gợi thêm một góc nhìn cho trải bài ban đầu.`;
    }
  }
  const kind = r.kind ?? "open";
  const q = r.question ?? "";
  const clar = r.cards.length === 1 && !!q;
  const pos = r.pos ?? TAROT_SPREADS.find((s) => s.id === r.spread)?.pos ?? [];
  const nums = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "⑩"];
  const S = en ? "this" : q ? subjectOf(q, r.topic) : TOPIC_NOUN[r.topic];
  // Một lá cho một câu hỏi (không phải lá "rút thêm"): lời mở đầu và vai của lá khác với lá làm rõ.
  const single = clar && r.pos?.[0]?.vi === ONE_POS;
  const singleGuide = single && !en ? guideFor(r) : undefined;
  const roles: Role[] = single ? ["situation"] : clar ? ["clarify"] : kind === "choice" ? ["option", "option"] : ROLES[kind as Exclude<TarotKind, "choice">];
  const out: string[] = [];

  // Mở đầu
  if (!q) out.push(en ? pick(["Here's today's message for you ✨", "Lomi drew today's card for you 🔮"]) : pick(["Thông điệp hôm nay của bạn nè ✨", "Lá bài hôm nay Lomi rút cho bạn đây 🔮"]));
  else if (single) out.push(en ? `One card for “${q}”:` : `Lomi rút 1 lá cho câu hỏi “${q.replace(/[?？\s]+$/u, "")}” nè 🔮 Xem để tham khảo thôi nha, quyết định vẫn là của bạn.`);
  else if (clar) out.push(en ? `One more card to clarify “${q}”:` : `Lomi rút thêm 1 lá để làm rõ ${S} nè:`);
  else {
    const [vi, enI] = TOPIC_INTRO[r.topic];
    out.push(`${pick(en ? enI : vi)}\n${en ? "Your question" : "Câu hỏi của bạn"}: “${q}”`);
  }

  // 💭 Lomi đọc tâm lý qua câu hỏi (trước khi vào bài).
  if (q && !clar && !en) out.push(`💭 ${insightText(q, r.topic, kind, r.context)}`);
  // Trả lời thẳng câu hỏi NGAY SAU phần mở đầu (người hỏi muốn biết kết quả trước, chi tiết từng lá sau).
  const ansAt = out.length;
  const usedLines = new Set<string>();
  // Từng lá
  r.cards.forEach((d, i) => {
    const c = tarotCard(d.id);
    const name = en ? c.name.en : `${c.name.vi} (${c.name.en})`;
    const orient = d.rev ? (en ? " · reversed" : " · ngược") : "";
    const label = pos[i] ? (en ? pos[i].en : pos[i].vi) : "";
    const head = r.cards.length > 1 ? `${nums[i]} ${kind === "choice" ? (en ? "Option" : "Lựa chọn") + ` “${label}”` : label} — ${name}${orient}` : `${name}${orient}`;
    const meaning = en ? (d.rev ? c.rev.en : c.up.en) : d.rev ? c.rev.vi : c.up.vi;
    // Câu dẫn đã nói ý chính của lá → chỉ giữ phần lời nhắn phía sau của nghĩa lá, tránh lặp ý.
    const rest = meaning.split(/(?<=[.!?])\s+/).slice(1).join(" ");
    // Có chủ đề cụ thể → nối lá với chủ đề ("Về sức khoẻ, …") thay cho lời nhắn chung chung của lá.
    const role = roles[i] ?? "situation";
    const tl = r.topic !== "general" ? TOPIC_LINE[c.suit][r.topic] : GENERAL_LINE[c.suit];
    // Lá "nặng" theo nghĩa (vd Toà Tháp xuôi) cũng tính là thử thách, dù không ngược.
    const rough = hard(d) || cardScore(d) < 0;
    const apply = en ? "" : rough ? tl[1] : tl[0];
    if (singleGuide) {
      out.push(`${head}\n${capFirst(readingKeyword(r, d))}. ${guides[singleGuide].prompts[2][cardLean(d) < 0 ? 1 : 0]}`);
    } else if (!en && q && !clar) {
      // Trùng câu (2 lá cùng chất) → dùng câu đầu của nghĩa lá để vẫn có ý riêng.
      const own = meaning.split(/(?<=[.!?])\s+/)[0];
      const line = usedLines.has(apply) ? own : apply;
      usedLines.add(line);
      const lead = ROLE_LEAD[role][rough ? 1 : 0].replace("{O}", label);
      out.push(`${head}\n${lead} ${line}`);
    } else out.push(`${head}\n${frame(role, d, S, en, label)}${rest ? ` ${rest}` : ""}`);
  });

  // Trả lời thẳng câu hỏi + tóm lại
  const [c1, c2, c3] = r.cards;
  const nowPart = (d: TarotDraw) => (en ? (hard(d) ? `is tangled in ${kw(d, en)}` : `carries ${kw(d, en)}`) : hard(d) ? `đang hơi vướng ${kw(d, en)}` : `đang có ${kw(d, en)}`);
  const goPart = (d: TarotDraw) => (en ? (hard(d) ? `let go of ${kw(d, en)}` : `lean into ${kw(d, en)}`) : hard(d) ? `gỡ bỏ ${kw(d, en)}` : `để tâm tới ${kw(d, en)}`);
  const lastCard = r.cards[r.cards.length - 1];
  // Mỗi lá đã có câu theo chủ đề → phần Tóm lại chốt bằng nhận định chung của cả trải bài.
  const topicLine = () => (en || r.cards.length < 3 ? "" : ` ${trendLine(r.cards)}`);
  const topicSummary = () => {
    if (en || r.cards.length < 3) return null;
    const good = toneTotal(r.cards) >= 1;
    return `🌿 Tóm lại: ${trendLine(r.cards)} ${CLOSING[r.topic][good ? 0 : 1]}`;
  };
  if (clar && !en && single) {
    out.push(`**🔮 Kết luận**\n${readingConclusion(r)}`);
    if (singleGuide) out.push(`**💡 Lời khuyên**\n${singleGuide === "contact" ? contactStep(r) : guides[singleGuide].step}`);
  } else if (clar) {
    const sc = cardScore(c1);
    out.push(
      en
        ? `🔎 This card ${sc > 0 ? "tips things toward the bright side" : sc < 0 ? "asks you to be careful and patient" : "says it's still open — your next step decides"}.`
        : `🔎 Lá này ${sc > 0 ? `kéo ${S} nghiêng về phía tích cực hơn` : sc < 0 ? "nhắc bạn cẩn thận và kiên nhẫn thêm chút" : "cho thấy mọi chuyện còn để ngỏ — bước tiếp theo của bạn sẽ quyết định"}.`,
    );
  } else if (kind === "timing" && c3) {
    out.splice(ansAt, 0, `⏳ ${en ? "Timing" : "Trả lời nhanh"}: ${timingPhrase(c3, en)}`);
    out.push(topicSummary() ?? `🌿 ${en ? "In short" : "Tóm lại"}: ${en ? `This ${nowPart(c1)}; to move it forward, ${goPart(c2)}.` : `${capFirst(S)} ${nowPart(c1)}. Muốn mọi thứ thuận lợi thì hãy ${goPart(c2)} nha.`}${topicLine()}`);
  } else if (kind === "yesno" && c3) {
    const should = VN(/(?<![a-z])(nên|should)(?![a-z])/).test(fold(q));
    const ans = en
      ? yesnoPhrase(r.cards, en)
      : r.topic === "health"
        ? healthAnswer(r.cards)
        : yesnoAnswer(r.cards, S, should);
    out.splice(ansAt, 0, `🔎 ${en ? "The cards' answer" : "Trả lời nhanh"}: ${ans}`);
    out.push(topicSummary() ?? `🌿 ${en ? "In short" : "Tóm lại"}: ${en ? `This ${nowPart(c1)}; the key thing to watch is ${kw(c2, en)}.` : `${capFirst(S)} ${nowPart(c1)}, điều cần để ý nhất là ${kw(c2, en)}, và kết quả ${hard(c3) ? "có thể còn vướng" : "nghiêng về"} ${kw(c3, en)}.`}${topicLine()}`);
  } else if (kind === "choice" && r.pos && c2) {
    const [a, b] = [cardScore(c1), cardScore(c2)];
    const [na, nb] = r.pos.map((p) => (en ? p.en : p.vi));
    const win = a >= b ? c1 : c2;
    out.splice(
      ansAt,
      0,
      `⚖️ ${
        a === b
          ? en
            ? "Both paths have their own merits — pick the one that makes your heart feel lighter."
            : "Cả hai đều có cái hay riêng — chọn cái khiến lòng bạn thấy nhẹ nhõm nhất nha."
          : en
            ? `The cards lean toward “${a > b ? na : nb}” — that path carries ${kw(win, en)}.`
            : `Lá bài nghiêng về “${a > b ? na : nb}” hơn — bên đó mang năng lượng của ${kw(win, en)}.`
      }`,
    );
  } else if (kind === "open" && c3) {
    out.push(
      topicSummary() ??
      `🌿 ${en ? "In short" : "Tóm lại"}: ${
        en ? `This ${nowPart(c1)}, the challenge is ${kw(c2, en)}, and the advice is to ${goPart(c3)}.` : `${capFirst(S)} ${nowPart(c1)}; thử thách là ${kw(c2, en)}, và bài khuyên bạn ${goPart(c3)}.`
      }${topicLine()}`,
    );
    const majors = r.cards.filter((d) => tarotCard(d.id).suit === "major").length;
    if (majors >= 2)
      out.push(en ? "✨ Several Major Arcana showed up — this is a meaningful phase." : "✨ Có nhiều lá Ẩn Chính xuất hiện — đây là giai đoạn khá quan trọng với bạn đó.");
  }

  if (VN(/(?<![a-z])(sức khỏe|bệnh|mang thai|có bầu|health|sick|pregnan)/).test(fold(q)))
    out.push(
      en
        ? "💚 For anything health-related, please check with a doctor too."
        : "💚 Lá bài chỉ để mình thêm tinh thần thôi nha — chuyện thuốc men, khỏi hay chưa thì bác sĩ mới là người trả lời chính xác nhất.",
    );
  if (VN(/(?<![a-z])(nhậu|rượu|bia|say|drink|beer)(?![a-z])/).test(fold(q)))
    out.push(en ? "🍻 Whatever the cards say: drink in moderation, and never drive after drinking!" : "🍻 Bài nói gì thì nói, đi nhậu nhớ uống vừa phải và đã uống thì đừng lái xe nha!");

  // Lời khuyên hành động (bỏ qua với kiểu hỏi chung — lá thứ 3 đã là lời khuyên)
  // Có chủ đề cụ thể thì phần Tóm lại đã có lời khuyên hợp chủ đề → bỏ lời khuyên chung theo chất bài.
  if (!q || en) {
    const adviceCard = kind === "choice" && r.cards.length === 2 ? (cardScore(c1) >= cardScore(c2) ? c1 : c2) : lastCard;
    const adv = ADVICE[tarotCard(adviceCard.id).suit];
    out.push(`💡 ${en ? "Advice" : "Lời khuyên"}: ${en ? (adviceCard.rev ? adv[3] : adv[2]) : adviceCard.rev ? adv[1] : adv[0]}`);
  }

  if (q && (!clar || single))
    out.push(en ? "Want more clarity? Type “one more card” and Lomi will draw another 🔮" : "Muốn rõ hơn thì gõ “rút thêm” để Lomi rút thêm 1 lá nha 🔮");
  else
    out.push(
      en
        ? pick(["Hope this helps you see things a little more gently 🌿", "Wishing you a lovely day 💚"])
        : pick(["Mong là lá bài giúp bạn nhìn mọi thứ nhẹ nhàng hơn nha 🌿", "Chúc bạn một ngày thật xinh 💚", "Muốn hỏi gì nữa thì cứ gõ cho Lomi nha 🔮"]),
    );
  return out.join("\n\n");
}

/** Câu gửi Lomi AI khi người dùng muốn giải sâu hơn (chỉ Membership). */
export function readingAiPrompt(r: TarotReading, lang: L): string {
  const en = lang === "en";
  const pos = r.pos ?? TAROT_SPREADS.find((s) => s.id === r.spread)?.pos ?? [];
  const list = r.cards
    .map((d, i) => {
      const c = tarotCard(d.id);
      const p = pos[i] ? `${en ? pos[i].en : pos[i].vi}: ` : "";
      return `${p}${c.name.en}${d.rev ? (en ? " (reversed)" : " (ngược)") : ""}`;
    })
    .join("; ");
  const about = r.question ? (en ? `for the question “${r.question}”` : `cho câu hỏi “${r.question}”`) : en ? "for today's message" : "xem thông điệp hôm nay";
  return en
    ? `I did a tarot reading ${about} — ${list}. Please give me a deeper, friendly interpretation.`
    : `Mình vừa bói tarot ${about} — ${list}. Giải sâu hơn giúp mình nha.`;
}

// ── Lời Lomi hỏi lại khi người dùng chỉ gõ "bói tarot" ──
export const TAROT_ASK: T2 = {
  vi: "Okie, Lomi xáo bài nè 🔮 Bạn muốn hỏi bài điều gì? Chọn một chủ đề bên dưới, hoặc gõ tự nhiên như đang tâm sự — ví dụ “Khi nào mình có việc mới?”, “Người ấy nghĩ gì về mình?” hay “Ở lại hay đi?”. Muốn xem sâu hơn thì chọn trải 5 lá hoặc Celtic Cross 10 lá nha 😊",
  en: "Okay, Lomi's shuffling 🔮 What would you like to ask the cards? Just type it naturally — e.g. “When will I get a new job?”, “Should I text them?” or “Da Lat or Nha Trang?”. For a general message for today, just type “today” 😊",
};
export const TAROT_SUGGEST: T2[] = [
  { vi: "❤️ Tình yêu", en: "How will my love life go?" },
  { vi: "💼 Công việc", en: "How will work go this month?" },
  { vi: "💰 Tài chính", en: "Today's message" },
  { vi: "🌙 Bản thân", en: "" },
  { vi: "🔮 Tương lai gần", en: "" },
  { vi: "👤 Một người cụ thể", en: "" },
  { vi: "🃏 Trải 5 lá", en: "" },
  { vi: "🌟 Celtic Cross 10 lá", en: "" },
  { vi: "Thông điệp hôm nay", en: "" },
];
// Chế độ bói (30/09 r11): bấm chủ đề → Lomi bói luôn bằng câu hỏi mẫu; chọn trải 5/10 lá → Lomi hỏi câu hỏi rồi trải.
export const TAROT_MODE: Record<string, { q?: string; ask?: string; quick?: string[]; spread?: "five" | "celtic" }> = {
  "❤️ Tình yêu": { q: "Tình cảm của mình thời gian tới thế nào?" },
  "💼 Công việc": { q: "Sự nghiệp của mình thời gian tới thay đổi thế nào?" },
  "💰 Tài chính": { q: "Tài chính vài tháng tới thế nào?" },
  "🌙 Bản thân": { q: "Mình nên tập trung vào điều gì?" },
  "🔮 Tương lai gần": { q: "Tháng tới có chuyện gì đáng chú ý?" },
  "👤 Một người cụ thể": {
    ask: "Bạn muốn hỏi bài điều gì về người đó nè? 👤 Gõ tự nhiên nha, hoặc chọn một câu bên dưới:",
    quick: ["Người ấy nghĩ gì về mình?", "Người đó có ý định gì?", "Mối quan hệ giữa mình và người đó sẽ thay đổi ra sao?", "Người ấy có tình cảm với mình không?"],
  },
  "🃏 Trải 5 lá": {
    spread: "five",
    ask: "Okie, trải 5 lá phân tích sâu nha 🃏 (Hiện tại · Nguyên nhân · Điều ẩn giấu · Lời khuyên · Kết quả). Giờ bạn gõ câu hỏi muốn xem nè:",
  },
  "🌟 Celtic Cross 10 lá": {
    spread: "celtic",
    ask: "Celtic Cross — trải bài chuyên sâu 10 lá 🌟, hợp với chuyện lớn cần nhìn toàn cảnh. Bạn gõ câu hỏi muốn xem nha:",
  },
};
export const TAROT_CANCEL: T2 = {
  vi: "Okie, lúc nào muốn bói thì gọi Lomi nha 😊",
  en: "Okay! Call Lomi whenever you want a reading 😊",
};

// ─────────────────────────────────────────────────────────────────────────────
// LÁ BÀI HÔM NAY (30/09 r9, theo ý Kir): mỗi người 1 lá CỐ ĐỊNH trong ngày (tính từ id người dùng + ngày),
// mở Lomi lần đầu trong ngày thì hiện popup kèm lời chúc; hỏi "bói một lá cho hôm nay" cũng ra đúng lá này.
// ─────────────────────────────────────────────────────────────────────────────
export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function fnv(x: string): number {
  let h = 2166136261;
  for (let i = 0; i < x.length; i++) {
    h ^= x.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
export function dailyDraw(uid: string, d = new Date()): TarotDraw {
  const h = fnv(`${uid}|${dayKey(d)}`);
  return { id: h % TAROT_DECK_SIZE, rev: (h >>> 11) % 10 < 3 }; // ~30% lá ngược cho ngày mới nhẹ nhàng
}
const WISH_GOOD = [
  "Chúc bạn một ngày thật thuận lợi, gặp toàn người dễ thương và chuyện vui bất ngờ ✨",
  "Hôm nay là ngày đẹp để bắt đầu một điều nhỏ mà bạn ấp ủ lâu rồi — cứ mạnh dạn nha 🌿",
  "Chúc bạn làm gì cũng suôn sẻ, về nhà với nụ cười thật tươi 😊",
  "Năng lượng hôm nay đang đứng về phía bạn — tận hưởng từng khoảnh khắc nhé 🌤️",
  "Chúc bạn một ngày nhiều may mắn, ăn ngon, ngủ yên và có ai đó làm bạn cười 💚",
  "Mong hôm nay mọi nỗ lực của bạn đều được đền đáp xứng đáng ✨",
];
const WISH_SOFT = [
  "Hôm nay cứ đi chậm một chút cũng được — chăm sóc bản thân trước đã nha 💚",
  "Nếu có gì chưa như ý, hít một hơi thật sâu — mọi chuyện rồi sẽ ổn thôi 🌿",
  "Chúc bạn đủ bình tĩnh để vượt qua mọi thứ, và đủ dịu dàng với chính mình 🤍",
  "Một ngày chưa hoàn hảo vẫn có thể là một ngày đáng nhớ — Lomi tin bạn làm được ✨",
  "Hôm nay nhớ uống đủ nước, ăn đủ bữa, và đừng quên mỉm cười nha 😊",
  "Chúc bạn tìm được một khoảnh khắc bình yên nho nhỏ giữa ngày bận rộn 🌙",
];
export function dailyMessage(uid: string, d = new Date()): { draw: TarotDraw; name: string; meaning: string; wish: string } {
  const draw = dailyDraw(uid, d);
  const c = tarotCard(draw.id);
  const soft = draw.rev ? hard(draw) : hard(draw) || cardScore(draw) < 0;
  const h = fnv(`${dayKey(d)}|${uid}|wish`);
  const list = soft ? WISH_SOFT : WISH_GOOD;
  return { draw, name: c.name.vi, meaning: draw.rev ? c.rev.vi : c.up.vi, wish: list[h % list.length] };
}

/** Chủ đề của câu hỏi (để biết có nên ghép thêm hoàn cảnh Lomi nhớ vào ngữ cảnh bói không). */
export function questionTopic(q: string): TarotTopic {
  return detectTopic(fold(q));
}


// ── Giải chi tiết lá hôm nay (30/09 r10, theo ý Kir: popup đã có nghĩa ngắn → bấm "Xem giải chi tiết"
// phải ra nội dung sâu hơn: từng mặt tình cảm / công việc / tiền / sức khoẻ + gợi ý may mắn trong ngày). ──
const LUCKY_COLOR: Record<TarotSuit, string[]> = {
  wands: ["đỏ", "cam", "vàng nắng"],
  cups: ["xanh dương", "bạc", "xanh ngọc"],
  swords: ["trắng", "xám bạc", "vàng nhạt"],
  pentacles: ["xanh lá", "nâu đất", "vàng đồng"],
  major: ["tím", "vàng kim", "xanh ngọc", "hồng pastel", "trắng ngà"],
};
const DAILY_OPEN = [
  "Lomi đã thắp nến và lật lá bài của bạn hôm nay 🕯️",
  "Quả cầu pha lê vừa sáng lên — đây là lá bài dẫn đường cho bạn hôm nay 🔮",
  "Lá bài hôm nay đã chọn bạn rồi nè ✨",
];
const DAILY_CLOSE = [
  "Chúc bạn một ngày thật xinh — có gì cứ quay lại kể Lomi nghe nha 💚",
  "Bài chỉ gợi đường, còn bước đi là của bạn. Chúc hôm nay thật nhiều điều dễ thương 🌙",
  "Nhớ mỉm cười nhiều hơn hôm qua một chút nha — năng lượng tốt sẽ tự tìm đến 🌿",
];
export function dailyDetailVi(d: TarotDraw, day = new Date()): string {
  const c = tarotCard(d.id);
  const rough = d.rev ? hard(d) : hard(d) || cardScore(d) < 0;
  const j = d.rev ? 1 : 0;
  const career = c.suit === "major" ? MAJOR_DOMAIN[d.id][j] : MINOR_DOMAIN[c.suit][(d.id - 22) % 14][j];
  const love = c.suit === "major" ? MAJOR_DOMAIN[d.id][2 + j] : MINOR_DOMAIN[c.suit][(d.id - 22) % 14][2 + j];
  const tl = TOPIC_LINE[c.suit];
  const money = rough ? tl.money[1] : tl.money[0];
  const health = rough ? tl.health[1] : tl.health[0];
  const h = fnv(`${dayKey(day)}|${d.id}`);
  const colors = LUCKY_COLOR[c.suit];
  const num = c.suit === "major" ? (d.id % 9) + 1 : ((d.id - 22) % 14) + 1;
  const hour = 7 + (h % 12);
  const adv = ADVICE[c.suit][rough ? 1 : 0];
  const strip = (x: string) => x.replace(VR(/^(Về công việc|Trong công việc|Trong tình cảm|Về tình cảm),\s*/i), "");
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  return [
    `${DAILY_OPEN[h % DAILY_OPEN.length]}\n**${c.name.vi} (${c.name.en})**${d.rev ? " · ngược" : ""}\n${d.rev ? c.rev.vi : c.up.vi}`,
    `Năng lượng chủ đạo hôm nay là ${kw(d, false)}. ${rough ? "Hôm nay có thể có vài chuyện chưa như ý — cứ đi chậm, giữ bình tĩnh là qua." : "Một ngày khá thuận để bạn làm điều mình muốn."}`,
    `**💞 Tình cảm:** ${cap(strip(love))}\n**💼 Công việc:** ${cap(strip(career))}\n**💰 Tiền bạc:** ${money}\n**🌿 Sức khoẻ & tinh thần:** ${health}`,
    `**✨ May mắn hôm nay:** màu ${colors[h % colors.length]} · con số ${num} · giờ đẹp khoảng ${hour}h–${hour + 1}h`,
    `**💡 Lời khuyên:** ${adv}`,
    `${DAILY_CLOSE[(h >>> 4) % DAILY_CLOSE.length]}\nMuốn xem kỹ hơn từng buổi thì bấm “Bói 3 lá cho hôm nay” nha 🔮`,
  ].join("\n\n");
}

// ── 11/10 — HỎI NỐI VỀ CHÍNH TRẢI BÀI VỪA RÚT (không rút bài mới). Dùng lại đúng cách chấm điểm của phần giải bài ở trên. ──
/** Nhắc lại KẾT LUẬN của trải bài theo đúng câu hỏi gốc ("vậy là chọn A hả?", "tóm lại là sao?"). */
export function readingRecap(r: TarotReading, short = false): string {
  return soberText(r, readingRecapRaw(r, short));
}
function readingRecapRaw(r: TarotReading, short = false): string {
  const base = r.original ?? r;
  const verdict = readingConclusion(base);
  if (short) return `Lomi vừa tóm lại đó 🔮 ${verdict}`;
  const extra = r.original ? `\nLá bổ sung ${tarotCard(r.cards[0].id).name.vi} gợi thêm ${readingKeyword(base, r.cards[0])}.` : "";
  return `Trải bài vừa rồi nói gọn lại là vầy 🔮\n\n${verdict}${extra}\n\nBài chỉ là một góc nhìn để tham khảo — quyết định vẫn là của bạn nha.`;
}
/** Giải riêng MỘT lá trong trải bài vừa rút (i tính từ 0) theo đúng vị trí của nó và câu hỏi gốc. */
export function readingCardAt(r: TarotReading, i: number): string | null {
  const x = readingCardAtRaw(r, i);
  return x === null ? null : soberText(r, x);
}
function readingCardAtRaw(r: TarotReading, i: number): string | null {
  const d = r.cards[i];
  if (!d) return null;
  const c = tarotCard(d.id);
  const pos = r.pos?.[i]?.vi;
  const q = (r.question ?? "").replace(/[?？\s]+$/u, "");
  const sc = cardScore(d);
  const guide = guideFor(r);
  const shape = longSpread(r);
  return [
    `Lá thứ ${i + 1}${pos ? ` nằm ở vị trí **${r.kind === "choice" ? `Nếu chọn “${pos}”` : pos}**` : ""}: **${c.name.vi}** (${c.name.en})${d.rev ? " — ra ngược" : " — ra xuôi"} 🔮`,
    `Nghĩa chung của lá: ${d.rev ? c.rev.vi : c.up.vi}`,
    r.kind === "choice" ? choiceLine(r, i) : r.kind === "timing" && i === timingIndex(r) ? readingConclusion(r)
      : shape ? positionPrompt(shape, i, cardLean(d) < 0, guide)
      : guide ? guides[guide].prompts[r.cards.length === 1 ? 2 : i][cardLean(d) < 0 ? 1 : 0] : `${q ? `Đặt vào câu hỏi “${q}”: ` : ""}${sc > 0 ? "ở vị trí này lá bài là một tín hiệu thuận." : sc < 0 ? "ở vị trí này lá bài là lời nhắc cẩn thận, chưa phải lúc vội." : "ở vị trí này lá bài để ngỏ — còn tuỳ bước tiếp theo của bạn."}`,
  ].join("\n\n");
}

// Chỉ áp dụng khi có trải được tham chiếu. “Lá sau” là vị trí kế tiếp,
// khác với “rút thêm” và không làm thay đổi danh sách lá của trải gốc.
const ordinals: Record<string, number> = {
  nhat: 1, mot: 1, hai: 2, ba: 3, tu: 4, bon: 4, nam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10,
};
function readingIndex(label: string, size: number) {
  if (/^dau(?: tien)?$/.test(label)) return 0;
  if (/^cuoi(?: cung)?$/.test(label)) return size - 1;
  const number = label.replace(/^(?:thu|so) /, "");
  return (ordinals[number] ?? Number(number)) - 1;
}
export type SpreadPrompt = "position" | "connect" | "scope" | "extra";

// Trạng thái nằm trên lượt hỏi, không lưu vào trải bài lâu dài.
function spreadPrompt(r: TarotReading, tarotPrompt: SpreadPrompt, content: string) {
  const base = r.original ?? r;
  const choices = base.cards.map((_, i) => "Lá thứ " + (i + 1));
  const quick = tarotPrompt === "extra" ? ["Có, rút thêm", "Không cần"]
    : tarotPrompt === "scope" ? ["Cả trải", ...choices.slice(0, 3)] : choices.slice(0, 5);
  return { content, tarotRef: r, tarotPrompt, quick };
}

export function answerSpreadPrompt(r: TarotReading, prompt: SpreadPrompt, input: string) {
  const t = input.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()
    .replace(/^(?:dạ |vâng |mình chọn |em chọn |cho mình |xem )+/, "").replace(/(?: ạ| nhé| nha| đi| thôi)$/, "");
  if (prompt === "extra") {
    if (/^(?:có|được|đồng ý|có rút thêm|rút thêm|có rút thêm một lá)$/.test(t)) return "draw";
    if (/^(?:không|không cần|khỏi|không rút thêm)$/.test(t))
      return { content: "Mình giữ nguyên trải vừa rồi nhé.", tarotRef: r, quick: ["Tóm lại là sao?"] };
    return;
  }
  if (prompt === "scope" && /^(?:cả trải|cả bài|tất cả|toàn bộ|hết|trải gốc)$/.test(t))
    return { content: readingRecap(r), tarotRef: { ...r, focusedIndices: [] }, quick: tarotFollowUps(r) };
  const label = t.match(/^(?:lá |vị trí )?(?:(?:số|thứ) )?(\d{1,2}|một|nhất|hai|ba|bốn|tư|năm|sáu|bảy|tám|chín|mười|đầu tiên|đầu|cuối cùng|cuối)$/)?.[1];
  if (!label) return;
  const base = r.original ?? r;
  const i = readingIndex(normalizeVi(label), base.cards.length);
  const content = readingCardAt(base, i);
  if (!content) return spreadPrompt(r, prompt, "Trải gốc có " + base.cards.length + " lá. Bạn chọn lại số thứ tự nhé.");
  const link = prompt === "connect" ? "\n\n" + readingConclusion(base) : "";
  return { content: content + link, tarotRef: { ...r, focusedIndices: [i] }, quick: ["Nếu ngược thì sao?", "Tóm lại là sao?"] };
}

function inspectSpread(r: TarotReading, n: string) {
  const base = r.original ?? r;
  const count = base.cards.length;
  const selected = r.focusedIndices ?? [];
  const reply = (content: string, indices: number[] = selected) => ({
    content: soberText(base, content), tarotRef: { ...r, focusedIndices: indices },
    quick: ["Nếu ngược thì sao?", "Tóm lại là sao?"],
  });
  const bounds = () => spreadPrompt(r, "position", "Trải gốc có " + count + " lá. Bạn muốn xem vị trí nào từ 1 đến " + count + "?");
  const show = (i: number) => {
    const detail = readingCardAt(base, i);
    return detail ? reply(detail, [i]) : bounds();
  };
  if (count % 2 === 0 && /^la (?:o )?giua(?: noi gi| co y nghia gi| nghia la gi)?$/.test(n)) {
    const mid = count / 2;
    const prompt = spreadPrompt(r, "position", "Trải này có " + count + " lá. Bạn muốn hỏi lá thứ " + mid + " hay lá thứ " + (mid + 1) + "?");
    return { ...prompt, quick: ["Lá thứ " + mid, "Lá thứ " + (mid + 1)] };
  }
  const requested = n.match(/^la (?:bai )?(?:so |thu )?(\d+|nhat|mot|hai|ba|tu|bon|nam|sau|bay|tam|chin|muoi)(?: noi gi| co y nghia gi| nghia la gi)?$/);
  if (requested && !base.cards[readingIndex(requested[1], count)])
    return spreadPrompt(r, "position", "Trải gốc chỉ có " + count + " lá. Bạn chọn lại số thứ tự nhé.");
  const relative = n.match(/^(?:con |xem |giai thich )?la (ke tiep|tiep theo|ke sau|sau do|truoc do|phia truoc|lien truoc)(?: thi sao| noi gi| co y nghia gi)?$/);
  if (relative) {
    if (selected.length !== 1) return spreadPrompt(r, "position", "Chưa rõ lá liền kề bạn muốn xem. Bạn cho mình số thứ tự của lá cần giải nhé.");
    return show(selected[0] + (relative[1].includes("truoc") ? -1 : 1));
  }
  const amended = n.match(/^(?:(?:y (?:minh|em|anh|toi) la|(?:minh|em|anh|toi) (?:muon )?hoi) )?la (.+?) (?:chu khong phai|thay vi) la (.+)$/);
  if (amended && Number.isInteger(readingIndex(amended[2], count))) {
    const index = readingIndex(amended[1], count);
    if (Number.isInteger(index)) return show(index);
  }
  const correction = n.match(/^(?:a |minh |em |toi )*(?:y (?:minh|em|anh|toi) la|nham|noi nham|hoi nham|phai la|khong phai la .+? ma la) (?:la )?((?:thu |so )?(?:\d+|nhat|mot|hai|ba|tu|bon|nam|sau|bay|tam|chin|muoi)|dau(?: tien)?|cuoi(?: cung)?)(?: co| moi dung)?$/);
  if (correction) return show(readingIndex(correction[1], count));
  if (/^la nao (?:la |cho |dua ra |tuong ung voi )?(?:loi khuyen|huong hanh dong)$/.test(n)) {
    if (base.sober || ["health", "lottery"].includes(sceneOfReading(base))) return reply(readingRecap(r));
    const action = readingGroups(base).lastIndexOf("action");
    if (action >= 0 && action < count) return show(action);
    return reply("Trải này không có vị trí lời khuyên riêng. " + readingNextStep(base));
  }
  if (base.sober || ["health","lottery"].includes(sceneOfReading(base))) return;
  const line = (i: number) => {
    const d = base.cards[i];
    const pos = base.pos?.[i]?.vi;
    return "Lá thứ " + (i + 1) + (pos ? " — " + pos : "") + ": **" + tarotCard(d.id).name.vi + "** (" +
      (d.rev ? "ngược" : "xuôi") + ") gợi " + readingKeyword(base, d) + ".";
  };
  if (/^(?:tom tat|tom gon|giai thich ngan gon|noi ngan gon)(?: y nghia)? (?:cua )?(?:tung|moi) la(?: bai)?$/.test(n))
    return reply(base.cards.map((_, i) => line(i)).join("\n") + "\n\n" + readingRecap(r), []);
  const relate = n.match(/^la (?:nay|do|vua roi) (?:co )?(?:lien quan gi den|lien he the nao voi|noi gi ve) (?:chuyen )?(.+?)$/);
  if (relate && (["cau hoi", "cau hoi goc", "cau hoi cua minh"].includes(relate[1]) ||
      normalizeVi(base.question ?? "").includes(relate[1]))) {
    const i = count === 1 ? 0 : selected.length === 1 ? selected[0] : -1;
    if (!base.cards[i]) return spreadPrompt(r, "connect", "Bạn muốn liên hệ lá thứ mấy với câu hỏi gốc?");
    return reply(line(i) + "\n\n" + readingConclusion(base), [i]);
  }
  // Cho phép hỏi theo một nhóm liên tiếp mà không rút thêm lá.
  const range = n.match(/^(?:tom tat|tom lai|tong ket|giai thich|phan tich|lien ket) (?:giup (?:minh|em|anh) )?tu la (.+?) (?:den|toi) (?:la )?(.+)$/);
  if (range) {
    const first = readingIndex(range[1], count);
    const last = readingIndex(range[2], count);
    if (!Number.isInteger(first) || !Number.isInteger(last)) return;
    if (!base.cards[first] || !base.cards[last] || first > last) return bounds();
    if (first === last) return show(first);
    const indices = Array.from({length:last - first + 1}, (_, offset) => first + offset);
    const header = base.question ? "Với câu hỏi “" + base.question + "”" : "Trong trải vừa rồi";
    return reply([header, ...indices.map(line)].join("\n"), indices);
  }
  const compare = n.match(/^(so sanh |doi chieu )?la (.+?) (?:voi|va|cung) (?:la )?(.+?)( co mau thuan khong| co trai nguoc nhau khong| khac nhau the nao| co gi khac nhau| (?:co )?(?:lien he|lien quan|lien ket|bo tro)(?: gi)?(?: voi nhau| cho nhau)?(?: ra sao| the nao| nhu the nao| khong)?)?$/);
  if (!compare || !(compare[1] || compare[4])) return;
  const pair = [compare[2], compare[3]].map(label => readingIndex(label, count));
  if (pair.some(i => !Number.isInteger(i))) return;
  const [a,b] = pair;
  if (!base.cards[a] || !base.cards[b]) return bounds();
  if (a === b) return show(a);
  const first = cardLean(base.cards[a]);
  const second = cardLean(base.cards[b]);
  const role = (i: number) => base.pos?.[i]?.vi ?? "lá thứ " + (i + 1);
  const relation = first === second
    ? "Hai lá có sắc thái tương đồng. Đọc “" + role(a) + "” cùng “" + role(b) + "” để thấy hai góc nhìn của cùng câu hỏi."
    : "Hai lá khác sắc thái nhưng không nhất thiết mâu thuẫn. “" + role(first < second ? a : b) +
      "” cần được cân nhắc thận trọng hơn “" + role(first < second ? b : a) + "”.";
  return reply([line(a), line(b), relation, readingConclusion(base)].join("\n\n"), pair);
}

// Hỏi tiếp trải vừa xem. Chỉ tham chiếu lá đã có, kể cả sau khi rút bổ sung.
export function readingDiscussion(r: TarotReading, text: string) {
  const base = r.original ?? r;
  const n = normalizeVi(text).replace(/^(?:(?:vay|the|roi|ban|lomi|cho minh hoi) )+/, "")
    .replace(/(?: giup (?:minh|em|anh|toi)| cho (?:minh|em|anh|toi)| nhe| voi| a| di)+$/, "");
  const cards = base.cards;
  const count = cards.length;
  if (!count) return;
  const reply = (content: string, focusedIndices: number[] = []) => ({
    content: soberText(base, content), tarotRef: { ...r, focusedIndices }, quick: tarotFollowUps(base),
  });
  if (/(?:^| )lá(?: |[.,?!]|$)/iu.test(text.normalize("NFC"))) {
    const inspection = inspectSpread(r, n);
    if (inspection) return inspection;
  }
  // Tách yêu cầu, phạm vi và cách trình bày. Chỉ nhận khi toàn bộ
  // câu nói về trải hiện tại, không nuốt một câu hỏi mới ở cuối.
  const scope = n.replace(/^(?:ban |hay |co the |lam on )+/, "")
    .replace(/^(tom tat|tom lai|tong ket|tong hop|chot lai|giai thich) (?:giup|cho) (?:minh|anh|em|toi) /, "$1 ")
    .replace(/ (?:theo|dua tren|gan voi|lien he voi) cau hoi (?:ban dau|goc|cua minh)$/, "");
  const concise = /^(?:tom tat|tom lai|tong ket|chot lai|noi|tra loi)(?: lai)? (?:that )?(?:ngan gon|ngan|gon|trong mot cau|trong 1 cau)(?: thoi| lai)?$/.test(scope);
  const summary = scope.match(/^(?:tom tat|tom lai|tong ket|tong hop|lien ket|ghep|ket noi|chot lai|ket luan dua tren)(?: lai)?(?: y nghia)?(?: cua)?(?: ca| tat ca)?(?: (mot|hai|ba|nam|muoi|\d+))? (?:cac la|nhung la|la bai|la|trai bai|bai nay)(?: nay| vua roi| voi nhau| noi gi| giup| la gi)?$/);
  const link = /^(?:cac|nhung|ca ba|ca 3|ba|3|5|10) la(?: bai)?(?: nay| vua roi)? (?:co )?(?:lien quan|lien ket|ket noi|bo tro|lien he)(?: gi)? (?:den |voi |cho )?(?:nhau|cau hoi(?: ban dau| goc| cua (?:minh|anh|em|toi))?)(?: ra sao| the nao| nhu the nao)?$/.test(scope)
    || /^(?:giai thich |phan tich )?(?:moi |su )?(?:lien he|lien ket|lien quan) giua (?:cac|nhung) la(?: bai)?(?: nay| vua roi)?(?: la gi)?$/.test(scope);
  const generalSummary = /^(?:tong ket|tom tat|tong hop|chot)(?: lai)?(?: ca bai| ca trai| noi dung| ket qua| thong diep chinh)?$/.test(scope);
  if (concise) return reply(readingConclusion(base));
  const extra = /^(?:vay )?la (?:rut them|bo sung|them)(?: nay)? (?:co )?(?:lam )?(?:thay doi|doi) (?:ket luan|ket qua)(?: ban dau| cu)?(?: khong)?$/.test(n);
  if (extra) {
    if (!r.original) return spreadPrompt(r, "extra", "Trải này chưa có lá bổ sung. Bạn có muốn rút thêm một lá để làm rõ câu hỏi ban đầu không?");
    return reply("Lá bổ sung giúp soi rõ một khía cạnh, kết luận của trải gốc vẫn được giữ nguyên.\n\n" + readingRecap(r));
  }
  if (summary || link || generalSummary) {
    const nums: Record<string, number> = {mot:1, hai:2, ba:3, nam:5, muoi:10};
    const number = summary?.[1] ?? (link ? scope.match(/^(?:ca )?(ba|3|5|10) /)?.[1] : undefined);
    const asked = number ? nums[number] ?? Number(number) : undefined;
    if (asked && asked !== count && !(r.original && asked === count + 1))
      return spreadPrompt(r, "scope", "Trải gốc có " + count + " lá. Bạn muốn tóm tắt cả trải hay chỉ xem một số lá trong đó?");
    const recap = readingRecap(r);
    if (count === 1 || base.sober || ["health", "lottery"].includes(sceneOfReading(base))) return reply(recap);
    const guide = guideFor(base);
    if (guide && count === 3 && base.spread === "sca" && base.kind !== "timing" &&
        !(guide === "contact" && contactDecision(base) === "stop"))
      return reply(guidedStory(base, guide) + "\n\n" + recap);
    const shape = longSpread(base);
    const reason = readingReason(base);
    const listAll = shape ? summary || link
      : count === 3 && (link || cards.some(d => !reason.includes(tarotCard(d.id).name.vi)));
    if (listAll) {
      const lines = cards.map((d, i) => {
        const role = base.pos?.[i]?.vi ?? "Lá thứ " + (i + 1);
        const name = tarotCard(d.id).name.vi + (d.rev ? " (ngược)" : "");
        return "**" + role + "** · " + name + " gợi " + readingKeyword(base, d) + ".";
      });
      const sections = [lines.join("\n")];
      if (shape) {
        const action = shape === "five" ? 3 : 6;
        const bridge = base.kind === "timing" || (guide === "contact" && contactDecision(base) === "stop")
          ? reason : positionPrompt(shape, action, cardLean(cards[action]) < 0, guide);
        if (bridge && !recap.includes(bridge)) sections.push(bridge);
      }
      return reply([...sections, recap].join("\n\n"));
    }
    if (recap.includes(reason)) return reply(recap);
    return reply(reason + "\n\n" + recap);
  }
  const scene = sceneOfReading(base);
  if (base.sober || scene === "health" || scene === "lottery") return;
  const groups = readingGroups(base);
  if (/^(?:trong (?:trai )?bai nay )?(?:la|la bai) nao (?:la )?(?:quan trong nhat|chu dao|then chot|dang chu y nhat|anh huong nhat)(?: trong (?:trai )?bai nay)?$/.test(n)) {
    if (base.kind === "choice") return reply(readingReason(base));
    const key = guideFor(base);
    const focus = base.kind === "timing" ? timingIndex(base)
      : isPractical(key) ? cards.indexOf(decisionCards(base).find(d => cardLean(d) < 0) ?? cards[count - 1])
      : groups.lastIndexOf("action");
    const i = focus < 0 || focus >= count ? count - 1 : focus;
    const title = base.pos?.[i]?.vi;
    const subject = base.question ? "Với câu hỏi “" + base.question + "”, " : "";
    const lead = subject + "Lomi sẽ chú ý **lá thứ " + (i + 1) + " — " + tarotCard(cards[i].id).name.vi + "**" +
      (title ? " ở vị trí “" + title + "”" : "") + ". Lá này gợi " + readingKeyword(base, cards[i]) + ".";
    const why = count === 1 ? "" : base.kind === "timing"
      ? " Đây là vị trí dùng để đọc mốc thời gian tượng trưng."
      : isPractical(key) && cardLean(cards[i]) < 0
        ? " Đây là điểm vướng cần xem xét trước khi quyết định."
        : groups[i] === "action" ? " Vị trí này tập trung vào điều bạn có thể chủ động làm."
        : " Nên đọc lá này cùng các vị trí còn lại để hiểu kết luận.";
    return reply(lead + why + "\n\n" + readingConclusion(base), [i]);
  }
  if (/^(?:tom lai|chot lai|sau cung|noi ngan gon|cuoi cung) (?:thi )?(?:minh|em|anh|toi|ta) (?:nen|can|phai) lam gi(?: bay gio| tiep theo| truoc tien)?$/.test(n))
    return reply((base.question ? "Về “" + base.question + "”\n\n" : "") + readingNextStep(base));
  if (base.intent === "quit" && base.spread === "sca" && count === 3) {
    const path = n.match(/^(?:con |neu |neu nhu )*(?:(?:minh|em|anh|toi) )?(?:chon )?(o lai|nghi viec|ra di|chuyen viec|doi viec)(?: thi sao| se the nao| co on khong)$/);
    if (path) {
      const i = path[1] === "o lai" ? 0 : 1;
      const card = readingCardAt(base, i);
      if (card) return reply(card + "\n\n" + readingNextStep(base), [i]);
    }
  }
  if (base.topic === "love" && base.kind !== "choice" && /^(?:(?:minh|em|anh|toi) )?(?:co )?nen (?:chu dong )?(?:nhan tin|lien lac)(?: lai)?(?: cho ho| cho nguoi ay| truoc)?(?: hay khong| khong)?$/.test(n))
    return reply("Về việc chủ động liên lạc, " + lcFirst(contactStep(base)) + "\n\nHãy dựa vào phản hồi thực tế và tôn trọng lựa chọn của họ.");
}
