// 03/12 tối — đợt 11 (AI tắt): rò gas, trẻ / thú bị khoá trong xe, dây điện đứt, vừa bị lừa chuyển tiền, người say định lái xe,
// bị bám theo (cả khi câu khớp một câu hỏi app), mẹo bếp thêm, chữ đúng không dấu ("dai", "chay"), câu chủ quán, câu tâm sự nói gián tiếp.
// Câu Claude tự viết (dev_b35 … dev_b39).
import { describe, expect, it } from "vitest";
import { last } from "./lomiChatHarness";
import { dangerOf } from "@/lib/lomiDanger";
import { cookTip } from "@/lib/lomiCookTips";
import { bizAct } from "@/lib/viAnalyze";
import { detectBizTopic } from "@/lib/bizAdvisor";

const T = 60000;

describe("lomiDanger đợt 11", () => {
  it.each([
    ["trong bếp nghe mùi gas nồng nặc, có nên bật đèn lên xem không", "gas"],
    ["thấy con chó bị nhốt trong ô tô ngoài bãi giữ xe trưa nắng", "carlock"],
    ["cột điện đổ, dây điện rơi xuống mặt đường còn ướt", "wire"],
    ["mẹ mình vừa bị lừa chuyển khoản 20 triệu cho kẻ giả công an", "scam"],
    ["anh rể nhậu say rồi mà đòi tự lái xe chở cả nhà", "drunk"],
    ["có gã cứ lẽo đẽo bám theo mình từ bến xe", "stalk"],
    ["chung cư báo cháy, cầu thang đầy khói thì đi đường nào", "fire"],
  ])("%s → %s", (q, k) => expect(dangerOf(q)).toBe(k));
  it.each([["sợ bị lừa tiền khi mua hàng online quá"], ["uống bia bao lâu thì lái xe được"]])("không bắt: %s", (q) => expect(dangerOf(q)).toBeNull());
  it("chó bị nhốt trong ô tô → lời riêng (114), không phải lời 'bị nhốt không cho ra ngoài'", async () => {
    const m = await last(["thấy con chó bị nhốt trong ô tô ngoài bãi giữ xe trưa nắng"]);
    expect(m.content).toMatch(/114/);
    expect(m.content).not.toMatch(/không cho ra ngoài/);
  }, T);
  it("bị người lạ bám theo không còn ra câu hỏi app 'an toàn khi gặp người lạ'", async () => {
    expect((await last(["Một người lạ đang bám theo mình trên đường về nhà, nên làm gì để an toàn?"])).content).toMatch(/113/);
  }, T);
});

describe("mẹo bếp đợt 11", () => {
  it.each([
    ["nấu sữa ngô ở nhà mà máy xay yếu thì sao", "corn-milk"],
    ["nướng cá trong nồi chiên không dầu có cần lót giấy bạc không", "airfryer-fish"],
    ["cà tím nướng sao cho mềm mà không cháy vỏ", "eggplant-grill"],
    ["chuối chín với sữa chua làm món tráng miệng gì", "banana-dessert"],
    ["sốt trứng muối không có kem tươi thì thay gì", "cream-sub"],
    ["kho cá mà hết nước màu thì làm sao", "caramel-sub"],
  ])("%s → %s", (q, id) => expect(cookTip(q)?.id).toBe(id));
  it("'bò xào bị dai' — chữ 'dai' không bị đoán thành 'dài'", async () => {
    expect((await last(["bò xào cứ bị ra nước với dai"])).content).toMatch(/Bò xào mềm/);
  }, T);
  it("'lẩu chay' — chữ 'chay' không bị đoán thành 'cháy'", async () => {
    expect((await last(["nấu lẩu chay cho 4 người cần mua những gì"])).content).toMatch(/Lẩu chay/);
  }, T);
  it("canh chua CHAY không ra công thức canh chua cá", async () => {
    expect((await last(["nấu canh chua chay sao cho đậm đà"])).content).toMatch(/Canh chua chay/);
  }, T);
});

describe("kinh doanh đợt 11", () => {
  it.each([["mình có vốn, bạn có mặt bằng, muốn hùn làm ăn thì cần thoả thuận gì"], ["lên grabfood thì tính sao cho khỏi lỗ vì chiết khấu"], ["khách sỉ lớn nhất cứ nợ tiền hàng hoài"]])(
    "bizAct: %s",
    (q) => expect(bizAct(q)).toBe(true),
  );
  it.each([
    ["đồ len móc tay của mình bị khách chê đắt so với hàng chợ", "price"],
    ["quán trà sữa có ba chục món mà bán đều đều, có nên bỏ bớt món", "product"],
  ])("%s → %s", (q, k) => expect(detectBizTopic(q)).toBe(k));
  it("hùn vốn → ý về giấy tờ hùn vốn đứng đầu", async () => {
    expect((await last(["mình có vốn, bạn có mặt bằng, muốn hùn làm ăn thì cần thoả thuận gì"])).content).toMatch(/① Hùn vốn/);
  }, T);
});

describe("tâm sự nói gián tiếp, app", () => {
  it.each([["dạo này phải gồng mình lên trước mặt mọi người mệt ghê"], ["đi chơi với nhóm mà toàn bị cho ra rìa"], ["cố hoài mà chẳng thấy đi tới đâu"]])(
    "không còn chỉ 'Lomi nghe nè': %s",
    async (q) => {
      expect((await last([q])).content).not.toMatch(/^(Ừa, )?Lomi nghe nè|chưa hiểu ý/);
    },
    T,
  );
  it("'khó kết bạn thật lòng' không ra hướng dẫn theo dõi trong app", async () => {
    expect((await last(["càng lớn càng thấy khó kết bạn thật lòng"])).content).not.toMatch(/theo dõi/);
  }, T);
  it("'người xem bài đăng' không bị hiểu là xem bài tarot", async () => {
    expect((await last(["không muốn một người xem bài đăng của mình thì chặn sao"])).content).toMatch(/Chặn/);
  }, T);
});
