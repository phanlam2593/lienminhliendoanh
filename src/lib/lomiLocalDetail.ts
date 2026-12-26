// Câu trả lời ngắn chỉ được hiểu trong phạm vi vị trí đã xác nhận.
type DetailSite = "head" | "gum" | "hand" | "foot";
type Detail = { content: string; urgent?: boolean };
const headWarning = "Nếu đau đột ngột dữ dội, yếu liệt, nói khó hoặc mất thị lực, gọi 115 ngay.";
const skinWarning = "Nếu đỏ lan, đau tăng, có mủ hoặc sốt, hãy đi khám trong ngày.";
const gumWarning = "Nếu máu chảy nhiều, không cầm được hoặc thấy choáng, hãy đi cấp cứu ngay.";
const dental = "Hãy đặt lịch nha sĩ để kiểm tra nướu và cao răng.";
const moisturize = "Thoa kem dưỡng ẩm không hương liệu sau khi rửa tay, dùng sản phẩm rửa dịu nhẹ và tránh tiếp xúc trực tiếp với chất tẩy.";

function headDetail(t: string, side?: string): Detail | undefined {
  const name = side ? "Đau đầu bên " + side : "Đau đầu";
  if (/^(?:(?:mắt|bên) (?:trái|phải) |mắt |cả hai mắt |tự nhiên |đột nhiên |đột ngột |bỗng |nhìn )*(?:nhìn mờ|mờ mắt|mờ hẳn|mờ|nhìn đôi|nhìn không rõ|bị mờ)(?: đi| hẳn)?$/.test(t))
    return { urgent: true, content: /đột nhiên|bỗng|tự nhiên|đột ngột/.test(t)
      ? name + " kèm thay đổi thị lực đột ngột cần cấp cứu. Gọi 115 ngay, đừng tự lái xe."
      : name + " kèm nhìn mờ hoặc nhìn đôi cần được khám khẩn trong ngày. Nếu thị lực thay đổi đột ngột, mất thị lực, đau dữ dội hoặc có yếu liệt, gọi 115 ngay. Đừng tự lái xe." };
  if (/^(?:đau )?(?:lan|kéo) xuống (?:vùng )?(?:cổ|gáy|vai gáy|cổ vai gáy)$/.test(t))
    return { content: name + " lan xuống cổ hoặc gáy có thể liên quan đến căng cơ. Nếu cổ cứng, sốt, lú lẫn hoặc đau đột ngột dữ dội, đi cấp cứu ngay. Nếu đau mới xuất hiện hay tăng dần, hãy khám sớm." };
  if (/^(?:cứ |mỗi khi |mỗi lần |khi |sau khi |do )*(?:thiếu ngủ|thức khuya|ngủ ít|mất ngủ|bỏ bữa|căng thẳng)(?: là| thì)?(?: bị| đau| đau đầu| bị đau| bị đau đầu)?$/.test(t))
    return { content: name + " có thể liên quan đến giấc ngủ, bữa ăn hoặc căng thẳng. Ghi lại yếu tố xuất hiện trước cơn, giữ giờ ngủ và ăn đều. Nếu tái diễn hoặc ảnh hưởng sinh hoạt, nên đi khám. " + headWarning };
  const time = t.match(/^(?:(?:mỗi lần|mỗi cơn|cơn đau|đau|bị|kéo dài|đã|khoảng|tầm|gần|hơn|liên tục) )*((?:\d+|một|hai|ba|vài|nửa) (?:tiếng|giờ|phút|ngày|tuần)(?: rưỡi)?)(?: nay| rồi| mới hết| là hết)?$/);
  const since = t.match(/^(?:mới |đau |bị |bắt đầu )*từ (sáng nay|trưa nay|chiều nay|tối qua|đêm qua|hôm qua)$/);
  if (time || since) {
    const when = time ? (/mỗi lần|mỗi cơn/.test(t) ? " mỗi cơn khoảng " : " khoảng ") + time[1] : " từ " + since?.[1];
    return { content: name + when + ". Chỉ dựa vào thời gian đau thì chưa xác định được nguyên nhân. Nếu đau đầu kéo dài không đỡ, tái diễn hoặc khác thường, hãy khám sớm. " + headWarning };
  }
}

