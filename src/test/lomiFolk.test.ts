// 20/10 — mẹo dân gian / thuốc nam có nguồn (lib/lomiFolk): ép quy tắc nguồn giống kho kiến thức y khoa.
import { describe, expect, it } from "vitest";
import { TRUSTED } from "@/lib/lomiDrugData";
import { KN_SOURCE, FOLK, findFolk, findUnverifiedHerb, folkFor, folkReply } from "@/lib/lomiFolk";
import INDEX from "@/lib/medkb/index.json";

const DOSE = /\b\d+(?:[.,]\d+)?\s*(?:mg|mcg|µg|ug|g\/|ml|iu|đv|viên|gói|giọt|lần\/ngày|lần mỗi ngày)\b/i;
const IDS = new Set((INDEX as { id: string }[]).map((r) => r.id));

describe("lomiFolk — dữ liệu", () => {
  it("mọi nguồn thuộc tên miền tin cậy, mọi src hợp lệ, không liều, ý ≤ 220 ký tự, bệnh liên quan có trong kho", () => {
    for (const f of FOLK) {
      expect(f.sources.length, f.id).toBeGreaterThan(0);
      for (const s of f.sources) {
        // 14/11: mục kiến thức phổ thông (kn) chỉ được có đúng nguồn KN_SOURCE
        if (f.kn) { expect(s, f.id).toBe(KN_SOURCE); continue; }
        const host = new URL(s.url).hostname.replace(/^www\./, "");
        expect(TRUSTED.some((d) => host === d || host.endsWith(`.${d}`)), `${f.id}: ${host}`).toBe(true);
      }
      const facts = [...f.folk, ...f.science, ...(f.how ?? []), ...(f.dose ?? []), ...f.caution, ...f.topics];
      // 13/11 (Kir cho ghi liều tham khảo): con số liều chỉ được nằm ở mục liều (dose) và bài thuốc (how).
      const doseOk = new Set([...(f.how ?? []), ...(f.dose ?? [])]);
      for (const x of facts) {
        expect(x.src.length, `${f.id}: ${x.text}`).toBeGreaterThan(0);
        for (const i of x.src) expect(f.sources[i], `${f.id}: src ${i}`).toBeTruthy();
        if (!doseOk.has(x)) expect(DOSE.test(x.text), `${f.id} có liều: ${x.text}`).toBe(false);
        expect(x.text.length, `${f.id}: ${x.text}`).toBeLessThanOrEqual(220);
      }
      for (const t of f.topics) expect(IDS.has(t.id), `${f.id}: thẻ ${t.id} không có`).toBe(true);
      expect((f.folk.length || f.belief) && (f.science.length || f.verdict === "trad" || f.sources.some((x) => /Long Châu/.test(x.publisher))) && (f.caution.length || f.how?.length), f.id).toBeTruthy();
    }
  });
  it("tên không trùng giữa các vị", () => {
    const seen = new Map<string, string>();
    for (const f of FOLK.filter((x) => !x.ctx && x.id !== "boi-bong")) for (const n of f.names) {
      expect(seen.get(n), `${n}: ${f.id} trùng ${seen.get(n)}`).toBeUndefined();
      seen.set(n, f.id);
    }
  });
});

