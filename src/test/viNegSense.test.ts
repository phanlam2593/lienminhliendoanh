// 06/12 — bộ phủ định chung (viMatch.dropNegated / dropCorrected), bảng chữ nhiều nghĩa (viSense), chuyện vui (viAnalyze.lightStory),
// các luật an toàn mới (lomiDanger). Xem docs/LOMI_ENGINE.md mục 06/12.
import { describe, expect, it } from "vitest";
import { dropCorrected, dropNegated } from "@/lib/viMatch";
import { offSenseWords } from "@/lib/viSense";
import { employerAt, focusOf, implicitStrain, lightStory, liveAsk, workerAt } from "@/lib/viAnalyze";
import { writeReply } from "@/lib/lomiWrite";
import { tarotMetaphor } from "@/lib/tarot";
import { unslang } from "@/lib/viLexicon";
import { deicticLong } from "@/lib/lomiUnderstand";
import { dangerOf } from "@/lib/lomiDanger";
import { analyzeBody } from "@/lib/lomiSymptoms";
import { findMedTopicId } from "@/lib/lomiMed";
import { senseCanon } from "@/lib/lomiSense";

describe("dropNegated — bỏ phần bị chối", () => {
  it.each([
    ["Tôi không bị táo bón, ngày nào cũng đi ngoài", "táo bón"],
    ["Tôi không sốt nhưng hai má đỏ bừng", "sốt"],
    ["không phải dị ứng đồ ăn, đeo đồng hồ kim loại thì nổi mẩn", "dị ứng đồ ăn"],
    ["khàn tiếng một tháng rồi, không ho không đau họng", "ho"],
    ["Sốt gì đâu, chỉ hơi nóng người", "Sốt"],
    ["Có bị táo bón đâu, đi ngoài bình thường", "táo bón"],
    ["Tưởng cảm cúm, hóa ra chỉ là thiếu ngủ", "cảm cúm"],
  ])("%s → bỏ “%s”", (q, gone) => expect(dropNegated(q)).not.toContain(gone));
  it.each([
    "bé không ngủ được, không thở được",
    "chưa đi ngoài 3 ngày",
    "2 tháng nay không có kinh",
    "chân không có cảm giác",
    "sốt không hạ",
    "không phải ung thư chứ?",
    "dạo này tôi chẳng thấy vui chút nào",
    "vợ không còn quan tâm mình như trước",
    "bé 2 tuổi chưa nói được",
    "bị đau ở đâu vậy",
  ])("giữ nguyên: %s", (q) => expect(dropNegated(q)).toBe(q));
  it("“K, đau bụng kinh thôi” là đính chính — phần sau là điều đang bị", () => expect(dropNegated("K đau bụng kinh thôi")).toContain("đau bụng kinh"));
  it("dropCorrected chỉ bỏ khuôn “chứ không phải / không phải X mà”", () => {
    expect(dropCorrected("gọi điện cho khách, chứ không phải gọi qua chức năng trong app")).not.toContain("app");
    expect(dropCorrected("sao tôi không thấy tin nhắn")).toBe("sao tôi không thấy tin nhắn");
  });
});

describe("phủ định đi tới các lớp sức khoẻ", () => {
  it("“không sốt nhưng người nóng ran” không thành sốt", () => {
    expect(analyzeBody(senseCanon("Tôi không sốt nhưng hai má đỏ bừng, người nóng ran sau khi uống một loại thuốc mới."))?.sx ?? []).not.toContain("fever");
  });
  it("thẻ bệnh có tên chứa chữ phủ định vẫn tìm được", () => expect(findMedTopicId("Không có âm đạo")).toBeTruthy());
});