function gumDetail(t: string): Detail | undefined {
  if (/^(?:ngay cả |kể cả |cả |khi |lúc )*không (?:đánh|chải|xỉa) răng (?:mà |thì |vẫn |cũng |lại )*(?:bị )?(?:chảy|rỉ)(?: máu)?$/.test(t)
    || /^(?:tự |tự nhiên |vẫn |cũng )*(?:chảy|rỉ)(?: máu)? (?:cả |ngay cả )?(?:khi|lúc) (?:nghỉ|không (?:đánh|chải) răng)$/.test(t))
    return { content: "Nướu tự chảy máu cả khi không chải răng cần được khám sớm. " + dental + " " + gumWarning };
  if (/^(?:chỉ |mỗi |khi |lúc |sau khi )*(?:dùng chỉ nha khoa|xỉa răng|dùng tăm|dùng tăm nước)(?: thì | mới | là )?(?:chảy máu|chảy)?$/.test(t))
    return { content: "Nướu chảy máu khi làm sạch kẽ răng có thể do viêm nướu hoặc thao tác mạnh. Đưa chỉ nhẹ nhàng dọc theo mặt răng, tránh ấn vào nướu. " + dental };
  if (/^(?:còn |cũng |hay |rất |dễ |bị |thường |xuất hiện |có )*(?:bầm tím|vết bầm|bầm da|chấm đỏ dưới da)(?: trên da| không rõ nguyên nhân| nữa)?$/.test(t))
    return { urgent: true, content: "Chảy máu nướu kèm dễ bầm tím cần được bác sĩ kiểm tra trong ngày, kể cả khi không sốt. Nếu đang sốt hoặc vừa hạ sốt, hãy đến cơ sở cấp cứu ngay. " + gumWarning };
  if (/^(?:miệng |hơi thở |nướu |lợi |có |bị |cũng |hay |rất )*(?:hôi miệng|mùi hôi|hôi|sưng đỏ|sưng đau|sưng)(?: nữa)?$/.test(t))
    return { content: "Chảy máu nướu kèm " + (t.includes("hôi") ? "hơi thở có mùi" : "sưng nướu") + " có thể gặp trong viêm nướu. " + dental + " Chải nhẹ bằng bàn chải mềm và làm sạch kẽ răng hằng ngày." };
}