describe("lomiFolk — nhận diện", () => {
  it("vị có nguồn", () => {
    expect(findFolk("lá tía tô có tác dụng gì")?.id).toBe("tia-to");
    expect(findFolk("cháo cóc có tốt cho trẻ suy dinh dưỡng không")?.id).toBe("thit-coc");
    expect(findFolk("uống hà thủ ô cho đen tóc được không")?.id).toBe("ha-thu-o");
    expect(findFolk("chanh mật ong trị ho")?.id).toBe("mat-ong-chanh");
    expect(findFolk("bị bỏng bôi kem đánh răng được không")?.id).toBe("boi-bong");
  });
  it("không nhầm: trái cóc, áo nhàu, kem đánh răng không nói tới bỏng", () => {
    expect(findFolk("ăn trái cóc chấm muối ớt")).toBeNull();
    expect(findFolk("áo bị nhàu quá")).toBeNull();
    expect(findFolk("kem đánh răng nào tốt")).toBeNull();
  });
  it("vị chưa có nguồn → nói thật", () => {
    expect(findUnverifiedHerb("thục địa có tác dụng gì")).toBe("thục địa");
    const r = folkReply("xuyên khung có tác dụng gì", null, null)!;
    expect(r.text).toMatch(/chưa tìm được nguồn y khoa đáng tin/);
  });
  it("hỏi món với bệnh mà vị không liên quan → nhường lớp kiêng cữ", () => {
    expect(folkReply("gout ăn gừng được không", { id: "gout", name: "gout" }, null)).toBeNull();
  });
  it("bệnh có mẹo dân gian → danh sách; bệnh chưa có → nói thật", () => {
    expect(folkFor("ho").length).toBeGreaterThan(1);
    expect(folkReply("mẹo dân gian trị ho", { id: "ho", name: "ho" }, null)!.text).toMatch(/Chanh mật ong/);
    expect(folkReply("bài thuốc nam chữa bạch biến", { id: "bach-bien", name: "bạch biến" }, null)!.text).toMatch(/chưa đối chiếu được mẹo dân gian/);
  });
});

// 24/10 — theo ý Kir: thêm mẹo về trái cây, lá, rau (bưởi + thuốc, dứa, lựu, hạt lanh, cà rốt sáng mắt, rau ngót sống)
describe("lomiFolk — trái cây, lá, rau (24/10)", () => {
  it("nhận đúng vị, không bắt nhầm món ăn thường", () => {
    expect(findFolk("đang uống thuốc mỡ máu ăn bưởi được không")?.id).toBe("buoi-thuoc");
    expect(findFolk("dứa có tác dụng gì")?.id).toBe("dua-bromelain");
    expect(findFolk("nước ép lựu có tốt không")?.id).toBe("luu");
    expect(findFolk("hạt lanh có tác dụng gì")?.id).toBe("hat-lanh");
    expect(findFolk("ăn cà rốt có sáng mắt không")?.id).toBe("ca-rot-mat");
    expect(findFolk("uống nước rau ngót sống giảm cân được không")?.id).toBe("rau-ngot-song");
    expect(findFolk("canh rau ngót")).toBeNull();
    expect(findFolk("mùi thơm quá")).toBeNull();
  });
  it("rau ngót sống: cảnh báo nguy hiểm ngay; bưởi + thuốc mỡ máu: lưu ý tương tác thuốc", () => {
    const a = folkReply("uống nước rau ngót sống giảm cân được không", null, null);
    expect(a?.verdict).toBe("danger");
    expect(a?.text).toMatch(/nấu chín/);
    const b = folkReply("đang uống thuốc mỡ máu ăn bưởi được không", { id: "mo-mau-cao", name: "Mỡ máu cao" }, null);
    expect(b?.text).toMatch(/statin/);
    expect(b?.text).toMatch(/FDA/);
  });
});