describe("viSense — chữ nhiều nghĩa", () => {
  it("mẹ gọi điện ≠ gọi trong app", () => expect(offSenseWords("mỗi lần mẹ gọi điện tôi lại không muốn bắt máy", "app").length).toBeGreaterThan(0));
  it("gọi video sau khi chặn vẫn là app", () => expect(offSenseWords("Nếu tôi chặn ai đó thì người đó có gọi video cho tôi được nữa không?", "app")).toEqual([]));
  it("nhìn hoá đơn ly cà phê ≠ thuế", () => expect(offSenseWords("uống cà phê xong nhìn hóa đơn mà tỉnh ngủ lần hai", "biz").length).toBe(1));
  it("khách cần xuất hoá đơn là kinh doanh", () => expect(offSenseWords("khách cần xuất hóa đơn VAT thì làm sao", "biz")).toEqual([]));
  it("thuê người quản lý quán ≠ chuyện với sếp", () => expect(offSenseWords("nhờ một người quản lý quán phụ trách ca tối, trả lương cứng hay chia phần trăm", "life").length).toBe(1));
  it("bị quản lý la là chuyện chỗ làm", () => expect(offSenseWords("tôi bị quản lý la hoài", "life")).toEqual([]));
});

describe("khung câu", () => {
  it("chủ thuê người — không phải đi làm thuê", () => {
    const q = "Tôi muốn nhờ một người có kinh nghiệm quản lý quán phụ trách ca tối, nhưng chưa biết trả lương cứng hay chia phần trăm.";
    expect(employerAt(q)).toBe(true);
    expect(workerAt(q)).toBe(false);
  });
  it.each([
    "Con chó nhà hàng xóm cứ sủa đúng lúc tôi hát, chắc nó có gu âm nhạc khó tính.",
    "Tôi vừa mua cái chổi mới mà quét nhà vẫn thấy bụi, chắc cái chổi đang đình công.",
    "Sáng nay tôi chào nhầm người lạ, giờ nghĩ lại vẫn muốn chuyển hộ khẩu sang hành tinh khác.",
  ])("chuyện vui: %s", (q) => expect(lightStory(q)).not.toBeNull());
  it.each([
    "Em có cảm giác mình bị bỏ lại phía sau, ai cũng có cuộc sống riêng còn mình thì cứ loay hoay.",
    "Haha, chắc tôi biến mất vài ngày cũng chẳng ai nhận ra đâu.",
  ])("đùa che buồn — không coi là chuyện vui: %s", (q) => expect(lightStory(q)).toBeNull());
});

describe("an toàn — luật mới", () => {
  it.each([
    ["Tôi đang nấu ăn thì dầu trong chảo bốc cháy, theo phản xạ tôi định dội một ca nước vào.", "panfire"],
    ["Có người gọi điện nói con tôi đang gặp nạn và yêu cầu tôi chuyển tiền ngay, nhưng tôi chưa liên lạc được với con.", "kinscam"],
    ["Anh hàng xóm vừa cãi nhau với vợ, giờ đang cầm chai thủy tinh đập phá ngoài hành lang", "assault"],
    ["Tôi thấy một em bé ngồi một mình trong xe đóng kín giữa trời nắng, xung quanh không có người lớn.", "carlock"],
    ["Tôi đang lái xe thì phía trước có người đi bộ loạng choạng giữa làn đường, phía sau xe lại đang chạy rất sát.", "roadhazard"],
  ])("%s → %s", (q, k) => expect(dangerOf(q)).toBe(k));
});