function skinDetail(t: string, foot: boolean): Detail | undefined {
  const name = foot ? "da chân" : "da tay";
  if (/^(?:có |bị |đang |thấy |vết nứt |da |chỗ đó |còn )*(?:đỏ lan|có mủ|chảy mủ|rỉ mủ|sưng nóng|sưng đỏ|đau tăng|rỉ dịch)(?: ra| nữa)?$/.test(t))
    return { urgent: true, content: "Vùng " + name + " bong tróc có dấu hiệu cần kiểm tra nhiễm trùng. Hãy đi khám trong ngày, đừng tự nặn hoặc chọc vỡ mụn nước." };
  if (/^(?:nên |có thể |phải |dùng |bôi |thoa )+(?:kem |thuốc |loại )?gì(?: được| cho đỡ| thì tốt)?$/.test(t))
    return { content: foot ? "Nếu bong da ở kẽ chân, giữ kẽ khô và hỏi dược sĩ hoặc bác sĩ trước khi chọn thuốc bôi vì nấm và kích ứng có cách xử lý khác nhau. " + skinWarning
      : "Với da tay bong tróc, bạn có thể bắt đầu bằng dưỡng ẩm. " + moisturize + " Nếu không đỡ, nên khám da liễu trước khi dùng thuốc bôi. " + skinWarning };
  if (foot && /^(?:da |bị |có |thấy |hơi |rất |chỉ |còn |trắng |và )*(?:ngứa|nứt|ngứa rát|trắng bệch)(?: lắm| nhiều)?$/.test(t))
    return { content: "Bong da chân kèm " + (t.includes("ngứa") ? "ngứa" : "thay đổi ở da") + " có thể do kích ứng hoặc nấm chân, nhất là ở kẽ ngón. Giữ kẽ chân khô, thay tất mỗi ngày và khám da liễu nếu không đỡ. " + skinWarning };
  if (foot && /^(?:ở |ngay |chỉ |trong |giữa |bị |rất |ngứa |nứt )*(?:kẽ ngón chân|kẽ chân|kẽ ngón)(?: bị ngứa| rất ngứa| trắng bệch)?$/.test(t))
    return { content: "Bong da ở kẽ ngón chân, nhất là khi ngứa, trắng hoặc nứt, có thể gặp trong nấm chân. Lau khô kỹ kẽ chân, thay tất hằng ngày và không dùng chung khăn. " + skinWarning };
  if (!foot && /^(?:ở |ngay |chỉ |bị |cả |hai |các |mấy |lòng )*(?:tay|đầu ngón tay|kẽ ngón tay|bàn tay|quanh móng tay)(?: thôi| đều bị)?$/.test(t))
    return { content: "Bong da " + (t.includes("hai") ? "ở cả hai tay" : "ở " + t.replace(/^(?:ở |ngay |chỉ |bị )+/, "")) + " có thể do khô da hoặc kích ứng. " + moisturize + " " + skinWarning };
  if (!foot && /^(?:hơi |rất |bị |chỉ |thấy |có |cũng |nứt )*(?:rát|đau rát|nứt nẻ|khô nứt)(?: khi rửa tay| thôi)?$/.test(t))
    return { content: "Da tay bong tróc kèm cảm giác rát có thể do hàng rào bảo vệ da bị tổn thương. " + moisturize + " " + skinWarning };
}

export function localDetail(site: DetailSite, raw: string, active: string, side?: string) {
  const clean = (s: string) => s.replace(/^(?:dạ |em |mình |tôi |anh |giờ |bây giờ |nhưng |mà |còn |kèm |thêm )+/, "").replace(/(?: ạ| nha| nhé| ạh)+$/, "");
  if (/(?:^| )(?:mẹ|bố|bà|ông|bé|con|bạn tôi|anh trai|em gái|chị gái|chồng|vợ|đổi chủ đề|chuyện khác)(?: |$)/.test(raw)) return;
  const stated = clean(raw);
  if (site === "head" && /^(?:không|chưa) (?:bị |có |thấy )?(?:buồn nôn|sợ ánh sáng|sợ tiếng động|đau theo nhịp mạch)$/.test(stated))
    return { content: "Chỉ riêng việc " + stated + " chưa đủ để xác định nguyên nhân đau đầu. Hãy ghi lại thời điểm, thời gian mỗi cơn và mức độ đau. Nếu cơn tái diễn hoặc tăng dần, nên đi khám. " + headWarning };
  if (site === "hand" && /^(?:không|chưa) (?:bị |có |thấy )?(?:ngứa|mụn nước|nổi mụn nước|đau rát)$/.test(stated))
    return { content: "Da tay vẫn có thể bong do khô hoặc kích ứng dù " + stated + ". " + moisturize + " " + skinWarning };
  if (site === "gum") return gumDetail(clean(raw)) ?? gumDetail(clean(active));
  const t = clean(active);
  if (!t || /^(?:không|chưa) (?:thấy |bị |có )?(?:nhìn mờ|mờ mắt|nhìn đôi|sưng|chảy mủ|đỏ lan|bầm tím)$/.test(clean(raw))) return;
  return site === "head" ? headDetail(t, side) : skinDetail(t, site === "foot");
}