// 24/10 (đợt 2) — theo ý Kir: thêm mẹo nhân gian cho bệnh phổ biến; ưu tiên mẹo làm sai gây hại.
describe("lomiFolk — mẹo nhân gian bệnh phổ biến (24/10)", () => {
  it("nhận đúng mẹo theo ngữ cảnh bệnh", () => {
    expect(findFolk("bị bong gân cổ chân xoa rượu được không")?.id).toBe("bong-gan-xoa-ruou");
    expect(findFolk("trẹo chân chườm nóng được không")?.id).toBe("bong-gan-xoa-ruou");
    expect(findFolk("con uống nhầm thuốc chuột có nên móc họng cho nôn không")?.id).toBe("ngo-doc-gay-non");
    expect(findFolk("nuốt phải nước tẩy cho uống sữa được không")?.id).toBe("ngo-doc-gay-non");
    expect(findFolk("ông bị méo miệng có nên chích máu đầu ngón tay không")?.id).toBe("dot-quy-chich-mau");
    expect(findFolk("say nắng cạo gió được không")?.id).toBe("say-nang-cao-gio");
    expect(findFolk("trào ngược kê gối cao có đỡ không")?.id).toBe("trao-nguoc-ke-goi");
    expect(findFolk("mất ngủ uống rượu cho dễ ngủ được không")?.id).toBe("mat-ngu-uong-ruou");
    expect(findFolk("đau bụng kinh chườm nóng có đỡ không")?.id).toBe("dau-bung-kinh-chuom-am");
    expect(findFolk("bị nấc cụt nín thở có hết không")?.id).toBe("nac-cut-meo");
    expect(findFolk("táo bón ăn gì, ăn nhiều rau được không")?.id).toBe("tao-bon-an-uong");
  });
  it("không bắt nhầm khi không đúng ngữ cảnh", () => {
    expect(findFolk("cuối tuần đi massage thư giãn")).toBeNull();
    expect(findFolk("tối nay uống bia với bạn")).toBeNull();
    expect(findFolk("ăn trái cây gì tốt")).toBeNull();
    expect(findFolk("cạo gió có tác dụng gì")).toBeNull();
    expect(findFolk("bón phân cho cây đi bộ ra vườn")).toBeNull();
    // ngộ độc thực phẩm: không áp lời "đừng cho uống gì" của trang ngộ độc chất độc
    expect(findFolk("ngộ độc thực phẩm cho uống sữa được không")?.id).not.toBe("ngo-doc-gay-non");
  });
  it("mẹo sai gây hại: trả lời ngay, nói rõ cách đúng", () => {
    const a = folkReply("bị bong gân cổ chân xoa rượu được không", null, null)!;
    expect(a.verdict).toBe("myth");
    expect(a.text).toMatch(/chườm lạnh/);
    const b = folkReply("con uống nhầm thuốc chuột có nên móc họng cho nôn không", null, null)!;
    expect(b.text).toMatch(/KHÔNG tìm cách làm người đó nôn/);
    expect(b.text).toMatch(/115/);
    const c = folkReply("ông bị méo miệng có nên chích máu đầu ngón tay không", null, null)!;
    expect(c.text).toMatch(/FAST/);
    const d = folkReply("say nắng ủ ấm cho ra mồ hôi được không", null, null)!;
    expect(d.text).toMatch(/làm MÁT/);
  });
  it("thẻ bệnh có thêm mẹo đã đối chiếu", () => {
    for (const id of ["bong-gan", "ngo-doc", "dot-quy", "say-nang", "trao-nguoc-da-day-thuc-quan", "mat-ngu", "dau-bung-kinh", "nac-cut", "tao-bon"]) expect(folkFor(id).length, id).toBeGreaterThan(0);
  });
});

// 24/10 — câu gõ có dấu: tên vị phải khớp đúng dấu ("nghe nói" ≠ nghệ, "tối nay" ≠ tỏi, "sa sút" ≠ sả); "toi bi ho" không dấu = "tôi bị ho".
describe("lomiFolk — khớp đúng dấu (24/10)", () => {
  it("không nhận nhầm từ thường thành tên vị", () => {
    expect(findFolk("nghe nói mai mưa")).toBeNull();
    expect(findFolk("tôi nghe nhạc")).toBeNull();
    expect(findFolk("tối nay ăn gì")).toBeNull();
    expect(findFolk("quê tôi ở Huế")).toBeNull();
    expect(findFolk("toi bi ho")).toBeNull();
    expect(findUnverifiedHerb("sa sút tinh thần quá")).toBeNull();
    expect(findUnverifiedHerb("mã đề thi là gì")).toBeNull();
  });
  it("vẫn nhận tên vị gõ đúng dấu hoặc không dấu", () => {
    expect(findFolk("nghệ có tác dụng gì")?.id).toBe("nghe");
    expect(findFolk("Tỏi có tốt không")?.id).toBe("toi");
    expect(findFolk("an toi song co tot khong")?.id).toBe("toi");
    expect(findFolk("la tia to co tac dung gi")?.id).toBe("tia-to");
    expect(findUnverifiedHerb("uống nước lá đu đủ được không")).toBe("lá đu đủ");
    expect(findFolk("uống nước sả được không")?.id).toBe("sa");
    expect(findUnverifiedHerb("thuc dia co tac dung gi")).toBeTruthy();
    expect(findFolk("dinh lang co tac dung gi")?.id).toBe("dinh-lang");
    expect(findFolk("ky tu co tac dung gi")?.id).toBe("ky-tu");
  });
});