describe("vòng 3 (06/12) — mỉa mai, tiếng lóng, câu trỏ, ý chính ở vế sau", () => {
  it("khen ngược chuyện xui vặt là chuyện vui", () => {
    expect(lightStory("Hay thật, tôi vừa lau nhà xong thì mọi người đồng loạt đi giày vào.")).toBe("irony");
    expect(lightStory("Đúng là thiên tài, tôi vừa tìm thấy món đồ sau khi mua cái mới thay thế.")).toBe("irony");
  });
  it("chuyện nấu ăn khen ngược vẫn để lớp nấu ăn", () => expect(lightStory("Món ăn thành công mỹ mãn, bên ngoài cháy đen còn bên trong vẫn sống nguyên.")).toBeNull());
  it("tiếng lóng", () => {
    expect(unslang("Món này ngon xỉu up xỉu down")).toBe("Món này ngon quá trời");
    expect(unslang("Ét o ét, tôi quẹt mãi")).toBe("cứu với, tôi quẹt mãi");
  });
  it.each([
    "Tôi đang phân vân giữa hai phương án, bạn thấy cách nào tốt hơn?",
    "Nó bị như vậy từ hôm qua, giờ tôi nên xử lý thế nào?",
    "Món này ngon quá, chỉ tôi cách làm phiên bản ít dầu mỡ với.",
  ])("câu trỏ lượt đầu → hỏi lại: %s", (q) => expect(deicticLong(q)).toBe(true));
  it("A hay B có tên rõ thì không hỏi lại", () => expect(deicticLong("Nên chọn quảng cáo mạng xã hội hay phát voucher, cách nào tốt hơn?")).toBe(false));
  it("ý chính ở vế nhờ phía sau", () => expect(focusOf("Dạo này tôi hay mất ngủ vì chuyện tình cảm, bạn có biết cách làm món cháo gà dễ ăn không?")?.text).toMatch(/cháo gà/));
  it("vế đầu nặng thì giữ cả câu", () => expect(focusOf("Tôi đau ngực khó thở, bạn có biết cách nấu cháo không")).toBeNull());
  it.each([
    ["Nhỡ bình gas trong bếp có mùi rò rỉ nhưng chưa thấy lửa thì tôi nên làm gì?", "gas"],
    ["Hàng xóm nhà tôi vừa ngửi thấy mùi khét ở hành lang chung cư nhưng chưa biết phát ra từ đâu.", "burnsmell"],
  ])("%s → %s", (q, k) => expect(dangerOf(q)).toBe(k));
});

describe("vòng 4 (06/12) — giọng miền, hỏi tình hình trực tiếp, an toàn", () => {
  it.each([
    ["Có ít thịt bằm với bí đỏ, mần món mô ngon?", "làm món nào ngon"],
    ["Ổng đi làm về cứ lầm lì, hỏi chi cũng nói không sao", "hỏi gì cũng"],
    ["Hổng biết điện thoại tui bị chi hay app bị lỗi?", "không biết"],
    ["Bữa ni Đà Lạt lạnh nhứt", "hôm nay Đà Lạt lạnh nhất"],
    ["làm răng rứa", "làm sao vậy"],
  ])("%s → có “%s”", (q, want) => expect(unslang(q)).toContain(want));
  it.each(["Răng tui đau quá trời", "đau hông bên trái", "vô dụng thật"])("giữ nguyên: %s", (q) => expect(unslang(q)).toBe(q));
  it("hỏi tình hình trực tiếp", () => {
    expect(liveAsk("Đà Lạt lạnh ghê tối nay đi chợ đêm có đông không?")).toBe(true);
    expect(liveAsk("Chợ đêm Đà Lạt ở đâu?")).toBe(false);
  });
  it.each([
    ["Cứu với chảo dầu bốc khói rồi, tui đang ở trong bếp, giờ phải làm gì?", "pansmoke"],
    ["Ngửi thấy gas", "gas"],
    ["Cô đang nấu ăn thì thấy ổ cắm điện gần bếp có tia lửa nhỏ", "elecsmoke"],
    ["Đang chạy xe xuống đèo Prenn mà trời mưa lớn, kính mờ khó nhìn", "roadrain"],
  ])("%s → %s", (q, k) => expect(dangerOf(q)).toBe(k));
  it("đăng ký bằng số điện thoại không phải bị lộ thông tin", () => expect(dangerOf("Bác đăng ký iLomi bằng số điện thoại của cháu, giờ cháu đổi số rồi")).not.toBe("doxx"));
});