// 29/11 — theo ý Kir: mẹo dân gian M1–M5 (ChatGPT rà, Claude đối chiếu lại trang MedlinePlus)
describe("lomiFolk — mẹo dân gian M1–M5 (29/11)", () => {
  it("nhận đúng mẹo theo ngữ cảnh", () => {
    expect(findFolk("bị cảm cạo gió có tốt không")?.id).toBe("cam-cao-gio-lan-trung");
    expect(findFolk("cảm cúm lăn trứng gà được không")?.id).toBe("cam-cao-gio-lan-trung");
    expect(findFolk("con sốt lau rượu được không")?.id).toBe("sot-lau-ruou");
    expect(findFolk("bé sốt đắp lá chanh lên trán được không")?.id).toBe("sot-dap-la");
    expect(findFolk("tiêu chảy ăn chuối xanh được không")?.id).toBe("tieu-chay-chuoi-xanh");
    expect(findFolk("mụn cóc bôi tỏi được không")?.id).toBe("mun-coc-toi");
    expect(findFolk("ăn chân giò hầm cho chắc xương được không")?.id).toBe("xuong-ham-chac-xuong");
    expect(findFolk("hạ đường huyết ăn kẹo được không")?.id).toBe("ha-duong-huyet-do-ngot");
    expect(findFolk("ăn gan heo bổ máu không")?.id).toBe("gan-huyet-bo-mau");
    expect(findFolk("sỏi thận uống bia có trôi sỏi không")?.id).toBe("soi-than-uong-bia");
    expect(findFolk("uống nước chanh ấm buổi sáng giảm cân được không")?.id).toBe("thut-thao");
    expect(findFolk("táo bón ăn khoai lang được không")?.id).toBe("tao-bon-an-uong");
  });
  it("không giành câu của mẹo khác / câu thường", () => {
    expect(findFolk("say nắng cạo gió được không")?.id).toBe("say-nang-cao-gio");
    expect(findFolk("cảm nắng cạo gió được không")?.id).toBe("say-nang-cao-gio");
    expect(findFolk("tối nay uống bia với bạn")).toBeNull();
    expect(findFolk("tối nay nấu chân giò hầm măng")).toBeNull();
  });
  it("lau rượu hạ sốt: nói rõ nguy hiểm và cách đúng", () => {
    const a = folkReply("con sốt lau rượu được không", null, null)!;
    expect(a.verdict).toBe("danger");
    expect(a.text).toMatch(/run lạnh/);
    expect(folkReply("hạ đường huyết ăn kẹo được không", null, null)!.text).toMatch(/115/);
  });
});

// 29/11 (đợt 2) — mẹo M6–M10
describe("lomiFolk — mẹo dân gian M6–M10 (29/11)", () => {
  it("nhận đúng mẹo theo ngữ cảnh", () => {
    const cases: [string, string][] = [
      ["bé tiêu chảy uống nước cơm được không", "tieu-chay-nuoc-com"],
      ["bé bị rôm sảy tắm lá chè xanh được không", "rom-say-tam-la"],
      ["bé bị hăm tã rắc phấn rôm được không", "ham-ta-phan-rom"],
      ["cho bé đeo vòng dâu tằm có tốt không", "vong-dau-tam"],
      ["bé bị ho hấp hành được không", "ho-tre-hanh-tac"],
      ["đau họng uống nước đá được không", "viem-hong-kieng-da"],
      ["bị gàu gội chanh được không", "gau-chanh-giam"],
      ["bị lẹo mắt buộc chỉ được không", "leo-mat-buoc-chi"],
      ["viêm xoang nhỏ nước tỏi được không", "xoang-nho-toi"],
      ["bà bầu uống nước dừa được không", "bau-nuoc-dua"],
      ["bị trĩ ngâm nước muối ấm được không", "tri-ngam-nuoc-am"],
      ["sáng uống nước muối loãng tốt không", "nuoc-muoi-buoi-sang"],
      ["uống trứng gà sống có tốt không", "trung-song"],
      ["tắm đêm có bị đột quỵ không", "tam-dem-dot-quy"],
      ["đi chân đất có bị cảm không", "chan-dat-cam"],
      ["đau răng ngậm muối được không", "rang-ngam-muoi"],
      ["đau lưng dán cao được không", "lung-dan-cao"],
      ["bị bỏng đắp khoai tây được không", "boi-bong"],
      ["bị bỏng bôi mật ong được không", "boi-bong"],
    ];
    for (const [q, id] of cases) expect(findFolk(q)?.id, q).toBe(id);
  });
  it("không bắt nhầm", () => {
    expect(findFolk("con nhà mình đeo vòng cổ")).toBeNull();
    expect(findFolk("nước dừa có tác dụng gì")?.id).not.toBe("bau-nuoc-dua");
    expect(findFolk("đau bụng kinh chườm ấm")?.id).toBe("dau-bung-kinh-chuom-am");
  });
  it("phấn rôm hăm tã: cảnh báo phổi; vòng cho bé: cảnh báo hóc", () => {
    expect(folkReply("bé bị hăm tã rắc phấn rôm được không", null, null)!.text).toMatch(/phổi/);
    expect(folkReply("cho bé đeo vòng dâu tằm có tốt không", null, null)!.text).toMatch(/hóc/);
  });
});

// 29/11 (đợt 3) — mẹo M11–M15
describe("lomiFolk — mẹo dân gian M11–M15 (29/11)", () => {
  it("nhận đúng mẹo theo ngữ cảnh", () => {
    const cases: [string, string][] = [
      ["đánh răng bằng than hoạt tính cho trắng răng được không", "trang-rang-than-chanh"],
      ["hôi miệng nhai lá ổi được không", "hoi-mieng-la-oi"],
      ["hôi nách bôi phèn chua được không", "hoi-nach-phen-chua"],
      ["xỉa răng bằng tăm có hại không", "xia-rang-tam"],
      ["bầu bôi dầu dừa có hết rạn da không", "ran-da-dau-dua"],
      ["nước ăn chân ngâm nước muối được không", "nam-chan-ngam-muoi"],
      ["chai chân lấy dao gọt được không", "chai-chan-da-bot"],
      ["đọc sách thiếu sáng có bị cận thị không", "can-thi-doc-sach"],
      ["nước vào tai nhảy lò cò được không", "nuoc-vao-tai-ngoay"],
      ["hút mũi cho bé bằng miệng được không", "hut-mui-tre-bang-mieng"],
      ["cho bé nằm sấp ngủ có tốt không", "be-nam-sap-ngu"],
      ["đầy bụng khó tiêu uống nước gừng được không", "kho-tieu-trung-thuc"],
      ["say xe ngậm kẹo gừng được không", "say-xe-keo-gung"],
      ["ăn no đi tắm có bị đột quỵ không", "an-no-tam-ngu"],
      ["uống nước lạnh sau ăn có béo bụng không", "nuoc-lanh-sau-an"],
      ["đau đầu bấm huyệt có đỡ không", "dau-dau-bam-huyet"],
      ["sau sinh uống rượu nghệ được không", "sau-sinh-ruou-nghe"],
      ["ngủ quạt thổi thẳng có bị méo miệng không", "quat-meo-mieng"],
      ["bẻ cổ kêu rắc có hại không", "be-co-ve-lung"],
    ];
    for (const [q, id] of cases) expect(findFolk(q)?.id, q).toBe(id);
  });
  it("không bắt nhầm", () => {
    expect(findFolk("bà bầu nằm nghiêng bên trái có tốt cho con không")?.id).not.toBe("be-nam-sap-ngu");
    expect(findFolk("nghệ có tác dụng gì")?.id).toBe("nghe");
    expect(findFolk("gừng có tác dụng gì")?.id).toBe("gung");
  });
  it("bé nằm sấp: nguy hiểm, dặn nằm ngửa", () => {
    const a = folkReply("cho bé nằm sấp ngủ có tốt không", null, null)!;
    expect(a.verdict).toBe("danger");
    expect(a.text).toMatch(/nằm ngửa/);
  });
});