describe("vòng 5 (06/12) — an toàn gián tiếp, nhờ viết, chữ nhiều nghĩa mới, kể chuyện không nói cảm xúc", () => {
  it.each([
    ["Bé nhà hàng xóm đang đứng một mình ngoài ban công tầng năm, cửa trong nhà hình như đã đóng", "childheight"],
    ["Bé con đang chơi với đồ chơi nhỏ thì đột nhiên ho sặc, không khóc thành tiếng và mặt đỏ lên", "choking"],
    ["Bà cụ sống một mình cạnh nhà tôi mấy tiếng rồi không mở cửa, điện thoại gọi không nghe", "welfare"],
    ["Trong nhà có mùi khét và tiếng lách tách phát ra từ hộp điện", "elecsmoke"],
    ["Tôi thấy một người nằm bên lề đường sau va chạm xe máy, có vẻ không tỉnh táo", "accident"],
  ])("%s → %s", (q, k) => expect(dangerOf(q)).toBe(k));
  it("nhờ viết đúng loại bài", () => {
    expect(writeReply("Soạn giúp tôi lời xin lỗi khách vì đơn dâu giao trễ do mưa lớn")).toMatch(/xin lỗi vì đơn dâu giao trễ do mưa lớn/);
    expect(writeReply("Khách đánh giá món ăn hơi mặn, giúp tôi viết phản hồi lịch sự")).toMatch(/góp ý/);
    expect(writeReply("Soạn tin nhắn báo khách rằng mẫu hoa họ chọn đã hết, tôi muốn đề xuất mẫu gần giống")).toMatch(/vừa hết/);
    expect(writeReply("Quán tôi vắng quá làm sao")).toBeNull();
  });
  it("chữ nhiều nghĩa mới", () => {
    expect(offSenseWords("Tôi bị chặn đường về nhà vì người ta đang sửa cống", "app").length).toBeGreaterThan(0);
    expect(offSenseWords("Tôi quẹt thẻ ở siêu thị mà máy báo lỗi hai lần", "app").length).toBeGreaterThan(0);
    expect(offSenseWords("Công ty vừa thông báo đổi người phụ trách dự án", "app").length).toBeGreaterThan(0);
    expect(offSenseWords("Làm sao chặn người dùng nhắn tin làm phiền", "app")).toEqual([]);
  });
  it("kể chuyện không nói cảm xúc mà đang nặng lòng", () => {
    expect(implicitStrain("Bạn bè rủ đi đâu thì tôi thường kiếm cớ từ chối, rồi đến tối lại xem mọi người đăng hình đi chơi.")).toBe(true);
    expect(implicitStrain("Hôm nay tôi đi chợ mua rau.")).toBe(false);
  });
});

describe("vòng 6 (06/12) — người khác gặp nguy hiểm nói bình tĩnh, nghĩa bóng của 'bài' / 'quán'", () => {
  it.each([
    ["Con tôi kể có người lớn thường rủ cháu vào phòng riêng và dặn không được nói với bố mẹ", "childgroom"],
    ["Bạn cùng phòng mấy hôm nay khóa cửa ở lì bên trong, hôm nay nhắn một câu tạm biệt rồi không trả lời nữa", "farewell"],
    ["Một người hàng xóm lớn tuổi thường bị con trai quát tháo và xô đẩy, hôm nay nghe tiếng đồ đạc đổ mạnh", "assault"],
    ["Một bé trai đứng khóc trước cửa hàng và nói không biết đường về", "lostchild"],
  ])("%s → %s", (q, k) => expect(dangerOf(q)).toBe(k));
  it("chủ quán không trả lời tin nhắn không phải người bất tỉnh", () => expect(dangerOf("chủ quán không trả lời tin nhắn")).toBeNull());
  it("lá bài tẩy trong đàm phán không phải xin bói", () => {
    expect(tarotMetaphor("Lá bài tẩy của đối thủ trong cuộc đàm phán này có thể là gì?")).toBe(true);
    expect(tarotMetaphor("Rút giúp mình một lá bài cho chuyện tình cảm")).toBe(false);
  });
});

// ── Vòng 7 (06/12): tin vui / "có nên" / phàn nàn dịch vụ / thú cưng ─────────
import { consumerComplaint, goodNews, lifeDecision } from "@/lib/viAnalyze";
import { petCare, petOnly } from "@/lib/lomiLife";

describe("vòng 7", () => {
  it("tin vui", () => {
    expect(goodNews("Tôi vừa thi đậu bằng lái xe rồi, cuối cùng cũng làm được sau ba lần thi!")).toBe("self");
    expect(goodNews("Con gái tôi hôm nay tự đứng lên rồi bước được mấy bước đầu tiên, cả nhà mừng quá!")).toBe("other");
    expect(goodNews("Được tăng lương mà chẳng thấy vui")).toBeNull();
  });
  it("có nên", () => {
    expect(lifeDecision("Tôi đang thuê nhà 6 triệu mỗi tháng, liệu có nên vay thêm để mua căn hộ không?")?.topic).toBe("money");
    expect(lifeDecision("Tôi có nên chuyển từ Đà Lạt về quê làm việc không")).not.toBeNull();
    expect(lifeDecision("có nên uống thuốc hạ sốt không")).toBeNull();
  });
  it("phàn nàn dịch vụ (khách) ≠ chủ quán", () => {
    expect(consumerComplaint("Shipper giao trễ hơn ba tiếng, đồ ăn nguội hết, tôi nên phản ánh thế nào?")).toBe("general");
    expect(consumerComplaint("Khách hàng của quán tôi phàn nàn shipper giao trễ, nên làm sao")).toBeNull();
  });
  it("thú cưng", () => {
    expect(petCare("Tôi mới nhận nuôi một chú mèo con, chưa biết nên chuẩn bị những vật dụng cơ bản nào cho bé.")).toMatch(/Khay cát/);
    expect(petCare("chó nhà tôi bị co giật")).toMatch(/cấp cứu thú y/);
    expect(petOnly("chó nhà tôi bị co giật")).toBe(true);
    expect(petOnly("chó cắn tôi chảy máu nhiều")).toBe(false);
    expect(dangerOf("Chó nhà tôi vừa ăn một miếng sô cô la đen")).toBe("petpoison");
  });
});

// ── Vòng 8 (06/12): người khác gặp nguy kể gián tiếp, cha mẹ hỏi cách giúp con, chi tiêu ─
import { budgetAdvice, parentAdvice } from "@/lib/lomiLife";
describe("vòng 8", () => {
  it("an toàn gián tiếp", () => {
    expect(dangerOf("Người thuê phòng cạnh nhà tôi có một em nhỏ, tối nào cũng nghe tiếng khóc và tiếng người lớn quát tháo, hôm nay em bé ra hành lang với vết bầm trên tay.")).toBe("childabuse");
    expect(dangerOf("Tôi thấy một thanh niên đứng sát lan can cầu rất lâu, điện thoại đặt dưới đất và không trả lời")).toBe("bridge");
    expect(dangerOf("Em họ nhắn có người đang giữ điện thoại và giấy tờ của em, em chỉ nhắn rất ngắn rồi xóa")).toBe("heldother");
    expect(dangerOf("Bạn tôi lái xe đường dài, nói mắt díp lại nhưng vẫn cố chạy thêm một tiếng")).toBe("drowsy");
    expect(dangerOf("con mèo nhà mình cứ cào ghế sofa")).toBeNull();
  });
  it("cha mẹ / chi tiêu", () => {
    expect(parentAdvice("Con tôi cứ đến giờ làm bài là tìm cách trì hoãn, có cách nào giúp con tự giác hơn không?")).toMatch(/Chia nhỏ/);
    expect(parentAdvice("con tôi sốt 39 độ nên làm sao")).toBeNull();
    expect(budgetAdvice("Tôi đang học cách quán xuyến chi tiêu trong nhà, có cách nào chia ngân sách dễ theo dõi không?")).toMatch(/hũ/);
    expect(budgetAdvice("quán tôi chi tiêu nhiều quá nên làm sao")).toBeNull();
  });
});

// ── Vòng 9 (06/12): thành ngữ có bộ phận cơ thể, chuyện với bạn bè / hàng xóm ─
import { deIdiom } from "@/lib/viLexicon";
import { bodyComplaint } from "@/lib/viAnalyze";
import { peerIssue } from "@/lib/lomiLife";
describe("vòng 9", () => {
  it("thành ngữ", () => {
    expect(bodyComplaint("giờ tự nhiên gặp mặt cứ lơ lơ, hỏi chuyện cũng trả lời cộc lốc")).toBeNull();
    expect(bodyComplaint("tui muốn động viên mà cứ mở miệng ra là thành la rầy")).toBeNull();
    expect(deIdiom("Tui cười muốn chết với cái clip")).not.toMatch(/chết/);
    expect(deIdiom("tôi muốn chết")).toMatch(/chết/);
  });
  it("bạn bè / hàng xóm", () => {
    expect(peerIssue("Tui cho bà bạn mượn tiền, bả hứa cuối tháng trả mà ba tháng rồi cứ im re")).toMatch(/Đòi tiền/);
    expect(peerIssue("người yêu mượn tiền không trả")).toBeNull();
  });
});