// 29/11 (đợt 4) — Claude tự tra
describe("lomiFolk — mẹo dân gian đợt 4 (29/11)", () => {
  it("nhận đúng mẹo theo ngữ cảnh", () => {
    const cases: [string, string][] = [
      ["bị cảm có nên uống kháng sinh không", "cam-khang-sinh"],
      ["nhiệt miệng ngậm muối được không", "nhiet-mieng-ngam-muoi"],
      ["có nên tẩy giun định kỳ cho cả nhà không", "tay-giun-ca-nha"],
      ["trẻ ăn kẹo nhiều có bị giun không", "tay-giun-ca-nha"],
      ["ăn nhiều đồ ngọt có bị tiểu đường không", "an-ngot-tieu-duong"],
      ["đánh răng xong có nên súc miệng không", "danh-rang-suc-mieng"],
      ["bà bầu ăn đu đủ xanh được không", "bau-du-du-xanh"],
      ["rốn bé bôi nghệ được không", "ron-be-boi-nghe"],
      ["cho bé đội mũ khi ngủ có sao không", "be-u-am-doi-mu"],
      ["có nên phơi nắng cho bé không", "phoi-nang-be"],
      ["bé khóc dạ đề xoa bụng được không", "be-khoc-dem"],
      ["cho bé ăn dặm sớm lúc 4 tháng được không", "an-dam-som"],
      ["pha sữa công thức đặc hơn cho bé mau mập được không", "pha-sua-dac"],
      ["cho bé 6 tháng uống sữa ông thọ được không", "sua-dac-co-duong-be"],
      ["bé mọc răng sốt có sao không", "moc-rang-sot"],
    ];
    for (const [q, id] of cases) expect(findFolk(q)?.id, q).toBe(id);
  });
  it("không bắt nhầm", () => {
    expect(findFolk("bà bầu ăn đu đủ chín được không")?.id).not.toBe("bau-du-du-xanh");
    expect(findFolk("sữa tươi có tốt không")?.id).not.toBe("sua-dac-co-duong-be");
  });
  it("kháng sinh không trị cảm; sữa đặc cho bé: nguy hiểm", () => {
    expect(folkReply("bị cảm có nên uống kháng sinh không", null, null)!.text).toMatch(/virus/);
    expect(folkReply("cho bé 6 tháng uống sữa ông thọ được không", null, null)!.verdict).toBe("danger");
  });
});

// 29/11 (đợt 5) — quan niệm sai về bệnh mạn, bệnh lây, mang thai
describe("lomiFolk — mẹo dân gian đợt 5 (29/11)", () => {
  it("nhận đúng theo ngữ cảnh, không bắt câu thường", () => {
    const cases: [string, string][] = [
      ["bị tiểu đường có phải kiêng trái cây không", "tieu-duong-kieng-trai-cay"],
      ["không nhức đầu thì có bị cao huyết áp không", "huyet-ap-khong-trieu-chung"],
      ["bị hen suyễn có được tập thể dục không", "hen-kieng-van-dong"],
      ["người viêm gan b ăn chung có lây không", "viem-gan-b-an-chung"],
      ["bệnh lao có di truyền không", "lao-di-truyen"],
      ["hiv có lây qua ăn chung không", "hiv-an-chung"],
      ["bà bầu có nên ăn cá không", "bau-kieng-ca"],
      ["bà bầu có được tập thể dục không", "bau-kieng-van-dong"],
    ];
    for (const [q, id] of cases) expect(findFolk(q)?.id, q).toBe(id);
    expect(findFolk("ăn chung mâm có sao không")?.id).not.toBe("viem-gan-b-an-chung");
    expect(findFolk("đi bộ có tốt không")?.id).not.toBe("bau-kieng-van-dong");
  });
});