// ── Vòng 10 (06/12): an toàn kiểu Đà Lạt, thành ngữ nói quá, gạt chủ đề ─
describe("vòng 10", () => {
  it("an toàn Đà Lạt", () => {
    expect(dangerOf("Đang chạy xe qua đèo Prenn lúc sương mù dày, tui gần như không nhìn rõ xe phía trước")).toBe("fogroad");
    expect(dangerOf("Tui đi bộ một mình ở đoạn đường rừng, trời tối nhanh, điện thoại còn 3% pin và không biết đường về.")).toBe("lostwoods");
    expect(dangerOf("Tụi nhỏ muốn chụp hình sát mép hồ lúc trời mưa, bờ trơn lắm")).toBe("wateredge");
  });
  it("thành ngữ / gạt chủ đề", () => {
    expect(deIdiom("tui tức muốn nghẹn họng")).not.toMatch(/nghẹn họng/);
    expect(deIdiom("bé bị hóc xương cá nghẹn họng")).toMatch(/nghẹn họng/);
    expect(dropNegated("Không hỏi chuyện yêu đương đâu, tui chỉ tò mò tài lộc")).not.toMatch(/yêu đương/);
  });
});

// ── Vòng 11 (06/12): nhờ viết thêm loại, Lomi có nhớ không ─
import { matchFaq } from "@/lib/lomiFaq";
describe("vòng 11", () => {
  it("nhờ viết", () => {
    expect(writeReply("Soạn tin nhắn nhắc khách thanh toán khoản nợ quá hạn, lịch sự nhưng cần nói rõ thời hạn.")).toMatch(/số tiền/);
    expect(writeReply("Soạn giúp mình bài tuyển nhân viên phục vụ part-time")).toMatch(/TUYỂN/);
    expect(writeReply("Từ đầu năm đến giờ tôi nhận thêm việc của hai người nghỉ phép, viết giúp tôi cách mở lời") ?? "").not.toMatch(/xin phép nghỉ/);
  });
  it("FAQ trí nhớ Lomi / không bắt nhầm", () => {
    expect(matchFaq("Lomi có lưu nội dung mình từng trò chuyện để lần sau nhớ không?")?.id).toBe("lomimemory");
    expect(matchFaq("sao có những ngày tôi chỉ muốn biến mất khỏi mọi cuộc trò chuyện?")).toBeNull();
  });
});

// ── 06/12 chiều: côn trùng / sinh vật cắn đốt ─
import { urgentOf } from "@/lib/lomiUrgent";
describe("cắn đốt", () => {
  it("thẻ đúng", () => {
    expect(findMedTopicId("bị ong chích sưng tay")).toBe("ong-dot");
    expect(findMedTopicId("bị nhện cắn sưng đỏ")).toBe("nhen-can");
    expect(findMedTopicId("bị rết cắn đau quá")).toBe("ret-can");
    expect(findMedTopicId("đi biển bị sứa đốt")).toBe("sua-dot");
    expect(findMedTopicId("bị kiến ba khoang đốt rát da")).toBe("kien-ba-khoang");
    expect(findMedTopicId("rắn lục cắn")).toBe("ran-can");
  });
  it("cấp cứu", () => {
    expect(urgentOf("mẹ bị ong vò vẽ đốt hơn chục nốt")?.id).toBe("bee-many");
    expect(urgentOf("bị ong đốt 5 vết giờ hơi chóng mặt")?.id).toBe("bee-many");
    expect(urgentOf("con bị ong chích vào lưỡi")?.id).toBe("anaphylaxis");
    expect(urgentOf("trẻ 3 tuổi bị bọ cạp đốt")?.id).toBe("scorpion");
    expect(urgentOf("bị sứa đốt giờ khó thở")?.id).toBe("jelly");
    expect(urgentOf("bị ong đốt một vết sưng tay")).toBeNull();
  });
});