// 29/11 (đợt 6) — sơ cứu
describe("lomiFolk — sơ cứu đợt 6 (29/11)", () => {
  it("nhận đúng theo ngữ cảnh", () => {
    const cases: [string, string][] = [
      ["sốt xuất huyết uống ibuprofen được không", "sxh-thuoc-ha-sot"],
      ["người ngất xỉu có nên bấm nhân trung không", "ngat-bam-nhan-trung"],
      ["bé bị hóc có nên móc họng không", "hoc-di-vat-moc-hong"],
      ["người bị điện giật có nên lấy tay kéo ra không", "dien-giat-keo-tay"],
      ["đuối nước có nên dốc ngược không", "duoi-nuoc-doc-nguoc"],
      ["gãy tay có nên tự nắn lại không", "gay-xuong-nan"],
      ["đứt tay đắp thuốc lào được không", "vet-dut-dap-thuoc-lao"],
      ["chảy máu cam ngửa cổ được không", "mau-cam-ngua-co"],
    ];
    for (const [q, id] of cases) expect(findFolk(q)?.id, q).toBe(id);
    expect(findFolk("bị sốt uống paracetamol được không")?.id).not.toBe("sxh-thuoc-ha-sot");
  });
  it("sốt xuất huyết: chỉ paracetamol, không aspirin / ibuprofen", () => {
    const a = folkReply("sốt xuất huyết uống ibuprofen được không", null, null)!;
    expect(a.verdict).toBe("danger");
    expect(a.text).toMatch(/paracetamol/);
  });
});

// 29/11 (đợt 7–8) — người già, an toàn thực phẩm, bệnh da
describe("lomiFolk — đợt 7–8 (29/11)", () => {
  it("nhận đúng theo ngữ cảnh", () => {
    const cases: [string, string][] = [
      ["bà bị té ngã có nên đỡ dậy ngay không", "te-nga-do-day-ngay"],
      ["có cần rửa thịt gà trước khi nấu không", "rua-thit-ga-song"],
      ["rã đông thịt để ngoài bếp được không", "ra-dong-ngoai-bep"],
      ["ăn đồ nướng cháy có bị ung thư không", "do-nuong-chay"],
      ["quai bị vẽ mực tàu được không", "quai-bi-ve-muc"],
      ["hắc lào bôi tỏi được không", "hac-lao-boi-toi"],
      ["mụn nhọt có nên nặn không", "mun-nhot-nan"],
      ["bé bị chàm sữa có nên kiêng tắm không", "cham-sua-kieng-tam"],
      ["nổi mề đay có phải kiêng gió không", "me-day-kieng-gio"],
    ];
    for (const [q, id] of cases) expect(findFolk(q)?.id, q).toBe(id);
    expect(findFolk("ăn thịt nướng có ngon không")).toBeNull();
    expect(findFolk("tỏi có tác dụng gì")?.id).toBe("toi");
  });
});

// 29/11 (đợt 9)
describe("lomiFolk — đợt 9 (29/11)", () => {
  it("nhận đúng theo ngữ cảnh", () => {
    const cases: [string, string][] = [
      ["cạo lông chân có mọc dày hơn không", "cao-long-moc-day"],
      ["lỡ nuốt kẹo cao su có sao không", "nuot-keo-cao-su"],
      ["mẹ bị cúm có nên cho con bú không", "me-sot-ngung-bu"],
      ["uống thực phẩm chức năng thay thuốc được không", "tpcn-thay-thuoc"],
      ["để tóc ướt đi ngủ có bị cảm không", "chan-dat-cam"],
    ];
    for (const [q, id] of cases) expect(findFolk(q)?.id, q).toBe(id);
    expect(findFolk("collagen có tác dụng gì")?.id).toBe("collagen");
  });
});
